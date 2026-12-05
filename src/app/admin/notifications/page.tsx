import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { formatWhen } from "@/lib/format";
import { Flash, PageIntro } from "@/components/ui";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { createNotification, deleteNotification } from "@/server/system-actions";

export const metadata = { title: "Notifications" };

export default async function AdminNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const query = await searchParams;
  const [notes, users] = await Promise.all([
    prisma.notification.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.user.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <>
      <PageIntro title="Notifications" lede="In-app notes. Meridian does not send email." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      {hasPerm(actor, "notifications.write") ? (
        <form action={createNotification} className="form-grid card" style={{ marginBottom: "1rem" }}>
          <label className="field">Person
            <select className="select" name="userId" required>
              {users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
            </select>
          </label>
          <label className="field">Title<input className="input" name="title" required /></label>
          <label className="field">Message<textarea className="textarea" name="body" required /></label>
          <label className="field">Link<input className="input" name="href" placeholder="/conflicts" /></label>
          <button className="btn btn-primary" type="submit">Send</button>
        </form>
      ) : null}
      <div className="stack">
        {notes.map((note) => (
          <article className="card" key={note.id}>
            <strong>{note.title}</strong>
            <p className="muted">{note.user.name} · {formatWhen(note.createdAt)} · {note.read ? "read" : "unread"}</p>
            <p>{note.body}</p>
            {hasPerm(actor, "notifications.write") ? (
              <form action={deleteNotification}>
                <input type="hidden" name="id" value={note.id} />
                <ConfirmSubmit label="Delete" message="Delete this notification?" />
              </form>
            ) : null}
          </article>
        ))}
      </div>
    </>
  );
}
