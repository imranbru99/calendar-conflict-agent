import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { eventScope } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { formatRange, priorityLabel } from "@/lib/format";
import { Flash, PageIntro, StatusBadge } from "@/components/ui";

export const metadata = { title: "Events" };

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const q = first(query.q).slice(0, 80);
  const events = await prisma.event.findMany({
    where: {
      ...eventScope(user),
      ...(q ? { title: { contains: q } } : {}),
    },
    include: { calendar: { include: { owner: true } } },
    orderBy: { start: "desc" },
    take: 200,
  });
  return (
    <>
      <PageIntro kicker="Events" title="Events" lede="Confirmed events can conflict. Proposed events are drafts and stay out of the scan.">
        <Link className="btn btn-primary" href="/events/new">New event</Link>
        <a className="btn btn-secondary" href="/api/events/export">Download CSV</a>
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <form className="cluster" style={{ marginBottom: "1rem" }}>
        <input className="input" name="q" defaultValue={q} placeholder="Search titles" aria-label="Search titles" />
        <button className="btn btn-secondary" type="submit">Search</button>
      </form>
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Title</th><th>When</th><th>Calendar</th><th>Priority</th><th>Status</th></tr></thead>
          <tbody>
            {events.map((event) => (
              <tr key={event.id}>
                <td><Link href={`/events/${event.id}`}>{event.title}</Link></td>
                <td>{formatRange(event.start, event.end)}</td>
                <td>{event.calendar.name}<div className="muted">{event.calendar.owner.name}</div></td>
                <td>{priorityLabel(event.priority)}</td>
                <td><StatusBadge status={event.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {events.length === 0 ? <p className="muted">No events match.</p> : null}
      </div>
    </>
  );
}
