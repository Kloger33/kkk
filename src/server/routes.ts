/**
 * KhmerTutors Online API.
 *
 *   Public     /health, /tutors, /tutors/:id
 *   Account    /auth/register, /auth/login, /auth/me, /auth/forgot-password
 *   Student    /student/...   (role STUDENT)
 *   Tutor      /tutor/...     (role TUTOR; "teacher" in plain words)
 *   Messages   /messages/...  (any logged-in user, only with people they have a lesson with)
 *   Admin      /admin/...     (role ADMIN)
 *
 * Money is stored in cents and returned in dollars. Times are stored in UTC; tutor
 * availability is in Phnom Penh time (UTC+7).
 */
import { Router, Request, Response, NextFunction } from 'express';
import { query, queryOne, databaseName } from './db/client.js';
import { isPrototype, DEMO_LOGINS, SAMPLE_EMAILS, resetSampleData } from './db/setup.js';
import {
  authMiddleware,
  requireRoles,
  rateLimit,
  clientIp,
  hashPassword,
  comparePassword,
  generateToken,
  AuthRequest,
  UserRole,
  ALL_ROLES,
} from './auth.js';

export const apiRouter = Router();

// ---------- helpers ----------

type Handler = (req: AuthRequest, res: Response) => Promise<void> | void;
/** Wraps async handlers so thrown errors reach the error handler. */
const ah = (fn: Handler) => (req: Request, res: Response, next: NextFunction) =>
  Promise.resolve(fn(req as AuthRequest, res)).catch(next);

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
const fail = (status: number, message: string): never => {
  throw new HttpError(status, message);
};

const dollars = (cents: number | null | undefined) => (cents == null ? null : Math.round(Number(cents)) / 100);
/** Accept only http(s) links for lesson calls (Zoom, Google Meet, etc.). Empty means "no link". */
function meetingUrl(v: unknown): string | null {
  if (typeof v !== 'string' || !v.trim()) return null;
  let u: URL | null = null;
  try {
    u = new URL(v.trim().slice(0, 500));
  } catch {
    u = null;
  }
  if (!u || (u.protocol !== 'https:' && u.protocol !== 'http:')) {
    fail(400, 'Lesson link must be a full web address, like https://meet.google.com/abc-defg-hij');
  }
  return u!.toString();
}

const toCents = (value: unknown, field: string, min = 0, max = 200): number => {
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) fail(400, `${field} must be a number between ${min} and ${max}.`);
  return Math.round(n * 100);
};
const requireText = (value: unknown, field: string, max = 500): string => {
  if (typeof value !== 'string' || !value.trim()) fail(400, `${field} is required.`);
  const s = (value as string).trim();
  if (s.length > max) fail(400, `${field} is too long (max ${max} characters).`);
  return s;
};
const idParam = (value: string): number => {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) fail(400, 'Invalid id.');
  return n;
};

async function audit(actorId: number | null, action: string, targetType: string, targetId: string | number, details: object = {}) {
  await query(
    `INSERT INTO audit_logs (actor_id, action, target_type, target_id, details) VALUES ($1, $2, $3, $4, $5::jsonb)`,
    [actorId, action, targetType, String(targetId), JSON.stringify(details)]
  );
}

async function walletBalanceCents(userId: number): Promise<number> {
  const row = await queryOne<{ c: string | number }>(
    `SELECT COALESCE(SUM(amount_cents), 0) AS c FROM payments WHERE user_id = $1 AND status = 'completed'`,
    [userId]
  );
  return Number(row?.c ?? 0);
}

/** The user object the website expects (roles, plus a profile for each role they hold). */
async function buildUserProfile(userId: number) {
  const u = await queryOne<any>(
    `SELECT u.id, u.name, u.email, u.phone, u.status, u.avatar_url, u.language,
            COALESCE(array_agg(r.role ORDER BY r.role) FILTER (WHERE r.role IS NOT NULL), '{}') AS roles
       FROM users u LEFT JOIN user_roles r ON r.user_id = u.id WHERE u.id = $1 GROUP BY u.id`,
    [userId]
  );
  if (!u) return null;
  const roles: UserRole[] = u.roles;
  // Students see their own lessons first; tutors their dashboard; admins the admin view.
  const ordered = (['STUDENT', 'TUTOR', 'ADMIN'] as UserRole[]).filter((r) => roles.includes(r));
  const profile: any = {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone ?? undefined,
    roles: ordered,
    status: u.status,
    email_verified: true,
    avatar: u.avatar_url ?? undefined,
    language: u.language,
  };
  if (roles.includes('TUTOR')) {
    const t = await queryOne<any>(
      `SELECT tp.*, ts.rating, ts.reviews_count, ts.lessons_completed
         FROM tutor_profiles tp LEFT JOIN tutor_stats ts ON ts.tutor_id = tp.user_id WHERE tp.user_id = $1`,
      [userId]
    );
    if (t) profile.tutorProfile = tutorDto(t);
  }
  if (roles.includes('STUDENT')) {
    const s = await queryOne<any>(`SELECT * FROM student_profiles WHERE user_id = $1`, [userId]);
    const hours = await queryOne<{ m: string | number }>(
      `SELECT COALESCE(SUM(duration_minutes), 0) AS m FROM bookings WHERE student_id = $1 AND status = 'completed'`,
      [userId]
    );
    profile.studentProfile = {
      goal: s?.goal ?? '',
      level: s?.level ?? 'beginner',
      wallet_balance: dollars(await walletBalanceCents(userId)),
      total_hours_learned: Math.round((Number(hours?.m ?? 0) / 60) * 10) / 10,
      streak_days: 0, // not tracked yet
    };
  }
  return profile;
}

function tutorDto(t: any) {
  return {
    university: t.university,
    major: t.major,
    year: t.year_of_study,
    bio: t.bio,
    video_url: t.video_url ?? null,
    focus_tags: JSON.stringify(t.focus_tags ?? []),
    focus: t.focus_tags ?? [],
    trial_price: dollars(t.trial_price_cents),
    hourly_price: dollars(t.hourly_price_cents),
    approval_status: t.approval_status,
    rejection_reason: t.rejection_reason ?? null,
    rating: t.rating == null ? null : Number(t.rating),
    reviews_count: Number(t.reviews_count ?? 0),
    lessons_taught: Number(t.lessons_completed ?? 0),
    is_super_tutor: 0, // no rule defined yet; kept for the website's existing type
    payout_method: t.payout_method ?? null,
    payout_account: t.payout_account ?? '',
    teaching_experience: t.teaching_experience ?? '',
    meeting_url: t.meeting_url ?? null,
  };
}

