import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { first } from "@/lib/query";
import { formatRange } from "@/lib/format";
import { Flash, PageIntro, StatusBadge } from "@/components/ui";

export const metadata = { title: "Conflicts" };

export default async function AdminConflictsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const conflicts = await prisma.conflict.findMany({
    include: {
      eventA: { include: { calendar: { include: { owner: true } } } },
      eventB: true,
      proposals: { where: { status: "pending" }, take: 1 },
    },
    orderBy: { updatedAt: "desc" },
    take: 200,
  });
  return (
    <>
      <PageIntro title="Conflicts" lede="Every overlap the scanner has recorded." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Pair</th><th>Person</th><th>Status</th><th>Proposal</th></tr></thead>
          <tbody>
            {conflicts.map((conflict) => (
              <tr key={conflict.id}>
                <td><Link href={`/admin/conflicts/${conflict.id}`}>{conflict.eventA.title} × {conflict.eventB.title}</Link></td>
                <td>{conflict.eventA.calendar.owner.name}</td>
                <td><StatusBadge status={conflict.status} /></td>
                <td>{conflict.proposals[0] ? formatRange(conflict.proposals[0].newStart, conflict.proposals[0].newEnd) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
