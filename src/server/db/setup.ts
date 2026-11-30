/**
 * Creates/updates the tables, then adds the starting data:
 * - the real admin, from ADMIN_EMAIL / ADMIN_PASSWORD (any letter case);
 * - pilot invite codes, from PILOT_INVITE_CODES ("CODE:ROLE:MAX_USES,CODE:ROLE:MAX_USES");
 * - demo people and lessons, only outside production (or with SEED_DEMO_DATA=true or PROTOTYPE_MODE=true).
 * Safe to run on every cold start: it does nothing when everything is already in place.
 */
import bcrypt from 'bcryptjs';
import { query, queryOne } from './client.js';
import { MIGRATIONS } from './schema.js';

let ready: Promise<void> | null = null;

/**
 * Research prototype mode (PROTOTYPE_MODE=true): sample tutors and learners are loaded,
 * sign-up needs no invite code, and card / PayPal payments are simulated.
 */
export function isPrototype(): boolean {
  return (envAnyCase('PROTOTYPE_MODE') || '').toLowerCase() === 'true';
}

/** Run once per process; concurrent callers wait for the same promise. */
export function ensureDatabase(): Promise<void> {
  if (!ready) {
    ready = setup().catch((err) => {
      ready = null; // let the next request retry
      throw err;
    });
  }
  return ready;
}

async function setup() {
  await migrate();
  await seedInviteCodesFromEnv();
  await seedAdminFromEnv();
  if (process.env.NODE_ENV !== 'production' || process.env.SEED_DEMO_DATA === 'true' || isPrototype()) {
    await seedDemoData();
  }
}

async function migrate() {
  await query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  const row = await queryOne<{ v: number | null }>(`SELECT MAX(version) AS v FROM schema_migrations`);
  const current = Number(row?.v ?? 0);
  for (const m of MIGRATIONS) {
    if (m.version <= current) continue;
    for (const statement of m.statements) await query(statement);
    await query(`INSERT INTO schema_migrations (version, name) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [m.version, m.name]);
    console.log(`[DB] Applied migration ${m.version}: ${m.name}`);
  }
}

/** Read an environment variable whatever its letter case (e.g. ADMIN_EMAIL or Admin_email). */
export function envAnyCase(name: string): string | undefined {
  if (process.env[name] !== undefined) return process.env[name];
  const key = Object.keys(process.env).find((k) => k.toUpperCase() === name);
  return key ? process.env[key] : undefined;
}

async function seedInviteCodesFromEnv() {
  const raw = envAnyCase('PILOT_INVITE_CODES');
  if (!raw) return;
  for (const part of raw.split(',').map((s) => s.trim()).filter(Boolean)) {
    const [code, role = 'ANY', max] = part.split(':').map((s) => s.trim());
    const r = role.toUpperCase();
    if (!['STUDENT', 'TUTOR', 'ANY'].includes(r)) continue;
    await query(
      `INSERT INTO invite_codes (code, role, max_uses, note) VALUES ($1, $2, $3, 'From PILOT_INVITE_CODES')
       ON CONFLICT (code) DO NOTHING`,
      [code.toUpperCase(), r, max ? Number(max) : null]
    );
  }
}

async function createUser(u: {
  email: string;
  password: string;
  name: string;
  roles: string[];
  phone?: string | null;
}): Promise<number> {
  const hash = await bcrypt.hash(u.password, 10);
  const row = await queryOne<{ id: number }>(
    `INSERT INTO users (email, password_hash, name, phone) VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO NOTHING RETURNING id`,
    [u.email.toLowerCase(), hash, u.name, u.phone ?? null]
  );
  const id = row?.id ?? (await queryOne<{ id: number }>(`SELECT id FROM users WHERE email = $1`, [u.email.toLowerCase()]))!.id;
  for (const role of u.roles) {
    await query(`INSERT INTO user_roles (user_id, role) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [id, role]);
  }
  return id;
}

