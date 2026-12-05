import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { CalendarForm } from "@/components/calendar-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { deleteCalendar } from "@/server/calendar-actions";

export const metadata = { title: "Edit calendar" };

export default async function AdminEditCalendarPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const calendar = await prisma.calendar.findUnique({ where: { id } });
  if (!calendar) notFound();
  const owners = await prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <PageIntro title={calendar.name} />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <CalendarForm calendar={calendar} owners={owners} back={`/admin/calendars/${id}`} returnTo="/admin/calendars" submitLabel="Save calendar" />
      {hasPerm(user, "calendars.delete") ? (
        <form action={deleteCalendar} style={{ marginTop: "1rem" }}>
          <input type="hidden" name="id" value={calendar.id} />
          <input type="hidden" name="returnTo" value="/admin/calendars" />
          <ConfirmSubmit label="Delete calendar" message="Delete this calendar and its events?" />
        </form>
      ) : null}
    </>
  );
}