/** What anyone may see about a tutor: no payout account, no lesson link. */
function publicTutorDto(t: any) {
  const { payout_method, payout_account, meeting_url, rejection_reason, ...rest } = tutorDto(t);
  void payout_method; void payout_account; void meeting_url; void rejection_reason;
  return rest;
}

function bookingDto(b: any) {
  return {
    id: b.id,
    student_id: b.student_id,
    student_name: b.student_name,
    tutor_id: b.tutor_id,
    tutor_name: b.tutor_name,
    lesson_type: b.lesson_type,
    starts_at: b.starts_at,
    duration_minutes: b.duration_minutes,
    price: dollars(b.price_cents),
    status: b.status,
    meeting_url: b.meeting_url ?? null,
    reviewed: b.review_id != null,
    created_at: b.created_at,
  };
}

const BOOKING_SELECT = `
  SELECT b.*, su.name AS student_name, tu.name AS tutor_name, r.id AS review_id
    FROM bookings b
    JOIN users su ON su.id = b.student_id
    JOIN users tu ON tu.id = b.tutor_id
    LEFT JOIN reviews r ON r.booking_id = b.id`;

// ---------- public ----------

apiRouter.get(
  '/health',
  ah(async (_req, res) => {
    const c = await queryOne<{ n: string | number }>(`SELECT COUNT(*) AS n FROM users`);
    res.json({ status: 'online', database: databaseName(), prototype: isPrototype(), userCount: Number(c?.n ?? 0), timestamp: new Date().toISOString() });
  })
);

/** Approved tutors with ratings computed from real reviews. Optional ?focus=Business&max_price=10 */
apiRouter.get(
  '/tutors',
  ah(async (req, res) => {
    const params: unknown[] = [];
    let where = `tp.approval_status = 'approved' AND u.status = 'active'`;
    if (typeof req.query.focus === 'string' && req.query.focus) {
      params.push(req.query.focus);
      where += ` AND $${params.length} = ANY(tp.focus_tags)`;
    }
    if (req.query.max_price) {
      params.push(toCents(req.query.max_price, 'max_price'));
      where += ` AND tp.hourly_price_cents <= $${params.length}`;
    }
    const rows = await query<any>(
      `SELECT u.id, u.name, u.avatar_url, tp.*, ts.rating, ts.reviews_count, ts.lessons_completed
         FROM tutor_profiles tp JOIN users u ON u.id = tp.user_id
         LEFT JOIN tutor_stats ts ON ts.tutor_id = tp.user_id
        WHERE ${where}
        ORDER BY ts.lessons_completed DESC NULLS LAST, u.name`,
      params
    );
    // Opening hours and recent reviews for all listed tutors, in two queries.
    const ids = rows.map((r) => r.id);
    const slots = ids.length
      ? await query<any>(
          `SELECT tutor_id, weekday, to_char(start_time, 'HH24:MI') AS start_time, to_char(end_time, 'HH24:MI') AS end_time
             FROM availability_slots WHERE tutor_id = ANY($1::int[]) ORDER BY weekday, start_time`,
          [ids]
        )
      : [];
    const reviews = ids.length
      ? await query<any>(
          `SELECT * FROM (
             SELECT b.tutor_id, r.id, r.rating, r.comment, r.created_at, su.name AS student_name,
                    ROW_NUMBER() OVER (PARTITION BY b.tutor_id ORDER BY r.created_at DESC) AS n
               FROM reviews r JOIN bookings b ON b.id = r.booking_id JOIN users su ON su.id = b.student_id
              WHERE b.tutor_id = ANY($1::int[]) AND NOT r.hidden) x WHERE n <= 5`,
          [ids]
        )
      : [];
    // Times already taken in the next four weeks, so learners are not offered them.
    const taken = ids.length
      ? await query<any>(
          `SELECT tutor_id, starts_at FROM bookings
            WHERE tutor_id = ANY($1::int[]) AND status IN ('confirmed', 'completed')
              AND starts_at > now() AND starts_at < now() + interval '28 days'`,
          [ids]
        )
      : [];
    res.json({
      success: true,
      tutors: rows.map((r) => ({
        id: r.id,
        name: r.name,
        avatar: r.avatar_url,
        ...publicTutorDto(r),
        booked: taken.filter((b) => b.tutor_id === r.id).map((b) => new Date(b.starts_at).toISOString()),
        availability: slots.filter((s) => s.tutor_id === r.id).map(({ weekday, start_time, end_time }) => ({ weekday, start_time, end_time })),
        reviews: reviews.filter((v) => v.tutor_id === r.id).map(({ id, rating, comment, created_at, student_name }) => ({ id, rating, comment, created_at, student_name })),
      })),
    });
  })
);

apiRouter.get(
  '/tutors/:id',
  ah(async (req, res) => {
    const id = idParam(req.params.id);
    const t = await queryOne<any>(
      `SELECT u.id, u.name, u.avatar_url, tp.*, ts.rating, ts.reviews_count, ts.lessons_completed
         FROM tutor_profiles tp JOIN users u ON u.id = tp.user_id
         LEFT JOIN tutor_stats ts ON ts.tutor_id = tp.user_id
        WHERE tp.user_id = $1 AND tp.approval_status = 'approved' AND u.status = 'active'`,
      [id]
    );
    if (!t) fail(404, 'Tutor not found.');
    const availability = await query<any>(
      `SELECT weekday, to_char(start_time, 'HH24:MI') AS start_time, to_char(end_time, 'HH24:MI') AS end_time
         FROM availability_slots WHERE tutor_id = $1 ORDER BY weekday, start_time`,
      [id]
    );
    const reviews = await query<any>(
      `SELECT r.rating, r.comment, r.created_at, su.name AS student_name
         FROM reviews r JOIN bookings b ON b.id = r.booking_id JOIN users su ON su.id = b.student_id
        WHERE b.tutor_id = $1 AND NOT r.hidden ORDER BY r.created_at DESC LIMIT 20`,
      [id]
    );
    res.json({ success: true, tutor: { id: t.id, name: t.name, avatar: t.avatar_url, ...publicTutorDto(t) }, availability, reviews });
  })
);

// ---------- account ----------

// Log-in tries are counted per account and address, so a class sharing one Wi-Fi is not locked out together.
// The prototype's sample accounts have public passwords, so they are not limited at all.
const loginLimiter = rateLimit(10, 15 * 60 * 1000, (req) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  if (isPrototype() && SAMPLE_EMAILS.includes(email)) return null;
  return `${clientIp(req)}|${email}`;
});
// New accounts per address: enough for a classroom signing up together.
const registerLimiter = rateLimit(isPrototype() ? 60 : 20, 15 * 60 * 1000);

