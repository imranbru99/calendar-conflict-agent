import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { CONTACT_STATUSES } from "@/lib/constants";
import { first } from "@/lib/query";
import { formatWhen } from "@/lib/format";
import { Flash, PageIntro, StatusBadge } from "@/components/ui";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { deleteContact, updateContact } from "@/server/content-actions";

export const metadata = { title: "Contacts" };

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const query = await searchParams;
  const [messages, users] = await Promise.all([
    prisma.contactMessage.findMany({ include: { assignee: true }, orderBy: { createdAt: "desc" } }),
    prisma.user.findMany({ where: { role: { key: { in: ["ADMIN", "STAFF"] } } }, orderBy: { name: "asc" } }),
  ]);
  const canWrite = hasPerm(actor, "contacts.write");
  return (
    <>
      <PageIntro title="Contact messages" />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="stack">
        {messages.map((message) => (
          <article className="card" key={message.id}>
            <div className="cluster" style={{ justifyContent: "space-between" }}>
              <strong>{message.name}</strong>
              <StatusBadge status={message.status} />
            </div>
            <p className="muted">{message.email} · {message.company || "No company"} · {message.topic} · {formatWhen(message.createdAt)}</p>
            <p>{message.message}</p>
            {canWrite ? (
              <form action={updateContact} className="cluster">
                <input type="hidden" name="id" value={message.id} />
                <select className="select" name="status" defaultValue={message.status}>
                  {CONTACT_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
                <select className="select" name="assigneeId" defaultValue={message.assigneeId || ""}>
                  <option value="">Unassigned</option>
                  {users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
                </select>
                <button className="btn btn-secondary btn-small" type="submit">Update</button>
              </form>
            ) : null}
            {canWrite ? (
              <form action={deleteContact}>
                <input type="hidden" name="id" value={message.id} />
                <ConfirmSubmit label="Delete" message="Delete this message?" />
              </form>
            ) : null}
          </article>
        ))}
        {messages.length === 0 ? <p className="card">No messages yet.</p> : null}
      </div>
    </>
  );
}
