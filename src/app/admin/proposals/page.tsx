import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatRange } from "@/lib/format";
import { PageIntro, StatusBadge } from "@/components/ui";

export const metadata = { title: "Proposals" };

export default async function ProposalsPage() {
  const proposals = await prisma.proposal.findMany({
    include: { event: true, conflict: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return (
    <>
      <PageIntro title="Proposals" lede="Slots the resolver has offered. Accept or reject them from the conflict." />
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Event</th><th>New time</th><th>Status</th><th>Conflict</th></tr></thead>
          <tbody>
            {proposals.map((proposal) => (
              <tr key={proposal.id}>
                <td>{proposal.event.title}</td>
                <td>{formatRange(proposal.newStart, proposal.newEnd)}</td>
                <td><StatusBadge status={proposal.status} /></td>
                <td><Link href={`/admin/conflicts/${proposal.conflictId}`}>Open</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {proposals.length === 0 ? <p className="muted">No proposals yet.</p> : null}
      </div>
    </>
  );
}