apiRouter.post(
  '/auth/register',
  registerLimiter,
  ah(async (req, res) => {
    const name = requireText(req.body.name, 'Name', 100);
    const email = requireText(req.body.email, 'Email', 200).toLowerCase();
    const password = String(req.body.password ?? '');
    const role: UserRole = req.body.role === 'TUTOR' ? 'TUTOR' : 'STUDENT'; // ADMIN is never self-assigned
    const inviteCode = typeof req.body.invite_code === 'string' ? req.body.invite_code.trim().toUpperCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Please enter a valid email address.');
    if (password.length < 8) fail(400, 'Password must be at least 8 characters.');

    if (await queryOne(`SELECT 1 FROM users WHERE email = $1`, [email])) {
      fail(409, 'An account with this email already exists. Try logging in.');
    }

    // Invite-only pilot: a valid code for this role is required unless REQUIRE_INVITE=false.
    let usedCode: string | null = null;
    if (process.env.REQUIRE_INVITE !== 'false' && !isPrototype()) {
      if (!inviteCode) fail(400, 'An invite code is required during the pilot.');
      const claimed = await queryOne<{ code: string }>(
        `UPDATE invite_codes SET uses = uses + 1
          WHERE code = $1 AND role IN ($2, 'ANY')
            AND (max_uses IS NULL OR uses < max_uses)
            AND (expires_at IS NULL OR expires_at > now())
          RETURNING code`,
        [inviteCode, role]
      );
      if (!claimed) {
        const exists = await queryOne<{ role: string }>(`SELECT role FROM invite_codes WHERE code = $1`, [inviteCode]);
        if (exists && exists.role !== 'ANY' && exists.role !== role) {
          fail(400, `This invite code is for ${exists.role === 'TUTOR' ? 'tutors' : 'students'}.`);
        }
        fail(400, exists ? 'This invite code has been used up or has expired.' : 'This invite code is not valid.');
      }
      usedCode = claimed!.code;
    }

    const user = await queryOne<{ id: number }>(
      `INSERT INTO users (email, password_hash, name, phone, invite_code) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [email, await hashPassword(password), name, req.body.phone ? String(req.body.phone).slice(0, 40) : null, usedCode]
    );
    const id = user!.id;
    await query(`INSERT INTO user_roles (user_id, role) VALUES ($1, $2)`, [id, role]);
    if (role === 'STUDENT') {
      await query(`INSERT INTO student_profiles (user_id) VALUES ($1)`, [id]);
      // Pilot: every new learner gets $24 of simulated credit to book with.
      await query(
        `INSERT INTO payments (user_id, kind, amount_cents, method, reference) VALUES ($1, 'pilot_credit', 2400, 'pilot_credit', 'Pilot welcome credit')`,
        [id]
      );
    } else {
      await query(`INSERT INTO tutor_profiles (user_id) VALUES ($1)`, [id]);
    }
    res.status(201).json({ success: true, token: generateToken({ id }), user: await buildUserProfile(id) });
  })
);

apiRouter.post(
  '/auth/login',
  loginLimiter,
  ah(async (req, res) => {
    const email = String(req.body.email ?? '').trim().toLowerCase();
    const password = String(req.body.password ?? '');
    const u = await queryOne<{ id: number; password_hash: string; status: string }>(
      `SELECT id, password_hash, status FROM users WHERE email = $1`,
      [email]
    );
    // Same message whether the email or the password is wrong, so emails can't be discovered.
    if (!u || !(await comparePassword(password, u.password_hash))) fail(401, 'Email or password is incorrect.');
    if (u!.status !== 'active') fail(403, `This account is ${u!.status}. Contact support@khmertutors.com.`);
    res.json({ success: true, token: generateToken({ id: u!.id }), user: await buildUserProfile(u!.id) });
  })
);

apiRouter.get(
  '/auth/me',
  authMiddleware,
  ah(async (req, res) => {
    res.json({ success: true, user: await buildUserProfile(req.user!.id) });
  })
);

apiRouter.post('/auth/forgot-password', (_req, res) => {
  res.status(501).json({
    success: false,
    error: 'Password reset by email is not available yet. Please email support@khmertutors.com.',
  });
});

// ---------- student ----------

const student = [authMiddleware, requireRoles(['STUDENT'])];

apiRouter.get(
  '/student/dashboard',
  ...student,
  ah(async (req, res) => {
    const rows = await query<any>(`${BOOKING_SELECT} WHERE b.student_id = $1 ORDER BY b.starts_at DESC`, [req.user!.id]);
    const payments = await query<any>(
      `SELECT id, kind, amount_cents, method, status, reference, booking_id, created_at
         FROM payments WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
      [req.user!.id]
    );
    res.json({
      success: true,
      wallet_balance: dollars(await walletBalanceCents(req.user!.id)),
      bookings: rows.map(bookingDto),
      payments: payments.map((p) => ({ ...p, amount: dollars(p.amount_cents), amount_cents: undefined })),
    });
  })
);

/** Pilot only: adds simulated credit. Real payments would go through a payment provider instead. */
apiRouter.post(
  '/student/wallet/topup',
  ...student,
  ah(async (req, res) => {
    const cents = toCents(req.body.amount, 'Amount', 1, 100);
    await query(
      `INSERT INTO payments (user_id, kind, amount_cents, method, reference) VALUES ($1, 'pilot_credit', $2, 'pilot_credit', 'Pilot top-up')`,
      [req.user!.id, cents]
    );
    res.json({ success: true, wallet_balance: dollars(await walletBalanceCents(req.user!.id)) });
  })
);

/**
 * Book a lesson: { tutor_id, starts_at (ISO time), lesson_type: 'trial' | 'standard' }.
 * Checks the tutor is approved, the time is inside their availability and free, and the
 * student has enough credit. One trial per student and tutor.
 */
