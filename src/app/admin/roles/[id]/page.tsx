import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { STAFF_DENIED } from "@/lib/constants";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { updateRole } from "@/server/people-actions";

export const metadata = { title: "Edit role" };

export default async function RoleDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const [role, permissions] = await Promise.all([
    prisma.role.findUnique({ where: { id }, include: { permissions: true } }),
    prisma.permission.findMany({ orderBy: { key: "asc" } }),
  ]);
  if (!role) notFound();
  const selected = new Set(role.permissions.map((row) => row.permissionId));
  const canEdit = hasPerm(actor, "roles.write");
  return (
    <>
      <PageIntro title={role.name} lede={role.description} />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      {canEdit ? (
        <form action={updateRole} className="form-grid card">
          <input type="hidden" name="id" value={role.id} />
          {role.key === "ADMIN" ? permissions.map((permission) => (
            <input key={permission.id} type="hidden" name="permissionId" value={permission.id} />
          )) : null}
          <label className="field">Name<input className="input" name="name" required defaultValue={role.name} /></label>
          <label className="field">Description<textarea className="textarea" name="description" required defaultValue={role.description} /></label>
          <div className="check-list">
            {permissions.map((permission) => {
              const locked = role.key === "STAFF" && (STAFF_DENIED as readonly string[]).includes(permission.key);
              return (
                <label key={permission.id}>
                  <input
                    type="checkbox"
                    name="permissionId"
                    value={permission.id}
                    defaultChecked={role.key === "ADMIN" || selected.has(permission.id)}
                    disabled={locked}
                  />
                  <span><strong>{permission.key}</strong> — {permission.description}{locked ? " (kept off for staff)" : ""}</span>
                </label>
              );
            })}
          </div>
          <button className="btn btn-primary" type="submit">Save role</button>
        </form>
      ) : (
        <ul className="card">
          {permissions.filter((permission) => selected.has(permission.id)).map((permission) => (
            <li key={permission.id}><strong>{permission.key}</strong> — {permission.description}</li>
          ))}
          {selected.size === 0 ? <li>This role has no console permissions.</li> : null}
        </ul>
      )}
    </>
  );
}