async function seedAdminFromEnv() {
  const email = envAnyCase('ADMIN_EMAIL')?.trim().toLowerCase();
  const password = envAnyCase('ADMIN_PASSWORD');
  if (!email || !password) {
    if (process.env.NODE_ENV === 'production') console.warn('[DB] ADMIN_EMAIL / ADMIN_PASSWORD not set: no admin account.');
    return;
  }
  if (password.length < 12) {
    console.warn('[DB] ADMIN_PASSWORD must be at least 12 characters: admin not created.');
    return;
  }
  const existing = await queryOne(`SELECT id FROM users WHERE email = $1`, [email]);
  if (existing) return;
  await createUser({ email, password, name: envAnyCase('ADMIN_NAME') || 'Platform admin', roles: ['ADMIN'] });
  console.log(`[DB] Admin account created for ${email}`);
}

/**
 * Sample people and lessons for development, previews and the research prototype.
 * Passwords are public, so this only runs outside production, with SEED_DEMO_DATA=true or PROTOTYPE_MODE=true.
 */
export const DEMO_LOGINS = {
  learner: { email: 'alex@expatphnompenh.com', password: 'StudentPass123!' },
  tutor: { email: 'bopha.seng@rupp.edu.kh', password: 'TutorPass123!' },
  admin: { email: 'admin@khmertutors.com', password: 'AdminPass123!' },
};

type DemoTutor = {
  email: string;
  name: string;
  uni: string;
  major: string;
  year: string;
  trial: number;
  hour: number;
  tags: string[];
  status: 'approved' | 'pending';
  bio: string;
  experience: string;
  days: number[]; // 0 = Sunday
  hours: string[]; // Phnom Penh time
  payout: 'ABA' | 'Wing' | 'Bakong';
  link: string | null;
};

const DEMO_TUTORS: DemoTutor[] = [
  {
    email: 'bopha.seng@rupp.edu.kh', name: 'Bopha Seng', uni: 'Royal University of Phnom Penh (RUPP)', major: 'Khmer Literature', year: 'Year 3',
    trial: 400, hour: 800, tags: ['Conversational', 'Travel Khmer'], status: 'approved',
    bio: "Hi, I'm Bopha. I grew up in Kampong Cham and now study Khmer literature in Phnom Penh. In our first lesson we practise what you need this week: greeting your neighbours, telling the tuk-tuk where to go, asking the price at the market. I speak slowly and I will repeat as many times as you like.",
    experience: 'Two years helping foreign volunteers at my church with daily Khmer.',
    days: [1, 3, 6], hours: ['09:00', '14:00', '18:00'], payout: 'ABA', link: 'https://meet.google.com/kto-demo-bopha',
  },
  {
    email: 'sokha.rith@itc.edu.kh', name: 'Sokha Rith', uni: 'Institute of Technology of Cambodia (ITC)', major: 'Civil Engineering', year: 'Year 3',
    trial: 300, hour: 900, tags: ['Business Khmer', 'Script & Reading'], status: 'approved',
    bio: "Hi, I'm Sokha. Many of my learners work in offices and NGOs, so we practise meetings, emails and polite Khmer for work. If you want to read signs and menus, I can also teach you the Khmer alphabet step by step.",
    experience: 'Tutored high-school students in maths and Khmer for one year.',
    days: [2, 4], hours: ['07:00', '12:00', '19:00'], payout: 'Wing', link: 'https://zoom.us/j/1234567890',
  },
  {
    email: 'sreyneang.chea@num.edu.kh', name: 'Sreyneang Chea', uni: 'National University of Management (NUM)', major: 'Accounting', year: 'Year 2',
    trial: 300, hour: 700, tags: ['Conversational', 'Business Khmer'], status: 'approved',
    bio: "Hi, I'm Sreyneang. I like to teach with real situations: ordering at a coffee shop, talking to your landlord, small talk with colleagues. We laugh a lot, and you will speak from the first minute.",
    experience: 'New on KhmerTutors. I help my younger cousins with their homework every week.',
    days: [2, 4, 0], hours: ['08:00', '17:00', '20:00'], payout: 'Bakong', link: null,
  },
  {
    email: 'vannak.pich@rupp.edu.kh', name: 'Vannak Pich', uni: 'Royal University of Phnom Penh (RUPP)', major: 'English (IFL)', year: 'Year 2',
    trial: 300, hour: 700, tags: ['Travel Khmer', 'Conversational'], status: 'approved',
    bio: "Hi, I'm Vannak. I study English, so I can explain Khmer grammar in simple English when you need it. Good for travellers and people who just moved here.",
    experience: 'Volunteer English teacher at a community school in Takeo.',
    days: [5, 6, 0], hours: ['10:00', '15:00', '19:00'], payout: 'ABA', link: 'https://meet.google.com/kto-demo-vannak',
  },
  {
    email: 'lina.keo@puc.edu.kh', name: 'Lina Keo', uni: 'Pannasastra University of Cambodia (PUC)', major: 'International Relations', year: 'Year 3',
    trial: 500, hour: 1000, tags: ['Script & Reading', 'Conversational'], status: 'approved',
    bio: "Hi, I'm Lina. I help learners who want to read and write Khmer, and families whose children are learning Khmer abroad. We go slowly, one letter group at a time.",
    experience: 'Two years teaching Khmer reading to children of Cambodian families in Australia, online.',
    days: [1, 2, 4], hours: ['17:00', '18:00', '19:00'], payout: 'ABA', link: 'https://zoom.us/j/9876543210',
  },
  {
    email: 'visal.rath@num.edu.kh', name: 'Visal Rath', uni: 'National University of Management (NUM)', major: 'Business Management', year: 'Year 2',
    trial: 350, hour: 850, tags: ['Travel Khmer'], status: 'pending',
    bio: "Hi, I'm Visal. I want to help travellers feel at home in Cambodia.",
    experience: '',
    days: [3, 5], hours: ['13:00', '16:00'], payout: 'Wing', link: null,
  },
];

