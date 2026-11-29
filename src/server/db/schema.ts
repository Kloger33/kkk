/**
 * KhmerTutors Online database schema (Postgres).
 *
 * One account per person (users). What a person can do is decided by their roles
 * (user_roles: ADMIN, STUDENT, TUTOR), and a person can hold more than one.
 * Each role that needs extra data has its own profile table:
 *   users 1 ── 0..1 student_profiles
 *   users 1 ── 0..1 tutor_profiles  1 ── * availability_slots
 * A booking always links one student to one tutor at one time:
 *   users (student) 1 ── * bookings * ── 1 tutor_profiles
 *   bookings 1 ── 0..1 reviews          (only the student who took the lesson can review)
 *   bookings 1 ── * payments            (money is a ledger, in cents)
 * Also: messages between two users, payouts to tutors, invite codes, and an audit log
 * of admin actions.
 *
 * Statements run in order. Each migration runs once; the version is stored in
 * schema_migrations, so a cold start costs a single query when nothing changed.
 */

export interface Migration {
  version: number;
  name: string;
  statements: string[];
}

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: 'core schema: users, roles, profiles, bookings, reviews, payments, messages',
    statements: [
      `CREATE TABLE IF NOT EXISTS invite_codes (
        code        TEXT PRIMARY KEY CHECK (code = upper(code) AND length(code) BETWEEN 4 AND 40),
        role        TEXT NOT NULL CHECK (role IN ('STUDENT', 'TUTOR', 'ANY')),
        max_uses    INTEGER CHECK (max_uses IS NULL OR max_uses > 0),
        uses        INTEGER NOT NULL DEFAULT 0 CHECK (uses >= 0),
        expires_at  TIMESTAMPTZ,
        note        TEXT,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      )`,

      `CREATE TABLE IF NOT EXISTS users (
        id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        email          TEXT NOT NULL UNIQUE CHECK (email = lower(email) AND position('@' IN email) > 1),
        password_hash  TEXT NOT NULL,
        name           TEXT NOT NULL CHECK (length(trim(name)) > 0),
        phone          TEXT,
        avatar_url     TEXT,
        status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'banned')),
        timezone       TEXT NOT NULL DEFAULT 'Asia/Phnom_Penh',
        language       TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'km')),
        invite_code    TEXT REFERENCES invite_codes(code) ON DELETE SET NULL,
        created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
      )`,

      `CREATE TABLE IF NOT EXISTS user_roles (
        user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role        TEXT NOT NULL CHECK (role IN ('ADMIN', 'STUDENT', 'TUTOR')),
        granted_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, role)
      )`,

      `CREATE TABLE IF NOT EXISTS student_profiles (
        user_id     INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        goal        TEXT,
        level       TEXT NOT NULL DEFAULT 'beginner' CHECK (level IN ('beginner', 'elementary', 'intermediate', 'advanced')),
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      )`,

      `CREATE TABLE IF NOT EXISTS tutor_profiles (
        user_id             INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        university          TEXT NOT NULL DEFAULT '',
        major               TEXT NOT NULL DEFAULT '',
        year_of_study       TEXT NOT NULL DEFAULT '',
        bio                 TEXT NOT NULL DEFAULT '',
        video_url           TEXT,
        focus_tags          TEXT[] NOT NULL DEFAULT '{}',
        trial_price_cents   INTEGER NOT NULL DEFAULT 300 CHECK (trial_price_cents BETWEEN 0 AND 10000),
        hourly_price_cents  INTEGER NOT NULL DEFAULT 800 CHECK (hourly_price_cents BETWEEN 0 AND 20000),
        approval_status     TEXT NOT NULL DEFAULT 'draft' CHECK (approval_status IN ('draft', 'pending', 'approved', 'rejected')),
        rejection_reason    TEXT,
        student_id_doc_url  TEXT,
        payout_method       TEXT CHECK (payout_method IN ('ABA', 'Bakong', 'Wing')),
        payout_account      TEXT,
        approved_by         INTEGER REFERENCES users(id) ON DELETE SET NULL,
        approved_at         TIMESTAMPTZ,
        created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
      )`,

      `CREATE TABLE IF NOT EXISTS availability_slots (
        id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        tutor_id    INTEGER NOT NULL REFERENCES tutor_profiles(user_id) ON DELETE CASCADE,
        weekday     SMALLINT NOT NULL CHECK (weekday BETWEEN 0 AND 6),
        start_time  TIME NOT NULL,
        end_time    TIME NOT NULL,
        CHECK (end_time > start_time),
        UNIQUE (tutor_id, weekday, start_time)
      )`,

      `CREATE TABLE IF NOT EXISTS bookings (
        id                INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        student_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        tutor_id          INTEGER NOT NULL REFERENCES tutor_profiles(user_id) ON DELETE RESTRICT,
        lesson_type       TEXT NOT NULL CHECK (lesson_type IN ('trial', 'standard')),
        starts_at         TIMESTAMPTZ NOT NULL,
        duration_minutes  INTEGER NOT NULL CHECK (duration_minutes IN (30, 60)),
        price_cents       INTEGER NOT NULL CHECK (price_cents >= 0),
        status            TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'completed', 'cancelled', 'no_show')),
        meeting_url       TEXT,
        cancelled_by      INTEGER REFERENCES users(id) ON DELETE SET NULL,
        cancel_reason     TEXT,
        created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
        CHECK (student_id <> tutor_id)
      )`,
      // A tutor can't be booked twice for the same start time (cancelled lessons free the slot).
      `CREATE UNIQUE INDEX IF NOT EXISTS bookings_tutor_slot_unique
         ON bookings (tutor_id, starts_at) WHERE status IN ('confirmed', 'completed')`,
      `CREATE INDEX IF NOT EXISTS bookings_student_idx ON bookings (student_id, starts_at DESC)`,

      `CREATE TABLE IF NOT EXISTS reviews (
        id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        booking_id  INTEGER NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
        rating      SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
        comment     TEXT NOT NULL DEFAULT '' CHECK (length(comment) <= 2000),
        hidden      BOOLEAN NOT NULL DEFAULT false,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      )`,

      `CREATE TABLE IF NOT EXISTS payments (
        id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        booking_id    INTEGER REFERENCES bookings(id) ON DELETE SET NULL,
        kind          TEXT NOT NULL CHECK (kind IN ('top_up', 'lesson_payment', 'refund', 'pilot_credit')),
        amount_cents  INTEGER NOT NULL CHECK (amount_cents <> 0),
        method        TEXT NOT NULL DEFAULT 'pilot_credit' CHECK (method IN ('pilot_credit', 'ABA', 'KHQR', 'card')),
        status        TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed')),
        reference     TEXT,
        created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX IF NOT EXISTS payments_user_idx ON payments (user_id, created_at DESC)`,

      `CREATE TABLE IF NOT EXISTS payouts (
        id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        tutor_id      INTEGER NOT NULL REFERENCES tutor_profiles(user_id) ON DELETE RESTRICT,
        amount_cents  INTEGER NOT NULL CHECK (amount_cents > 0),
        method        TEXT NOT NULL CHECK (method IN ('ABA', 'Bakong', 'Wing')),
        account       TEXT NOT NULL,
        status        TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'paid', 'rejected')),
        processed_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
        processed_at  TIMESTAMPTZ,
        created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
      )`,

      `CREATE TABLE IF NOT EXISTS messages (
        id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        sender_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        recipient_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        body          TEXT NOT NULL CHECK (length(trim(body)) > 0 AND length(body) <= 4000),
        read_at       TIMESTAMPTZ,
        created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
        CHECK (sender_id <> recipient_id)
      )`,
      `CREATE INDEX IF NOT EXISTS messages_pair_idx ON messages (LEAST(sender_id, recipient_id), GREATEST(sender_id, recipient_id), created_at)`,

      `CREATE TABLE IF NOT EXISTS audit_logs (
        id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        actor_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
        action       TEXT NOT NULL,
        target_type  TEXT,
        target_id    TEXT,
        details      JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
      )`,

      // Ratings and lesson counts are always computed from real reviews and bookings.
      `CREATE OR REPLACE VIEW tutor_stats AS
        SELECT tp.user_id AS tutor_id,
               COUNT(DISTINCT b.id) FILTER (WHERE b.status = 'completed') AS lessons_completed,
               COUNT(r.id) FILTER (WHERE NOT r.hidden)                   AS reviews_count,
               ROUND(AVG(r.rating) FILTER (WHERE NOT r.hidden), 2)       AS rating
          FROM tutor_profiles tp
          LEFT JOIN bookings b ON b.tutor_id = tp.user_id
          LEFT JOIN reviews  r ON r.booking_id = b.id
         GROUP BY tp.user_id`,
    ],
  },
  {
    version: 2,
    name: 'lesson links, teaching experience, card and PayPal payments',
    statements: [
      // The tutor's own Zoom or Google Meet link, copied onto each new booking.
      `ALTER TABLE tutor_profiles ADD COLUMN IF NOT EXISTS meeting_url TEXT`,
      `ALTER TABLE tutor_profiles ADD COLUMN IF NOT EXISTS teaching_experience TEXT NOT NULL DEFAULT ''`,
      `ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_method_check`,
      // Wrapped so two servers starting at the same moment cannot trip over each other.
      `DO $$ BEGIN
         ALTER TABLE payments ADD CONSTRAINT payments_method_check
           CHECK (method IN ('pilot_credit', 'ABA', 'KHQR', 'card', 'paypal'));
       EXCEPTION WHEN duplicate_object THEN NULL;
       END $$`,
    ],
  },
  {
    version: 3,
    name: 'one-time setup flags',
    statements: [
      // Lets exactly one server claim a one-time job (like loading sample data), even if several start together.
      `CREATE TABLE IF NOT EXISTS app_flags (
        key         TEXT PRIMARY KEY,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      )`,
      `INSERT INTO app_flags (key)
         SELECT 'sample_data' WHERE EXISTS (SELECT 1 FROM users WHERE email = 'alex@expatphnompenh.com')
         ON CONFLICT DO NOTHING`,
      // Clean up a doubled welcome credit from two servers loading sample data at once.
      `DELETE FROM payments p USING payments q
        WHERE p.reference = 'Welcome credit' AND q.reference = 'Welcome credit'
          AND p.user_id = q.user_id AND p.kind = 'pilot_credit' AND q.kind = 'pilot_credit' AND p.id > q.id`,
    ],
  },
];

export const SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;
