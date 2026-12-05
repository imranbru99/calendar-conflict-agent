import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { addDays, formatWhen, startOfWeek, statusLabel } from "@/lib/format";
import { PRIORITY_LABELS } from "@/lib/constants";
import { Flash, MeterList, PageIntro } from "@/components/ui";
import { setResolver } from "@/server/system-actions";

export const metadata = { title: "Admin" };

function rows(groups: { key: string; count: number }[], labels: string[]) {
  return labels.map((label) => ({
    label: statusLabel(label),
    value: groups.find((row) => row.key === label)?.count ?? 0,
  }));
}

export default async function AdminHome({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const week = startOfWeek(new Date());
  const [conflictGroups, proposalGroups, priorityGroups, weekEvents, counts, recent, resolver] = await Promise.all([
    prisma.conflict.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.proposal.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.event.groupBy({ by: ["priority"], _count: { _all: true } }),
    prisma.event.findMany({
      where: { status: "confirmed", start: { gte: week, lt: addDays(week, 7) } },
      select: { start: true },
    }),
    Promise.all([
      prisma.user.count(),
      prisma.calendar.count(),
      prisma.conflict.count({ where: { status: { in: ["open", "proposed"] } } }),
      prisma.proposal.count({ where: { status: "pending" } }),
    ]),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { user: true } }),
    prisma.setting.findUnique({ where: { key: "resolverEnabled" } }),
  ]);
  const dayRows = Array.from({ length: 7 }, (_, index) => {
    const day = addDays(week, index);
    const value = weekEvents.filter((event) => event.start.toDateString() === day.toDateString()).length;
    return { label: day.toLocaleDateString("en-GB", { weekday: "short" }), value };
  });
  const resolverOn = (resolver?.value ?? "true") === "true";

  return (
    <>
      <PageIntro kicker="Console" title="Overview" lede="Conflicts, proposals, and the events already on this week’s grid." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="grid-3" style={{ marginBottom: "1rem" }}>
        <div className="card stat"><span className="muted">People</span><b>{counts[0]}</b></div>
        <div className="card stat"><span className="muted">Calendars</span><b>{counts[1]}</b></div>
        <div className="card stat"><span className="muted">Open conflicts</span><b>{counts[2]}</b></div>
        <div className="card stat"><span className="muted">Pending proposals</span><b>{counts[3]}</b></div>
      </div>
      {hasPerm(user, "settings.write") ? (
        <form action={setResolver} className="card cluster" style={{ marginBottom: "1rem" }}>
          <strong>Resolver is {resolverOn ? "on" : "off"}.</strong>
          <input type="hidden" name="value" value={resolverOn ? "false" : "true"} />
          <button className="btn btn-secondary btn-small" type="submit">{resolverOn ? "Turn off" : "Turn on"}</button>
          <Link href="/admin/settings">Working hours</Link>
        </form>
      ) : null}
      <div className="grid-2">
        <MeterList title="Conflicts by status" rows={rows(conflictGroups.map((row) => ({ key: row.status, count: row._count._all })), ["open", "proposed", "resolved", "ignored"])} />
        <MeterList title="Proposals by status" rows={rows(proposalGroups.map((row) => ({ key: row.status, count: row._count._all })), ["pending", "accepted", "rejected"])} />
        <MeterList
          title="Events by priority"
          rows={[1, 2, 3, 4, 5].map((priority) => ({
            label: `${priority} · ${PRIORITY_LABELS[priority]}`,
            value: priorityGroups.find((row) => row.priority === priority)?._count._all ?? 0,
          }))}
        />
        <MeterList title="Confirmed events this week" rows={dayRows} />
      </div>
      <section className="card" style={{ marginTop: "1rem" }}>
        <h2 style={{ marginTop: 0 }}>Recent audit</h2>
        <ul>
          {recent.map((row) => (
            <li key={row.id}>{formatWhen(row.createdAt)} · {row.action} · {row.user?.name || "System"}</li>
          ))}
        </ul>
        <Link href="/admin/audit">Full audit log</Link>
      </section>
    </>
  );
}
