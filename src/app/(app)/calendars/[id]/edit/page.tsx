import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { calendarScope, canWriteCalendar, hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { CalendarForm } from "@/components/calendar-form";

export const metadata = { title: "Edit calendar" };

export default async function EditCalendarPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const calendar = await prisma.calendar.findFirst({ where: { id, ...calendarScope(user) } });
  if (!calendar || !canWriteCalendar(user, calendar)) notFound();
  const owners = hasPerm(user, "calendars.write")
    ? await prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } })
    : undefined;
  return (
    <>
      <PageIntro title="Edit calendar" lede={calendar.name} />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <CalendarForm
        calendar={calendar}
        owners={owners}
        back={`/calendars/${calendar.id}/edit`}
        returnTo={`/calendars/${calendar.id}`}
        submitLabel="Save calendar"
      />
    </>
  );
}
