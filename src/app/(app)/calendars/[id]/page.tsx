import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { calendarScope, canDeleteCalendar } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { formatRange, priorityLabel } from "@/lib/format";
import { Flash, PageIntro, StatusBadge } from "@/components/ui";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { deleteCalendar } from "@/server/calendar-actions";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const calendar = await prisma.calendar.findUnique({ where: { id } });
  return { title: calendar?.name || "Calendar" };
}

export default async function CalendarDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const calendar = await prisma.calendar.findFirst({
    where: { id, ...calendarScope(user) },
    include: { owner: true, events: { orderBy: { start: "asc" } } },
  });
  if (!calendar) notFound();
  return (
    <>
      <PageIntro kicker={calendar.owner.name} title={calendar.name} lede={calendar.description || "No description yet."}>
        <Link className="btn btn-secondary" href={`/calendars/${calendar.id}/edit`}>Edit</Link>
        <Link className="btn btn-primary" href={`/events/new?calendar=${calendar.id}`}>Add event</Link>
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Event</th><th>When</th><th>Priority</th><th>Status</th></tr></thead>
          <tbody>
            {calendar.events.map((event) => (
              <tr key={event.id}>
                <td><Link href={`/events/${event.id}`}>{event.title}</Link></td>
                <td>{formatRange(event.start, event.end)}</td>
                <td>{priorityLabel(event.priority)}</td>
                <td><StatusBadge status={event.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {calendar.events.length === 0 ? <p className="muted">This calendar has no events yet.</p> : null}
      </div>
      {canDeleteCalendar(user, calendar) ? (
        <form action={deleteCalendar} style={{ marginTop: "1rem" }}>
          <input type="hidden" name="id" value={calendar.id} />
          <input type="hidden" name="returnTo" value="/calendars" />
          <ConfirmSubmit label="Delete calendar" message="Delete this calendar and every event on it?" />
        </form>
      ) : null}
    </>
  );
}
