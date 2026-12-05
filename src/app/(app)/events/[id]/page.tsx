import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { canDeleteEvent, eventScope } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { formatRange, priorityLabel } from "@/lib/format";
import { Flash, PageIntro, StatusBadge } from "@/components/ui";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { deleteEvent } from "@/server/event-actions";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = await prisma.event.findUnique({ where: { id } });
  return { title: event?.title || "Event" };
}

export default async function EventPage({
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
    include: {
      calendar: { include: { owner: true } },
      proposals: { where: { status: "pending" }, include: { conflict: true } },
    },
  });
  if (!event) notFound();
  return (
    <>
      <PageIntro kicker={event.calendar.name} title={event.title} lede={event.location || event.calendar.owner.name}>
        <Link className="btn btn-secondary" href={`/events/${event.id}/edit`}>Edit</Link>
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <section className="card stack">
        <p><StatusBadge status={event.status} /> {priorityLabel(event.priority)}</p>
        <p>{formatRange(event.start, event.end)}</p>
        <p className="muted">Owner: {event.calendar.owner.name}</p>
        {event.notes ? <p>{event.notes}</p> : <p className="muted">No notes.</p>}
        {event.proposals.map((proposal) => (
          <p key={proposal.id}>
            A proposal would move this to {formatRange(proposal.newStart, proposal.newEnd)}.{" "}
            <Link href={`/conflicts/${proposal.conflictId}`}>Open the conflict</Link>
          </p>
        ))}
      </section>
      {canDeleteEvent(user, event) ? (
        <form action={deleteEvent} style={{ marginTop: "1rem" }}>
          <input type="hidden" name="id" value={event.id} />
          <input type="hidden" name="returnTo" value="/events" />
          <ConfirmSubmit label="Delete event" message="Delete this event and its conflicts?" />
        </form>
      ) : null}
    </>
  );
}
