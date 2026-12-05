import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { canResolveConflict, conflictScope } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { isResolverEnabled } from "@/lib/settings";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { ConflictPanel } from "@/components/conflict-panel";

export const metadata = { title: "Conflict" };

const include = {
  eventA: { include: { calendar: { include: { owner: true } } } },
  eventB: { include: { calendar: { include: { owner: true } } } },
  proposals: { include: { event: true }, orderBy: { createdAt: "desc" as const } },
};

export default async function ConflictPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const conflict = await prisma.conflict.findFirst({ where: { id, ...conflictScope(user) }, include });
  if (!conflict) notFound();
  const resolverOn = await isResolverEnabled();
  return (
    <>
      <PageIntro kicker="Conflict" title={`${conflict.eventA.title} × ${conflict.eventB.title}`} />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      {!resolverOn ? <p className="banner">The resolver is off. You can still accept a proposal that is already here.</p> : null}
      <ConflictPanel
        conflict={conflict}
        returnTo={`/conflicts/${conflict.id}`}
        canAct={canResolveConflict(user, conflict.eventA.calendar.ownerId)}
      />
    </>
  );
}
