import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { canResolveConflict } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { ConflictPanel } from "@/components/conflict-panel";

export const metadata = { title: "Conflict" };

export default async function AdminConflictPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const conflict = await prisma.conflict.findUnique({
    where: { id },
    include: {
      eventA: { include: { calendar: { include: { owner: true } } } },
      eventB: { include: { calendar: { include: { owner: true } } } },
      proposals: { include: { event: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!conflict) notFound();
  return (
    <>
      <PageIntro title={`${conflict.eventA.title} × ${conflict.eventB.title}`} />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <ConflictPanel
        conflict={conflict}
        returnTo={`/admin/conflicts/${conflict.id}`}
        canAct={canResolveConflict(user, conflict.eventA.calendar.ownerId)}
      />
    </>
  );
}
