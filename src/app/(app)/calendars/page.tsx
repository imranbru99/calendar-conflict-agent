import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { calendarScope } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";

export const metadata = { title: "Calendars" };

export default async function CalendarsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const calendars = await prisma.calendar.findMany({
    where: calendarScope(user),
    include: { owner: true, _count: { select: { events: true } } },
    orderBy: { name: "asc" },
  });
  return (
    <>
      <PageIntro kicker="Calendars" title="Your calendars" lede="Overlaps are checked across every calendar you own, because you cannot be in two rooms.">
        <Link className="btn btn-primary" href="/calendars/new">New calendar</Link>
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="grid-2">
        {calendars.map((calendar) => (
          <article className="card" key={calendar.id}>
            <p className="cluster"><span className="swatch" style={{ background: calendar.color }} /> <strong>{calendar.name}</strong></p>
            <p>{calendar.description || "No description yet."}</p>
            <p className="muted">{calendar._count.events} events · {calendar.owner.name}</p>
            <Link className="btn btn-secondary btn-small" href={`/calendars/${calendar.id}`}>Open</Link>
          </article>
        ))}
      </div>
      {calendars.length === 0 ? <p className="card">No calendars yet. Create one and add the events that have to share the week.</p> : null}
    </>
  );
}
