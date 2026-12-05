import { prisma } from "./prisma";
import { writeAudit } from "./audit";
import { getSetting } from "./settings";
import {
  chooseMover,
  clockToMinutes,
  findOpenSlot,
  orderedPair,
  rangesOverlap,
  workDaySet,
  type SlotEvent,
} from "./slots";

type ScanEvent = SlotEvent & {
  calendar: { ownerId: string; name: string };
  status: string;
};

export type ScanSummary = {
  message: string;
  overlaps: number;
  proposals: number;
  cleared: number;
  resolverEnabled: boolean;
};

function asSlot(event: ScanEvent): SlotEvent {
  return {
    id: event.id,
    title: event.title,
    start: event.start,
    end: event.end,
    priority: event.priority,
    createdAt: event.createdAt,
  };
}

export async function scanConflicts(options?: {
  ownerId?: string;
  actorId?: string | null;
  notify?: boolean;
}): Promise<ScanSummary> {
  const resolverEnabled = (await getSetting("resolverEnabled", "true")) === "true";
  const workStart = clockToMinutes(await getSetting("workStart", "09:00")) ?? 9 * 60;
  const workEnd = clockToMinutes(await getSetting("workEnd", "17:00")) ?? 17 * 60;
  const workDays = workDaySet(await getSetting("workDays", "1,2,3,4,5"));
  const horizonRaw = Number(await getSetting("resolveHorizonDays", "14"));
  const horizonDays = Number.isFinite(horizonRaw) && horizonRaw >= 1 && horizonRaw <= 30 ? horizonRaw : 14;
  const notify = options?.notify !== false;

  const events = await prisma.event.findMany({
    where: {
      status: "confirmed",
      ...(options?.ownerId ? { calendar: { ownerId: options.ownerId } } : {}),
    },
    include: { calendar: true },
  });

  const byOwner = new Map<string, ScanEvent[]>();
  for (const event of events) {
    const row: ScanEvent = {
      id: event.id,
      title: event.title,
      start: event.start,
      end: event.end,
      priority: event.priority,
      createdAt: event.createdAt,
      status: event.status,
      calendar: { ownerId: event.calendar.ownerId, name: event.calendar.name },
    };
    const list = byOwner.get(event.calendar.ownerId) ?? [];
    list.push(row);
    byOwner.set(event.calendar.ownerId, list);
  }

  let overlaps = 0;
  let proposals = 0;
  let cleared = 0;
  const active = new Set<string>();

  for (const [, list] of byOwner) {
    const sorted = [...list].sort((a, b) => a.start.getTime() - b.start.getTime() || a.id.localeCompare(b.id));
    for (let i = 0; i < sorted.length; i += 1) {
      const left = sorted[i];
      if (left.end.getTime() <= left.start.getTime()) continue;
      for (let j = i + 1; j < sorted.length; j += 1) {
        const right = sorted[j];
        if (left.end.getTime() <= right.start.getTime()) break;
        if (!rangesOverlap(left.start, left.end, right.start, right.end)) continue;
        overlaps += 1;
        const [eventAId, eventBId] = orderedPair(left.id, right.id);
        active.add(`${eventAId}:${eventBId}`);
        const created = await ensureConflict({
          left,
          right,
          eventAId,
          eventBId,
          blockers: sorted,
          resolverEnabled,
          workStart,
          workEnd,
          workDays,
          horizonDays,
          notify,
        });
        if (created) proposals += 1;
      }
    }
  }

  const existing = await prisma.conflict.findMany({
    where: {
      status: { in: ["open", "proposed"] },
      ...(options?.ownerId ? { eventA: { calendar: { ownerId: options.ownerId } } } : {}),
    },
    include: { eventA: true, eventB: true },
  });

  for (const conflict of existing) {
    const key = `${conflict.eventAId}:${conflict.eventBId}`;
    if (active.has(key)) continue;
    const still =
      conflict.eventA.status === "confirmed" &&
      conflict.eventB.status === "confirmed" &&
      rangesOverlap(conflict.eventA.start, conflict.eventA.end, conflict.eventB.start, conflict.eventB.end);
    if (still) continue;
    await prisma.proposal.updateMany({
      where: { conflictId: conflict.id, status: "pending" },
      data: { status: "rejected" },
    });
    await prisma.conflict.update({ where: { id: conflict.id }, data: { status: "resolved" } });
    cleared += 1;
  }

  const message = resolverEnabled
    ? `Found ${overlaps} overlap${overlaps === 1 ? "" : "s"} and filed ${proposals} new proposal${proposals === 1 ? "" : "s"}. ${cleared} cleared.`
    : `Found ${overlaps} overlap${overlaps === 1 ? "" : "s"}. The resolver is off, so no new slots were proposed. ${cleared} cleared.`;

  await writeAudit({
    userId: options?.actorId,
    action: "conflict.scan",
    entityType: "Conflict",
    meta: { overlaps, proposals, cleared, resolverEnabled, ownerId: options?.ownerId || "all" },
  });

  return { message, overlaps, proposals, cleared, resolverEnabled };
}

