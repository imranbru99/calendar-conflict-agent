import { prisma } from "@/lib/prisma";
import { PageIntro } from "@/components/ui";

export const metadata = { title: "Permissions" };

export default async function PermissionsPage() {
  const permissions = await prisma.permission.findMany({
    orderBy: { key: "asc" },
    include: { roles: { include: { role: true } } },
  });
  return (
    <>
      <PageIntro title="Permissions" lede="These rows are the source of truth. Edit them from a role, not from this list." />
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Key</th><th>Description</th><th>Roles</th></tr></thead>
          <tbody>
            {permissions.map((permission) => (
              <tr key={permission.id}>
                <td>{permission.key}</td>
                <td>{permission.description}</td>
                <td>{permission.roles.map((row) => row.role.name).join(", ") || "None"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
