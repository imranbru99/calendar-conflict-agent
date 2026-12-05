import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { createRole, deleteRole } from "@/server/people-actions";

export const metadata = { title: "Roles" };

export default async function RolesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const query = await searchParams;
  const roles = await prisma.role.findMany({
    include: { _count: { select: { users: true, permissions: true } } },
    orderBy: { name: "asc" },
  });
  const canEdit = hasPerm(actor, "roles.write");
  return (
    <>
      <PageIntro title="Roles" lede="Permissions live on the role. Staff cannot edit this matrix." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Role</th><th>People</th><th>Permissions</th><th></th></tr></thead>
          <tbody>
            {roles.map((role) => (
              <tr key={role.id}>
                <td><Link href={`/admin/roles/${role.id}`}><strong>{role.name}</strong></Link><div className="muted">{role.key} · {role.description}</div></td>
                <td>{role._count.users}</td>
                <td>{role._count.permissions}</td>
                <td>
                  {canEdit && !["ADMIN", "STAFF", "USER"].includes(role.key) ? (
                    <form action={deleteRole}>
                      <input type="hidden" name="id" value={role.id} />
                      <ConfirmSubmit label="Delete" message="Delete this role?" />
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {canEdit ? (
        <form action={createRole} className="form-grid card" style={{ marginTop: "1rem" }}>
          <h2 style={{ margin: 0 }}>New role</h2>
          <label className="field">Name<input className="input" name="name" required /></label>
          <label className="field">Key<input className="input" name="key" required placeholder="STUDIO_LEAD" /></label>
          <label className="field">Description<textarea className="textarea" name="description" required /></label>
          <button className="btn btn-primary" type="submit">Create role</button>
        </form>
      ) : <p className="muted">You can read roles. An administrator has to change them.</p>}
    </>
  );
}