apiRouter.post(
  '/student/bookings',
  ...student,
  ah(async (req, res) => {
    const studentId = req.user!.id;
    const tutorId = idParam(String(req.body.tutor_id));
    const lessonType = req.body.lesson_type === 'standard' ? 'standard' : 'trial';
    const duration = lessonType === 'trial' ? 30 : 60;
    const startsAt = new Date(String(req.body.starts_at));
    if (Number.isNaN(startsAt.getTime())) fail(400, 'starts_at must be a date and time.');
    if (startsAt.getTime() < Date.now() + 60 * 60 * 1000) fail(400, 'Lessons must be booked at least one hour ahead.');
    if (tutorId === studentId) fail(400, "You can't book a lesson with yourself.");

    const tutor = await queryOne<any>(
      `SELECT tp.*, u.status FROM tutor_profiles tp JOIN users u ON u.id = tp.user_id WHERE tp.user_id = $1`,
      [tutorId]
    );
    if (!tutor || tutor.approval_status !== 'approved' || tutor.status !== 'active') fail(404, 'This tutor is not available for booking.');

    const inSlot = await queryOne(
      `SELECT 1 FROM availability_slots
        WHERE tutor_id = $1
          AND weekday = EXTRACT(DOW FROM ($2::timestamptz AT TIME ZONE 'Asia/Phnom_Penh'))
          AND start_time <= ($2::timestamptz AT TIME ZONE 'Asia/Phnom_Penh')::time
          AND end_time >= (($2::timestamptz AT TIME ZONE 'Asia/Phnom_Penh') + make_interval(mins => $3))::time`,
      [tutorId, startsAt.toISOString(), duration]
    );
    if (!inSlot) fail(400, "That time is outside the tutor's opening hours.");

    if (lessonType === 'trial') {
      const hadTrial = await queryOne(
        `SELECT 1 FROM bookings WHERE student_id = $1 AND tutor_id = $2 AND lesson_type = 'trial' AND status <> 'cancelled'`,
        [studentId, tutorId]
      );
      if (hadTrial) fail(400, 'You already had a trial with this tutor. Book a standard lesson instead.');
    }

    const price = lessonType === 'trial' ? tutor.trial_price_cents : tutor.hourly_price_cents;
    // 'credit' uses the learner's balance. 'card' (Stripe) and 'paypal' are simulated in the research prototype.
    const method: 'credit' | 'card' | 'paypal' = ['card', 'paypal'].includes(req.body.payment_method) ? req.body.payment_method : 'credit';
    if (method !== 'credit' && !isPrototype()) fail(400, 'Card and PayPal payments are not connected yet.');
    if (method === 'credit' && (await walletBalanceCents(studentId)) < price) fail(402, 'Not enough credit for this lesson.');
    const ledgerMethod = method === 'credit' ? 'pilot_credit' : method;

    let created: { booking_id: number } | undefined;
    try {
      // Booking and payment are written together in one statement. A card or PayPal payment is recorded
      // as money in and money out, so it does not change the learner's credit balance.
      created = await queryOne<{ booking_id: number }>(
        `WITH b AS (
           INSERT INTO bookings (student_id, tutor_id, lesson_type, starts_at, duration_minutes, price_cents, meeting_url)
           VALUES ($1, $2, $3, $4, $5, $6, $8) RETURNING id
         ),
         paid_in AS (
           INSERT INTO payments (user_id, booking_id, kind, amount_cents, method, reference)
           SELECT $1, id, 'top_up', $6::int, $7, 'Simulated payment (prototype)' FROM b WHERE $7 <> 'pilot_credit' AND $6::int > 0
         ),
         paid_out AS (
           INSERT INTO payments (user_id, booking_id, kind, amount_cents, method, reference)
           SELECT $1, id, 'lesson_payment', -$6::int, $7, 'Lesson booking' FROM b WHERE $6::int > 0
         )
         SELECT id AS booking_id FROM b`,
        [studentId, tutorId, lessonType, startsAt.toISOString(), duration, price, ledgerMethod, tutor.meeting_url ?? null]
      );
    } catch (err: any) {
      if (err?.code === '23505') fail(409, 'Someone has just booked that time. Please pick another.');
      throw err;
    }
    const booking = await queryOne<any>(`${BOOKING_SELECT} WHERE b.id = $1`, [created!.booking_id]);
    res.status(201).json({ success: true, booking: bookingDto(booking), wallet_balance: dollars(await walletBalanceCents(studentId)) });
  })
);

/** Student or tutor cancels a confirmed lesson before it starts; the student is refunded. */
apiRouter.post(
  '/bookings/:id/cancel',
  authMiddleware,
  ah(async (req, res) => {
    const id = idParam(req.params.id);
    const userId = req.user!.id;
    const isAdmin = req.user!.roles.includes('ADMIN');
    const reason = typeof req.body.reason === 'string' ? req.body.reason.slice(0, 500) : null;
    const done = await queryOne<{ booking_id: number }>(
      `WITH c AS (
         UPDATE bookings SET status = 'cancelled', cancelled_by = $2, cancel_reason = $3, updated_at = now()
          WHERE id = $1 AND status = 'confirmed' AND starts_at > now()
            AND (student_id = $2 OR tutor_id = $2 OR $4)
          RETURNING id, student_id, price_cents
       )
       INSERT INTO payments (user_id, booking_id, kind, amount_cents, reference)
       SELECT student_id, id, 'refund', price_cents, 'Cancelled lesson' FROM c WHERE price_cents > 0
       RETURNING booking_id`,
      [id, userId, reason, isAdmin]
    );
    if (!done) {
      const b = await queryOne<any>(`SELECT student_id, tutor_id, status, starts_at, price_cents FROM bookings WHERE id = $1`, [id]);
      if (!b || (!isAdmin && b.student_id !== userId && b.tutor_id !== userId)) fail(404, 'Lesson not found.');
      if (b.status === 'cancelled' && b.price_cents === 0) {
        res.json({ success: true });
        return;
      }
      fail(400, 'Only upcoming, confirmed lessons can be cancelled.');
    }
    if (isAdmin) await audit(userId, 'booking.cancel', 'booking', id, { reason });
    res.json({ success: true });
  })
);

apiRouter.post(
  '/student/bookings/:id/review',
  ...student,
  ah(async (req, res) => {
    const id = idParam(req.params.id);
    const rating = Number(req.body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) fail(400, 'Rating must be a whole number from 1 to 5.');
    const comment = typeof req.body.comment === 'string' ? req.body.comment.trim().slice(0, 2000) : '';
    const b = await queryOne<any>(`SELECT student_id, status FROM bookings WHERE id = $1`, [id]);
    if (!b || b.student_id !== req.user!.id) fail(404, 'Lesson not found.');
    if (b.status !== 'completed') fail(400, 'You can review a lesson after it is completed.');
    try {
      await query(`INSERT INTO reviews (booking_id, rating, comment) VALUES ($1, $2, $3)`, [id, rating, comment]);
    } catch (err: any) {
      if (err?.code === '23505') fail(409, 'You have already reviewed this lesson.');
      throw err;
    }
    res.status(201).json({ success: true });
  })
);

