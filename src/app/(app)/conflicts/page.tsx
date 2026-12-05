import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { conflictScope } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { isResolverEnabled } from "@/lib/settings";
import { CONFLICT_STATUSES } from "@/lib/constants";
import { first } from "@/lib/query";
import { formatRange } from "@/lib/format";
import { Flash, PageIntro, StatusBadge } from "@/components/ui";
import { scanMine } from "@/server/conflict-actions";

export const metadata = { title: "Conflict desk" };

export default async function ConflictsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const status = first(query.status);
  const allowed = (CONFLICT_STATUSES as readonly string[]).includes(status) ? status : "";
  const [resolverOn, conflicts] = await Promise.all([
    isResolverEnabled(),
    prisma.conflict.findMany({
      where: { ...conflictScope(user), ...(allowed ? { status: allowed } : {}) },
      include: {
        eventA: { include: { calendar: { include: { owner: true } } } },
        eventB: true,
        proposals: { where: { status: "pending" }, take: 1 },
      },
      orderBy: { updatedAt: "desc" },
      take: 200,
    }),
  ]);
  return (
    <>
      <PageIntro kicker="Conflict desk" title="Overlaps" lede="Each row is two confirmed events that cannot both stay. Accept a proposal to move the lower-priority one.">
        <form action={scanMine}><button className="btn btn-primary" type="submit">Scan my calendars</button></form>
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      {!resolverOn ? <p className="banner banner-bad">The resolver is off, so this scan will record overlaps without filing new slots.</p> : null}
      <form className="cluster" style={{ marginBottom: "1rem" }}>
        <label className="field">Status
          <select className="select" name="status" defaultValue={allowed}>
            <option value="">All</option>
            {CONFLICT_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <button className="btn btn-secondary" type="submit">Filter</button>
      </form>
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Events</th><th>When</th><th>Status</th><th>Proposal</th></tr></thead>
          <tbody>
            {conflicts.map((conflict) => (
              <tr key={conflict.id}>
                <td>
                  <Link href={`/conflicts/${conflict.id}`}><strong>{conflict.eventA.title}</strong> and {conflict.eventB.title}</Link>
                  <div className="muted">{conflict.eventA.calendar.owner.name}</div>
                </td>
                <td>{formatRange(conflict.eventA.start, conflict.eventA.end)}<div className="muted">{formatRange(conflict.eventB.start, conflict.eventB.end)}</div></td>
                <td><StatusBadge status={conflict.status} /></td>
                <td>{conflict.proposals[0] ? formatRange(conflict.proposals[0].newStart, conflict.proposals[0].newEnd) : "None yet"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {conflicts.length === 0 ? <p className="muted">No conflicts in this filter.</p> : null}
      </div>
    </>
  );
}
