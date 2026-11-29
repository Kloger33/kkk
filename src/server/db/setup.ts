/**
 * Creates/updates the tables, then adds the starting data:
 * - the real admin, from ADMIN_EMAIL / ADMIN_PASSWORD (any letter case);
 * - pilot invite codes, from PILOT_INVITE_CODES ("CODE:ROLE:MAX_USES,CODE:ROLE:MAX_USES");
 * - demo people and lessons, only outside production (or with SEED_DEMO_DATA=true).
 * Safe to run on every cold start: it does nothing when everything is already in place.
 */
import bcrypt from 'bcryptjs';
import { query, queryOne } from './client.js';
import { MIGRATIONS } from './schema.js';

let ready: Promise<void> | null = null;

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
  if (process.env.NODE_ENV !== 'production' || process.env.SEED_DEMO_DATA === 'true') {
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

/** Demo people and lessons, for development and previews only. Passwords are public: never in production. */
async function seedDemoData() {
  const has = await queryOne(`SELECT 1 FROM users WHERE email = 'alex@expatphnompenh.com'`);
  if (has) return;

  for (const [code, role, max] of [
    ['PILOT-STU-01', 'STUDENT', 30],
    ['PILOT-EXPATS-PP', 'STUDENT', 20],
    ['RUPP-TUTOR-2026', 'TUTOR', 6],
    ['ITC-TUTOR-2026', 'TUTOR', 5],
    ['VIP-PILOT-2026', 'ANY', 50],
  ] as const) {
    await query(`INSERT INTO invite_codes (code, role, max_uses, note) VALUES ($1, $2, $3, 'Demo') ON CONFLICT DO NOTHING`, [code, role, max]);
  }

  await createUser({ email: 'admin@khmertutors.com', password: 'AdminPass123!', name: 'Demo admin', roles: ['ADMIN'] });

  const tutors = [
    { email: 'bopha.seng@rupp.edu.kh', name: 'Bopha Seng', uni: 'Royal University of Phnom Penh (RUPP)', major: 'Khmer Literature', year: 'Year 3', trial: 400, hour: 800, tags: ['Conversational', 'Travel Khmer'], status: 'approved' },
    { email: 'sokha.rith@itc.edu.kh', name: 'Sokha Rith', uni: 'Institute of Technology of Cambodia (ITC)', major: 'Civil Engineering', year: 'Year 4', trial: 300, hour: 900, tags: ['Business Khmer', 'Script & Reading'], status: 'approved' },
    { email: 'visal.rath@num.edu.kh', name: 'Visal Rath', uni: 'National University of Management (NUM)', major: 'Business Management', year: 'Year 2', trial: 350, hour: 850, tags: ['Travel Khmer'], status: 'pending' },
  ];
  const tutorIds: number[] = [];
  for (const t of tutors) {
    const id = await createUser({ email: t.email, password: 'TutorPass123!', name: t.name, roles: ['TUTOR'] });
    tutorIds.push(id);
    await query(
      `INSERT INTO tutor_profiles (user_id, university, major, year_of_study, bio, focus_tags, trial_price_cents,
         hourly_price_cents, approval_status, payout_method, payout_account)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'ABA', 'Demo account') ON CONFLICT DO NOTHING`,
      [id, t.uni, t.major, t.year, `Hi, I'm ${t.name.split(' ')[0]}. I teach everyday Khmer with patience and a smile.`, t.tags, t.trial, t.hour, t.status]
    );
    for (const wd of [1, 3, 6]) {
      for (const start of ['09:00', '14:00', '18:00']) {
        await query(
          `INSERT INTO availability_slots (tutor_id, weekday, start_time, end_time)
           VALUES ($1, $2, $3::time, $3::time + interval '1 hour') ON CONFLICT DO NOTHING`,
          [id, wd, start]
        );
      }
    }
  }

  const students = [
    { email: 'alex@expatphnompenh.com', name: 'Alex Morgan', roles: ['STUDENT'] },
    { email: 'sarah.chen@ngo.org', name: 'Sarah Chen', roles: ['STUDENT'] },
    { email: 'dara.dual@rupp.edu.kh', name: 'Dara Chan', roles: ['STUDENT', 'TUTOR'] },
  ];
  for (const s of students) {
    const id = await createUser({ email: s.email, password: 'StudentPass123!', name: s.name, roles: s.roles });
    await query(`INSERT INTO student_profiles (user_id, goal, level) VALUES ($1, 'Daily life', 'beginner') ON CONFLICT DO NOTHING`, [id]);
    await query(`INSERT INTO payments (user_id, kind, amount_cents, method, reference) VALUES ($1, 'pilot_credit', 2400, 'pilot_credit', 'Demo credit')`, [id]);
    if (s.roles.includes('TUTOR')) {
      await query(`INSERT INTO tutor_profiles (user_id, approval_status) VALUES ($1, 'draft') ON CONFLICT DO NOTHING`, [id]);
    }
  }

  // One finished, reviewed lesson so ratings come from real rows.
  const alex = (await queryOne<{ id: number }>(`SELECT id FROM users WHERE email = 'alex@expatphnompenh.com'`))!.id;
  const b = await queryOne<{ id: number }>(
    `INSERT INTO bookings (student_id, tutor_id, lesson_type, starts_at, duration_minutes, price_cents, status)
     VALUES ($1, $2, 'trial', now() - interval '3 days', 30, 400, 'completed') RETURNING id`,
    [alex, tutorIds[0]]
  );
  await query(`INSERT INTO payments (user_id, booking_id, kind, amount_cents, reference) VALUES ($1, $2, 'lesson_payment', -400, 'Demo lesson')`, [alex, b!.id]);
  await query(`INSERT INTO reviews (booking_id, rating, comment) VALUES ($1, 5, 'Very patient. I can finally order coffee in Khmer.')`, [b!.id]);
  console.log('[DB] Demo data added (development only).');
}
