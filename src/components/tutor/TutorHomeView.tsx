import React, { useCallback, useEffect, useState } from 'react';
import { viewerIsOnPhnomPenhTime, viewerPlaceName } from '../../utils/time';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../services/api';
import { fetchTutorDashboard, markLesson, cancelLesson, saveAvailability, saveTutorSettings, TutorDashboardData, Lesson } from '../../services/kto';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Opening-hour blocks (Phnom Penh time), the same choices as in the application form. */
const HOUR_BLOCKS = [
  { id: 'weekday-morning', label: 'Weekday mornings, 8am to 12pm', days: [1, 2, 3, 4, 5], start: '08:00', end: '12:00' },
  { id: 'weekday-afternoon', label: 'Weekday afternoons, 1pm to 5pm', days: [1, 2, 3, 4, 5], start: '13:00', end: '17:00' },
  { id: 'weekday-evening', label: 'Weekday evenings, 6pm to 9pm', days: [1, 2, 3, 4, 5], start: '18:00', end: '21:00' },
  { id: 'sat', label: 'Saturday, 8am to 6pm', days: [6], start: '08:00', end: '18:00' },
  { id: 'sun', label: 'Sunday afternoon, 1pm to 5pm', days: [0], start: '13:00', end: '17:00' },
];

function blocksFrom(av: TutorDashboardData['availability']): string[] {
  return HOUR_BLOCKS.filter((b) => b.days.every((d) => av.some((a) => a.weekday === d && a.start_time === b.start && a.end_time === b.end))).map(
    (b) => b.id
  );
}

interface TutorHomeViewProps {
  onEditApplication: () => void;
  onOpenMessages: () => void;
}

/** The tutor's own page, with everything read from the backend. */
export const TutorHomeView: React.FC<TutorHomeViewProps> = ({ onEditApplication, onOpenMessages }) => {
  const { user, showToast } = useAuth();
  const [data, setData] = useState<TutorDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await fetchTutorDashboard());
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <Page>
        <p className="mt-8 text-[16px] text-[#172033]">{error}</p>
        <button onClick={load} className="mt-4 h-11 px-5 rounded-[10px] bg-[#2445C8] text-white font-semibold cursor-pointer">
          Try again
        </button>
      </Page>
    );
  }
  if (!data) {
    return (
      <Page>
        <p className="mt-8 text-[16px] text-[#545B70]">Loading…</p>
      </Page>
    );
  }

  const status = data.profile?.approval_status ?? 'draft';
  const now = Date.now();
  const upcoming = data.lessons
    .filter((l) => l.status === 'Upcoming' && +new Date(l.startsAt) > now)
    .sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
  const toMark = data.lessons.filter((l) => l.status === 'Upcoming' && +new Date(l.startsAt) <= now);

  return (
    <Page>
      <p className="mt-2 text-[16px] text-[#545B70]">Hello, {user?.name.split(' ')[0]}.{' '}
        {viewerIsOnPhnomPenhTime() ? 'Times are Phnom Penh time.' : `Lesson times are in your time (${viewerPlaceName()}); opening hours are Phnom Penh time.`}
      </p>

      {/* Application status: what happens next, in plain words */}
      {status !== 'approved' && (
        <div className="mt-8 rounded-[14px] bg-[#EEF2F7] px-6 py-5">
          <p className="text-lg font-semibold text-[#172033]">
            {status === 'pending'
              ? 'We are reviewing your application'
              : status === 'rejected'
              ? 'Your application needs changes'
              : 'Finish your application'}
          </p>
          <p className="mt-1 text-[15px] leading-relaxed text-[#545B70] max-w-[60ch]">
            {status === 'pending'
              ? 'We check your student ID and reply by email. Learners can book you once you are approved.'
              : status === 'rejected'
              ? data.profile?.rejection_reason || 'Please update your application and send it again.'
              : 'Tell learners about yourself and set your prices and hours. It takes about five minutes.'}
          </p>
          {status !== 'pending' && (
            <button onClick={onEditApplication} className="mt-4 h-11 px-5 rounded-[10px] bg-[#2445C8] text-white font-semibold cursor-pointer">
              {status === 'rejected' ? 'Update application' : 'Start application'}
            </button>
          )}
        </div>
      )}

      {toMark.length > 0 && (
        <Section title="Did these lessons happen?" note="Mark each one so you are paid and the learner can leave a review.">
          <ul className="space-y-3">
            {toMark.map((l) => (
              <MarkRow key={l.id} lesson={l} onDone={load} />
            ))}
          </ul>
        </Section>
      )}

      <Section title="Upcoming lessons">
        {upcoming.length === 0 ? (
          <p className="text-[15px] text-[#545B70]">
            {status === 'approved' ? 'No lessons booked yet. Learners can book any of your open hours.' : 'Lessons will appear here once you are approved.'}
          </p>
        ) : (
          <ul className="divide-y divide-[#E6EBF3] border-y border-[#E6EBF3]">
            {upcoming.map((l) => (
              <UpcomingRow key={l.id} lesson={l} onChanged={load} onMessage={onOpenMessages} />
            ))}
          </ul>
        )}
      </Section>

      <Section title="Earnings" note="From lessons you marked as completed. Payments are simulated during the pilot.">
        <Earnings total={data.earnings.total} available={data.earnings.available} payoutMethod={(data.profile as any)?.payout_method} onDone={load} />
      </Section>

      {status === 'approved' && (
        <Section title="Lesson link and payouts" note="Learners get your link when they book. Earnings are paid to your Cambodian account.">
          <SettingsForm profile={data.profile} onSaved={load} />
        </Section>
      )}

      <Section title="Opening hours" note="Learners can book you at these times.">
        <HoursEditor initial={blocksFrom(data.availability)} raw={data.availability} onSaved={load} onToast={showToast} />
      </Section>
    </Page>
  );
};

