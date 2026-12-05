import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { EventForm } from "@/components/event-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { deleteEvent } from "@/server/event-actions";

export const metadata = { title: "Edit event" };

export default async function AdminEditEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const event = await prisma.event.findUnique({ where: { id }, include: { calendar: true } });
  if (!event) notFound();
  const calendars = await prisma.calendar.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <PageIntro title={event.title} />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <EventForm calendars={calendars} event={event} back={`/admin/events/${id}`} returnTo="/admin/events" submitLabel="Save event" />
      {hasPerm(user, "events.delete") || event.calendar.ownerId === user.id ? (
        <form action={deleteEvent} style={{ marginTop: "1rem" }}>
          <input type="hidden" name="id" value={event.id} />
          <input type="hidden" name="returnTo" value="/admin/events" />
          <ConfirmSubmit label="Delete event" message="Delete this event?" />
        </form>
      ) : null}
    </>
  );
}
