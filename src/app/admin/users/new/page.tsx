import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { createUser } from "@/server/people-actions";

export const metadata = { title: "New user" };

export default async function NewUserPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const query = await searchParams;
  const roles = await prisma.role.findMany({ orderBy: { name: "asc" } });
  const member = roles.find((role) => role.key === "USER");
  return (
    <>
      <PageIntro title="New user" lede="A personal calendar is created with the account." />
      <Flash error={first(query.error)} />
      <form action={createUser} className="form-grid card">
        <label className="field">Name<input className="input" name="name" required /></label>
        <label className="field">Email<input className="input" type="email" name="email" required /></label>
        <label className="field">Title<input className="input" name="title" /></label>
        <label className="field">Password<input className="input" type="password" name="password" required minLength={8} /></label>
        {hasPerm(actor, "users.roles") ? (
          <label className="field">Role
            <select className="select" name="roleId" defaultValue={member?.id}>
              {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
            </select>
          </label>
        ) : <p>Role: Member. Only an administrator can assign a different role.</p>}
        <button className="btn btn-primary" type="submit">Create user</button>
      </form>
    </>
  );
}
