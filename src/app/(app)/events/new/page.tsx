import { prisma } from "@/lib/prisma";
import { calendarScope } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { EventForm } from "@/components/event-form";

export const metadata = { title: "New event" };

export default async function NewEventPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const calendars = await prisma.calendar.findMany({
    where: calendarScope(user),
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  const requested = first(query.calendar);
  const ordered = requested
    ? [...calendars.filter((item) => item.id === requested), ...calendars.filter((item) => item.id !== requested)]
    : calendars;
  return (
    <>
      <PageIntro title="New event" lede="Saving a confirmed event scans that person's calendars immediately." />
      <Flash error={first(query.error)} notice={first(query.notice)} />
      {ordered.length === 0 ? <p className="card">Create a calendar before adding an event.</p> : (
        <EventForm calendars={ordered} back="/events/new" returnTo="/events" submitLabel="Save event" />
      )}
    </>
  );
}
