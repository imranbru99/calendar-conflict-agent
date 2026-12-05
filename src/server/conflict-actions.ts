"use server";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { canResolveConflict } from "@/lib/access";
import { safeReturn, text } from "@/lib/validators";
import { go } from "@/lib/redirects";
import { writeAudit } from "@/lib/audit";
import { scanConflicts } from "@/lib/scan";
import { rangesOverlap } from "@/lib/slots";
import { formatRange } from "@/lib/format";

async function loadProposal(id: string) {
  return prisma.proposal.findUnique({
    where: { id },
    include: {
      event: { include: { calendar: true } },
      conflict: true,
    },
  });
}

export async function acceptProposal(formData: FormData) {
  const user = await requireUser();
  const id = text(formData.get("proposalId"));
  const returnTo = safeReturn(formData.get("returnTo"), "/conflicts");
  const proposal = await loadProposal(id);
  if (!proposal || proposal.status !== "pending") go(returnTo, "error", "That proposal is no longer pending.");
  const ownerId = proposal.event.calendar.ownerId;
  if (!canResolveConflict(user, ownerId)) go(returnTo, "error", "You cannot accept this proposal.");

  const others = await prisma.event.findMany({
    where: { status: "confirmed", id: { not: proposal.eventId }, calendar: { ownerId } },
  });
  const blocked = others.some((event) => rangesOverlap(proposal.newStart, proposal.newEnd, event.start, event.end));
  if (blocked) {
    go(returnTo, "error", "That slot now overlaps another confirmed event. Scan again for a different time.");
  }

  const previous = formatRange(proposal.event.start, proposal.event.end);
  const next = formatRange(proposal.newStart, proposal.newEnd);
  await prisma.$transaction([
    prisma.event.update({
      where: { id: proposal.eventId },
      data: { start: proposal.newStart, end: proposal.newEnd, status: "confirmed" },
    }),
    prisma.proposal.update({ where: { id: proposal.id }, data: { status: "accepted" } }),
    prisma.proposal.updateMany({
      where: { conflictId: proposal.conflictId, status: "pending", NOT: { id: proposal.id } },
      data: { status: "rejected" },
    }),
    prisma.conflict.update({ where: { id: proposal.conflictId }, data: { status: "resolved" } }),
  ]);
  await writeAudit({
    userId: user.id,
    action: "proposal.accept",
    entityType: "Proposal",
    entityId: proposal.id,
    meta: { eventId: proposal.eventId, from: previous, to: next },
  });
  await prisma.notification.create({
    data: {
      userId: ownerId,
      title: `${proposal.event.title} moved`,
      body: `${previous} is now ${next}.`,
      href: `/events/${proposal.eventId}`,
    },
  });
  const summary = await scanConflicts({ ownerId, actorId: user.id, notify: true });
  go(returnTo, "notice", `Accepted. ${proposal.event.title} now uses the new time. ${summary.message}`);
}

export async function rejectProposal(formData: FormData) {
  const user = await requireUser();
  const id = text(formData.get("proposalId"));
  const returnTo = safeReturn(formData.get("returnTo"), "/conflicts");
  const proposal = await loadProposal(id);
  if (!proposal || proposal.status !== "pending") go(returnTo, "error", "That proposal is no longer pending.");
  const ownerId = proposal.event.calendar.ownerId;
  if (!canResolveConflict(user, ownerId)) go(returnTo, "error", "You cannot reject this proposal.");

  await prisma.proposal.update({ where: { id: proposal.id }, data: { status: "rejected" } });
  await prisma.conflict.update({ where: { id: proposal.conflictId }, data: { status: "open" } });
  await writeAudit({
    userId: user.id,
    action: "proposal.reject",
    entityType: "Proposal",
    entityId: proposal.id,
    meta: { eventId: proposal.eventId },
  });
  go(returnTo, "notice", "Proposal rejected. The events stay where they are. Scan again to ask for a different slot.");
}

export async function ignoreConflict(formData: FormData) {
  const user = await requireUser();
  const id = text(formData.get("conflictId"));
  const returnTo = safeReturn(formData.get("returnTo"), "/conflicts");
  const conflict = await prisma.conflict.findUnique({
    where: { id },
    include: { eventA: { include: { calendar: true } } },
  });
  if (!conflict) go(returnTo, "error", "That conflict was not found.");
  const ownerId = conflict.eventA.calendar.ownerId;
  if (!canResolveConflict(user, ownerId)) go(returnTo, "error", "You cannot ignore this conflict.");
  await prisma.conflict.update({ where: { id }, data: { status: "ignored" } });
  await prisma.proposal.updateMany({
    where: { conflictId: id, status: "pending" },
    data: { status: "rejected" },
  });
  await writeAudit({ userId: user.id, action: "conflict.ignore", entityType: "Conflict", entityId: id });
  go(returnTo, "notice", "Conflict ignored. Later scans will leave this pair alone until you reopen it.");
}

export async function reopenConflict(formData: FormData) {
  const user = await requireUser();
  const id = text(formData.get("conflictId"));
  const returnTo = safeReturn(formData.get("returnTo"), "/conflicts");
  const conflict = await prisma.conflict.findUnique({
    where: { id },
    include: { eventA: { include: { calendar: true } } },
  });
  if (!conflict) go(returnTo, "error", "That conflict was not found.");
  const ownerId = conflict.eventA.calendar.ownerId;
  if (!canResolveConflict(user, ownerId)) go(returnTo, "error", "You cannot reopen this conflict.");
  await prisma.conflict.update({ where: { id }, data: { status: "open" } });
  await writeAudit({ userId: user.id, action: "conflict.reopen", entityType: "Conflict", entityId: id });
  const summary = await scanConflicts({ ownerId, actorId: user.id, notify: true });
  go(returnTo, "notice", `Reopened. ${summary.message}`);
}

export async function scanMine() {
  const user = await requireUser();
  const summary = await scanConflicts({ ownerId: user.id, actorId: user.id, notify: true });
  go("/conflicts", "notice", summary.message);
}

export async function scanOwner(formData: FormData) {
  const user = await requireUser();
  const ownerId = text(formData.get("ownerId")) || user.id;
  const returnTo = safeReturn(formData.get("returnTo"), "/conflicts");
  if (!canResolveConflict(user, ownerId)) go(returnTo, "error", "You cannot scan that calendar.");
  const summary = await scanConflicts({ ownerId, actorId: user.id, notify: true });
  go(returnTo, "notice", summary.message);
}

export async function markNotificationRead(formData: FormData) {
  const user = await requireUser();
  const id = text(formData.get("id"));
  await prisma.notification.updateMany({
    where: { id, userId: user.id },
    data: { read: true },
  });
  go("/notifications", "notice", "Marked read.");
}

export async function markAllNotificationsRead() {
  const user = await requireUser();
  await prisma.notification.updateMany({ where: { userId: user.id, read: false }, data: { read: true } });
  go("/notifications", "notice", "Inbox cleared.");
}
