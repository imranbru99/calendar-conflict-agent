import { prisma } from "@/lib/prisma";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { CalendarForm } from "@/components/calendar-form";

export const metadata = { title: "New calendar" };

export default async function AdminNewCalendarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const owners = await prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <PageIntro title="New calendar" />
      <Flash error={first(query.error)} />
      <CalendarForm owners={owners} back="/admin/calendars/new" returnTo="/admin/calendars" submitLabel="Create calendar" />
    </>
  );
}
