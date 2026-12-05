import type { Metadata } from "next";
import { Flash } from "@/components/ui";
import { PageIntro } from "@/components/ui";
import { CalendarForm } from "@/components/calendar-form";
import { first } from "@/lib/query";

export const metadata: Metadata = { title: "New calendar" };

export default async function NewCalendarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  return (
    <>
      <PageIntro title="New calendar" lede="A calendar belongs to one person. Their confirmed events are scanned together." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <CalendarForm back="/calendars/new" returnTo="/calendars" submitLabel="Create calendar" />
    </>
  );
}
