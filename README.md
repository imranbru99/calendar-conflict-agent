# Meridian

Autonomous calendar conflict resolver. People keep calendars and events in this app. A scan finds real overlaps and, when the resolver is on, proposes a new slot for the lower-priority event inside working hours. The owner accepts or rejects it. Nothing moves until then.

There is no Google or Outlook connection and no paid API.

## Setup

```bash
cd apps/calendar-conflict-agent
npm install
npx prisma db push
npm run db:seed
npm run build
npm run dev
```

The database is SQLite at `prisma/dev.db`. Copy `.env.example` to `.env` if you need a fresh secret. `JWT_SECRET` must be at least 32 characters.

## Accounts

| Role | Email | Password |
| --- | --- | --- |
| Administrator | admin@calendar.test | Admin12345! |
| Staff | staff@calendar.test | Staff12345! |
| Member | user@calendar.test | User12345! |

Staff can open the console, run jobs, and edit content. Staff cannot delete users, assign roles, or edit role permissions. Those checks are stored in the database and enforced on the server.

## What the seed proves

Priya, Jonah, and Nadia each have a confirmed overlap. A draft called Sketch review overlaps a protected meeting and does not become a conflict. The seed queues `CONFLICT_SCAN`, runs it, and refuses to finish unless four proposals land inside 09:00–17:00 on a weekday without touching the event that should stay.

## Resolver

- Priority 1 is protected. Priority 5 is movable. Equal priority moves the later event.
- Confirmed events on the same person’s calendars are compared. Different people do not conflict.
- Proposed events are drafts. They do not open conflicts and do not block a slot.
- Working hours default to 09:00–17:00, Monday–Friday (`workStart`, `workEnd`, `workDays`). The search step is 15 minutes, out to `resolveHorizonDays` (14).
- `resolverEnabled` is the feature flag. Off: overlaps are still recorded, new proposals are not. On: the scan files a pending proposal.
- Accept writes the new start and end. Reject leaves the events and will not offer that exact slot again. Ignore keeps the pair out of later proposals until it is reopened.
- Saving or deleting an event scans that owner immediately. The same function runs from the job queue.

Times use the server clock so the grid and the working-hours fence stay aligned. The profile time zone is stored and is not applied to the grid.

## Jobs

```bash
npm run jobs
```

That command processes pending rows in the `Job` table. Administrators and staff can also queue `CONFLICT_SCAN` and run it from **Admin → Jobs**. The handler is `CONFLICT_SCAN` only.

## Routes

Public: `/`, `/features`, `/pricing`, `/blog`, `/blog/[slug]`, `/about`, `/contact`, `/privacy`, `/terms`, `/login`, `/register`.

Signed in: `/dashboard`, `/week`, `/calendars`, `/calendars/new`, `/calendars/[id]`, `/calendars/[id]/edit`, `/events`, `/events/new`, `/events/[id]`, `/events/[id]/edit`, `/conflicts`, `/conflicts/[id]`, `/notifications`, `/profile`.

Admin: `/admin`, `/admin/calendars`, `/admin/events`, `/admin/conflicts`, `/admin/proposals`, `/admin/users`, `/admin/roles`, `/admin/permissions`, `/admin/notifications`, `/admin/audit`, `/admin/jobs`, `/admin/settings`, `/admin/blog`, `/admin/contacts`, `/admin/testimonials`, `/admin/pricing`, `/admin/media`.

CSV: `/api/events/export` (your events, or every event if you have `export.csv`).

Errors: `src/app/error.tsx` for a failed view, and `/server-error` for the stable server-error page. Unknown URLs use `not-found.tsx`.

## Models

User, Role, Permission, RolePermission, Calendar, Event, Conflict, Proposal, Notification, AuditLog, MediaAsset, Setting, BlogPost, ContactMessage, Testimonial, PricingPlan, Job.

## Contact

Imran Ahmed
Email: me@imrandev.bd
GitHub: https://github.com/imranbru99
