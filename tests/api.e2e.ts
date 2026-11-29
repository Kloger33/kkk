/**
 * End-to-end API test: runs the real backend against an in-memory Postgres (PGlite).
 * Run with:  npm run test:api
 *
 * Walks through what each role can and cannot do: admin, student, tutor.
 */
process.env.NODE_ENV = 'production'; // production rules: no demo data, invite codes required
process.env.JWT_SECRET = 'test-secret-'.padEnd(48, 'x');
process.env.ADMIN_EMAIL = 'Admin@Test.dev';
process.env.ADMIN_PASSWORD = 'a-long-admin-password';
process.env.PILOT_INVITE_CODES = 'STU-TEST:STUDENT:5,TUT-TEST:TUTOR:2';
delete process.env.DATABASE_URL;
delete process.env.POSTGRES_URL;

const { default: app } = await import('../api/index.ts');

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, extra?: unknown) {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  -> ${JSON.stringify(extra)}`}`);
}

const server = app.listen(0);
const port = (server.address() as { port: number }).port;
const base = `http://127.0.0.1:${port}/api`;

async function call(method: string, path: string, body?: unknown, token?: string) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, body: json as any };
}

/** Next date (UTC ISO) that is the given weekday at hh:mm Phnom Penh time, at least 2 days ahead. */
function nextPhnomPenh(weekday: number, hh: number, mm = 0): string {
  const now = new Date();
  for (let d = 2; d < 10; d++) {
    const ppMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + d) ; // a day
    const pp = new Date(ppMidnight);
    if (pp.getUTCDay() === weekday) return new Date(ppMidnight + (hh - 7) * 3600_000 + mm * 60_000).toISOString();
  }
  throw new Error('no date');
}