const Page: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="max-w-[880px] mx-auto px-5 sm:px-8 py-10 sm:py-14">
    <h1 className="text-[32px] sm:text-[40px] font-bold text-[#172033] leading-tight">Your teaching</h1>
    {children}
  </div>
);

const Section: React.FC<{ title: string; note?: string; children: React.ReactNode }> = ({ title, note, children }) => (
  <section className="mt-12">
    <h2 className="text-xl font-bold text-[#172033]">{title}</h2>
    {note && <p className="mt-1 text-[15px] text-[#545B70]">{note}</p>}
    <div className="mt-4">{children}</div>
  </section>
);

const MarkRow: React.FC<{ lesson: Lesson; onDone: () => void }> = ({ lesson, onDone }) => {
  const { showToast } = useAuth();
  const [busy, setBusy] = useState(false);
  const mark = async (status: 'completed' | 'no_show') => {
    setBusy(true);
    try {
      await markLesson(lesson.apiId, status);
      showToast(status === 'completed' ? 'Marked as completed.' : 'Marked as missed.');
      onDone();
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <li className="rounded-[14px] border border-[#DCE3EE] px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <p className="text-[16px] text-[#172033]">
        {lesson.date}, {lesson.timeSlot} with {lesson.studentName}
      </p>
      <div className="flex gap-2">
        <button disabled={busy} onClick={() => mark('completed')} className="h-10 px-4 rounded-[10px] bg-[#2445C8] text-white text-[15px] font-semibold disabled:opacity-60 cursor-pointer">
          Yes, it happened
        </button>
        <button disabled={busy} onClick={() => mark('no_show')} className="h-10 px-4 rounded-[10px] border border-[#DCE3EE] text-[15px] text-[#172033] disabled:opacity-60 cursor-pointer">
          Learner didn't come
        </button>
      </div>
    </li>
  );
};

const UpcomingRow: React.FC<{ lesson: Lesson; onChanged: () => void; onMessage: () => void }> = ({ lesson, onChanged, onMessage }) => {
  const { showToast } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const cancel = async () => {
    try {
      await cancelLesson(lesson.apiId, 'Cancelled by tutor');
      showToast('Lesson cancelled. The learner has been refunded.');
      onChanged();
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  return (
    <li className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <p className="text-[16px] font-semibold text-[#172033]">
          {lesson.date}, {lesson.timeSlot}
        </p>
        <p className="text-[15px] text-[#545B70]">
          {lesson.lessonType === 'Trial Lesson (30 min)' ? '30-minute trial' : '60-minute lesson'} with {lesson.studentName}, ${lesson.price.toFixed(2)}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {lesson.meetingLink && (
          <a
            href={lesson.meetingLink}
            target="_blank"
            rel="noreferrer"
            className="h-10 px-4 rounded-[10px] bg-[#2445C8] text-white text-[15px] font-semibold inline-flex items-center"
          >
            Start lesson
          </a>
        )}
        <button onClick={onMessage} className="h-10 px-4 rounded-[10px] border border-[#DCE3EE] text-[15px] text-[#172033] cursor-pointer">
          Message
        </button>
        {confirming ? (
          <>
            <button onClick={cancel} className="h-10 px-4 rounded-[10px] bg-[#B42318] text-white text-[15px] font-semibold cursor-pointer">
              Yes, cancel
            </button>
            <button onClick={() => setConfirming(false)} className="h-10 px-3 text-[15px] text-[#545B70] cursor-pointer">
              Keep it
            </button>
          </>
        ) : (
          <button onClick={() => setConfirming(true)} className="h-10 px-4 rounded-[10px] border border-[#DCE3EE] text-[15px] text-[#172033] cursor-pointer">
            Cancel
          </button>
        )}
      </div>
    </li>
  );
};

const Earnings: React.FC<{ total: number; available: number; payoutMethod?: string | null; onDone: () => void }> = ({
  total,
  available,
  payoutMethod,
  onDone,
}) => {
  const { showToast } = useAuth();
  const [busy, setBusy] = useState(false);
  const request = async () => {
    setBusy(true);
    try {
      const res = await apiFetch('/api/tutor/payouts', { method: 'POST', body: JSON.stringify({ amount: available }) });
      const body = await res.json();
      if (!res.ok || !body.success) throw new Error(body.error || 'Payout request failed.');
      showToast(`Payout of $${available.toFixed(2)} requested.`);
      onDone();
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col sm:flex-row sm:items-end gap-6 sm:gap-12">
      <div>
        <p className="text-[15px] text-[#545B70]">Earned so far</p>
        <p className="text-[28px] font-bold text-[#172033] tabular-nums">${total.toFixed(2)}</p>
      </div>
      <div>
        <p className="text-[15px] text-[#545B70]">Ready to pay out</p>
        <p className="text-[28px] font-bold text-[#172033] tabular-nums">${available.toFixed(2)}</p>
      </div>
      {available > 0 &&
        (payoutMethod ? (
          <button onClick={request} disabled={busy} className="h-11 px-5 rounded-[10px] bg-[#2445C8] text-white font-semibold disabled:opacity-60 cursor-pointer">
            {busy ? 'Requesting…' : `Request payout to ${payoutMethod}`}
          </button>
        ) : (
          <p className="text-[15px] text-[#545B70] max-w-[36ch]">Add your ABA, Wing or Bakong account below to request a payout.</p>
        ))}
    </div>
  );
};

const SettingsForm: React.FC<{ profile: TutorDashboardData['profile']; onSaved: () => void }> = ({ profile, onSaved }) => {
  const { showToast } = useAuth();
  const [link, setLink] = useState(profile?.meeting_url ?? '');
  const [method, setMethod] = useState<string>(profile?.payout_method ?? '');
  const [account, setAccount] = useState(profile?.payout_account ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await saveTutorSettings({ meeting_url: link.trim(), payout_method: method, payout_account: account.trim() });
      showToast('Saved.');
      onSaved();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const field = 'w-full h-12 px-3.5 border border-[#C7D0E0] rounded-[10px] text-[16px] text-[#172033] focus:outline-hidden focus:border-[#2445C8] focus:ring-2 focus:ring-[#2445C8]/25';
  return (
    <form onSubmit={save} className="space-y-5 max-w-[560px]">
      <label className="block">
        <span className="block text-[15px] font-semibold text-[#172033]">Your Zoom or Google Meet link</span>
        <span className="block text-[14px] text-[#545B70] mb-1.5">Use one link you keep for all lessons.</span>
        <input
          type="url"
          inputMode="url"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="https://meet.google.com/abc-defg-hij"
          className={field}
        />
      </label>

      <fieldset>
        <legend className="text-[15px] font-semibold text-[#172033]">Get paid to</legend>
        <div className="grid grid-cols-3 gap-2 mt-1.5">
          {['ABA', 'Wing', 'Bakong'].map((m) => (
            <label
              key={m}
              className={`h-12 rounded-[10px] border flex items-center justify-center gap-2 text-[15px] cursor-pointer ${
                method === m ? 'border-[#2445C8] bg-[#2445C8]/6 font-semibold text-[#172033]' : 'border-[#DCE3EE] text-[#172033]'
              }`}
            >
              <input type="radio" name="payout" value={m} checked={method === m} onChange={() => setMethod(m)} className="accent-[#2445C8]" />
              {m}
            </label>
          ))}
        </div>
      </fieldset>

      {method && (
        <label className="block">
          <span className="block text-[15px] font-semibold text-[#172033] mb-1.5">
            {method === 'Wing' ? 'Wing phone number' : method === 'Bakong' ? 'Bakong account ID or phone' : 'ABA account number'}
          </span>
          <input value={account} onChange={(e) => setAccount(e.target.value)} className={field} autoComplete="off" />
        </label>
      )}

      {error && (
        <p role="alert" className="rounded-[10px] bg-[#FDECEA] px-4 py-3 text-[15px] text-[#8A1C12]">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className="h-11 px-5 rounded-[10px] bg-[#2445C8] text-white font-semibold disabled:opacity-60 cursor-pointer">
        {busy ? 'Saving…' : 'Save'}
      </button>
    </form>
  );
};

const HoursEditor: React.FC<{
  initial: string[];
  raw: TutorDashboardData['availability'];
  onSaved: () => void;
  onToast: (m: string) => void;
}> = ({ initial, raw, onSaved, onToast }) => {
  const [blocks, setBlocks] = useState<string[]>(initial);
  const [busy, setBusy] = useState(false);
  const custom = raw.length > 0 && initial.length === 0;
  const changed = blocks.slice().sort().join() !== initial.slice().sort().join();

  const save = async () => {
    setBusy(true);
    try {
      const slots = HOUR_BLOCKS.filter((b) => blocks.includes(b.id)).flatMap((b) =>
        b.days.map((weekday) => ({ weekday, start_time: b.start, end_time: b.end }))
      );
      await saveAvailability(slots);
      onToast('Opening hours saved.');
      onSaved();
    } catch (e) {
      onToast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {custom && (
        <p className="mb-3 text-[15px] text-[#545B70]">
          Current hours:{' '}
          {raw.map((a) => `${DAY_NAMES[a.weekday]} ${a.start_time} to ${a.end_time}`).join('; ')}. Choosing below replaces them.
        </p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {HOUR_BLOCKS.map((b) => {
          const on = blocks.includes(b.id);
          return (
            <button
              key={b.id}
              type="button"
              role="checkbox"
              aria-checked={on}
              onClick={() => setBlocks((prev) => (on ? prev.filter((x) => x !== b.id) : [...prev, b.id]))}
              className={`min-h-[48px] px-4 py-2.5 rounded-[10px] border text-left text-[15px] cursor-pointer ${
                on ? 'border-[#2445C8] bg-[#2445C8]/5 font-semibold text-[#172033]' : 'border-[#C7D0E0] text-[#172033] hover:border-[#9AABD6]'
              }`}
            >
              {b.label}
            </button>
          );
        })}
      </div>
      <button
        onClick={save}
        disabled={busy || !changed}
        className="mt-4 h-11 px-5 rounded-[10px] bg-[#2445C8] text-white font-semibold disabled:opacity-40 cursor-pointer"
      >
        {busy ? 'Saving…' : 'Save opening hours'}
      </button>
    </div>
  );
};