// ---------- tutor ("teacher") ----------

const tutor = [authMiddleware, requireRoles(['TUTOR'])];

apiRouter.get(
  '/tutor/dashboard',
  ...tutor,
  ah(async (req, res) => {
    const id = req.user!.id;
    const bookings = await query<any>(`${BOOKING_SELECT} WHERE b.tutor_id = $1 ORDER BY b.starts_at DESC`, [id]);
    const money = await queryOne<any>(
      `SELECT
         (SELECT COALESCE(SUM(price_cents), 0) FROM bookings WHERE tutor_id = $1 AND status = 'completed') AS earned,
         (SELECT COALESCE(SUM(amount_cents), 0) FROM payouts WHERE tutor_id = $1 AND status IN ('requested', 'paid')) AS paid_or_requested`,
      [id]
    );
    const payouts = await query<any>(`SELECT * FROM payouts WHERE tutor_id = $1 ORDER BY created_at DESC`, [id]);
    const availability = await query<any>(
      `SELECT weekday, to_char(start_time, 'HH24:MI') AS start_time, to_char(end_time, 'HH24:MI') AS end_time
         FROM availability_slots WHERE tutor_id = $1 ORDER BY weekday, start_time`,
      [id]
    );
    res.json({
      success: true,
      profile: (await buildUserProfile(id))?.tutorProfile ?? null,
      bookings: bookings.map(bookingDto),
      availability,
      earnings: { total: dollars(money.earned), available: dollars(Number(money.earned) - Number(money.paid_or_requested)) },
      payouts: payouts.map((p) => ({ ...p, amount: dollars(p.amount_cents), amount_cents: undefined })),
    });
  })
);

/** Tutor application. Submitting sends the profile to admins for review. */
apiRouter.post(
  '/tutor/onboarding',
  ...tutor,
  ah(async (req, res) => {
    const b = req.body;
    let tags: string[] = [];
    if (Array.isArray(b.focus_tags)) tags = b.focus_tags;
    else if (typeof b.focus_tags === 'string') {
      try {
        tags = JSON.parse(b.focus_tags);
      } catch {
        tags = b.focus_tags.split(',');
      }
    }
    tags = tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 10);
    const method = ['ABA', 'Bakong', 'Wing'].includes(b.payout_method) ? b.payout_method : null;
    await query(
      `INSERT INTO tutor_profiles (user_id, university, major, year_of_study, bio, video_url, focus_tags,
          trial_price_cents, hourly_price_cents, payout_method, payout_account, meeting_url, teaching_experience,
          approval_status, rejection_reason, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'pending', NULL, now())
       ON CONFLICT (user_id) DO UPDATE SET
          university = EXCLUDED.university, major = EXCLUDED.major, year_of_study = EXCLUDED.year_of_study,
          bio = EXCLUDED.bio, video_url = EXCLUDED.video_url, focus_tags = EXCLUDED.focus_tags,
          trial_price_cents = EXCLUDED.trial_price_cents, hourly_price_cents = EXCLUDED.hourly_price_cents,
          payout_method = EXCLUDED.payout_method, payout_account = EXCLUDED.payout_account,
          meeting_url = COALESCE(EXCLUDED.meeting_url, tutor_profiles.meeting_url),
          teaching_experience = EXCLUDED.teaching_experience,
          approval_status = CASE WHEN tutor_profiles.approval_status = 'approved' THEN 'approved' ELSE 'pending' END,
          rejection_reason = NULL, updated_at = now()`,
      [
        req.user!.id,
        requireText(b.university, 'University', 200),
        requireText(b.major, 'Major', 200),
        requireText(b.year, 'Year', 50),
        requireText(b.bio, 'About you', 2000),
        typeof b.video_url === 'string' ? b.video_url.slice(0, 500) : null,
        tags,
        toCents(b.trial_price, 'Trial price', 0, 20),
        toCents(b.hourly_price, 'Hourly price', 0, 50),
        method,
        typeof b.payout_account === 'string' ? b.payout_account.slice(0, 200) : null,
        meetingUrl(b.meeting_url),
        typeof b.teaching_experience === 'string' ? b.teaching_experience.slice(0, 1000) : '',
      ]
    );
    res.json({ success: true, profile: (await buildUserProfile(req.user!.id))?.tutorProfile });
  })
);

/** Tutor updates their lesson link and payout details at any time. The link is also added to upcoming lessons that have none. */
apiRouter.put(
  '/tutor/settings',
  ...tutor,
  ah(async (req, res) => {
    const b = req.body;
    const link = meetingUrl(b.meeting_url);
    const method = ['ABA', 'Bakong', 'Wing'].includes(b.payout_method) ? b.payout_method : null;
    const account = typeof b.payout_account === 'string' ? b.payout_account.trim().slice(0, 200) : '';
    const updated = await queryOne(
      `UPDATE tutor_profiles SET meeting_url = $2, payout_method = $3, payout_account = $4, updated_at = now()
        WHERE user_id = $1 RETURNING user_id`,
      [req.user!.id, link, method, account || null]
    );
    if (!updated) fail(404, 'Finish your tutor application first.');
    if (link) {
      await query(
        `UPDATE bookings SET meeting_url = $2, updated_at = now()
          WHERE tutor_id = $1 AND status = 'confirmed' AND starts_at > now() AND meeting_url IS NULL`,
        [req.user!.id, link]
      );
    }
    await audit(req.user!.id, 'tutor.settings', 'user', req.user!.id, { payout_method: method, has_link: !!link });
    res.json({ success: true, profile: (await buildUserProfile(req.user!.id))?.tutorProfile });
  })
);

