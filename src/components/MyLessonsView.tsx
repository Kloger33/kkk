import React, { useState } from 'react';
import { viewerIsOnPhnomPenhTime, viewerPlaceName } from '../utils/time';
import { SproutCalendarIcon } from './ui/KhmerIcons';
import { Lesson, cancelLesson, reviewLesson } from '../services/kto';
import { useAuth } from '../context/AuthContext';

interface MyLessonsViewProps {
  lessons: Lesson[];
  state: 'idle' | 'loading' | 'ready' | 'error';
  isLoggedIn: boolean;
  onReload: () => void;
  onMessageTutor: (tutorId: string) => void;
  onBrowseTutors: () => void;
  onLogIn: () => void;
}

/** A student's real lessons from the backend: upcoming (cancel), past (review). */
export const MyLessonsView: React.FC<MyLessonsViewProps> = ({
  lessons,
  state,
  isLoggedIn,
  onReload,
  onMessageTutor,
  onBrowseTutors,
  onLogIn,
}) => {
  const upcoming = lessons
    .filter((l) => l.status === 'Upcoming')
    .sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
  const past = lessons.filter((l) => l.status !== 'Upcoming');

  return (
    <div className="max-w-[880px] mx-auto px-5 sm:px-8 py-10 sm:py-14">
      <h1 className="text-[32px] sm:text-[40px] font-bold text-[#172033] leading-tight">My lessons</h1>
      <p className="mt-2 text-[16px] text-[#545B70]">
        Times are shown in {viewerIsOnPhnomPenhTime() ? 'Phnom Penh time' : `your time (${viewerPlaceName()})`}.
      </p>

      {!isLoggedIn ? (
        <Empty text="Log in to see your lessons." action="Log in" onAction={onLogIn} />
      ) : state === 'loading' || state === 'idle' ? (
        <p className="mt-10 text-[16px] text-[#545B70]">Loading your lessons…</p>
      ) : state === 'error' ? (
        <Empty text="Your lessons could not be loaded. Check your connection and try again." action="Try again" onAction={onReload} />
      ) : lessons.length === 0 ? (
        <Empty text="You have no lessons yet. Book a 30-minute trial to start." action="Find a tutor" onAction={onBrowseTutors} />
      ) : (
        <>
          <section className="mt-10" aria-labelledby="upcoming-heading">
            <h2 id="upcoming-heading" className="text-xl font-bold text-[#172033]">
              Upcoming
            </h2>
            {upcoming.length === 0 ? (
              <p className="mt-3 text-[15px] text-[#545B70]">
                Nothing booked.{' '}
                <button onClick={onBrowseTutors} className="text-[#2445C8] underline underline-offset-2 cursor-pointer">
                  Book your next lesson
                </button>
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {upcoming.map((l) => (
                  <UpcomingRow key={l.id} lesson={l} onChanged={onReload} onMessage={() => onMessageTutor(l.tutorId)} />
                ))}
              </ul>
            )}
          </section>

          {past.length > 0 && (
            <section className="mt-12" aria-labelledby="past-heading">
              <h2 id="past-heading" className="text-xl font-bold text-[#172033]">
                Past and cancelled
              </h2>
              <ul className="mt-4 divide-y divide-[#E6EBF3] border-y border-[#E6EBF3]">
                {past.map((l) => (
                  <PastRow key={l.id} lesson={l} onChanged={onReload} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
};

const Empty: React.FC<{ text: string; action: string; onAction: () => void }> = ({ text, action, onAction }) => (
  <div className="mt-10 rounded-[14px] bg-[#EEF2F7] px-6 py-8">
    <SproutCalendarIcon className="w-14 h-14 mb-3" />
    <p className="text-[16px] text-[#172033]">{text}</p>
    <button
      onClick={onAction}
      className="mt-4 h-11 px-5 rounded-[10px] bg-[#2445C8] hover:bg-[#1C37A3] text-white text-[15px] font-semibold cursor-pointer"
    >
      {action}
    </button>
  </div>
);

const UpcomingRow: React.FC<{ lesson: Lesson; onChanged: () => void; onMessage: () => void }> = ({ lesson, onChanged, onMessage }) => {
  const { showToast } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const cancel = async () => {
    setBusy(true);
    try {
      await cancelLesson(lesson.apiId);
      showToast(`Lesson cancelled. $${lesson.price.toFixed(2)} is back in your credit.`);
      onChanged();
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <li className="rounded-[14px] border border-[#DCE3EE] bg-white px-5 py-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-[17px] font-semibold text-[#172033]">
            {lesson.date}, {lesson.timeSlot}
            {lesson.phnomPenhNote && <span className="text-[#545B70] font-normal"> ({lesson.phnomPenhNote})</span>}
          </p>
          <p className="text-[15px] text-[#545B70]">
            {lesson.lessonType === 'Trial Lesson (30 min)' ? '30-minute trial' : '60-minute lesson'} with {lesson.tutorName}, $
            {lesson.price.toFixed(2)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {lesson.meetingLink && (
            <a
              href={lesson.meetingLink}
              target="_blank"
              rel="noreferrer"
              className="h-10 px-4 inline-flex items-center rounded-[10px] bg-[#2445C8] text-white text-[15px] font-semibold"
            >
              Join lesson
            </a>
          )}
          <button onClick={onMessage} className="h-10 px-4 rounded-[10px] border border-[#DCE3EE] text-[15px] text-[#172033] hover:border-[#9AABD6] cursor-pointer">
            Message
          </button>
          {!confirming ? (
            <button
              onClick={() => setConfirming(true)}
              className="h-10 px-4 rounded-[10px] border border-[#DCE3EE] text-[15px] text-[#172033] hover:border-[#9AABD6] cursor-pointer"
            >
              Cancel
            </button>
          ) : (
            <span className="inline-flex items-center gap-2">
              <button
                onClick={cancel}
                disabled={busy}
                className="h-10 px-4 rounded-[10px] bg-[#B42318] text-white text-[15px] font-semibold disabled:opacity-60 cursor-pointer"
              >
                {busy ? 'Cancelling…' : 'Yes, cancel'}
              </button>
              <button onClick={() => setConfirming(false)} className="h-10 px-3 text-[15px] text-[#545B70] cursor-pointer">
                Keep it
              </button>
            </span>
          )}
        </div>
      </div>
      {!lesson.meetingLink && (
        <p className="mt-2 text-sm text-[#545B70]">Your tutor will share the video link before the lesson.</p>
      )}
    </li>
  );
};

const PastRow: React.FC<{ lesson: Lesson; onChanged: () => void }> = ({ lesson, onChanged }) => {
  const { showToast } = useAuth();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (rating < 1) {
      setError('Choose a rating from 1 to 5.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await reviewLesson(lesson.apiId, rating, comment.trim());
      showToast('Thank you. Your review is published.');
      setOpen(false);
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const statusText =
    lesson.status === 'Completed' ? 'Completed' : lesson.status === 'Cancelled' ? 'Cancelled, refunded' : 'Missed';

  return (
    <li className="py-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <p className="text-[16px] text-[#172033]">
            {lesson.date} with {lesson.tutorName}
          </p>
          <p className="text-sm text-[#545B70]">{statusText}</p>
        </div>
        {lesson.status === 'Completed' &&
          (lesson.reviewed ? (
            <span className="text-sm text-[#545B70]">Reviewed</span>
          ) : (
            !open && (
              <button
                onClick={() => setOpen(true)}
                className="self-start h-10 px-4 rounded-[10px] border border-[#DCE3EE] text-[15px] text-[#172033] hover:border-[#9AABD6] cursor-pointer"
              >
                Leave a review
              </button>
            )
          ))}
      </div>

      {open && (
        <div className="mt-4 rounded-[14px] bg-[#EEF2F7] px-5 py-4">
          <fieldset>
            <legend className="text-[15px] font-semibold text-[#172033]">How was your lesson with {lesson.tutorName.split(' ')[0]}?</legend>
            <div className="mt-2 flex gap-2" role="radiogroup">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} out of 5`}
                  onClick={() => {
                    setRating(n);
                    setError(null);
                  }}
                  className={`w-11 h-11 rounded-[10px] border text-[16px] font-semibold cursor-pointer ${
                    rating >= n ? 'bg-[#2445C8] border-[#2445C8] text-white' : 'bg-white border-[#DCE3EE] text-[#172033]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="block mt-4 text-[15px] font-semibold text-[#172033]" htmlFor={`c-${lesson.id}`}>
            A few words for other learners (optional)
          </label>
          <textarea
            id={`c-${lesson.id}`}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={2000}
            rows={3}
            className="mt-1.5 w-full rounded-[10px] border border-[#C7D0E0] bg-white px-3.5 py-2.5 text-base sm:text-[15px] focus:outline-hidden focus:border-[#2445C8] focus:ring-2 focus:ring-[#2445C8]/25"
          />
          {error && <p className="mt-2 text-sm text-[#B42318]">{error}</p>}
          <div className="mt-3 flex gap-2">
            <button
              onClick={submit}
              disabled={busy}
              className="h-10 px-4 rounded-[10px] bg-[#2445C8] text-white text-[15px] font-semibold disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Publishing…' : 'Publish review'}
            </button>
            <button onClick={() => setOpen(false)} className="h-10 px-3 text-[15px] text-[#545B70] cursor-pointer">
              Not now
            </button>
          </div>
        </div>
      )}
    </li>
  );
};
