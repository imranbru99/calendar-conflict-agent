import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { conflictScope, eventScope } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { addDays, formatDay, formatRange, formatTime, parseWeekParam, priorityLabel, toDateParam } from "@/lib/format";
import { Flash, PageIntro, StatusBadge } from "@/components/ui";

export const metadata = { title: "Week" };

const DAY_START = 8 * 60;
const DAY_END = 18 * 60;
const SPAN = (DAY_END - DAY_START) * 60 * 1000;

function place(start: Date, end: Date, day: Date) {
  const open = new Date(day);
  open.setHours(8, 0, 0, 0);
  const close = new Date(day);
  close.setHours(18, 0, 0, 0);
  const visStart = Math.max(start.getTime(), open.getTime());
  const visEnd = Math.min(end.getTime(), close.getTime());
  if (visEnd <= visStart) return null;
  return {
    top: `${((visStart - open.getTime()) / SPAN) * 100}%`,
    height: `${Math.max(((visEnd - visStart) / SPAN) * 100, 6)}%`,
  };
}

export default async function WeekPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const week = parseWeekParam(first(query.week));
  const days = Array.from({ length: 7 }, (_, index) => addDays(week, index));
  const end = addDays(week, 7);
  const view = first(query.view) === "list" ? "list" : "grid";
  const [events, conflicts, proposals] = await Promise.all([
    prisma.event.findMany({
      where: { ...eventScope(user), start: { lt: end }, end: { gt: week } },
      include: { calendar: true },
      orderBy: { start: "asc" },
    }),
    prisma.conflict.findMany({
      where: { ...conflictScope(user), status: { in: ["open", "proposed"] } },
      select: { eventAId: true, eventBId: true },
    }),
    prisma.proposal.findMany({
      where: { status: "pending", event: eventScope(user), newStart: { lt: end }, newEnd: { gt: week } },
      include: { event: { include: { calendar: true } } },
    }),
  ]);
  const hot = new Set(conflicts.flatMap((row) => [row.eventAId, row.eventBId]));
  const prev = `/week?week=${toDateParam(addDays(week, -7))}&view=${view}`;
  const next = `/week?week=${toDateParam(addDays(week, 7))}&view=${view}`;

  return (
    <>
      <PageIntro kicker="Week" title={`${formatDay(days[0])} – ${formatDay(days[6])}`} lede="Times follow the server clock, the same clock used for working hours.">
        <Link className="btn btn-secondary" href={prev}>Previous</Link>
        <Link className="btn btn-secondary" href={`/week?view=${view}`}>This week</Link>
        <Link className="btn btn-secondary" href={next}>Next</Link>
        <Link className="btn btn-primary" href={view === "list" ? `/week?week=${toDateParam(week)}` : `/week?week=${toDateParam(week)}&view=list`}>
          {view === "list" ? "Grid" : "List"}
        </Link>
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      {view === "list" ? (
        <div className="table-wrap card">
          <table className="data">
            <thead><tr><th>When</th><th>Event</th><th>Calendar</th><th>Priority</th><th>Status</th></tr></thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td>{formatRange(event.start, event.end)}</td>
                  <td><Link href={`/events/${event.id}`}>{event.title}</Link></td>
                  <td>{event.calendar.name}</td>
                  <td>{priorityLabel(event.priority)}</td>
                  <td><StatusBadge status={event.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {events.length === 0 ? <p className="muted">No events this week.</p> : null}
        </div>
      ) : (
        <div className="week-scroll card">
          <div className="week-grid">
            <div />
            {days.map((day) => <div className="week-head" key={day.toISOString()}>{formatDay(day)}</div>)}
            <div className="week-hours">
              {Array.from({ length: 11 }, (_, hour) => (
                <span className="hour-label" key={hour} style={{ top: `${(hour / 10) * 100}%` }}>{String(hour + 8).padStart(2, "0")}:00</span>
              ))}
            </div>
            {days.map((day) => (
              <div className="week-col" key={day.toISOString()}>
                {Array.from({ length: 10 }, (_, hour) => (
                  <span className="hour-line" key={hour} style={{ top: `${(hour / 10) * 100}%` }} />
                ))}
                {events.map((event) => {
                  const style = place(event.start, event.end, day);
                  if (!style) return null;
                  return (
                    <Link
                      key={event.id}
                      href={`/events/${event.id}`}
                      className={`event-chip${hot.has(event.id) ? " conflict" : ""}${event.status === "proposed" ? " proposed" : ""}`}
                      style={{ ...style, borderLeft: `4px solid ${event.calendar.color}` }}
                    >
                      <strong>{event.title}</strong>
                      <small>{formatTime(event.start)}</small>
                    </Link>
                  );
                })}
                {proposals.map((proposal) => {
                  const style = place(proposal.newStart, proposal.newEnd, day);
                  if (!style) return null;
                  return (
                    <Link key={proposal.id} href={`/conflicts/${proposal.conflictId}`} className="event-chip ghost" style={style}>
                      <strong>Proposed</strong>
                      <small>{proposal.event.title}</small>
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
