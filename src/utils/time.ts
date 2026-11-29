/**
 * Tutors set their hours in Phnom Penh time. Learners see every time in their own time zone,
 * worked out from their browser, with Phnom Penh time alongside when the two differ.
 */

const PP = 'Asia/Phnom_Penh';
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** The viewer's time zone, e.g. "Europe/London". */
export function viewerTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || PP;
  } catch {
    return PP;
  }
}

/** True when the viewer's clock currently reads the same as Phnom Penh's (Cambodia, Thailand, Vietnam...). */
export function viewerIsOnPhnomPenhTime(at: Date = new Date()): boolean {
  return hourMinute(at, viewerTimeZone()) === hourMinute(at, PP) && weekdayIn(at, viewerTimeZone()) === weekdayIn(at, PP);
}

/** "London", "New York", "Phnom Penh" */
export function viewerPlaceName(): string {
  const tz = viewerTimeZone();
  if (viewerIsOnPhnomPenhTime()) return 'Phnom Penh';
  return tz.split('/').pop()!.replace(/_/g, ' ');
}

/** Short sentence for headings: "Times are in your time (London)" or "Phnom Penh time". */
export function timeZoneNote(): string {
  return viewerIsOnPhnomPenhTime() ? 'Phnom Penh time' : `Your time (${viewerPlaceName()})`;
}

function hourMinute(d: Date, timeZone: string) {
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone });
}

function weekdayIn(d: Date, timeZone: string) {
  return d.toLocaleDateString('en-US', { weekday: 'short', timeZone });
}

/** "08:00 AM" -> [8, 0]; "02:30 PM" -> [14, 30] */
function parseSlot(label: string): [number, number] {
  const m = label.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return [10, 0];
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === 'PM') h += 12;
  return [h, Number(m[2])];
}

/** Today's date in Phnom Penh as y/m/d plus weekday index. */
function phnomPenhToday(now: Date) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: PP, year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short' })
    .formatToParts(now)
    .reduce<Record<string, string>>((acc, p) => ((acc[p.type] = p.value), acc), {});
  return { y: Number(parts.year), m: Number(parts.month), d: Number(parts.day), wd: WEEK.indexOf(parts.weekday) };
}

/**
 * The next real moment a tutor's weekly slot happens, e.g. ("Mon", "09:00 AM") -> next Monday 9am Phnom Penh,
 * at least one hour from now (the booking rule).
 */
export function slotInstant(ppDay: string, slotLabel: string, now: Date = new Date()): Date {
  const target = WEEK.indexOf(ppDay.slice(0, 3));
  const [h, min] = parseSlot(slotLabel);
  const today = phnomPenhToday(now);
  let add = target < 0 ? 0 : (target - today.wd + 7) % 7;
  // Phnom Penh is UTC+7 all year (no daylight saving).
  const at = (days: number) => new Date(Date.UTC(today.y, today.m - 1, today.d + days, h - 7, min));
  if (at(add).getTime() < now.getTime() + 60 * 60 * 1000) add += 7;
  return at(add);
}

/** "9am", "2:30pm" in the viewer's time zone. */
export function timeLabel(d: Date, timeZone = viewerTimeZone()): string {
  return d
    .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone })
    .replace(':00', '')
    .replace(' ', '')
    .toLowerCase();
}

/** "Mon" in the viewer's time zone. */
export function weekdayLabel(d: Date, timeZone = viewerTimeZone()): string {
  return weekdayIn(d, timeZone);
}

/** "Monday" in the viewer's time zone. */
export function weekdayLong(d: Date, timeZone = viewerTimeZone()): string {
  return d.toLocaleDateString('en-US', { weekday: 'long', timeZone });
}

/** "Dec 7" in the viewer's time zone. */
export function dateLabel(d: Date, timeZone = viewerTimeZone()): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone });
}

/** "Mon, Dec 7" in the viewer's time zone. */
export function dayDateLabel(d: Date, timeZone = viewerTimeZone()): string {
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone });
}

/** A key that groups moments by the viewer's calendar day. */
export function dayKey(d: Date, timeZone = viewerTimeZone()): string {
  return d.toLocaleDateString('en-CA', { timeZone });
}

/** "9am Phnom Penh" when the viewer is elsewhere; empty when they are on Phnom Penh time. */
export function phnomPenhHint(d: Date): string {
  return viewerIsOnPhnomPenhTime(d) ? '' : `${timeLabel(d, PP)} in Phnom Penh`;
}

export type SlotMoment = { ppDay: string; ppSlot: string; at: Date };

/** All of a tutor's weekly slots as real upcoming moments, soonest first, skipping times already booked. */
export function upcomingMoments(
  availability: { day: string; slots: string[] }[],
  now: Date = new Date(),
  booked: string[] = []
): SlotMoment[] {
  const taken = new Set(booked.map((b) => new Date(b).getTime()));
  return availability
    .flatMap((a) => a.slots.map((s) => ({ ppDay: a.day, ppSlot: s, at: slotInstant(a.day, s, now) })))
    .filter((m) => !taken.has(m.at.getTime()))
    .sort((a, b) => a.at.getTime() - b.at.getTime());
}

/** Moments grouped by the viewer's own calendar day. */
export function groupByViewerDay(moments: SlotMoment[]): { key: string; first: Date; items: SlotMoment[] }[] {
  const groups = new Map<string, { key: string; first: Date; items: SlotMoment[] }>();
  for (const m of moments) {
    const k = dayKey(m.at);
    if (!groups.has(k)) groups.set(k, { key: k, first: m.at, items: [] });
    groups.get(k)!.items.push(m);
  }
  return [...groups.values()];
}
