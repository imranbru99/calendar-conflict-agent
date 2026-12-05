import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { formatWhen } from "@/lib/format";
import { Flash, PageIntro } from "@/components/ui";
import { markAllNotificationsRead, markNotificationRead } from "@/server/conflict-actions";

export const metadata = { title: "Inbox" };

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const notes = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return (
    <>
      <PageIntro kicker="Inbox" title="Notifications" lede="Scans write here when they file a new slot.">
        <form action={markAllNotificationsRead}><button className="btn btn-secondary" type="submit">Mark all read</button></form>
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="stack">
        {notes.map((note) => (
          <article className="card" key={note.id}>
            <div className="cluster" style={{ justifyContent: "space-between" }}>
              <strong>{note.title}</strong>
              <span className="muted">{formatWhen(note.createdAt)}{note.read ? "" : " · unread"}</span>
            </div>
            <p>{note.body}</p>
            <div className="cluster">
              {note.href ? <Link href={note.href}>Open</Link> : null}
              {!note.read ? (
                <form action={markNotificationRead}>
                  <input type="hidden" name="id" value={note.id} />
                  <button className="btn btn-secondary btn-small" type="submit">Mark read</button>
                </form>
              ) : null}
            </div>
          </article>
        ))}
        {notes.length === 0 ? <p className="card">No notifications yet.</p> : null}
      </div>
    </>
  );
}
