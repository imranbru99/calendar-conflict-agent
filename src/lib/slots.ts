export type SlotEvent = {
  id: string;
  title: string;
  start: Date;
  end: Date;
  priority: number;
  createdAt: Date;
};

export function rangesOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date) {
  return aStart.getTime() < bEnd.getTime() && bStart.getTime() < aEnd.getTime();
}

export function clockToMinutes(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function workDaySet(value: string) {
  const nums = value
    .split(",")
    .map((part) => Number(part.trim()))
    .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6);
  return new Set(nums.length ? nums : [1, 2, 3, 4, 5]);
}

export function orderedPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export function chooseMover<T extends SlotEvent>(a: T, b: T): T {
  if (a.priority !== b.priority) return a.priority > b.priority ? a : b;
  if (a.start.getTime() !== b.start.getTime()) return a.start.getTime() > b.start.getTime() ? a : b;
  return a.createdAt.getTime() >= b.createdAt.getTime() ? a : b;
}

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function findOpenSlot(input: {
  event: SlotEvent;
  blockers: SlotEvent[];
  workStartMin: number;
  workEndMin: number;
  workDays: Set<number>;
  horizonDays?: number;
  stepMin?: number;
  avoid?: { start: Date; end: Date }[];
}): { start: Date; end: Date } | null {
  const duration = input.event.end.getTime() - input.event.start.getTime();
  const windowMs = (input.workEndMin - input.workStartMin) * 60 * 1000;
  if (duration < 15 * 60 * 1000 || windowMs <= 0 || duration > windowMs) return null;
  if (input.workStartMin >= input.workEndMin) return null;

  const horizon = input.horizonDays ?? 14;
  const step = (input.stepMin ?? 15) * 60 * 1000;
  const origin = startOfDay(input.event.start);
  const avoid = input.avoid ?? [];

  for (let day = 0; day < horizon; day += 1) {
    const date = addDays(origin, day);
    if (!input.workDays.has(date.getDay())) continue;
    const windowStart = new Date(date);
    windowStart.setHours(Math.floor(input.workStartMin / 60), input.workStartMin % 60, 0, 0);
    const windowEnd = windowStart.getTime() + windowMs;

    for (let t = windowStart.getTime(); t + duration <= windowEnd; t += step) {
      const start = new Date(t);
      const end = new Date(t + duration);
      if (start.getTime() === input.event.start.getTime() && end.getTime() === input.event.end.getTime()) continue;
      if (avoid.some((slot) => slot.start.getTime() === start.getTime() && slot.end.getTime() === end.getTime())) {
        continue;
      }
      const blocked = input.blockers.some(
        (blocker) => blocker.id !== input.event.id && rangesOverlap(start, end, blocker.start, blocker.end),
      );
      if (!blocked) return { start, end };
    }
  }
  return null;
}

export function assertSlotFinder() {
  const day = new Date(2026, 11, 4, 11, 0, 0, 0);
  const event: SlotEvent = {
    id: "move",
    title: "Copy review",
    start: day,
    end: new Date(2026, 11, 4, 12, 0, 0, 0),
    priority: 4,
    createdAt: day,
  };
  const keeper: SlotEvent = {
    id: "keep",
    title: "Release readout",
    start: new Date(2026, 11, 4, 10, 0, 0, 0),
    end: new Date(2026, 11, 4, 11, 30, 0, 0),
    priority: 1,
    createdAt: day,
  };
  if (chooseMover(event, keeper).id !== "move") {
    throw new Error("The lower-priority event should be the one that moves.");
  }
  const slot = findOpenSlot({
    event,
    blockers: [keeper, event],
    workStartMin: 9 * 60,
    workEndMin: 17 * 60,
    workDays: new Set([1, 2, 3, 4, 5]),
  });
  if (!slot || slot.start.getHours() !== 9 || slot.start.getMinutes() !== 0) {
    throw new Error("The Friday sample should move to 09:00.");
  }
  if (rangesOverlap(slot.start, slot.end, keeper.start, keeper.end)) {
    throw new Error("The proposed slot still overlaps the protected event.");
  }
}
