import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { calendarScope, conflictScope, eventScope, hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { isResolverEnabled } from "@/lib/settings";
import { first } from "@/lib/query";
import { addDays, formatRange, priorityLabel, startOfDay } from "@/lib/format";
import { Flash, PageIntro } from "@/components/ui";
import { acceptProposal, rejectProposal } from "@/server/conflict-actions";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const now = new Date();
  const horizon = addDays(startOfDay(now), 14);
  const [resolverOn, calendars, upcoming, conflicts, pending] = await Promise.all([
    isResolverEnabled(),
    prisma.calendar.count({ where: calendarScope(user) }),
    prisma.event.findMany({
      where: { ...eventScope(user), end: { gte: now }, start: { lte: horizon } },
      include: { calendar: true },
      orderBy: { start: "asc" },
      take: 8,
    }),
    prisma.conflict.count({ where: { ...conflictScope(user), status: { in: ["open", "proposed"] } } }),
    prisma.proposal.findMany({
      where: { status: "pending", event: eventScope(user) },
      include: { event: true, conflict: true },
      orderBy: { newStart: "asc" },
      take: 6,
    }),
  ]);

  return (
    <>
      <PageIntro kicker="Desk" title={`Hello, ${user.name.split(" ")[0]}`} lede="Overlaps on your calendars, and the slots waiting for a yes or a no.">
        <Link className="btn btn-primary" href="/week">Open the week</Link>
        <Link className="btn btn-secondary" href="/conflicts">Conflict desk</Link>
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      {!resolverOn ? (
        <p className="banner banner-bad">The resolver is off. Overlaps are still listed, and new slots are not being filed until an administrator turns it on.</p>
      ) : null}
      <div className="grid-3" style={{ marginBottom: "1rem" }}>
        <div className="card stat"><span className="muted">Calendars</span><b>{calendars}</b></div>
        <div className="card stat"><span className="muted">Open conflicts</span><b>{conflicts}</b></div>
        <div className="card stat"><span className="muted">Pending proposals</span><b>{pending.length}</b></div>
      </div>
      <div className="grid-2">
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Next two weeks</h2>
          {upcoming.length === 0 ? <p className="muted">No events in the next 14 days.</p> : null}
          <ul className="stack" style={{ listStyle: "none", padding: 0 }}>
            {upcoming.map((event) => (
              <li key={event.id}>
                <Link href={`/events/${event.id}`}><strong>{event.title}</strong></Link>
                <div className="muted">{formatRange(event.start, event.end)} · {event.calendar.name} · {priorityLabel(event.priority)}</div>
              </li>
            ))}
          </ul>
        </section>
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Waiting on you</h2>
          {pending.length === 0 ? <p className="muted">No proposal is waiting. Run a scan from the conflict desk if you just changed an event.</p> : null}
          <div className="stack">
            {pending.map((proposal) => (
              <div key={proposal.id}>
                <strong>{proposal.event.title}</strong>
                <div className="muted">{formatRange(proposal.newStart, proposal.newEnd)}</div>
                <div className="cluster" style={{ marginTop: "0.4rem" }}>
                  <form action={acceptProposal}>
                    <input type="hidden" name="proposalId" value={proposal.id} />
                    <input type="hidden" name="returnTo" value="/dashboard" />
                    <button className="btn btn-primary btn-small" type="submit">Accept</button>
                  </form>
                  <form action={rejectProposal}>
                    <input type="hidden" name="proposalId" value={proposal.id} />
                    <input type="hidden" name="returnTo" value="/dashboard" />
                    <button className="btn btn-secondary btn-small" type="submit">Reject</button>
                  </form>
                  <Link className="nav-link" href={`/conflicts/${proposal.conflictId}`}>Details</Link>
                </div>
              </div>
            ))}
          </div>
          {hasPerm(user, "admin.access") ? <p><Link href="/admin">Open the console</Link></p> : null}
        </section>
      </div>
    </>
  );
}