const DEMO_LEARNERS = [
  { email: 'alex@expatphnompenh.com', name: 'Alex Morgan', roles: ['STUDENT'], goal: 'Daily life' },
  { email: 'sarah.chen@ngo.org', name: 'Sarah Chen', roles: ['STUDENT'], goal: 'Work' },
  { email: 'tom.becker@nomad.dev', name: 'Tom Becker', roles: ['STUDENT'], goal: 'Daily life' },
  { email: 'dara.dual@rupp.edu.kh', name: 'Dara Chan', roles: ['STUDENT', 'TUTOR'], goal: 'Reading and writing' },
];

// [learner, tutor, rating, comment, days ago]
const DEMO_REVIEWS: [string, string, number, string, number][] = [
  ['alex@expatphnompenh.com', 'bopha.seng@rupp.edu.kh', 5, 'Very patient. I can finally tell the tuk-tuk driver where I live.', 9],
  ['tom.becker@nomad.dev', 'bopha.seng@rupp.edu.kh', 5, 'Practical and fun. We practised at the market words I used the same day.', 6],
  ['sarah.chen@ngo.org', 'sokha.rith@itc.edu.kh', 5, 'Exactly what I needed for meetings with our local partners.', 12],
  ['alex@expatphnompenh.com', 'sokha.rith@itc.edu.kh', 4, 'Clear explanations of the alphabet. A bit fast at first, but he slowed down when I asked.', 4],
  ['tom.becker@nomad.dev', 'vannak.pich@rupp.edu.kh', 5, 'Great for a beginner. Explains in simple English.', 3],
];

/** Every sample account's email (lower case). */
export const SAMPLE_EMAILS: string[] = [
  DEMO_LOGINS.admin.email,
  ...DEMO_TUTORS.map((t) => t.email),
  ...DEMO_LEARNERS.map((l) => l.email),
];

