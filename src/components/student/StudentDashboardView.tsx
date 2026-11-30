import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Tutor, STARTER_CURRICULUM } from '../../data/tutorsData';
import { fetchStudentLessons, Lesson } from '../../services/kto';
import { TutorAvatarContent } from '../ui/TutorAvatar';
import {
  SproutCalendarIcon,
  SampeahIcon,
  TukTukIcon,
  MarketBasketIcon,
  NoodleBowlIcon,
  HelpBubbleIcon,
  PhoneChatIcon,
} from '../ui/KhmerIcons';
import { viewerIsOnPhnomPenhTime, viewerPlaceName } from '../../utils/time';

interface StudentDashboardViewProps {
  onFindTutors: () => void;
  onOpenCurriculum: () => void;
  onOpenMessages: () => void;
  onOpenLessons?: () => void;
  onBookTutor: (tutor: Tutor) => void;
  featuredTutors: Tutor[];
}

const MODULE_ICONS: Record<string, React.FC<{ className?: string }>> = {
  'mod-1': SampeahIcon,
  'mod-2': TukTukIcon,
  'mod-3': MarketBasketIcon,
  'mod-4': NoodleBowlIcon,
  'mod-5': HelpBubbleIcon,
  'mod-6': PhoneChatIcon,
};

/** The Join button opens this long before the lesson starts. */
const JOIN_EARLY_MS = 10 * 60 * 1000;

const minutesOf = (l: Lesson) => (l.lessonType.includes('30') ? 30 : 60);

