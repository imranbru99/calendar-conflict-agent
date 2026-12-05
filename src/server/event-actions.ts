"use server";

import { prisma } from "@/lib/prisma";
import { hasPerm, requireUser } from "@/lib/session";
import { canDeleteEvent, canWriteEvent, calendarScope } from "@/lib/access";
import { EVENT_STATUSES } from "@/lib/constants";
import {
  oneOf,
  parseDateTimeLocal,
  parseIntIn,
  requireText,
  safeReturn,
  text,
} from "@/lib/validators";
import { go } from "@/lib/redirects";
import { writeAudit } from "@/lib/audit";
import { actionError } from "@/lib/errors";
import { scanConflicts } from "@/lib/scan";

async function readEventInput(formData: FormData, back: string) {
  const title = requireText(text(formData.get("title")), "Title", 2, 120);
  const notes = text(formData.get("notes"));
  const location = text(formData.get("location"));
  const start = parseDateTimeLocal(text(formData.get("start")));
  const end = parseDateTimeLocal(text(formData.get("end")));
  const priority = parseIntIn(text(formData.get("priority")), "Priority", 1, 5);
  const status = oneOf(text(formData.get("status")), EVENT_STATUSES, "status");
  const calendarId = text(formData.get("calendarId"));
  if (!title.ok) go(back, "error", title.error);
  if (notes.length > 2000) go(back, "error", "Notes must be 2000 characters or fewer.");
  if (location.length > 160) go(back, "error", "Location must be 160 characters or fewer.");
  if (!start.ok) go(back, "error", start.error);
  if (!end.ok) go(back, "error", end.error);
  if (!priority.ok) go(back, "error", priority.error);
  if (!status.ok) go(back, "error", status.error);
  if (end.value.getTime() <= start.value.getTime()) go(back, "error", "The end must be after the start.");
  const duration = end.value.getTime() - start.value.getTime();
  if (duration < 15 * 60 * 1000) go(back, "error", "Events must last at least 15 minutes.");
  if (duration > 12 * 60 * 60 * 1000) go(back, "error", "Events must be 12 hours or shorter.");
  if (!calendarId) go(back, "error", "Choose a calendar.");
  return {
    title: title.value,
    notes,
    location,
    start: start.value,
    end: end.value,
    priority: priority.value,
    status: status.value,
    calendarId,
  };
}

export async function saveEvent(formData: FormData) {
  const user = await requireUser();
  const id = text(formData.get("id"));
  const fallback = id ? `/events/${id}/edit` : "/events/new";
  const back = safeReturn(formData.get("back"), fallback);
  const returnTo = safeReturn(formData.get("returnTo"), id ? `/events/${id}` : "/events");
  const input = await readEventInput(formData, back);

  const calendar = await prisma.calendar.findFirst({
    where: { id: input.calendarId, ...calendarScope(user) },
  });
  if (!calendar) go(back, "error", "Choose a calendar you can use.");
  if (!hasPerm(user, "events.write") && calendar.ownerId !== user.id) {
    go(back, "error", "You cannot add events to that calendar.");
  }

  let ownerId = calendar.ownerId;
  try {
    if (id) {
      const existing = await prisma.event.findUnique({ where: { id }, include: { calendar: true } });
      if (!existing) go("/events", "error", "That event was not found.");
      if (!canWriteEvent(user, existing)) go(back, "error", "You cannot edit that event.");
      await prisma.event.update({
        where: { id },
        data: { ...input },
      });
      await writeAudit({ userId: user.id, action: "event.update", entityType: "Event", entityId: id });
      ownerId = existing.calendar.ownerId;
      if (existing.calendar.ownerId !== calendar.ownerId) {
        await scanConflicts({ ownerId: existing.calendar.ownerId, actorId: user.id, notify: false });
      }
    } else {
      const created = await prisma.event.create({
        data: { ...input, createdById: user.id },
      });
      await writeAudit({ userId: user.id, action: "event.create", entityType: "Event", entityId: created.id });
    }
  } catch (error) {
    go(back, "error", actionError(error, "Could not save that event."));
  }

  const summary = await scanConflicts({ ownerId, actorId: user.id, notify: true });
  go(returnTo, "notice", `Event saved. ${summary.message}`);
}

export async function deleteEvent(formData: FormData) {
  const user = await requireUser();
  const id = text(formData.get("id"));
  const returnTo = safeReturn(formData.get("returnTo"), "/events");
  const existing = await prisma.event.findUnique({ where: { id }, include: { calendar: true } });
  if (!existing) go(returnTo, "error", "That event was not found.");
  if (!canDeleteEvent(user, existing)) go(returnTo, "error", "You cannot delete that event.");
  await prisma.event.delete({ where: { id } });
  await writeAudit({ userId: user.id, action: "event.delete", entityType: "Event", entityId: id, meta: { title: existing.title } });
  const summary = await scanConflicts({ ownerId: existing.calendar.ownerId, actorId: user.id, notify: false });
  go(returnTo, "notice", `Event deleted. ${summary.message}`);
}
