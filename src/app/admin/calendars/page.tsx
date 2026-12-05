import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";

export const metadata = { title: "Calendars" };

export default async function AdminCalendarsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const calendars = await prisma.calendar.findMany({
    include: { owner: true, _count: { select: { events: true } } },
    orderBy: { name: "asc" },
  });
  return (
    <>
      <PageIntro title="Calendars" lede="Every calendar in the workspace.">
        <Link className="btn btn-primary" href="/admin/calendars/new">New calendar</Link>
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Name</th><th>Owner</th><th>Events</th></tr></thead>
          <tbody>
            {calendars.map((calendar) => (
              <tr key={calendar.id}>
                <td><Link href={`/admin/calendars/${calendar.id}`}>{calendar.name}</Link></td>
                <td>{calendar.owner.name}</td>
                <td>{calendar._count.events}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
