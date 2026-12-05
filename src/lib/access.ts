import type { Prisma } from "@prisma/client";

export const userInclude = {
  role: {
    include: {
      permissions: { include: { permission: true } },
    },
  },
} satisfies Prisma.UserInclude;

export type SessionUser = Prisma.UserGetPayload<{ include: typeof userInclude }>;

export function hasPerm(user: SessionUser, key: string) {
  return user.role.permissions.some((row) => row.permission.key === key);
}

export function seesAllCalendars(user: SessionUser) {
  return hasPerm(user, "admin.access") || hasPerm(user, "calendars.read");
}

export function calendarScope(user: SessionUser): Prisma.CalendarWhereInput {
  if (seesAllCalendars(user)) return {};
  return { ownerId: user.id };
}

export function eventScope(user: SessionUser): Prisma.EventWhereInput {
  if (hasPerm(user, "admin.access") || hasPerm(user, "events.read")) return {};
  return { calendar: { ownerId: user.id } };
}

export function conflictScope(user: SessionUser): Prisma.ConflictWhereInput {
  if (hasPerm(user, "admin.access") || hasPerm(user, "conflicts.read")) return {};
  return { eventA: { calendar: { ownerId: user.id } } };
}

export function canWriteCalendar(user: SessionUser, calendar: { ownerId: string }) {
  if (hasPerm(user, "calendars.write")) return true;
  return calendar.ownerId === user.id;
}

export function canDeleteCalendar(user: SessionUser, calendar: { ownerId: string }) {
  if (hasPerm(user, "calendars.delete")) return true;
  return calendar.ownerId === user.id;
}

export function canWriteEvent(user: SessionUser, event: { calendar: { ownerId: string } }) {
  if (hasPerm(user, "events.write")) return true;
  return event.calendar.ownerId === user.id;
}

export function canDeleteEvent(user: SessionUser, event: { calendar: { ownerId: string } }) {
  if (hasPerm(user, "events.delete")) return true;
  return event.calendar.ownerId === user.id;
}

export function canResolveConflict(user: SessionUser, ownerId: string) {
  if (hasPerm(user, "conflicts.write")) return true;
  return ownerId === user.id;
}
