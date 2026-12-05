import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { deleteUser } from "@/server/people-actions";

export const metadata = { title: "Users" };

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const query = await searchParams;
  const users = await prisma.user.findMany({
    include: { role: true, _count: { select: { calendars: true } } },
    orderBy: { name: "asc" },
  });
  return (
    <>
      <PageIntro title="Users" lede="Staff can edit accounts. Only an administrator can delete one or change a role.">
        {hasPerm(actor, "users.write") ? <Link className="btn btn-primary" href="/admin/users/new">New user</Link> : null}
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Calendars</th><th></th></tr></thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td><Link href={`/admin/users/${user.id}`}>{user.name}</Link><div className="muted">{user.title}</div></td>
                <td>{user.email}</td>
                <td>{user.role.name}</td>
                <td>{user._count.calendars}</td>
                <td>
                  {hasPerm(actor, "users.delete") && user.id !== actor.id ? (
                    <form action={deleteUser}>
                      <input type="hidden" name="id" value={user.id} />
                      <ConfirmSubmit label="Delete" message={`Delete ${user.name}? Their calendars must already be gone.`} />
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
