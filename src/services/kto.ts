/**
 * The website's connection to the KTO backend (/api).
 * Converts API data into the shapes the existing pages already use (Tutor, Booking),
 * so components don't need to know about the database.
 */
import { dayDateLabel, timeLabel, phnomPenhHint } from '../utils/time';
import { apiFetch } from './api';
import type { Tutor, Booking } from '../data/tutorsData';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FOCUS = ['Conversational', 'Business Khmer', 'Script & Reading', 'Travel Khmer'] as const;

/** Throws the server's own message when a call fails, so the page can show it. */
async function json<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body?.success === false) {
    throw new Error(body?.error || `Request failed (${res.status}). Please try again.`);
  }
  return body as T;
}

/** "14:00" -> "02:00 PM" (the format the booking pages use). */
export function to12h(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
}

/** "02:00 PM" -> [14, 0] */
function from12h(label: string): [number, number] {
  const m = label.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!m) return [0, 0];
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === 'PM') h += 12;
  return [h, Number(m[2])];
}

/**
 * A Phnom Penh wall-clock time (UTC+7, no daylight saving) on a calendar date, as a UTC ISO string.
 * `date` supplies only year/month/day.
 */
export function phnomPenhToIso(date: Date, slotLabel: string): string {
  const [h, m] = from12h(slotLabel);
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), h - 7, m)).toISOString();
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}

function shortUni(u: string) {
  const m = u.match(/\(([^)]+)\)/);
  return m ? m[1] : u;
}

interface ApiTutor {
  id: number;
  name: string;
  university: string;
  major: string;
  year: string;
  bio: string;
  video_url: string | null;
  focus: string[];
  trial_price: number;
  hourly_price: number;
  rating: number | null;
  reviews_count: number;
  lessons_taught: number;
  availability: { weekday: number; start_time: string; end_time: string }[];
  reviews: { id: number; rating: number; comment: string; created_at: string; student_name: string }[];
  booked?: string[];
}

