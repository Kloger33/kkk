import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { Tutor, Booking } from '../data/tutorsData';
import { useAuth } from '../context/AuthContext';
import { usePrototype } from '../context/PrototypeContext';
import { analytics } from '../services/analytics';
import { TutorAvatarContent } from './ui/TutorAvatar';
import { LotusIcon } from './ui/KhmerIcons';
import { createBooking, Lesson, PaymentChoice } from '../services/kto';
import {
  upcomingMoments,
  groupByViewerDay,
  weekdayLong,
  dateLabel,
  dayDateLabel,
  timeLabel,
  timeZoneNote,
  phnomPenhHint,
  SlotMoment,
} from '../utils/time';

interface BookingModalProps {
  tutor: Tutor | null;
  isOpen: boolean;
  onClose: () => void;
  onBookingConfirmed: (newBooking: Booking) => void;
  onTriggerSurvey?: () => void;
  /** Phnom Penh weekday and slot, e.g. "Mon" and "09:00 AM", when the learner picked a time before opening. */
  preselectedDay?: string | null;
  preselectedSlot?: string | null;
}

type LessonKind = 'trial' | 'standard';
type Step = 'select' | 'pay' | 'done';

const PAYMENT_LABELS: Record<PaymentChoice, string> = {
  card: 'Card',
  paypal: 'PayPal',
  credit: 'Pilot credit',
};

