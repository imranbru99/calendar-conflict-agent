import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { updateUser } from "@/server/people-actions";

export const metadata = { title: "Edit user" };

export default async function EditUserPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const [user, roles] = await Promise.all([
    prisma.user.findUnique({ where: { id }, include: { role: true } }),
    prisma.role.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (!user) notFound();
  return (
    <>
      <PageIntro title={user.name} lede={user.email} />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <form action={updateUser} className="form-grid card">
        <input type="hidden" name="id" value={user.id} />
        <label className="field">Name<input className="input" name="name" required defaultValue={user.name} /></label>
        <label className="field">Email<input className="input" type="email" name="email" required defaultValue={user.email} /></label>
        <label className="field">Title<input className="input" name="title" defaultValue={user.title} /></label>
        {hasPerm(actor, "users.roles") ? (
          <label className="field">Role
            <select className="select" name="roleId" defaultValue={user.roleId}>
              {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
            </select>
          </label>
        ) : <p>Role: {user.role.name}. Only an administrator can change it.</p>}
        <label className="field">New password
          <input className="input" type="password" name="password" minLength={8} placeholder="Leave blank to keep the current password" />
        </label>
        <button className="btn btn-primary" type="submit">Save user</button>
      </form>
    </>
  );
}
