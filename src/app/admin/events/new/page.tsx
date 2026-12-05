import { prisma } from "@/lib/prisma";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { EventForm } from "@/components/event-form";

export const metadata = { title: "New event" };

export default async function AdminNewEventPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const calendars = await prisma.calendar.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  return (
    <>
      <PageIntro title="New event" />
      <Flash error={first(query.error)} />
      <EventForm calendars={calendars} back="/admin/events/new" returnTo="/admin/events" submitLabel="Save event" />
    </>
  );
}