/** Replace the weekly opening hours: { slots: [{ weekday: 0-6, start_time: "09:00", end_time: "10:00" }] } (Phnom Penh time). */
apiRouter.put(
  '/tutor/availability',
  ...tutor,
  ah(async (req, res) => {
    const slots = Array.isArray(req.body.slots) ? req.body.slots : fail(400, 'slots must be a list.');
    const clean = (slots as any[]).map((s) => {
      const weekday = Number(s.weekday);
      const ok = /^([01]\d|2[0-3]):[0-5]\d$/;
      if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6 || !ok.test(s.start_time) || !ok.test(s.end_time) || s.end_time <= s.start_time) {
        fail(400, 'Each slot needs a weekday (0 = Sunday) and start/end times like "09:00".');
      }
      return { weekday, start: s.start_time as string, end: s.end_time as string };
    });
    if (clean.length > 100) fail(400, 'Too many slots.');
    await query(`DELETE FROM availability_slots WHERE tutor_id = $1`, [req.user!.id]);
    for (const s of clean) {
      await query(
        `INSERT INTO availability_slots (tutor_id, weekday, start_time, end_time) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
        [req.user!.id, s.weekday, s.start, s.end]
      );
    }
    res.json({ success: true, count: clean.length });
  })
);

/** Tutor marks a lesson that has started as completed (or no-show). */
apiRouter.post(
  '/tutor/bookings/:id/complete',
  ...tutor,
  ah(async (req, res) => {
    const status = req.body.status === 'no_show' ? 'no_show' : 'completed';
    const row = await queryOne(
      `UPDATE bookings SET status = $3, updated_at = now()
        WHERE id = $1 AND tutor_id = $2 AND status = 'confirmed' AND starts_at <= now() RETURNING id`,
      [idParam(req.params.id), req.user!.id, status]
    );
    if (!row) fail(400, 'Only your confirmed lessons that have already started can be marked.');
    res.json({ success: true });
  })
);

apiRouter.post(
  '/tutor/payouts',
  ...tutor,
  ah(async (req, res) => {
    const id = req.user!.id;
    const cents = toCents(req.body.amount, 'Amount', 1, 5000);
    const t = await queryOne<any>(`SELECT payout_method, payout_account FROM tutor_profiles WHERE user_id = $1`, [id]);
    if (!t?.payout_method || !t?.payout_account) fail(400, 'Add your payout method and account first.');
    const money = await queryOne<any>(
      `SELECT (SELECT COALESCE(SUM(price_cents), 0) FROM bookings WHERE tutor_id = $1 AND status = 'completed')
            - (SELECT COALESCE(SUM(amount_cents), 0) FROM payouts WHERE tutor_id = $1 AND status IN ('requested', 'paid')) AS available`,
      [id]
    );
    if (Number(money.available) < cents) fail(400, 'That is more than your available earnings.');
    const p = await queryOne<any>(
      `INSERT INTO payouts (tutor_id, amount_cents, method, account) VALUES ($1, $2, $3, $4) RETURNING *`,
      [id, cents, t.payout_method, t.payout_account]
    );
    res.status(201).json({ success: true, payout: { ...p, amount: dollars(p.amount_cents) } });
  })
);

// ---------- messages ----------

/** Users may message each other only if they share a lesson (or one of them is an admin). */
async function canMessage(a: number, b: number, aIsAdmin: boolean): Promise<boolean> {
  if (aIsAdmin) return true;
  const adminTarget = await queryOne(`SELECT 1 FROM user_roles WHERE user_id = $1 AND role = 'ADMIN'`, [b]);
  if (adminTarget) return true;
  const shared = await queryOne(
    `SELECT 1 FROM bookings WHERE (student_id = $1 AND tutor_id = $2) OR (student_id = $2 AND tutor_id = $1) LIMIT 1`,
    [a, b]
  );
  return Boolean(shared);
}

apiRouter.get(
  '/messages',
  authMiddleware,
  ah(async (req, res) => {
    const me = req.user!.id;
    const threads = await query<any>(
      `SELECT DISTINCT ON (other) other AS user_id, u.name, m.body AS last_message, m.created_at,
              (SELECT COUNT(*) FROM messages x WHERE x.sender_id = other AND x.recipient_id = $1 AND x.read_at IS NULL) AS unread
         FROM (SELECT *, CASE WHEN sender_id = $1 THEN recipient_id ELSE sender_id END AS other
                 FROM messages WHERE sender_id = $1 OR recipient_id = $1) m
         JOIN users u ON u.id = m.other
        ORDER BY other, m.created_at DESC`,
      [me]
    );
    threads.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    res.json({ success: true, threads: threads.map((t) => ({ ...t, unread: Number(t.unread) })) });
  })
);

apiRouter.get(
  '/messages/with/:userId',
  authMiddleware,
  ah(async (req, res) => {
    const me = req.user!.id;
    const other = idParam(req.params.userId);
    const rows = await query<any>(
      `SELECT id, sender_id, recipient_id, body, read_at, created_at FROM messages
        WHERE (sender_id = $1 AND recipient_id = $2) OR (sender_id = $2 AND recipient_id = $1)
        ORDER BY created_at ASC LIMIT 500`,
      [me, other]
    );
    await query(`UPDATE messages SET read_at = now() WHERE sender_id = $2 AND recipient_id = $1 AND read_at IS NULL`, [me, other]);
    res.json({ success: true, messages: rows });
  })
);

apiRouter.post(
  '/messages',
  authMiddleware,
  ah(async (req, res) => {
    const me = req.user!.id;
    const to = idParam(String(req.body.recipient_id));
    const body = requireText(req.body.body, 'Message', 4000);
    if (to === me) fail(400, "You can't message yourself.");
    if (!(await queryOne(`SELECT 1 FROM users WHERE id = $1`, [to]))) fail(404, 'Recipient not found.');
    if (!(await canMessage(me, to, req.user!.roles.includes('ADMIN')))) {
      fail(403, 'You can message a tutor once you have booked a lesson with them.');
    }
    const m = await queryOne(
      `INSERT INTO messages (sender_id, recipient_id, body) VALUES ($1, $2, $3) RETURNING id, sender_id, recipient_id, body, created_at`,
      [me, to, body]
    );
    res.status(201).json({ success: true, message: m });
  })
);

// ---------- admin ----------

const admin = [authMiddleware, requireRoles(['ADMIN'])];

// ----- the public sample admin of the research prototype -----
// Testers can log in as this admin with a public password, so it may only look at and approve
// sample accounts. It cannot suspend people, change roles, see real sign-ups or manage invite codes.

function isSampleAdmin(req: Request): boolean {
  return isPrototype() && (req as any).user?.email?.toLowerCase() === DEMO_LOGINS.admin.email;
}

/** null = no limit; otherwise only these emails are visible. */
function sampleScope(req: Request): string[] | null {
  return isSampleAdmin(req) ? SAMPLE_EMAILS : null;
}

function blockSampleAdmin(req: Request) {
  if (isSampleAdmin(req)) {
    fail(403, "The sample admin account can't do this. It can approve sample tutors and look around. Use your own admin account for this.");
  }
}

async function requireSampleUser(req: Request, userId: number) {
  if (!isSampleAdmin(req)) return;
  const u = await queryOne<{ email: string }>(`SELECT email FROM users WHERE id = $1`, [userId]);
  if (!u || !SAMPLE_EMAILS.includes(u.email.toLowerCase())) fail(403, 'The sample admin account can only manage sample accounts.');
}

apiRouter.get(
  '/admin/stats',
  ...admin,
  ah(async (_req, res) => {
    const s = await queryOne<any>(
      `SELECT
         (SELECT COUNT(*) FROM users) AS users,
         (SELECT COUNT(*) FROM user_roles WHERE role = 'STUDENT') AS students,
         (SELECT COUNT(*) FROM user_roles WHERE role = 'TUTOR') AS tutors,
         (SELECT COUNT(*) FROM user_roles WHERE role = 'ADMIN') AS admins,
         (SELECT COUNT(*) FROM tutor_profiles WHERE approval_status = 'pending') AS tutors_pending,
         (SELECT COUNT(*) FROM bookings) AS bookings,
         (SELECT COUNT(*) FROM bookings WHERE status = 'completed') AS lessons_completed,
         (SELECT COALESCE(SUM(price_cents), 0) FROM bookings WHERE status = 'completed') AS lesson_value_cents,
         (SELECT COUNT(*) FROM payouts WHERE status = 'requested') AS payouts_requested`
    );
    const out: Record<string, number | null> = {};
    for (const [k, v] of Object.entries(s)) out[k] = Number(v);
    out.lesson_value = dollars(out.lesson_value_cents as number);
    delete out.lesson_value_cents;
    res.json({ success: true, stats: out });
  })
);

apiRouter.get(
  '/admin/users',
  ...admin,
  ah(async (req, res) => {
    const role = typeof req.query.role === 'string' ? req.query.role.toUpperCase() : null;
    const rows = await query<any>(
      `SELECT u.id, u.name, u.email, u.phone, u.status, u.invite_code, u.created_at,
              COALESCE(array_agg(r.role ORDER BY r.role) FILTER (WHERE r.role IS NOT NULL), '{}') AS roles,
              tp.approval_status AS tutor_status
         FROM users u
         LEFT JOIN user_roles r ON r.user_id = u.id
         LEFT JOIN tutor_profiles tp ON tp.user_id = u.id
        WHERE $2::text[] IS NULL OR lower(u.email) = ANY($2::text[])
        GROUP BY u.id, tp.approval_status
       HAVING $1::text IS NULL OR $1 = ANY(array_agg(r.role))
        ORDER BY u.created_at DESC`,
      [role, sampleScope(req)]
    );
    res.json({ success: true, users: rows });
  })
);

apiRouter.post(
  '/admin/users/:id/status',
  ...admin,
  ah(async (req, res) => {
    const id = idParam(req.params.id);
    const status = String(req.body.status);
    blockSampleAdmin(req);
    if (!['active', 'suspended', 'banned'].includes(status)) fail(400, "Status must be 'active', 'suspended' or 'banned'.");
    if (id === req.user!.id) fail(400, "You can't change your own status.");
    const row = await queryOne(`UPDATE users SET status = $2, updated_at = now() WHERE id = $1 RETURNING id`, [id, status]);
    if (!row) fail(404, 'User not found.');
    await audit(req.user!.id, 'user.status', 'user', id, { status });
    res.json({ success: true });
  })
);

/** Set a user's roles: { roles: ['STUDENT', 'TUTOR'] }. Creates the matching profiles. */
const setRoles = ah(async (req, res) => {
  blockSampleAdmin(req);
  const id = idParam(req.params.id);
  const roles = (Array.isArray(req.body.roles) ? req.body.roles : []).map((r: unknown) => String(r).toUpperCase());
  if (!roles.length || roles.some((r: string) => !ALL_ROLES.includes(r as UserRole))) {
    fail(400, `roles must be a non-empty list of ${ALL_ROLES.join(', ')}.`);
  }
  if (id === req.user!.id && !roles.includes('ADMIN')) fail(400, "You can't remove your own admin role.");
  if (!(await queryOne(`SELECT 1 FROM users WHERE id = $1`, [id]))) fail(404, 'User not found.');
  await query(`DELETE FROM user_roles WHERE user_id = $1 AND NOT (role = ANY($2::text[]))`, [id, roles]);
  for (const r of roles) await query(`INSERT INTO user_roles (user_id, role) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [id, r]);
  if (roles.includes('STUDENT')) await query(`INSERT INTO student_profiles (user_id) VALUES ($1) ON CONFLICT DO NOTHING`, [id]);
  if (roles.includes('TUTOR')) await query(`INSERT INTO tutor_profiles (user_id) VALUES ($1) ON CONFLICT DO NOTHING`, [id]);
  await audit(req.user!.id, 'user.roles', 'user', id, { roles });
  res.json({ success: true, roles });
});
apiRouter.put('/admin/users/:id/roles', ...admin, setRoles);
apiRouter.post('/admin/users/:id/roles', ...admin, setRoles);

apiRouter.get(
  '/admin/tutors/pending',
  ...admin,
  ah(async (req, res) => {
    const rows = await query<any>(
      `SELECT u.id, u.name, u.email, u.created_at, tp.*
         FROM tutor_profiles tp JOIN users u ON u.id = tp.user_id
        WHERE tp.approval_status = 'pending' AND ($1::text[] IS NULL OR lower(u.email) = ANY($1::text[]))
        ORDER BY tp.updated_at`,
      [sampleScope(req)]
    );
    const out = rows.map((r) => ({ id: r.id, user_id: r.id, name: r.name, email: r.email, created_at: r.created_at, ...tutorDto(r) }));
    res.json({ success: true, pending: out, tutors: out });
  })
);

/** Approve or reject: { status: 'approved' | 'rejected', reason? } or the admin page's { action: 'approve' | 'reject' }. */
apiRouter.post(
  '/admin/tutors/:userId/approval',
  ...admin,
  ah(async (req, res) => {
    const id = idParam(req.params.userId);
    const status =
      req.body.status ?? (req.body.action === 'approve' ? 'approved' : req.body.action === 'reject' ? 'rejected' : undefined);
    if (status !== 'approved' && status !== 'rejected') fail(400, "Provide status 'approved' or 'rejected'.");
    await requireSampleUser(req, id);
    const reason = typeof req.body.reason === 'string' ? req.body.reason.slice(0, 500) : null;
    const row = await queryOne(
      `UPDATE tutor_profiles SET approval_status = $2, rejection_reason = $3,
              approved_by = CASE WHEN $2 = 'approved' THEN $4::int ELSE NULL END,
              approved_at = CASE WHEN $2 = 'approved' THEN now() ELSE NULL END, updated_at = now()
        WHERE user_id = $1 RETURNING user_id`,
      [id, status, status === 'rejected' ? reason : null, req.user!.id]
    );
    if (!row) fail(404, 'Tutor profile not found.');
    await audit(req.user!.id, `tutor.${status}`, 'user', id, { reason });
    res.json({ success: true });
  })
);

apiRouter.get(
  '/admin/bookings',
  ...admin,
  ah(async (req, res) => {
    const rows = await query<any>(
      `${BOOKING_SELECT}
        WHERE $1::text[] IS NULL OR lower(su.email) = ANY($1::text[]) OR lower(tu.email) = ANY($1::text[])
        ORDER BY b.starts_at DESC LIMIT 500`,
      [sampleScope(req)]
    );
    res.json({ success: true, bookings: rows.map(bookingDto) });
  })
);

apiRouter.post(
  '/admin/reviews/:id/hide',
  ...admin,
  ah(async (req, res) => {
    const id = idParam(req.params.id);
    const hidden = req.body.hidden !== false;
    const owner = await queryOne<{ tutor_id: number }>(`SELECT b.tutor_id FROM reviews r JOIN bookings b ON b.id = r.booking_id WHERE r.id = $1`, [id]);
    if (owner) await requireSampleUser(req, owner.tutor_id);
    const row = await queryOne(`UPDATE reviews SET hidden = $2 WHERE id = $1 RETURNING id`, [id, hidden]);
    if (!row) fail(404, 'Review not found.');
    await audit(req.user!.id, hidden ? 'review.hide' : 'review.show', 'review', id);
    res.json({ success: true });
  })
);

apiRouter.get(
  '/admin/payouts',
  ...admin,
  ah(async (req, res) => {
    const rows = await query<any>(
      `SELECT p.*, u.name AS tutor_name FROM payouts p JOIN users u ON u.id = p.tutor_id
        WHERE $1::text[] IS NULL OR lower(u.email) = ANY($1::text[])
        ORDER BY p.created_at DESC`,
      [sampleScope(req)]
    );
    res.json({ success: true, payouts: rows.map((p) => ({ ...p, amount: dollars(p.amount_cents) })) });
  })
);

apiRouter.post(
  '/admin/payouts/:id/status',
  ...admin,
  ah(async (req, res) => {
    const id = idParam(req.params.id);
    const status = String(req.body.status);
    if (!['paid', 'rejected'].includes(status)) fail(400, "Status must be 'paid' or 'rejected'.");
    const payout = await queryOne<{ tutor_id: number }>(`SELECT tutor_id FROM payouts WHERE id = $1`, [id]);
    if (payout) await requireSampleUser(req, payout.tutor_id);
    const row = await queryOne(
      `UPDATE payouts SET status = $2, processed_by = $3, processed_at = now() WHERE id = $1 AND status = 'requested' RETURNING id`,
      [id, status, req.user!.id]
    );
    if (!row) fail(400, 'Only requested payouts can be updated.');
    await audit(req.user!.id, `payout.${status}`, 'payout', id);
    res.json({ success: true });
  })
);

apiRouter.get(
  '/admin/invite-codes',
  ...admin,
  ah(async (req, res) => {
    blockSampleAdmin(req);
    res.json({ success: true, codes: await query(`SELECT * FROM invite_codes ORDER BY created_at DESC`) });
  })
);

/** Create an invite code: { code?, role: 'STUDENT' | 'TUTOR' | 'ANY', max_uses?, expires_at?, note? } */
apiRouter.post(
  '/admin/invite-codes',
  ...admin,
  ah(async (req, res) => {
    blockSampleAdmin(req);
    const role = String(req.body.role ?? 'ANY').toUpperCase();
    if (!['STUDENT', 'TUTOR', 'ANY'].includes(role)) fail(400, "Role must be 'STUDENT', 'TUTOR' or 'ANY'.");
    const code =
      typeof req.body.code === 'string' && req.body.code.trim()
        ? req.body.code.trim().toUpperCase()
        : `KTO-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    if (!/^[A-Z0-9-]{4,40}$/.test(code)) fail(400, 'Codes may use letters, numbers and dashes (4 to 40 characters).');
    const max = req.body.max_uses == null ? null : Number(req.body.max_uses);
    if (max !== null && (!Number.isInteger(max) || max < 1)) fail(400, 'max_uses must be a whole number of 1 or more.');
    try {
      const row = await queryOne(
        `INSERT INTO invite_codes (code, role, max_uses, expires_at, note) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [code, role, max, req.body.expires_at ?? null, typeof req.body.note === 'string' ? req.body.note.slice(0, 200) : null]
      );
      await audit(req.user!.id, 'invite.create', 'invite_code', code, { role, max });
      res.status(201).json({ success: true, code: row });
    } catch (err: any) {
      if (err?.code === '23505') fail(409, 'That code already exists.');
      throw err;
    }
  })
);