async function seedDemoData() {
  // Claim the job: only the server whose insert succeeds loads the sample data.
  const claimed = await queryOne(`INSERT INTO app_flags (key) VALUES ('sample_data') ON CONFLICT DO NOTHING RETURNING key`);
  if (!claimed) return;

  for (const [code, role, max] of [
    ['PILOT-STU-01', 'STUDENT', 30],
    ['PILOT-EXPATS-PP', 'STUDENT', 20],
    ['RUPP-TUTOR-2026', 'TUTOR', 6],
    ['ITC-TUTOR-2026', 'TUTOR', 5],
    ['VIP-PILOT-2026', 'ANY', 50],
  ] as const) {
    await query(`INSERT INTO invite_codes (code, role, max_uses, note) VALUES ($1, $2, $3, 'Demo') ON CONFLICT DO NOTHING`, [code, role, max]);
  }

  if (!(await queryOne(`SELECT 1 FROM users WHERE email = $1`, [DEMO_LOGINS.admin.email]))) {
    await createUser({ email: DEMO_LOGINS.admin.email, password: DEMO_LOGINS.admin.password, name: 'Demo admin', roles: ['ADMIN'] });
  }

  const ids: Record<string, number> = {};
  for (const t of DEMO_TUTORS) {
    const id = await createUser({ email: t.email, password: DEMO_LOGINS.tutor.password, name: t.name, roles: ['TUTOR'] });
    ids[t.email] = id;
    await query(
      `INSERT INTO tutor_profiles (user_id, university, major, year_of_study, bio, focus_tags, trial_price_cents,
         hourly_price_cents, approval_status, payout_method, payout_account, meeting_url, teaching_experience, approved_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, CASE WHEN $9 = 'approved' THEN now() END)
       ON CONFLICT DO NOTHING`,
      [id, t.uni, t.major, t.year, t.bio, t.tags, t.trial, t.hour, t.status, t.payout, 'Sample account 000 111 222', t.link, t.experience]
    );
    for (const wd of t.days) {
      for (const start of t.hours) {
        await query(
          `INSERT INTO availability_slots (tutor_id, weekday, start_time, end_time)
           VALUES ($1, $2, $3::time, $3::time + interval '1 hour') ON CONFLICT DO NOTHING`,
          [id, wd, start]
        );
      }
    }
  }

  for (const s of DEMO_LEARNERS) {
    const id = await createUser({ email: s.email, password: DEMO_LOGINS.learner.password, name: s.name, roles: s.roles });
    ids[s.email] = id;
    await query(`INSERT INTO student_profiles (user_id, goal, level) VALUES ($1, $2, 'beginner') ON CONFLICT DO NOTHING`, [id, s.goal]);
    await query(`INSERT INTO payments (user_id, kind, amount_cents, method, reference) VALUES ($1, 'pilot_credit', 2400, 'pilot_credit', 'Welcome credit')`, [id]);
    if (s.roles.includes('TUTOR')) {
      await query(`INSERT INTO tutor_profiles (user_id, approval_status) VALUES ($1, 'draft') ON CONFLICT DO NOTHING`, [id]);
    }
  }

  // Finished, reviewed lessons, so ratings come from real rows.
  for (const [learner, tutor, rating, comment, daysAgo] of DEMO_REVIEWS) {
    const t = DEMO_TUTORS.find((x) => x.email === tutor)!;
    const b = await queryOne<{ id: number }>(
      `INSERT INTO bookings (student_id, tutor_id, lesson_type, starts_at, duration_minutes, price_cents, status, meeting_url)
       VALUES ($1, $2, 'trial', (date_trunc('day', now() AT TIME ZONE 'Asia/Phnom_Penh') - make_interval(days => $3) + interval '14 hours') AT TIME ZONE 'Asia/Phnom_Penh', 30, $4, 'completed', $5) RETURNING id`,
      [ids[learner], ids[tutor], daysAgo, t.trial, t.link]
    );
    await query(
      `INSERT INTO payments (user_id, booking_id, kind, amount_cents, method, reference) VALUES ($1, $2, 'top_up', $3, 'card', 'Simulated payment (prototype)'),
                                                                                              ($1, $2, 'lesson_payment', -$3::int, 'card', 'Lesson booking')`,
      [ids[learner], b!.id, t.trial]
    );
    await query(`INSERT INTO reviews (booking_id, rating, comment) VALUES ($1, $2, $3)`, [b!.id, rating, comment]);
  }

  // A lesson that already happened but the tutor has not marked yet (shows "Did these lessons happen?").
  await query(
    `INSERT INTO bookings (student_id, tutor_id, lesson_type, starts_at, duration_minutes, price_cents, status, meeting_url)
     VALUES ($1, $2, 'standard', (date_trunc('day', now() AT TIME ZONE 'Asia/Phnom_Penh') - interval '1 day' + interval '14 hours') AT TIME ZONE 'Asia/Phnom_Penh', 60, 800, 'confirmed', $3)`,
    [ids['sarah.chen@ngo.org'], ids['bopha.seng@rupp.edu.kh'], DEMO_TUTORS[0].link]
  );
  // Upcoming lessons, so both dashboards have something to show.
  for (const [learner, tutor, days, type] of [
    ['alex@expatphnompenh.com', 'bopha.seng@rupp.edu.kh', 2, 'standard'],
    ['alex@expatphnompenh.com', 'lina.keo@puc.edu.kh', 4, 'trial'],
    ['tom.becker@nomad.dev', 'bopha.seng@rupp.edu.kh', 5, 'standard'],
  ] as const) {
    const t = DEMO_TUTORS.find((x) => x.email === tutor)!;
    const price = type === 'trial' ? t.trial : t.hour;
    const b = await queryOne<{ id: number }>(
      `INSERT INTO bookings (student_id, tutor_id, lesson_type, starts_at, duration_minutes, price_cents, status, meeting_url)
       VALUES ($1, $2, $3, (date_trunc('day', now() AT TIME ZONE 'Asia/Phnom_Penh') + make_interval(days => $4) + interval '18 hours') AT TIME ZONE 'Asia/Phnom_Penh', $5, $6, 'confirmed', $7) RETURNING id`,
      [ids[learner], ids[tutor], type, days, type === 'trial' ? 30 : 60, price, t.link]
    );
    await query(
      `INSERT INTO payments (user_id, booking_id, kind, amount_cents, method, reference) VALUES ($1, $2, 'top_up', $3, 'paypal', 'Simulated payment (prototype)'),
                                                                                              ($1, $2, 'lesson_payment', -$3::int, 'paypal', 'Lesson booking')`,
      [ids[learner], b!.id, price]
    );
  }

  // A short conversation, so messages are not empty.
  await query(
    `INSERT INTO messages (sender_id, recipient_id, body) VALUES ($1, $2, $3), ($2, $1, $4)`,
    [
      ids['alex@expatphnompenh.com'],
      ids['bopha.seng@rupp.edu.kh'],
      'Hi Bopha, can we practise ordering food next time?',
      'Of course! Bring the name of your favourite dish and we will start from there.',
    ]
  );
  console.log('[DB] Sample data added (development, preview or research prototype).');
}

