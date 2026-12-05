import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { calendarScope, canWriteEvent, eventScope } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { EventForm } from "@/components/event-form";

export const metadata = { title: "Edit event" };

export default async function EditEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const event = await prisma.event.findFirst({
    where: { id, ...eventScope(user) },
    include: { calendar: true },
  });
  if (!event || !canWriteEvent(user, event)) notFound();
  const calendars = await prisma.calendar.findMany({
    where: calendarScope(user),
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  return (
    <>
      <PageIntro title="Edit event" lede={event.title} />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <EventForm
        calendars={calendars}
        event={event}
        back={`/events/${event.id}/edit`}
        returnTo={`/events/${event.id}`}
        submitLabel="Save event"
      />
    </>
  );
}
