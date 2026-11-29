# KhmerTutors Online backend

The backend is one Express app (`api/index.ts`) that Vercel runs as a serverless function at `/api/*`.
Data lives in **Postgres**: Neon in production (connected through Vercel Storage), and an
in-process Postgres (PGlite) for local development and tests.

| File | What it does |
| --- | --- |
| `src/server/db/schema.ts` | Tables, relationships and rules (migrations) |
| `src/server/db/setup.ts` | Creates tables once per cold start; adds the admin, invite codes and (dev only) demo data |
| `src/server/db/client.ts` | Connects to Neon (`DATABASE_URL`) or PGlite |
| `src/server/auth.ts` | Passwords, login tokens, role checks, rate limiting |
| `src/server/routes.ts` | Every API endpoint |
| `tests/api.e2e.ts` | 43 end-to-end checks of all three roles. Run `npm run test:api` |

## People and roles

Every person has **one account** (`users`). What they can do comes from their **roles** in
`user_roles`, and one person can hold several:

| Role | Who | Can |
| --- | --- | --- |
| `STUDENT` | Learners | Browse tutors, book and cancel lessons, review completed lessons, message their tutors |
| `TUTOR` | Teachers (Cambodian university students) | Apply, set prices and opening hours, mark lessons done, request payouts, message their students |
| `ADMIN` | KTO team | Approve tutors, manage users and roles, invite codes, payouts, see the audit log |

Nobody can sign up as an admin. Admins are created from `ADMIN_EMAIL` / `ADMIN_PASSWORD`,
or given the role by another admin. An admin can't remove their own admin role.

## Relationships

```
users ─┬─< user_roles                    one person, one or more roles
       ├── student_profiles   (0 or 1)   goal, level
       ├── tutor_profiles     (0 or 1)   university, prices, approval ─┬─< availability_slots
       │                                                               └─< payouts
       ├─< bookings (as student) >──── tutor_profiles                  one student + one tutor + one time
       │      ├── reviews  (0 or 1)      only after the lesson is completed
       │      └─< payments               ledger in cents: credit, lesson payment, refund
       ├─< messages (sender / recipient) only between people who share a lesson
       └─< audit_logs (admin actions)
invite_codes ─< users                    which code each person signed up with
```

Rules the database itself enforces:
- Email is unique and stored in lowercase.
- A tutor can't be booked twice at the same time (cancelled lessons free the slot).
- A student can't book themselves; one review per lesson; ratings 1 to 5.
- Money is whole cents, so there are no rounding errors.
- Ratings and lesson counts are computed from real reviews and bookings (`tutor_stats` view), never typed in.

## Endpoints

All responses are JSON with `success: true|false`. Logged-in requests send `Authorization: Bearer <token>`.

**Public:** `GET /api/health`, `GET /api/tutors` (`?focus=&max_price=`), `GET /api/tutors/:id`

**Account:** `POST /api/auth/register` `{ name, email, password, role: STUDENT|TUTOR, invite_code }`,
`POST /api/auth/login`, `GET /api/auth/me`

**Student:** `GET /api/student/dashboard`, `POST /api/student/bookings` `{ tutor_id, starts_at, lesson_type: trial|standard }`,
`POST /api/student/bookings/:id/review` `{ rating, comment }`, `POST /api/student/wallet/topup` (pilot credit)

**Tutor:** `GET /api/tutor/dashboard`, `POST /api/tutor/onboarding`, `PUT /api/tutor/availability` `{ slots: [{ weekday, start_time, end_time }] }`,
`POST /api/tutor/bookings/:id/complete`, `POST /api/tutor/payouts` `{ amount }`

**Both:** `POST /api/bookings/:id/cancel` (refunds the student), `GET /api/messages`, `GET /api/messages/with/:userId`, `POST /api/messages` `{ recipient_id, body }`

**Admin:** `GET /api/admin/stats`, `GET /api/admin/users` (`?role=`), `POST /api/admin/users/:id/status`,
`PUT /api/admin/users/:id/roles` `{ roles: [...] }`, `GET /api/admin/tutors/pending`, `POST /api/admin/tutors/:id/approval`,
`GET /api/admin/bookings`, `POST /api/admin/reviews/:id/hide`, `GET|POST /api/admin/invite-codes`,
`GET /api/admin/payouts`, `POST /api/admin/payouts/:id/status`, `GET /api/admin/audit-logs`

## Settings (Vercel → Settings → Environment Variables)

| Name | Needed | What it is |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Added automatically when Neon is connected in Vercel → Storage |
| `JWT_SECRET` | Yes | Signs login tokens (32+ characters) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Yes | The first admin account (password 12+ characters) |
| `PILOT_INVITE_CODES` | For the pilot | `CODE:ROLE:MAX_USES,...` e.g. `KTO-STU-7Q2M:STUDENT:30` |
| `REQUIRE_INVITE` | No | Set to `false` to open sign-up to everyone |
| `SEED_DEMO_DATA` | No | `true` adds demo people (public passwords). Never in production |

## Local development

`npm run dev` starts the site and API with an in-memory database and demo data.
Set `PGLITE_DATA_DIR=./data/pglite` to keep local data between restarts.
