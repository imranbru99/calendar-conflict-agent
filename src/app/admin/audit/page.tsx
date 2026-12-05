import { prisma } from "@/lib/prisma";
import { formatWhen } from "@/lib/format";
import { PageIntro } from "@/components/ui";

export const metadata = { title: "Audit" };

export default async function AuditPage() {
  const rows = await prisma.auditLog.findMany({
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return (
    <>
      <PageIntro title="Audit log" lede="Sign-ins, scans, proposal decisions, and console edits." />
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Record</th><th>Detail</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{formatWhen(row.createdAt)}</td>
                <td>{row.user?.name || "System"}</td>
                <td>{row.action}</td>
                <td>{row.entityType} {row.entityId.slice(0, 8)}</td>
                <td className="muted">{row.meta.slice(0, 180)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