try {
  const health = await call('GET', '/health');
  check('health: online, 1 user (the admin from env)', health.status === 200 && health.body.userCount === 1, health.body);

  // --- admin ---
  const adminLogin = await call('POST', '/auth/login', { email: 'admin@test.dev', password: 'a-long-admin-password' });
  check('admin can log in (email in any case)', adminLogin.status === 200 && adminLogin.body.user.roles.includes('ADMIN'), adminLogin.body);
  const A = adminLogin.body.token;

  // --- registration rules ---
  const noCode = await call('POST', '/auth/register', { name: 'No Code', email: 'nocode@test.dev', password: 'password123' });
  check('register without invite code is refused', noCode.status === 400, noCode.body);
  const wrongRole = await call('POST', '/auth/register', { name: 'X', email: 'x@test.dev', password: 'password123', role: 'TUTOR', invite_code: 'stu-test' });
  check('student code cannot create a tutor', wrongRole.status === 400 && /students/.test(wrongRole.body.error), wrongRole.body);
  const selfAdmin = await call('POST', '/auth/register', { name: 'Sneaky', email: 'sneaky@test.dev', password: 'password123', role: 'ADMIN', invite_code: 'STU-TEST' });
  check('nobody can sign up as admin (becomes student)', selfAdmin.status === 201 && selfAdmin.body.user.roles.join() === 'STUDENT', selfAdmin.body);

  const stu = await call('POST', '/auth/register', { name: 'Alex Learner', email: 'alex@test.dev', password: 'password123', role: 'STUDENT', invite_code: 'STU-TEST' });
  check('student registers with code, gets $24 pilot credit', stu.status === 201 && stu.body.user.studentProfile.wallet_balance === 24, stu.body);
  const S = stu.body.token;
  const studentId = stu.body.user.id;

  const dup = await call('POST', '/auth/register', { name: 'Again', email: 'ALEX@test.dev', password: 'password123', invite_code: 'STU-TEST' });
  check('same email cannot register twice', dup.status === 409, dup.body);

  const tut = await call('POST', '/auth/register', { name: 'Bopha Tutor', email: 'bopha@test.dev', password: 'password123', role: 'TUTOR', invite_code: 'TUT-TEST' });
  check('tutor registers with tutor code', tut.status === 201 && tut.body.user.roles.join() === 'TUTOR', tut.body);
  const T = tut.body.token;
  const tutorId = tut.body.user.id;

  const badLogin = await call('POST', '/auth/login', { email: 'alex@test.dev', password: 'wrong-password' });
  check('wrong password is refused', badLogin.status === 401, badLogin.body);

  // --- permissions ---
  check('student cannot open admin pages', (await call('GET', '/admin/users', undefined, S)).status === 403);
  check('tutor cannot book lessons as a student', (await call('POST', '/student/bookings', {}, T)).status === 403);
  check('no token: 401', (await call('GET', '/auth/me')).status === 401);

  // --- tutor application and approval ---
  const onboard = await call('POST', '/tutor/onboarding', {
    university: 'Royal University of Phnom Penh (RUPP)', major: 'Khmer Literature', year: 'Year 3',
    bio: 'I teach everyday Khmer.', focus_tags: '["Conversational","Travel"]', trial_price: 4, hourly_price: 8,
    payout_method: 'ABA', payout_account: '000 111 222',
  }, T);
  check('tutor submits application -> pending', onboard.status === 200 && onboard.body.profile.approval_status === 'pending', onboard.body);
  check('pending tutor is not listed publicly', (await call('GET', '/tutors')).body.tutors.length === 0);

  const pending = await call('GET', '/admin/tutors/pending', undefined, A);
  check('admin sees the pending tutor', pending.body.tutors?.[0]?.id === tutorId, pending.body);
  const approve = await call('POST', `/admin/tutors/${tutorId}/approval`, { action: 'approve' }, A);
  check('admin approves tutor', approve.status === 200, approve.body);
  const list = await call('GET', '/tutors');
  check('approved tutor is listed with $4 trial', list.body.tutors.length === 1 && list.body.tutors[0].trial_price === 4, list.body);
  const pub = list.body.tutors[0] ?? {};
  check('public tutor list hides payout account and lesson link', !('payout_account' in pub) && !('meeting_url' in pub) && !('payout_method' in pub), Object.keys(pub));

  // --- availability and booking ---
  const avail = await call('PUT', '/tutor/availability', { slots: [{ weekday: 2, start_time: '09:00', end_time: '12:00' }] }, T);
  check('tutor sets opening hours', avail.status === 200 && avail.body.count === 1, avail.body);

  const badLink = await call('PUT', '/tutor/settings', { meeting_url: 'not a link', payout_method: 'ABA', payout_account: '000 111' }, T);
  check('lesson link must be a web address', badLink.status === 400, badLink.body);
  const settings = await call('PUT', '/tutor/settings', { meeting_url: 'https://meet.google.com/abc-defg-hij', payout_method: 'Wing', payout_account: '012 345 678' }, T);
  check('tutor saves lesson link and Wing payout', settings.status === 200 && settings.body.profile?.payout_method === 'Wing', settings.body);

  const slot = nextPhnomPenh(2, 9); // Tuesday 09:00 Phnom Penh
  const card = await call('POST', '/student/bookings', { tutor_id: tutorId, starts_at: slot, lesson_type: 'trial', payment_method: 'card' }, S);
  check('card payment is refused outside the research prototype', card.status === 400, card.body);
  const outside = await call('POST', '/student/bookings', { tutor_id: tutorId, starts_at: nextPhnomPenh(2, 15), lesson_type: 'trial' }, S);
  check('booking outside opening hours is refused', outside.status === 400, outside.body);
  const book = await call('POST', '/student/bookings', { tutor_id: tutorId, starts_at: slot, lesson_type: 'trial' }, S);
  check('student books a $4 trial; credit goes 24 -> 20', book.status === 201 && book.body.wallet_balance === 20, book.body);
  const bookingId = book.body.booking?.id;
  check("booking carries the tutor's lesson link", book.body.booking?.meeting_url === 'https://meet.google.com/abc-defg-hij', book.body.booking);
  const listAfter = await call('GET', '/tutors');
  check('booked time is listed as taken', (listAfter.body.tutors[0]?.booked ?? []).includes(new Date(slot).toISOString()), listAfter.body.tutors[0]?.booked);

  const other = await call('POST', '/auth/register', { name: 'Sam Two', email: 'sam@test.dev', password: 'password123', invite_code: 'STU-TEST' });
  const clash = await call('POST', '/student/bookings', { tutor_id: tutorId, starts_at: slot, lesson_type: 'trial' }, other.body.token);
  check('same tutor + same time cannot be double-booked', clash.status === 409, clash.body);
  const secondTrial = await call('POST', '/student/bookings', { tutor_id: tutorId, starts_at: nextPhnomPenh(2, 10), lesson_type: 'trial' }, S);
  check('only one trial per student and tutor', secondTrial.status === 400, secondTrial.body);

  // --- messages (only with people you have a lesson with) ---
  const msgStranger = await call('POST', '/messages', { recipient_id: tutorId, body: 'Hello!' }, other.body.token);
  check('student without a lesson cannot message the tutor', msgStranger.status === 403, msgStranger.body);
  const msg = await call('POST', '/messages', { recipient_id: tutorId, body: 'Suosdei! See you Tuesday.' }, S);
  check('student with a lesson can message the tutor', msg.status === 201, msg.body);
  const threads = await call('GET', '/messages', undefined, T);
  check('tutor sees 1 unread thread from the student', threads.body.threads?.[0]?.user_id === studentId && threads.body.threads[0].unread === 1, threads.body);

  // --- reviews only after a completed lesson ---
  const early = await call('POST', `/student/bookings/${bookingId}/review`, { rating: 5, comment: 'Great' }, S);
  check('cannot review before the lesson is completed', early.status === 400, early.body);
  const tooEarly = await call('POST', `/tutor/bookings/${bookingId}/complete`, {}, T);
  check('tutor cannot complete a lesson that has not started', tooEarly.status === 400, tooEarly.body);

  // --- cancel and refund ---
  const cancel = await call('POST', `/bookings/${bookingId}/cancel`, { reason: 'Sick' }, S);
  const dash = await call('GET', '/student/dashboard', undefined, S);
  check('cancel refunds the student (back to $24)', cancel.status === 200 && dash.body.wallet_balance === 24, { cancel: cancel.body, bal: dash.body.wallet_balance });
  const rebook = await call('POST', '/student/bookings', { tutor_id: tutorId, starts_at: slot, lesson_type: 'trial' }, other.body.token);
  check('cancelled time becomes free for others', rebook.status === 201, rebook.body);

  // --- a lesson that already happened: complete -> review -> rating -> earnings -> payout ---
  const { query } = await import('../src/server/db/client.ts');
  const past = await query<{ id: number }>(
    `INSERT INTO bookings (student_id, tutor_id, lesson_type, starts_at, duration_minutes, price_cents)
     VALUES ($1, $2, 'standard', now() - interval '2 hours', 60, 800) RETURNING id`,
    [studentId, tutorId]
  );
  const pastId = past[0].id;
  const done = await call('POST', `/tutor/bookings/${pastId}/complete`, {}, T);
  check('tutor marks a past lesson completed', done.status === 200, done.body);
  const review = await call('POST', `/student/bookings/${pastId}/review`, { rating: 4, comment: 'Patient and clear.' }, S);
  check('student reviews the completed lesson', review.status === 201, review.body);
  const again = await call('POST', `/student/bookings/${pastId}/review`, { rating: 5 }, S);
  check('one review per lesson', again.status === 409, again.body);
  const profile = await call('GET', `/tutors/${tutorId}`);
  check('tutor rating comes from real reviews (4.0, 1 review)', profile.body.tutor?.rating === 4 && profile.body.tutor.reviews_count === 1 && profile.body.reviews.length === 1, profile.body.tutor);
  const tdash = await call('GET', '/tutor/dashboard', undefined, T);
  check('tutor earnings = completed lessons ($8)', tdash.body.earnings?.total === 8 && tdash.body.earnings.available === 8, tdash.body.earnings);
  const tooMuch = await call('POST', '/tutor/payouts', { amount: 9 }, T);
  check('payout above earnings is refused', tooMuch.status === 400, tooMuch.body);
  const payout = await call('POST', '/tutor/payouts', { amount: 8 }, T);
  check('tutor requests an $8 payout', payout.status === 201, payout.body);
  const paid = await call('POST', `/admin/payouts/${payout.body.payout?.id}/status`, { status: 'paid' }, A);
  check('admin marks payout paid', paid.status === 200, paid.body);

  // --- admin powers ---
  const roles = await call('PUT', `/admin/users/${tutorId}/roles`, { roles: ['TUTOR', 'STUDENT'] }, A);
  const me = await call('GET', '/auth/me', undefined, T);
  check('admin adds STUDENT role to tutor; takes effect immediately', roles.status === 200 && me.body.user.roles.includes('STUDENT') && me.body.user.studentProfile, me.body);
  const selfDemote = await call('PUT', `/admin/users/${adminLogin.body.user.id}/roles`, { roles: ['STUDENT'] }, A);
  check('admin cannot remove their own admin role', selfDemote.status === 400, selfDemote.body);
  const suspend = await call('POST', `/admin/users/${studentId}/status`, { status: 'suspended' }, A);
  const afterSuspend = await call('GET', '/auth/me', undefined, S);
  check('suspended user is locked out at once', suspend.status === 200 && afterSuspend.status === 403, afterSuspend.body);
  const invite = await call('POST', '/admin/invite-codes', { role: 'STUDENT', max_uses: 1 }, A);
  check('admin creates a new invite code', invite.status === 201 && /^KTO-/.test(invite.body.code.code), invite.body);
  const logs = await call('GET', '/admin/audit-logs', undefined, A);
  check('admin actions are in the audit log', logs.body.logs?.length >= 4, logs.body.logs?.length);
  const stats = await call('GET', '/admin/stats', undefined, A);
  check('admin stats count users by role', stats.body.stats?.students >= 3 && stats.body.stats?.tutors === 1 && stats.body.stats?.admins === 1, stats.body);
} catch (err) {
  failed++;
  console.error(err);
} finally {
  server.close();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