/**
 * Research prototype: put the sample accounts back to their starting state.
 * Removes everything linked to the sample accounts (lessons, payments, messages, reviews, payouts),
 * including lessons that real testers booked with sample tutors, then loads the sample data again.
 * Accounts that real testers created themselves are kept.
 */
export async function resetSampleData(): Promise<{ removedUsers: number }> {
  const rows = await query<{ id: number }>(`SELECT id FROM users WHERE lower(email) = ANY($1::text[])`, [SAMPLE_EMAILS]);
  const ids = rows.map((r) => r.id);
  if (ids.length) {
    const touched = `SELECT id FROM bookings WHERE student_id = ANY($1::int[]) OR tutor_id = ANY($1::int[])`;
    await query(`DELETE FROM payments WHERE user_id = ANY($1::int[]) OR booking_id IN (${touched})`, [ids]);
    await query(`DELETE FROM payouts WHERE tutor_id = ANY($1::int[])`, [ids]);
    await query(`DELETE FROM bookings WHERE student_id = ANY($1::int[]) OR tutor_id = ANY($1::int[])`, [ids]);
    await query(`DELETE FROM users WHERE id = ANY($1::int[])`, [ids]);
  }
  await query(`DELETE FROM app_flags WHERE key = 'sample_data'`);
  await seedDemoData();
  console.log(`[DB] Sample data reset (${ids.length} sample accounts reloaded).`);
  return { removedUsers: ids.length };
}
