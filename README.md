# Forma — a Typeform-style form builder

A reference implementation inspired by **Typeform**. This is an original, locally
runnable form builder with real authentication, permissions, workflows,
conditional logic, response storage, analytics and CSV export. It uses no real
external services — see [Simulation boundary](#simulation-boundary).

## Features

- **Form builder** — eight answer types (short text, long text, email, number,
  single choice, multiple choice, rating, date), required flags, options,
  rating scale, drag-free ordering, duplicate form, and draft/published/closed
  lifecycle.
- **Conditional logic** — show or hide a question based on an earlier answer
  (`equals`, `not_equals`, `contains`, `is_answered`, `greater_than`,
  `less_than`). Rules cascade when a parent question is hidden.
- **Public fill experience** — one question at a time, progress bar, keyboard
  friendly, per-type validation, resumable sessions, partial submissions and a
  thank-you page.
- **Analytics** — views, completion rate, per-question distributions and
  averages, individual response browsing, activity feed and CSV export.
- **Accounts** — bcrypt password hashes, JWT in an HTTP-only cookie, guarded
  workspace, and owner-scoped authorization on every form mutation.

## Stack

Next.js 16.4.6 App Router, React 19.3, Tailwind 4, TypeScript, MongoDB +
Mongoose 9, bcryptjs, `jose` JWT, zod 4. Async `cookies()`, `params` and
`searchParams`; route handlers typed with `RouteContext<'/api/...'>`; lint runs
through the ESLint CLI (`next lint` no longer exists).

## Setup

```bash
npm install
cp .env.example .env.local   # .env.local is already provided for the demo
mongod --dbpath /path/to/data # MongoDB must be running locally
npm run seed                 # wipes and rebuilds ONLY the typeform_ref database
npm run dev                  # http://localhost:3226
```

Environment variables (`.env.example`):

| Variable | Purpose | Default |
| --- | --- | --- |
| `MONGODB_URI` | MongoDB connection; database must be `typeform_ref` for seeding | `mongodb://127.0.0.1:27017/typeform_ref` |
| `JWT_SECRET` | HS256 signing secret for session cookies | dev-only string (replace in production) |
| `PORT` | Local port used by the demo | `3226` |

Seed output: 3 users, 6 forms, 21 questions, 18 responses, 4 local adapter
events. Passwords are all `password123`. Re-running `npm run seed` is safe — it
drops only `typeform_ref` and recreates data and indexes.

Demo accounts:

| Email | Password | Owns |
| --- | --- | --- |
| `maya@example.com` | `password123` | Feedback, meetup, pulse, untitled draft |
| `jonas@example.com` | `password123` | Product waitlist |
| `priya@example.com` | `password123` | Closed onboarding form |

## Local deploy

```bash
npm run build && npm start -- -p 3226
```

Verification commands: `npm run lint`, `npm run typecheck`, `npm run build`,
`npm run seed`.

## API

All `/api/forms/**` routes require the session cookie and are owner-scoped.
`/api/f/**` routes are public by design.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Create account, set session (409 on duplicate email) |
| POST | `/api/auth/login` | Sign in (401 on bad credentials) |
| POST | `/api/auth/logout` | Clear session cookie |
| GET | `/api/auth/me` | Current account |
| GET | `/api/forms` | List forms: `q`, `status`, `sort`, `page`, `limit` (max 50) |
| POST | `/api/forms` | Create a draft form |
| GET | `/api/forms/:id` | Form with questions |
| PATCH | `/api/forms/:id` | Update title, description, theme, settings |
| DELETE | `/api/forms/:id` | Delete form and its child data |
| POST | `/api/forms/:id/publish` | Publish (rejects empty forms and invalid logic) |
| POST | `/api/forms/:id/close` | Stop accepting responses |
| POST | `/api/forms/:id/reopen` | Reopen a closed form |
| POST | `/api/forms/:id/duplicate` | Clone form and questions, remapping logic ids |
| POST | `/api/forms/:id/questions` | Append a question |
| PATCH | `/api/forms/:id/questions/:qid` | Edit a question |
| DELETE | `/api/forms/:id/questions/:qid` | Delete; keeps historical answers, clears dependent logic |
| POST | `/api/forms/:id/questions/reorder` | Set full question order (validates logic dependencies) |
| GET | `/api/forms/:id/analytics` | Views, completion rate, per-question breakdown |
| GET | `/api/forms/:id/responses` | Paginated response sessions (`status` filter) |
| GET | `/api/forms/:id/export` | CSV download |
| GET | `/api/forms/:id/activity` | Local notifier/webhook deliveries |
| GET | `/api/f/:slug` | Public form definition (increments views atomically) |
| POST | `/api/f/:slug/responses` | Submit partial or complete answers (403 when closed/draft) |
| GET | `/api/f/:slug/session?sessionId=` | Resume a saved session |

Edge cases handled: publishing an empty form (400), duplicate option text
(400), logic referencing a missing or later question (400), submitting to a
closed or draft form (403), partial responses (stored and resumable), invalid
answer types (400 with the failing question), and deleting a question that has
responses (answers are retained for analytics/CSV and marked as removed
answers, dependent logic is cleared, remaining questions are reindexed).

## Simulation boundary

No real external service is contacted. There is no Stripe, Twilio, AWS, Google
Calendar/Maps, Zoom, WebRTC or email provider integration, and no outbound
network request from an adapter. Two side-effect boundaries are simulated by
local adapters behind swappable interfaces:

| Interface | Local implementation | Swap path |
| --- | --- | --- |
| `ResponseNotifier` in `lib/adapters/notifier.ts` | `LocalResponseNotifier` writes a delivery record to the `notifications` collection, visible in the Results → Activity panel with a **Local simulation** badge. | Implement `ResponseNotifier` with your provider SDK (e.g., Resend/SendGrid) using an env API key, then replace the exported `responseNotifier` singleton. The payload already carries form title, session id, answer count and timestamp. |
| `WebhookDispatcher` in `lib/adapters/webhooks.ts` | `LocalWebhookDispatcher` stores the event (`form.published`, `form.closed`, `response.completed`) verbatim in the same collection. | Implement `WebhookDispatcher` with `fetch(endpoint, { method: 'POST', headers: { 'X-Forma-Signature': hmac(...) }, body: JSON.stringify(event) })`, read endpoint/secret from env, add retries/idempotency, and replace the exported `webhooks` singleton. |

Sessions are stored in the respondent's `localStorage`; there is no external
analytics or tracking service. CSV files are generated in-process and served
directly — nothing is uploaded to object storage.

## Visual identity

Warm paper background (`#fbf8f3`), deep ink (`#1b2430`), persimmon accent
(`#e4573d`), moss secondary (`#2f6f62`), editorial serif display type with a
system sans body, 14px radii, quiet ruled borders, and a hand-built inline SVG
icon set. The workspace uses a left rail with recent forms; the builder uses a
question-first canvas with a settings rail; the public form is a centred,
large-type conversational view. No emoji are used as icons.

## Data model

`User` (unique email, hashed password), `Form` (owner, status, theme, settings,
unique public slug, atomic `viewsCount`), `Question` (type, order, options,
rating max, conditional logic, unique `{form, order}`), `Response` (session id,
answers, partial/complete, unique `{form, sessionId}`) and `Notification`
(adapter deliveries). Sort and filter paths are indexed, including
`{owner, updatedAt}`, `{form, startedAt}`, `{form, status}` and text indexes on
form title/description.

## Known limitations

- Notifications and webhooks are recorded locally, never delivered externally.
- No OAuth, password reset, multi-user workspaces or rate limiting; JWT secret
  must be replaced before any real deployment.
- One conditional rule per question, and rules may only reference earlier
  questions.
- CSV export is capped at 5,000 most recent responses per download.
- Deleted questions leave their historical answers in responses by design;
  they appear as "Removed question" in response browsing and are excluded from
  the per-question breakdown.
- Public responses do not require authentication (intentional), so a session id
  is the only resume key.

## Top improvements

1. Real email/webhook adapters with signed deliveries and retry queues.
2. Multi-condition logic groups (`AND`/`OR`) and branching previews.
3. Stronger respondent identity and rate limiting for public forms.
