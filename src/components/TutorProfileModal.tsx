import React, { useEffect } from 'react';
import { Star, X } from 'lucide-react';
import { Tutor } from '../data/tutorsData';
import { TutorAvatarContent } from './ui/TutorAvatar';
import { nextDateForWeekday, formatShortDate } from '../utils/dates';

interface TutorProfileModalProps {
  tutor: Tutor | null;
  isOpen: boolean;
  onClose: () => void;
  onBook: (tutor: Tutor, day?: string, slot?: string) => void;
  onMessage: (tutor: Tutor) => void;
}

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_NAMES: Record<string, string> = {
  Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday',
};

/** "08:00 AM" -> "8am", "02:00 PM" -> "2pm" */
const shortTime = (slot: string) => slot.replace(/^0/, '').replace(':00 ', '').toLowerCase();

const isVideoLink = (url?: string) => !!url && /^https?:\/\//.test(url);

export const TutorProfileModal: React.FC<TutorProfileModalProps> = ({ tutor, isOpen, onClose, onBook, onMessage }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen, onClose]);

  if (!isOpen || !tutor) return null;

  const firstName = tutor.name.split(' ')[0];
  const headline = (tutor.headline || '').trim();
  const bio = (tutor.bio || '').trim();
  const bioBody = headline && bio.startsWith(headline) ? bio.slice(headline.length).trim() : bio;
  // Soonest date first, so "Wednesday 2 Dec" comes before "Monday 7 Dec".
  const days = WEEK.map((d) => ({
    day: d,
    date: nextDateForWeekday(d),
    slots: tutor.availability.find((a) => a.day === d)?.slots ?? [],
  }))
    .filter((d) => d.slots.length > 0)
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  const experience = (tutor.teachingExperience || '').trim();

  const book = (day?: string, slot?: string) => {
    onClose();
    onBook(tutor, day, slot);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#172033]/60"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-name"
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full sm:max-w-2xl max-h-[92vh] sm:max-h-[88vh] rounded-t-[14px] sm:rounded-[14px] flex flex-col overflow-hidden"
      >
        {/* Header: who they are, and the main action */}
        <div className="p-5 sm:p-7 border-b border-[#E6EBF3]">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#EEF2F7] text-[#172033] font-semibold text-xl flex items-center justify-center shrink-0 overflow-hidden" aria-hidden="true">
              <TutorAvatarContent tutor={tutor} />
            </div>
            <div className="flex-1 min-w-0">
              <h2 id="profile-name" className="text-2xl font-bold text-[#172033] leading-tight">{tutor.name}</h2>
              <p className="text-[15px] text-[#545B70] mt-1">
                {tutor.university}
                {tutor.year ? `, ${tutor.year}` : ''}
              </p>
              <p className="text-[15px] text-[#172033] mt-1.5">
                {tutor.reviewsCount > 0 ? (
                  <>
                    <Star className="inline w-4 h-4 -mt-0.5 mr-1 text-[#F2B23A] fill-[#F2B23A]" aria-hidden="true" />
                    <span className="font-semibold tabular-nums">{tutor.rating.toFixed(1)}</span>
                    <span className="text-[#545B70]">
                      {' '}from {tutor.reviewsCount} {tutor.reviewsCount === 1 ? 'review' : 'reviews'}
                    </span>
                  </>
                ) : (
                  <span className="text-[#545B70]">New tutor, no reviews yet</span>
                )}
                {tutor.lessonsTaught > 0 && (
                  <span className="text-[#545B70]">
                    , {tutor.lessonsTaught} {tutor.lessonsTaught === 1 ? 'lesson' : 'lessons'} taught
                  </span>
                )}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 -m-2 text-[#545B70] hover:text-[#172033] cursor-pointer shrink-0"
              aria-label="Close profile"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-7">
          {(headline || bioBody) && (
            <section>
              {headline && <p className="text-[17px] font-semibold text-[#172033]">{headline}</p>}
              {bioBody && <p className="text-[15px] text-[#545B70] leading-relaxed mt-1.5 whitespace-pre-line">{bioBody}</p>}
            </section>
          )}

          {isVideoLink(tutor.videoUrl) && (
            <section>
              <a
                href={tutor.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[15px] text-[#2445C8] underline underline-offset-4"
              >
                Watch {firstName}'s introduction video
              </a>
            </section>
          )}

          {tutor.focusAreas.length > 0 && (
            <section>
              <h3 className="text-[17px] font-semibold text-[#172033]">Teaches</h3>
              <div className="flex flex-wrap gap-2 mt-2.5">
                {tutor.focusAreas.map((f) => (
                  <span key={f} className="text-[14px] bg-[#EEF2F7] text-[#172033] px-2.5 py-1 rounded-[8px]">
                    {f}
                  </span>
                ))}
              </div>
            </section>
          )}

          {experience && (
            <section>
              <h3 className="text-[17px] font-semibold text-[#172033]">Teaching experience</h3>
              <p className="text-[15px] text-[#545B70] leading-relaxed mt-1.5">{experience}</p>
            </section>
          )}

          <section>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-[17px] font-semibold text-[#172033]">Pick a time for your trial</h3>
              <span className="text-[13px] text-[#545B70]">Phnom Penh time</span>
            </div>
            {days.length === 0 ? (
              <p className="text-[15px] text-[#545B70] mt-2">
                {firstName} has not opened any times yet. Send a message to ask when they are free.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-[#E6EBF3] border-y border-[#E6EBF3]">
                {days.map(({ day, slots, date }) => {
                  return (
                    <div key={day} className="py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                      <div className="sm:w-36 shrink-0 text-[15px] text-[#172033]">
                        <span className="font-semibold">{DAY_NAMES[day] ?? day}</span>
                        {date && (
                          <span className="text-[#545B70]">
                            {' '}
                            {formatShortDate(date)}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {slots.map((slot) => (
                          <button
                            key={slot}
                            onClick={() => book(day, slot)}
                            aria-label={`Book a trial on ${DAY_NAMES[day] ?? day} at ${shortTime(slot)}`}
                            className="min-h-[40px] min-w-[64px] px-3 rounded-[10px] border border-[#2445C8]/35 text-[#2445C8] text-[15px] font-semibold tabular-nums hover:bg-[#2445C8] hover:text-white hover:border-[#2445C8] transition-colors cursor-pointer"
                          >
                            {shortTime(slot)}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {tutor.reviews.length > 0 && (
            <section>
              <h3 className="text-[17px] font-semibold text-[#172033]">What learners said</h3>
              <ul className="mt-2 divide-y divide-[#E6EBF3]">
                {tutor.reviews.map((r) => (
                  <li key={r.id} className="py-3">
                    <div className="flex items-center gap-2 text-[14px]">
                      <span className="font-semibold text-[#172033]">{r.studentName}</span>
                      {r.studentCountry && <span className="text-[#545B70]">{r.studentCountry}</span>}
                      <span className="ml-auto flex items-center gap-1 text-[#172033] tabular-nums">
                        <Star className="w-3.5 h-3.5 text-[#F2B23A] fill-[#F2B23A]" aria-hidden="true" />
                        {r.rating}
                      </span>
                    </div>
                    {r.comment && <p className="text-[15px] text-[#545B70] leading-relaxed mt-1">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Footer: always visible, so booking is one tap away */}
        <div className="p-4 sm:px-7 border-t border-[#E6EBF3] bg-white flex items-center gap-3">
          <div className="mr-auto text-[14px] text-[#545B70] leading-snug">
            <span className="text-[#172033] font-semibold tabular-nums">${tutor.trialPrice}</span> trial, 30 min
            <br className="sm:hidden" />
            <span className="hidden sm:inline">, then </span>
            <span className="sm:hidden">then </span>
            <span className="text-[#172033] font-semibold tabular-nums">${tutor.hourlyRate}</span> an hour
          </div>
          <button
            onClick={() => {
              onClose();
              onMessage(tutor);
            }}
            className="h-11 px-4 rounded-[10px] border border-[#DCE3EE] text-[15px] text-[#172033] hover:bg-[#EEF2F7] cursor-pointer"
          >
            Message
          </button>
          <button
            onClick={() => book()}
            className="h-11 px-5 rounded-[10px] bg-[#2445C8] hover:bg-[#1c37a4] text-white text-[15px] font-semibold cursor-pointer"
          >
            Book trial
          </button>
        </div>
      </div>
    </div>
  );
};