export const BookingModal: React.FC<BookingModalProps> = ({
  tutor,
  isOpen,
  onClose,
  onBookingConfirmed,
  onTriggerSurvey,
  preselectedDay,
  preselectedSlot,
}) => {
  const { user, updateWalletBalance } = useAuth();
  const isPrototype = usePrototype();

  const [kind, setKind] = useState<LessonKind>('trial');
  const [picked, setPicked] = useState<SlotMoment | null>(null);
  const [payWith, setPayWith] = useState<PaymentChoice>('credit');
  const [step, setStep] = useState<Step>('select');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Lesson | null>(null);

  const moments = useMemo(() => (tutor ? upcomingMoments(tutor.availability, new Date(), tutor.booked ?? []) : []), [tutor, isOpen]);
  const days = useMemo(() => groupByViewerDay(moments), [moments]);

  // Reset each time the window opens, keeping any time the learner already chose.
  useEffect(() => {
    if (!tutor || !isOpen) return;
    const pre = moments.find((m) => m.ppDay === preselectedDay && m.ppSlot === preselectedSlot) ?? null;
    setPicked(pre);
    setKind('trial');
    setPayWith(isPrototype ? 'card' : 'credit');
    setStep('select');
    setError(null);
    setConfirmed(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tutor, isOpen, preselectedDay, preselectedSlot]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!isOpen || !tutor) return null;

  const firstName = tutor.name.split(' ')[0];
  const price = kind === 'trial' ? tutor.trialPrice : tutor.hourlyRate;
  const minutes = kind === 'trial' ? 30 : 60;
  const credit = user?.studentProfile?.wallet_balance ?? 0;
  const creditShort = payWith === 'credit' && credit < price;
  const paymentOptions: PaymentChoice[] = isPrototype ? ['card', 'paypal', 'credit'] : ['credit'];

  function close() {
    const justBooked = step === 'done';
    setStep('select');
    onClose();
    if (justBooked && onTriggerSurvey) setTimeout(() => onTriggerSurvey(), 400);
  }

  const goToPay = () => {
    if (!picked) {
      setError('Pick a time first.');
      return;
    }
    setError(null);
    analytics.track('booking_started', { tutorId: tutor.id, tutorName: tutor.name, lessonType: kind, price });
    setStep('pay');
  };

  const pay = async () => {
    if (!picked) return;
    setBusy(true);
    setError(null);
    try {
      const { lesson } = await createBooking({
        tutorId: tutor.id,
        startsAt: picked.at.toISOString(),
        lessonType: kind,
        paymentMethod: payWith,
      });
      setConfirmed(lesson);
      analytics.track('payment_success', { tutorId: tutor.id, bookingId: lesson.id, lessonType: kind, price, paymentMethod: payWith });
      onBookingConfirmed(lesson as unknown as Booking);
      setStep('done');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const when = picked ? `${dayDateLabel(picked.at)}, ${timeLabel(picked.at)}` : '';
  const whenHint = picked ? phnomPenhHint(picked.at) : '';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#172033]/60" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full sm:max-w-xl max-h-[94vh] sm:max-h-[90vh] rounded-t-[14px] sm:rounded-[14px] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 sm:px-7 py-4 border-b border-[#E6EBF3] flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-[#EEF2F7] text-[#172033] font-semibold text-sm flex items-center justify-center shrink-0 overflow-hidden" aria-hidden="true">
            <TutorAvatarContent tutor={tutor} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 id="booking-title" className="text-[17px] font-bold text-[#172033] leading-tight">
              {step === 'done' ? "You're booked" : `Book a lesson with ${firstName}`}
            </h3>
            <p className="text-[14px] text-[#545B70] truncate">{tutor.university}</p>
          </div>
          <button onClick={close} className="p-2 -m-2 text-[#545B70] hover:text-[#172033] cursor-pointer" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Steps, so people always know where they are */}
        {step !== 'done' && (
          <ol className="px-5 sm:px-7 pt-4 flex gap-4 text-[14px]" aria-label="Booking steps">
            {[
              ['select', '1. Lesson and time'],
              ['pay', '2. Payment'],
            ].map(([key, label]) => (
              <li
                key={key}
                aria-current={step === key ? 'step' : undefined}
                className={step === key ? 'font-semibold text-[#172033] border-b-2 border-[#2445C8] pb-1' : 'text-[#545B70] pb-1'}
              >
                {label}
              </li>
            ))}
          </ol>
        )}

        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-5">
          {step === 'select' && (
            <div className="space-y-6">
              <fieldset>
                <legend className="text-[16px] font-semibold text-[#172033]">Lesson</legend>
                <div className="grid grid-cols-2 gap-2.5 mt-2.5">
                  {(
                    [
                      ['trial', 'Trial', `30 minutes to meet ${firstName}`, tutor.trialPrice],
                      ['standard', 'Lesson', '60 minutes of practice', tutor.hourlyRate],
                    ] as const
                  ).map(([k, title, sub, p]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setKind(k)}
                      aria-pressed={kind === k}
                      className={`p-3.5 rounded-[10px] border text-left cursor-pointer transition-colors ${
                        kind === k ? 'border-[#2445C8] bg-[#2445C8]/6 shadow-[inset_0_0_0_1px_#2445C8]' : 'border-[#DCE3EE] hover:border-[#2445C8]/50'
                      }`}
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="text-[16px] font-semibold text-[#172033]">{title}</span>
                        <span className="text-[16px] font-bold text-[#172033] tabular-nums">${p}</span>
                      </span>
                      <span className="block text-[14px] text-[#545B70] mt-0.5">{sub}</span>
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <div className="flex items-baseline justify-between gap-3">
                  <legend className="text-[16px] font-semibold text-[#172033]">Time</legend>
                  <span className="text-[13px] text-[#545B70]">{timeZoneNote()}</span>
                </div>
                {days.length === 0 ? (
                  <p className="text-[15px] text-[#545B70] mt-2">{firstName} has no open times yet.</p>
                ) : (
                  <div className="mt-2 divide-y divide-[#E6EBF3] border-y border-[#E6EBF3]">
                    {days.map(({ key, first, items }) => (
                      <div key={key} className="py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                        <div className="sm:w-32 shrink-0 text-[15px] text-[#172033]">
                          <span className="font-semibold">{weekdayLong(first)}</span>
                          <span className="text-[#545B70]"> {dateLabel(first)}</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {items.map((m) => {
                            const on = picked?.ppDay === m.ppDay && picked?.ppSlot === m.ppSlot;
                            const hint = phnomPenhHint(m.at);
                            return (
                              <button
                                key={`${m.ppDay}-${m.ppSlot}`}
                                type="button"
                                onClick={() => {
                                  setPicked(m);
                                  setError(null);
                                }}
                                aria-pressed={on}
                                title={hint || undefined}
                                className={`min-h-[40px] min-w-[64px] px-3 rounded-[10px] border text-[15px] font-semibold tabular-nums cursor-pointer transition-colors ${
                                  on ? 'bg-[#2445C8] border-[#2445C8] text-white' : 'border-[#2445C8]/35 text-[#2445C8] hover:border-[#2445C8]'
                                }`}
                              >
                                {timeLabel(m.at)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {picked && whenHint && (
                  <p className="text-[14px] text-[#545B70] mt-2">
                    That is {whenHint} for {firstName}.
                  </p>
                )}
              </fieldset>
            </div>
          )}

          {step === 'pay' && picked && (
            <div className="space-y-6">
              <dl className="rounded-[10px] bg-[#EEF2F7] px-4 py-3.5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-[15px]">
                <dt className="text-[#545B70]">Tutor</dt>
                <dd className="text-right text-[#172033] font-semibold">{tutor.name}</dd>
                <dt className="text-[#545B70]">Lesson</dt>
                <dd className="text-right text-[#172033]">{kind === 'trial' ? '30-minute trial' : '60-minute lesson'}</dd>
                <dt className="text-[#545B70]">When</dt>
                <dd className="text-right text-[#172033]">
                  {when}
                  {whenHint && <span className="block text-[13px] text-[#545B70]">{whenHint}</span>}
                </dd>
                <dt className="text-[#172033] font-semibold pt-2 mt-1 border-t border-[#DCE3EE]">Total</dt>
                <dd className="text-right text-[#172033] font-bold tabular-nums pt-2 mt-1 border-t border-[#DCE3EE]">${price.toFixed(2)}</dd>
              </dl>

              <fieldset>
                <legend className="text-[16px] font-semibold text-[#172033]">Pay with</legend>
                <div className="mt-2.5 space-y-2">
                  {paymentOptions.map((opt) => (
                    <label
                      key={opt}
                      className={`flex items-start gap-3 p-3.5 rounded-[10px] border cursor-pointer ${
                        payWith === opt ? 'border-[#2445C8] bg-[#2445C8]/6' : 'border-[#DCE3EE] hover:border-[#2445C8]/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="pay-with"
                        value={opt}
                        checked={payWith === opt}
                        onChange={() => setPayWith(opt)}
                        className="mt-1 accent-[#2445C8] w-4 h-4"
                      />
                      <span className="flex-1">
                        <span className="block text-[15px] font-semibold text-[#172033]">
                          {opt === 'card' ? 'Card (Visa, Mastercard)' : opt === 'paypal' ? 'PayPal' : 'Pilot credit'}
                        </span>
                        <span className="block text-[14px] text-[#545B70]">
                          {opt === 'card'
                            ? 'Paid securely through Stripe.'
                            : opt === 'paypal'
                            ? 'You confirm the payment in PayPal.'
                            : `Your balance: $${credit.toFixed(2)}`}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>

                {isPrototype && payWith !== 'credit' && (
                  <p className="mt-3 rounded-[10px] border border-[#F2B23A]/60 bg-[#FFF8E8] px-4 py-3 text-[14px] leading-relaxed text-[#5C4100]">
                    <strong className="font-semibold">Prototype:</strong> no card or PayPal details are asked for and nothing
                    is charged. In the full version, this button opens {payWith === 'card' ? "Stripe's" : "PayPal's"} secure
                    page, and the tutor is paid out to ABA, Wing or Bakong.
                  </p>
                )}
                {creditShort && (
                  <p className="mt-3 text-[15px] text-[#172033]">
                    You need ${(price - credit).toFixed(2)} more credit.{' '}
                    <button
                      type="button"
                      onClick={() => updateWalletBalance(10)}
                      className="font-semibold text-[#2445C8] underline underline-offset-2 cursor-pointer"
                    >
                      Add $10 pilot credit
                    </button>
                  </p>
                )}
              </fieldset>
            </div>
          )}

          {step === 'done' && (
            <div className="space-y-5">
              <LotusIcon className="w-16 h-16 -mb-2" />
              <p className="text-[17px] leading-relaxed text-[#172033]">
                {kind === 'trial' ? 'Your 30-minute trial' : 'Your 60-minute lesson'} with {tutor.name} is on{' '}
                <strong className="font-semibold">{confirmed ? `${confirmed.date}, ${confirmed.timeSlot}` : when}</strong>.
                {(confirmed?.phnomPenhNote || whenHint) && (
                  <span className="text-[#545B70]"> ({confirmed?.phnomPenhNote || whenHint})</span>
                )}
              </p>

              <div className="rounded-[10px] border border-[#DCE3EE] px-4 py-3.5">
                <p className="text-[15px] font-semibold text-[#172033]">Lesson link</p>
                {confirmed?.meetingLink ? (
                  <a
                    href={confirmed.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[15px] text-[#2445C8] underline underline-offset-2 break-all"
                  >
                    {confirmed.meetingLink}
                  </a>
                ) : (
                  <p className="text-[15px] text-[#545B70]">{firstName} will add a Zoom or Google Meet link before the lesson.</p>
                )}
              </div>

              {isPrototype && (
                <div className="rounded-[10px] bg-[#EEF2F7] px-4 py-3.5 text-[14px] leading-relaxed text-[#172033]">
                  <p className="font-semibold">Confirmation email (preview)</p>
                  <p className="text-[#545B70] mt-0.5">In the full version, this is sent to {user?.email ?? 'you'} and to {firstName}:</p>
                  <p className="mt-2">
                    Hi {user?.name?.split(' ')[0] ?? 'there'}, your {minutes}-minute lesson with {tutor.name} is booked for {when}.
                    {confirmed?.meetingLink ? ` Join here: ${confirmed.meetingLink}.` : ''} You can cancel for a full refund up to the
                    start time in My lessons.
                  </p>
                </div>
              )}

              <p className="text-[15px] text-[#545B70]">You can see, message or cancel this lesson in My lessons.</p>
            </div>
          )}

        </div>

        {/* Errors sit right above the button, so they are seen even on a small phone screen. */}
        {error && (
          <p role="alert" className="mx-5 sm:mx-7 mt-3 rounded-[10px] bg-[#FDECEA] px-4 py-3 text-[15px] text-[#8A1C12]">
            {error}
            {/pick another/i.test(error) && step === 'pay' && (
              <>
                {' '}
                <button
                  type="button"
                  onClick={() => {
                    setPicked(null);
                    setStep('select');
                    setError(null);
                  }}
                  className="font-semibold underline underline-offset-2 cursor-pointer"
                >
                  Pick another time
                </button>
              </>
            )}
            {/already had a trial/i.test(error) && step === 'pay' && (
              <>
                {' '}
                <button
                  type="button"
                  onClick={() => {
                    setKind('standard');
                    setError(null);
                  }}
                  className="font-semibold underline underline-offset-2 cursor-pointer"
                >
                  Switch to a 60-minute lesson
                </button>
              </>
            )}
          </p>
        )}

        {/* Footer: the next action is always in the same place */}
        <div className="px-5 sm:px-7 py-4 border-t border-[#E6EBF3] flex items-center gap-3">
          {step === 'select' && (
            <>
              <span className="mr-auto text-[15px] text-[#172033]">
                Total <strong className="tabular-nums">${price}</strong>
              </span>
              <button
                onClick={goToPay}
                disabled={!picked}
                className="h-11 px-5 rounded-[10px] bg-[#2445C8] hover:bg-[#1c37a4] disabled:bg-[#9AABD6] text-white text-[15px] font-semibold cursor-pointer disabled:cursor-not-allowed"
              >
                {picked ? 'Continue to payment' : 'Pick a time'}
              </button>
            </>
          )}
          {step === 'pay' && (
            <>
              <button onClick={() => setStep('select')} className="mr-auto h-11 px-2 text-[15px] text-[#545B70] hover:text-[#172033] cursor-pointer">
                Back
              </button>
              <button
                onClick={pay}
                disabled={busy || creditShort}
                className="h-11 px-5 rounded-[10px] bg-[#2445C8] hover:bg-[#1c37a4] disabled:opacity-50 text-white text-[15px] font-semibold cursor-pointer"
              >
                {busy ? 'Booking…' : payWith === 'credit' ? `Book for $${price.toFixed(2)}` : `Pay $${price.toFixed(2)} with ${PAYMENT_LABELS[payWith]}`}
              </button>
            </>
          )}
          {step === 'done' && (
            <button onClick={close} className="ml-auto h-11 px-5 rounded-[10px] bg-[#172033] hover:bg-[#25304A] text-white text-[15px] font-semibold cursor-pointer">
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
