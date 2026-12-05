import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { first } from "@/lib/query";
import { formatRange, priorityLabel } from "@/lib/format";
import { Flash, PageIntro, StatusBadge } from "@/components/ui";

export const metadata = { title: "Events" };

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const events = await prisma.event.findMany({
    include: { calendar: { include: { owner: true } } },
    orderBy: { start: "desc" },
    take: 200,
  });
  return (
    <>
      <PageIntro title="Events" lede="Every event, including drafts.">
        <Link className="btn btn-primary" href="/admin/events/new">New event</Link>
        <a className="btn btn-secondary" href="/api/events/export">CSV</a>
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Title</th><th>When</th><th>Owner</th><th>Priority</th><th>Status</th></tr></thead>
          <tbody>
            {events.map((event) => (
              <tr key={event.id}>
                <td><Link href={`/admin/events/${event.id}`}>{event.title}</Link></td>
                <td>{formatRange(event.start, event.end)}</td>
                <td>{event.calendar.owner.name}</td>
                <td>{priorityLabel(event.priority)}</td>
                <td><StatusBadge status={event.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