/** Hourly start times inside each opening-hours range, grouped by weekday in Mon..Sun order. */
function toAvailability(ranges: ApiTutor['availability']): Tutor['availability'] {
  const byDay = new Map<number, string[]>();
  for (const r of ranges) {
    const [sh, sm] = r.start_time.split(':').map(Number);
    const [eh, em] = r.end_time.split(':').map(Number);
    for (let t = sh * 60 + sm; t + 30 <= eh * 60 + em; t += 60) {
      const label = to12h(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
      byDay.set(r.weekday, [...(byDay.get(r.weekday) ?? []), label]);
    }
  }
  return [1, 2, 3, 4, 5, 6, 0]
    .filter((d) => byDay.has(d))
    .map((d) => ({ day: WEEKDAYS[d], slots: Array.from(new Set(byDay.get(d))) }));
}

function toTutor(t: ApiTutor): Tutor {
  const firstSentence = t.bio.split(/(?<=[.!?])\s/)[0] ?? '';
  return {
    id: String(t.id),
    name: t.name,
    avatarBg: 'bg-[#EEF2F7]',
    initials: initials(t.name),
    university: t.university,
    year: t.year,
    rating: t.rating ?? 0,
    reviewsCount: t.reviews_count,
    activeStudents: 0,
    lessonsTaught: t.lessons_taught,
    hourlyRate: t.hourly_price,
    trialPrice: t.trial_price,
    languages: [
      { language: 'Khmer', level: 'Native' },
      { language: 'English', level: 'Conversational' },
    ],
    focusAreas: t.focus.filter((f): f is (typeof FOCUS)[number] => (FOCUS as readonly string[]).includes(f)),
    headline: firstSentence.length > 8 && firstSentence.length < 120 ? firstSentence : `${t.major} student at ${shortUni(t.university)}`,
    bio: t.bio,
    teachingExperience: '',
    responseRate: '',
    superTutor: false,
    videoUrl: t.video_url ?? undefined,
    availability: toAvailability(t.availability),
    booked: t.booked ?? [],
    reviews: t.reviews.map((r) => ({
      id: String(r.id),
      studentName: r.student_name.split(' ')[0],
      studentCountry: '',
      rating: r.rating,
      date: new Date(r.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      comment: r.comment,
    })),
  } as Tutor;
}

export async function fetchTutors(): Promise<Tutor[]> {
  const body = await json<{ tutors: ApiTutor[] }>(await fetch('/api/tutors'));
  return body.tutors.map(toTutor);
}

// ---------- bookings ----------

interface ApiBooking {
  id: number;
  tutor_id: number;
  tutor_name: string;
  student_name: string;
  student_id: number;
  lesson_type: 'trial' | 'standard';
  starts_at: string;
  duration_minutes: number;
  price: number;
  status: 'confirmed' | 'completed' | 'cancelled' | 'no_show';
  meeting_url: string | null;
  reviewed: boolean;
}

export type LessonStatus = 'Upcoming' | 'Completed' | 'Cancelled' | 'Missed';

export interface Lesson extends Omit<Booking, 'status'> {
  apiId: number;
  /** "9am in Phnom Penh" when the viewer is in another time zone, otherwise empty. */
  phnomPenhNote: string;
  startsAt: string;
  status: LessonStatus;
  reviewed: boolean;
  studentName: string;
}

function toLesson(b: ApiBooking): Lesson {
  const start = new Date(b.starts_at);
  const status: LessonStatus =
    b.status === 'completed' ? 'Completed' : b.status === 'cancelled' ? 'Cancelled' : b.status === 'no_show' ? 'Missed' : 'Upcoming';
  return {
    id: String(b.id),
    apiId: b.id,
    tutorId: String(b.tutor_id),
    tutorName: b.tutor_name,
    studentName: b.student_name,
    tutorUniversity: '',
    lessonType: b.lesson_type === 'trial' ? 'Trial Lesson (30 min)' : 'Full Lesson (60 min)',
    // Shown in the viewer's own time zone; Phnom Penh time is added when it differs.
    date: dayDateLabel(start),
    timeSlot: timeLabel(start),
    phnomPenhNote: phnomPenhHint(start),
    price: b.price,
    paymentMethod: 'ABA Pay',
    meetingLink: b.meeting_url ?? '',
    startsAt: b.starts_at,
    status,
    reviewed: b.reviewed,
  };
}

export type PaymentChoice = 'credit' | 'card' | 'paypal';

export async function createBooking(input: {
  tutorId: string;
  startsAt: string;
  lessonType: 'trial' | 'standard';
  paymentMethod?: PaymentChoice;
}) {
  const body = await json<{ booking: ApiBooking; wallet_balance: number }>(
    await apiFetch('/api/student/bookings', {
      method: 'POST',
      body: JSON.stringify({
        tutor_id: Number(input.tutorId),
        starts_at: input.startsAt,
        lesson_type: input.lessonType,
        payment_method: input.paymentMethod ?? 'credit',
      }),
    })
  );
  return { lesson: toLesson(body.booking), walletBalance: body.wallet_balance };
}

export async function fetchStudentLessons() {
  const body = await json<{ bookings: ApiBooking[]; wallet_balance: number }>(await apiFetch('/api/student/dashboard'));
  return { lessons: body.bookings.map(toLesson), walletBalance: body.wallet_balance };
}

export async function cancelLesson(id: number, reason?: string) {
  await json(await apiFetch(`/api/bookings/${id}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) }));
}

export async function reviewLesson(id: number, rating: number, comment: string) {
  await json(await apiFetch(`/api/student/bookings/${id}/review`, { method: 'POST', body: JSON.stringify({ rating, comment }) }));
}

export async function topUpPilotCredit(amount: number): Promise<number> {
  const body = await json<{ wallet_balance: number }>(
    await apiFetch('/api/student/wallet/topup', { method: 'POST', body: JSON.stringify({ amount }) })
  );
  return body.wallet_balance;
}

// ---------- tutor ----------

export interface TutorDashboardData {
  lessons: Lesson[];
  availability: { weekday: number; start_time: string; end_time: string }[];
  earnings: { total: number; available: number };
  profile: {
    approval_status: string;
    rejection_reason: string | null;
    meeting_url?: string | null;
    payout_method?: 'ABA' | 'Wing' | 'Bakong' | null;
    payout_account?: string;
  } | null;
}

export async function saveTutorSettings(input: { meeting_url: string; payout_method: string; payout_account: string }) {
  await json(await apiFetch('/api/tutor/settings', { method: 'PUT', body: JSON.stringify(input) }));
}

export async function fetchTutorDashboard(): Promise<TutorDashboardData> {
  const body = await json<any>(await apiFetch('/api/tutor/dashboard'));
  return { ...body, lessons: (body.bookings as ApiBooking[]).map(toLesson) };
}

export async function saveAvailability(slots: { weekday: number; start_time: string; end_time: string }[]) {
  await json(await apiFetch('/api/tutor/availability', { method: 'PUT', body: JSON.stringify({ slots }) }));
}

export async function markLesson(id: number, status: 'completed' | 'no_show') {
  await json(await apiFetch(`/api/tutor/bookings/${id}/complete`, { method: 'POST', body: JSON.stringify({ status }) }));
}

// ---------- messages ----------

export interface Thread {
  user_id: number;
  name: string;
  last_message: string;
  created_at: string;
  unread: number;
}
export interface ChatMessage {
  id: number;
  sender_id: number;
  recipient_id: number;
  body: string;
  created_at: string;
}

export async function fetchThreads(): Promise<Thread[]> {
  return (await json<{ threads: Thread[] }>(await apiFetch('/api/messages'))).threads;
}
export async function fetchConversation(userId: number): Promise<ChatMessage[]> {
  return (await json<{ messages: ChatMessage[] }>(await apiFetch(`/api/messages/with/${userId}`))).messages;
}
export async function sendMessage(recipientId: number, body: string): Promise<ChatMessage> {
  return (
    await json<{ message: ChatMessage }>(
      await apiFetch('/api/messages', { method: 'POST', body: JSON.stringify({ recipient_id: recipientId, body }) })
    )
  ).message;
}
