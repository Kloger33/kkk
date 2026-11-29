import React, { useState, useEffect, useMemo } from 'react';
import { Tutor, Booking } from '../data/tutorsData';
import {
  X,
  Globe,
  CreditCard,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  ExternalLink,
  QrCode,
  FlaskConical,
  Coins,
  Gift,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { analytics } from '../services/analytics';
import { nextDateForWeekday, formatShortDate, formatDayAndDate } from '../utils/dates';
import { TutorAvatarContent } from './ui/TutorAvatar';
import { createBooking, phnomPenhToIso, Lesson } from '../services/kto';

interface BookingModalProps {
  tutor: Tutor | null;
  isOpen: boolean;
  onClose: () => void;
  onBookingConfirmed: (newBooking: Booking) => void;
  onTriggerSurvey?: () => void;
  preselectedDay?: string | null;
  preselectedSlot?: string | null;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  tutor,
  isOpen,
  onClose,
  onBookingConfirmed,
  onTriggerSurvey,
  preselectedDay,
  preselectedSlot,
}) => {
  const { user, updateWalletBalance, showToast } = useAuth();
  const { t } = useLanguage();

  const [lessonType, setLessonType] = useState<'Trial Lesson (30 min)' | 'Full Lesson (60 min)'>(
    'Trial Lesson (30 min)'
  );
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<string>('10:00 AM');
  const [selectedTimezone, setSelectedTimezone] = useState('ICT (Phnom Penh, UTC+7)');
  const [paymentMethod, setPaymentMethod] = useState<
    'ABA Pay' | 'KHQR (Bakong)' | 'Credit / Debit Card'
  >('ABA Pay');
  const [step, setStep] = useState<'select' | 'payment' | 'confirmed'>('select');
  const [isProcessing, setIsProcessing] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Lesson | null>(null);

  // The tutor's weekly slots, mapped to real upcoming dates and sorted soonest first.
  const days = useMemo(
    () =>
      (tutor?.availability ?? [])
        .map((a) => ({ ...a, date: nextDateForWeekday(a.day) }))
        .sort((x, y) => x.date.getTime() - y.date.getTime()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tutor, isOpen]
  );

  useEffect(() => {
    if (!tutor || !isOpen) return;
    let dayIdx = 0;
    if (preselectedDay) {
      const foundIdx = days.findIndex((a) => a.day === preselectedDay);
      if (foundIdx >= 0) dayIdx = foundIdx;
    }
    setSelectedDayIndex(dayIdx);
    const availSlots = days[dayIdx]?.slots || [];
    if (preselectedSlot && availSlots.includes(preselectedSlot)) {
      setSelectedSlot(preselectedSlot);
    } else {
      setSelectedSlot(availSlots[0] || '10:00 AM');
    }
    setStep('select');
    setBookingError(null);
    setConfirmed(null);
  }, [tutor, isOpen, preselectedDay, preselectedSlot]);

  if (!isOpen || !tutor) return null;

  const price = lessonType === 'Trial Lesson (30 min)' ? tutor.trialPrice : tutor.hourlyRate;
  const currentDay = days[selectedDayIndex] || days[0];
  const studentBalance = user?.studentProfile?.wallet_balance ?? 0;
  const enoughCredit = studentBalance >= price;

  const handleProceedToPayment = () => {
    analytics.track('booking_started', {
      tutorId: tutor.id,
      tutorName: tutor.name,
      lessonType,
      price,
    });
    setStep('payment');
  };

  const handleGrantPilotCredit = () => {
    updateWalletBalance(10); // saved on the server; the balance updates when it answers
  };

  /** Creates the booking on the server. It checks the time is free and pays with pilot credit. */
  const handleConfirmBooking = async () => {
    setIsProcessing(true);
    setBookingError(null);
    try {
      const { lesson } = await createBooking({
        tutorId: tutor.id,
        startsAt: phnomPenhToIso(currentDay.date, selectedSlot),
        lessonType: lessonType === 'Trial Lesson (30 min)' ? 'trial' : 'standard',
      });
      setConfirmed(lesson);
      analytics.track('payment_success', { tutorId: tutor.id, bookingId: lesson.id, lessonType, price, paymentMethod: 'pilot_credit' });
      onBookingConfirmed(lesson as unknown as Booking);
      setStep('confirmed');
    } catch (e) {
      setBookingError((e as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleResetAndClose = () => {
    // Ask for feedback only after the learner has read their confirmation and closed it.
    const justBooked = step === 'confirmed';
    setStep('select');
    onClose();
    if (justBooked && onTriggerSurvey) setTimeout(() => onTriggerSurvey(), 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#172033]/60 backdrop-blur-sm overflow-y-auto">
      <div
        className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-[#F3F5F9]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#172033] text-white font-bold text-sm flex items-center justify-center shadow-sm">
              <TutorAvatarContent tutor={tutor} />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#172033] leading-tight">
                {t('booking.title')} {tutor.name}
              </h3>
              <p className="text-xs text-slate-500">{tutor.university}</p>
            </div>
          </div>

          <button
            onClick={handleResetAndClose}
            className="p-1.5 text-slate-400 hover:text-[#172033] hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {step === 'select' && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-[#172033] uppercase tracking-wider mb-2">
                  1. Choose Lesson Type
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setLessonType('Trial Lesson (30 min)')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      lessonType === 'Trial Lesson (30 min)'
                        ? 'border-[#2445C8] bg-[#2445C8]/6 ring-2 ring-[#2445C8]/15'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#172033]">Trial Lesson</span>
                      <span className="text-xs font-black font-mono text-[#2445C8]">
                        ${tutor.trialPrice}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">30 minutes · Introductory</div>
                  </button>

                  <button
                    onClick={() => setLessonType('Full Lesson (60 min)')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      lessonType === 'Full Lesson (60 min)'
                        ? 'border-[#2445C8] bg-[#2445C8]/6 ring-2 ring-[#2445C8]/15'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#172033]">Standard Lesson</span>
                      <span className="text-xs font-black font-mono text-[#172033]">
                        ${tutor.hourlyRate}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">60 minutes · Full practice</div>
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-[#172033] uppercase tracking-wider">
                    2. Select Day
                  </label>
                  <span className="text-xs text-slate-500">Phnom Penh time</span>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                  {days.map((avail, idx) => (
                    <button
                      key={avail.day}
                      onClick={() => {
                        setSelectedDayIndex(idx);
                        setSelectedSlot(avail.slots[0] || '10:00 AM');
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 transition-all cursor-pointer ${
                        selectedDayIndex === idx
                          ? 'bg-[#172033] text-white shadow-sm'
                          : 'bg-[#F3F5F9] text-[#172033] hover:bg-slate-200'
                      }`}
                    >
                      <div>{avail.day}</div>
                      <div className="text-[10px] opacity-75 font-normal font-mono">
                        {formatShortDate(avail.date)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#172033] uppercase tracking-wider mb-2">
                  3. Select Time Slot
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {currentDay?.slots.map((slot) => (
                    <button
                      key={slot}
                      onClick={() => setSelectedSlot(slot)}
                      className={`py-2 px-3 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
                        selectedSlot === slot
                          ? 'bg-[#2445C8] text-white font-bold shadow-sm'
                          : 'bg-[#F3F5F9] border border-slate-200 text-[#172033] hover:border-[#2445C8]/40'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-[#F3F5F9] border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-slate-600">
                  <Globe className="w-4 h-4 text-[#2445C8]" />
                  <span>Timezone:</span>
                </div>
                <select
                  value={selectedTimezone}
                  onChange={(e) => setSelectedTimezone(e.target.value)}
                  className="bg-white border border-slate-200 rounded-md px-2 py-1 text-xs text-[#172033] font-medium focus:outline-none focus:border-[#2445C8]"
                >
                  <option value="ICT (Phnom Penh, UTC+7)">Phnom Penh (ICT, UTC+7)</option>
                  <option value="EDT (New York, UTC-4)">New York (EDT, UTC-4)</option>
                  <option value="BST (London, UTC+1)">London (BST, UTC+1)</option>
                  <option value="CEST (Paris, UTC+2)">Paris (CEST, UTC+2)</option>
                  <option value="JST (Tokyo, UTC+9)">Tokyo (JST, UTC+9)</option>
                  <option value="AEST (Sydney, UTC+10)">Sydney (AEST, UTC+10)</option>
                </select>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-500">Total Price:</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-[#172033]">
                    ${price}.00
                  </div>
                </div>
                <button
                  onClick={handleProceedToPayment}
                  className="py-2.5 px-6 bg-[#2445C8] hover:bg-[#1c37a4] text-white font-bold text-xs rounded-xl shadow transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Continue to Payment</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {step === 'payment' && (
            <div className="space-y-5">
              <dl className="rounded-[14px] bg-[#EEF2F7] px-5 py-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[15px]">
                <dt className="text-[#545B70]">Tutor</dt>
                <dd className="text-right font-semibold text-[#172033]">{tutor.name}</dd>
                <dt className="text-[#545B70]">Lesson</dt>
                <dd className="text-right text-[#172033]">
                  {lessonType === 'Trial Lesson (30 min)' ? '30-minute trial' : '60-minute lesson'}
                </dd>
                <dt className="text-[#545B70]">When</dt>
                <dd className="text-right text-[#172033]">
                  {formatDayAndDate(currentDay.date)}, {selectedSlot} (Phnom Penh)
                </dd>
                <dt className="text-[#172033] font-semibold pt-2 border-t border-[#DCE3EE]">Price</dt>
                <dd className="text-right font-bold text-[#172033] pt-2 border-t border-[#DCE3EE] tabular-nums">${price.toFixed(2)}</dd>
              </dl>

              <div className="text-[15px] leading-relaxed text-[#172033]">
                <p>
                  <span className="font-semibold">Paid with pilot credit.</span> This is a pilot, so no real money is charged.
                  Your credit: <span className="font-semibold tabular-nums">${studentBalance.toFixed(2)}</span>.
                </p>
                {!enoughCredit && (
                  <p className="mt-2">
                    You need ${(price - studentBalance).toFixed(2)} more.{' '}
                    <button
                      type="button"
                      onClick={handleGrantPilotCredit}
                      className="font-semibold text-[#2445C8] underline underline-offset-2 cursor-pointer"
                    >
                      Add $10 pilot credit
                    </button>
                  </p>
                )}
              </div>

              {bookingError && (
                <p role="alert" className="rounded-[10px] bg-[#FDECEA] px-4 py-3 text-[15px] text-[#8A1C12]">
                  {bookingError}
                </p>
              )}

              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  onClick={() => setStep('select')}
                  className="h-11 px-3 text-[15px] text-[#545B70] hover:text-[#172033] cursor-pointer"
                >
                  Back
                </button>
                <button
                  onClick={handleConfirmBooking}
                  disabled={isProcessing || !enoughCredit}
                  className="h-12 px-6 bg-[#2445C8] hover:bg-[#1C37A3] text-white font-semibold text-base rounded-[10px] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isProcessing ? 'Booking…' : `Book for $${price.toFixed(2)}`}
                </button>
              </div>
            </div>
          )}

          {step === 'confirmed' && (
            <div className="py-4 space-y-4">
              <h4 className="text-2xl font-bold text-[#172033]">You're booked</h4>
              <p className="text-[16px] leading-relaxed text-[#172033]">
                {lessonType === 'Trial Lesson (30 min)' ? 'Your 30-minute trial' : 'Your 60-minute lesson'} with {tutor.name} is on{' '}
                <span className="font-semibold">
                  {confirmed ? `${confirmed.date}, ${confirmed.timeSlot}` : `${formatDayAndDate(currentDay.date)}, ${selectedSlot}`}
                </span>
                .
              </p>
              <p className="text-[15px] text-[#545B70]">
                {tutor.name.split(' ')[0]} will share the video link before the lesson. You can see, message or cancel it in My lessons.
              </p>
              <div className="pt-2">
                <button
                  onClick={handleResetAndClose}
                  className="h-11 px-5 bg-[#172033] hover:bg-[#25304A] text-white font-semibold text-[15px] rounded-[10px] cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