/** "in 25 minutes", "in 3 hours", "tomorrow", "in 4 days", "now" */
function startsIn(startMs: number, now: number, durationMin: number): string {
  const diff = startMs - now;
  if (diff <= 0 && now < startMs + durationMin * 60_000) return 'Happening now';
  const min = Math.round(diff / 60_000);
  if (min < 60) return `Starts in ${min} ${min === 1 ? 'minute' : 'minutes'}`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `Starts in ${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'Tomorrow' : `In ${days} days`;
}

export const StudentDashboardView: React.FC<StudentDashboardViewProps> = ({
  onFindTutors,
  onOpenCurriculum,
  onOpenMessages,
  onOpenLessons,
  onBookTutor,
  featuredTutors,
}) => {
  const { user, updateWalletBalance } = useAuth();
  const [lessons, setLessons] = useState<Lesson[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    fetchStudentLessons()
      .then((r) => setLessons(r.lessons))
      .catch((e) => setError((e as Error).message));
  }, []);

  // Keep the countdown and the Join button honest without reloading.
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  const upcoming = useMemo(
    () =>
      (lessons ?? [])
        .filter((l) => l.status === 'Upcoming' && new Date(l.startsAt).getTime() + minutesOf(l) * 60_000 > now)
        .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()),
    [lessons, now]
  );
  const completed = (lessons ?? []).filter((l) => l.status === 'Completed');
  const toReview = completed.filter((l) => !l.reviewed);
  const hours = completed.reduce((sum, l) => sum + minutesOf(l), 0) / 60;
  const tutorsMet = new Set(completed.map((l) => l.tutorId)).size;

  const next = upcoming[0];
  const later = upcoming.slice(1, 4);
  const firstName = user?.name.split(' ')[0] ?? 'there';
  const credit = user?.studentProfile?.wallet_balance ?? 0;
  const tutorFor = (id: string) => featuredTutors.find((t) => t.id === id);

  const nextStart = next ? new Date(next.startsAt).getTime() : 0;
  const canJoin = !!next && !!next.meetingLink && now >= nextStart - JOIN_EARLY_MS;

  const card = 'bg-white border border-[#DCE3EE] rounded-[14px]';
  const linkBtn = 'text-[15px] text-[#2445C8] underline underline-offset-4 decoration-[#2445C8]/40 hover:decoration-[#2445C8] cursor-pointer';

  return (
    <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Greeting */}
      <header className="mb-8">
        <p className="font-moul text-[18px] text-[#2445C8]" lang="km">
          សួស្តី
        </p>
        <h1 className="text-[28px] sm:text-[34px] font-bold text-[#172033] mt-1">Hi, {firstName}</h1>
        <p className="text-[16px] text-[#545B70] mt-1">
          {next
            ? `Your next lesson is with ${next.tutorName}.`
            : 'Book a lesson when you are ready. A 30-minute trial is the easiest start.'}{' '}
          Times are in {viewerIsOnPhnomPenhTime() ? 'Phnom Penh time' : `your time (${viewerPlaceName()})`}.
        </p>
      </header>

      {error && (
        <p role="alert" className="mb-6 rounded-[10px] bg-[#FDECEA] px-4 py-3 text-[15px] text-[#8A1C12]">
          We could not load your lessons. {error}
        </p>
      )}

      <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
        <div className="space-y-6 min-w-0">
          {/* Next lesson: the one thing to see first, so it gets the brand colour */}
          {next ? (
            <section aria-labelledby="next-title" className="rounded-[14px] bg-[#2445C8] text-white p-5 sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <h2 id="next-title" className="text-[15px] font-semibold text-white/80">
                  Next lesson
                </h2>
                <span className="text-[14px] font-semibold bg-white/15 rounded-full px-3 py-1">
                  {startsIn(nextStart, now, minutesOf(next))}
                </span>
              </div>

              <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-5">
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="w-16 h-16 rounded-full bg-white text-[#2445C8] font-bold text-lg flex items-center justify-center overflow-hidden shrink-0" aria-hidden="true">
                    {tutorFor(next.tutorId) ? <TutorAvatarContent tutor={tutorFor(next.tutorId)!} /> : next.tutorName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[22px] font-bold leading-tight">{next.tutorName}</p>
                    <p className="text-[16px] mt-1">
                      {next.date}, {next.timeSlot}
                      <span className="text-white/75"> for {minutesOf(next)} minutes</span>
                    </p>
                    {next.phnomPenhNote && <p className="text-[14px] text-white/75">{next.phnomPenhNote}</p>}
                  </div>
                </div>

                <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
                  {next.meetingLink ? (
                    canJoin ? (
                      <a
                        href={next.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="h-12 px-6 rounded-[10px] bg-white hover:bg-[#E9EEFF] text-[#2445C8] text-[16px] font-bold inline-flex items-center justify-center"
                      >
                        Join lesson
                      </a>
                    ) : (
                      <>
                        <span className="h-12 px-6 rounded-[10px] bg-white/15 text-white/80 text-[16px] font-semibold inline-flex items-center justify-center" aria-disabled="true">
                          Join lesson
                        </span>
                        <span className="text-[13px] text-white/75">Opens 10 minutes before the start</span>
                      </>
                    )
                  ) : (
                    <span className="text-[14px] text-white/80 sm:text-right max-w-[26ch]">
                      {next.tutorName.split(' ')[0]} will add the lesson link before you start.
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-white/20 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
                <button onClick={onOpenMessages} className="font-semibold underline underline-offset-4 decoration-white/40 hover:decoration-white cursor-pointer">
                  Message {next.tutorName.split(' ')[0]}
                </button>
                {onOpenLessons && (
                  <button onClick={onOpenLessons} className="font-semibold underline underline-offset-4 decoration-white/40 hover:decoration-white cursor-pointer">
                    Change or cancel
                  </button>
                )}
              </div>
            </section>
          ) : (
            <section aria-labelledby="next-title" className={`${card} p-5 sm:p-6`}>
              <h2 id="next-title" className="text-[18px] font-semibold text-[#172033]">
                Next lesson
              </h2>
              {lessons === null && !error ? (
                <p className="mt-4 text-[15px] text-[#545B70]">Loading your lessons…</p>
              ) : (
                <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-4">
                  <SproutCalendarIcon className="w-14 h-14 shrink-0" />
                  <p className="text-[15px] text-[#545B70] flex-1">Nothing booked yet. Pick a tutor and a time that suits you.</p>
                  <button
                    onClick={onFindTutors}
                    className="h-11 px-5 rounded-[10px] bg-[#2445C8] hover:bg-[#1c37a4] text-white text-[15px] font-semibold cursor-pointer shrink-0"
                  >
                    Find a tutor
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Later lessons */}
          {later.length > 0 && (
            <section aria-labelledby="later-title" className={`${card} p-5 sm:p-6`}>
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="later-title" className="text-[18px] font-semibold text-[#172033]">
                  Coming up
                </h2>
                {onOpenLessons && (
                  <button onClick={onOpenLessons} className={linkBtn}>
                    All lessons
                  </button>
                )}
              </div>
              <ul className="mt-3 divide-y divide-[#E6EBF3]">
                {later.map((l) => (
                  <li key={l.id} className="py-3 flex items-center justify-between gap-4 text-[15px]">
                    <span className="text-[#172033]">
                      <span className="font-semibold">{l.date}</span>, {l.timeSlot}
                    </span>
                    <span className="text-[#545B70] truncate">
                      {l.tutorName}, {minutesOf(l)} min
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* A finished lesson waiting for a rating */}
          {toReview.length > 0 && onOpenLessons && (
            <section className="rounded-[14px] bg-[#FFF8E8] border border-[#F2B23A]/50 px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <p className="text-[15px] text-[#5C4100] flex-1">
                How was your lesson with {toReview[0].tutorName}? A short rating helps other learners choose.
              </p>
              <button onClick={onOpenLessons} className="h-10 px-4 rounded-[10px] bg-white border border-[#F2B23A] text-[15px] font-semibold text-[#172033] cursor-pointer shrink-0">
                Rate the lesson
              </button>
            </section>
          )}

          {/* Phrases to practise */}
          <section aria-labelledby="phrases-title" className={`${card} p-5 sm:p-6`}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="phrases-title" className="text-[18px] font-semibold text-[#172033]">
                Practise before your lesson
              </h2>
              <button onClick={onOpenCurriculum} className={linkBtn}>
                Open the lessons
              </button>
            </div>
            <p className="text-[15px] text-[#545B70] mt-1">Listen to the phrases your tutor will practise with you.</p>
            <ul className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {STARTER_CURRICULUM.map((m) => {
                const Icon = MODULE_ICONS[m.id];
                return (
                  <li key={m.id}>
                    <button
                      onClick={onOpenCurriculum}
                      className="w-full h-full min-h-[64px] px-3 py-2.5 rounded-[10px] border border-[#DCE3EE] hover:border-[#2445C8] text-left flex items-center gap-3 cursor-pointer"
                    >
                      {Icon && <Icon className="w-9 h-9 shrink-0" />}
                      <span className="text-[15px] font-semibold text-[#172033] leading-snug">{m.title}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {/* Right column */}
        <aside className="space-y-6">
          <section aria-labelledby="progress-title" className={`${card} p-5 sm:p-6`}>
            <h2 id="progress-title" className="text-[18px] font-semibold text-[#172033]">
              Your lessons so far
            </h2>
            <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
              {[
                [String(completed.length), completed.length === 1 ? 'lesson' : 'lessons', 'bg-[#E6ECFE]'],
                [hours % 1 === 0 ? String(hours) : hours.toFixed(1), hours === 1 ? 'hour' : 'hours', 'bg-[#FDF1D6]'],
                [String(tutorsMet), tutorsMet === 1 ? 'tutor' : 'tutors', 'bg-[#E3F3E6]'],
              ].map(([n, label, tint]) => (
                <div key={label} className={`rounded-[10px] ${tint} py-3.5`}>
                  <dd className="text-[24px] font-bold text-[#172033] tabular-nums">{n}</dd>
                  <dt className="text-[13px] text-[#545B70]">{label}</dt>
                </div>
              ))}
            </dl>
            {completed.length === 0 && (
              <p className="text-[14px] text-[#545B70] mt-3">These fill in after your first lesson.</p>
            )}
          </section>

          <section aria-labelledby="credit-title" className={`${card} p-5 sm:p-6`}>
            <h2 id="credit-title" className="text-[18px] font-semibold text-[#172033]">
              Lesson credit
            </h2>
            <p className="mt-3 text-[34px] font-bold text-[#172033] tabular-nums leading-none">
              ${credit.toFixed(2)}
              <span className="ml-2 align-middle text-[13px] font-semibold text-[#1F7A3A] bg-[#E3F3E6] rounded-full px-2.5 py-1">
                Ready to use
              </span>
            </p>
            <p className="text-[14px] text-[#545B70] mt-2">
              Pilot credit from KhmerTutors. You can use it to book, or pay by card or PayPal.
            </p>
            <button
              onClick={() => updateWalletBalance(10)}
              className="mt-4 h-10 px-4 rounded-[10px] border border-[#2445C8]/40 text-[15px] font-semibold text-[#2445C8] hover:bg-[#2445C8] hover:text-white cursor-pointer"
            >
              Add $10 pilot credit
            </button>
          </section>

          {featuredTutors.length > 0 && (
            <section aria-labelledby="try-title" className={`${card} p-5 sm:p-6`}>
              <h2 id="try-title" className="text-[18px] font-semibold text-[#172033]">
                Try another tutor
              </h2>
              <ul className="mt-3 divide-y divide-[#E6EBF3]">
                {featuredTutors
                  .filter((t) => t.id !== next?.tutorId)
                  .slice(0, 3)
                  .map((t) => (
                    <li key={t.id} className="py-3 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#EEF2F7] text-[13px] font-semibold text-[#172033] flex items-center justify-center overflow-hidden shrink-0" aria-hidden="true">
                        <TutorAvatarContent tutor={t} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold text-[#172033] truncate">{t.name}</p>
                        <p className="text-[13px] text-[#545B70] truncate">{t.focusAreas.join(', ')}</p>
                      </div>
                      <button
                        onClick={() => onBookTutor(t)}
                        className="h-9 px-3 rounded-[10px] border border-[#2445C8]/40 text-[14px] font-semibold text-[#2445C8] hover:bg-[#2445C8] hover:text-white cursor-pointer shrink-0"
                      >
                        ${t.trialPrice} trial
                      </button>
                    </li>
                  ))}
              </ul>
              <button onClick={onFindTutors} className={`${linkBtn} mt-2`}>
                See all tutors
              </button>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
};