/** Research prototype: your own admin account can put all sample data back to the start. */
apiRouter.post(
  '/admin/sample-data/reset',
  ...admin,
  ah(async (req, res) => {
    if (!isPrototype()) fail(400, 'Sample data only exists in the research prototype.');
    blockSampleAdmin(req);
    const result = await resetSampleData();
    await audit(req.user!.id, 'sample_data.reset', 'system', 'sample_data', result);
    res.json({ success: true, ...result });
  })
);

/** Vercel runs this every night (see vercel.json). It must carry the CRON_SECRET. */
apiRouter.get(
  '/cron/reset-sample-data',
  ah(async (req, res) => {
    const secret = process.env.CRON_SECRET;
    if (!secret || req.headers.authorization !== `Bearer ${secret}`) fail(401, 'Not allowed.');
    if (!isPrototype()) {
      res.json({ success: true, skipped: 'not a prototype' });
      return;
    }
    const result = await resetSampleData();
    await audit(null, 'sample_data.reset', 'system', 'sample_data', { ...result, by: 'nightly schedule' });
    res.json({ success: true, ...result });
  })
);

apiRouter.get(
  '/admin/audit-logs',
  ...admin,
  ah(async (req, res) => {
    blockSampleAdmin(req);
    const rows = await query(
      `SELECT a.*, u.name AS actor_name FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.created_at DESC LIMIT 300`
    );
    res.json({ success: true, logs: rows });
  })
);

// ---------- errors ----------

/** Turns thrown errors into clear JSON responses without leaking internals. */
export function apiErrorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    res.status(err.status).json({ success: false, error: err.message });
    return;
  }
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ success: false, error: 'The request body is not valid JSON.' });
    return;
  }
  console.error('[API]', err);
  res.status(500).json({ success: false, error: 'Something went wrong on our side. Please try again.' });
}