async function ensureConflict(input: {
  left: ScanEvent;
  right: ScanEvent;
  eventAId: string;
  eventBId: string;
  blockers: ScanEvent[];
  resolverEnabled: boolean;
  workStart: number;
  workEnd: number;
  workDays: Set<number>;
  horizonDays: number;
  notify: boolean;
}) {
  const current = await prisma.conflict.findUnique({
    where: { eventAId_eventBId: { eventAId: input.eventAId, eventBId: input.eventBId } },
    include: { proposals: true },
  });

  if (current?.status === "ignored") return false;

  if (!current) {
    await prisma.conflict.create({
      data: { eventAId: input.eventAId, eventBId: input.eventBId, status: "open" },
    });
  } else if (current.status === "resolved") {
    await prisma.conflict.update({ where: { id: current.id }, data: { status: "open" } });
  }

  const conflict = await prisma.conflict.findUnique({
    where: { eventAId_eventBId: { eventAId: input.eventAId, eventBId: input.eventBId } },
    include: { proposals: true },
  });
  if (!conflict || conflict.status === "ignored") return false;

  const pending = conflict.proposals.find((row) => row.status === "pending");
  if (pending) {
    if (conflict.status !== "proposed") {
      await prisma.conflict.update({ where: { id: conflict.id }, data: { status: "proposed" } });
    }
    return false;
  }

  if (!input.resolverEnabled) {
    if (conflict.status !== "open") {
      await prisma.conflict.update({ where: { id: conflict.id }, data: { status: "open" } });
    }
    return false;
  }

  const mover = chooseMover(input.left, input.right);
  const keeper = mover.id === input.left.id ? input.right : input.left;
  const avoided = conflict.proposals
    .filter((row) => row.status === "rejected" && row.eventId === mover.id)
    .map((row) => ({ start: row.newStart, end: row.newEnd }));

  const slot = findOpenSlot({
    event: asSlot(mover),
    blockers: input.blockers.map(asSlot),
    workStartMin: input.workStart,
    workEndMin: input.workEnd,
    workDays: input.workDays,
    horizonDays: input.horizonDays,
    avoid: avoided,
  });

  if (!slot) {
    if (conflict.status !== "open") {
      await prisma.conflict.update({ where: { id: conflict.id }, data: { status: "open" } });
    }
    return false;
  }

  const reason = `Moves “${mover.title}” (priority ${mover.priority}) so “${keeper.title}” (priority ${keeper.priority}) can stay. The new time sits inside working hours and misses every other confirmed event on this person’s calendars.`;
  const proposal = await prisma.proposal.create({
    data: {
      conflictId: conflict.id,
      eventId: mover.id,
      newStart: slot.start,
      newEnd: slot.end,
      reason,
      status: "pending",
    },
  });
  await prisma.conflict.update({ where: { id: conflict.id }, data: { status: "proposed" } });

  if (input.notify) {
    const startLabel = new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(slot.start);
    const endLabel = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(slot.end);
    await prisma.notification.create({
      data: {
        userId: mover.calendar.ownerId,
        title: `A new time for ${mover.title}`,
        body: `${keeper.title} keeps its place. Meridian suggests ${startLabel} – ${endLabel}. Nothing moves until you accept.`,
        href: `/conflicts/${conflict.id}`,
      },
    });
  }

  await writeAudit({
    action: "proposal.create",
    entityType: "Proposal",
    entityId: proposal.id,
    meta: { conflictId: conflict.id, eventId: mover.id },
  });
  return true;
}
