"use server";

import { prisma } from "@/lib/prisma";
import { hasPerm, requireUser } from "@/lib/session";
import { canDeleteCalendar, canWriteCalendar } from "@/lib/access";
import { parseColor, requireText, safeReturn, text } from "@/lib/validators";
import { go } from "@/lib/redirects";
import { writeAudit } from "@/lib/audit";
import { actionError } from "@/lib/errors";
import { scanConflicts } from "@/lib/scan";

export async function saveCalendar(formData: FormData) {
  const user = await requireUser();
  const id = text(formData.get("id"));
  const fallback = id ? `/calendars/${id}/edit` : "/calendars/new";
  const returnTo = safeReturn(formData.get("returnTo"), id ? `/calendars/${id}` : "/calendars");
  const back = safeReturn(formData.get("back"), fallback);
  const name = requireText(text(formData.get("name")), "Name", 2, 80);
  const description = text(formData.get("description"));
  const color = parseColor(text(formData.get("color")) || "#155e75");
  if (!name.ok) go(back, "error", name.error);
  if (description.length > 400) go(back, "error", "Description must be 400 characters or fewer.");
  if (!color.ok) go(back, "error", color.error);

  let ownerId = user.id;
  const requestedOwner = text(formData.get("ownerId"));
  if (requestedOwner && hasPerm(user, "calendars.write")) ownerId = requestedOwner;

  try {
    if (id) {
      const existing = await prisma.calendar.findUnique({ where: { id } });
      if (!existing) go("/calendars", "error", "That calendar was not found.");
      if (!canWriteCalendar(user, existing)) go(back, "error", "You cannot edit that calendar.");
      if (!hasPerm(user, "calendars.write")) ownerId = existing.ownerId;
      const owner = await prisma.user.findUnique({ where: { id: ownerId } });
      if (!owner) go(back, "error", "Choose a valid owner.");
      await prisma.calendar.update({
        where: { id },
        data: { name: name.value, description, color: color.value, ownerId },
      });
      await writeAudit({
        userId: user.id,
        action: "calendar.update",
        entityType: "Calendar",
        entityId: id,
      });
      if (ownerId !== existing.ownerId) {
        await scanConflicts({ ownerId: existing.ownerId, actorId: user.id, notify: false });
        await scanConflicts({ ownerId, actorId: user.id, notify: false });
      }
    } else {
      const owner = await prisma.user.findUnique({ where: { id: ownerId } });
      if (!owner) go(back, "error", "Choose a valid owner.");
      const created = await prisma.calendar.create({
        data: { name: name.value, description, color: color.value, ownerId },
      });
      await writeAudit({
        userId: user.id,
        action: "calendar.create",
        entityType: "Calendar",
        entityId: created.id,
      });
    }
  } catch (error) {
    go(back, "error", actionError(error, "Could not save that calendar."));
  }
  go(returnTo, "notice", "Calendar saved.");
}

export async function deleteCalendar(formData: FormData) {
  const user = await requireUser();
  const id = text(formData.get("id"));
  const returnTo = safeReturn(formData.get("returnTo"), "/calendars");
  const existing = await prisma.calendar.findUnique({ where: { id } });
  if (!existing) go(returnTo, "error", "That calendar was not found.");
  if (!canDeleteCalendar(user, existing)) go(returnTo, "error", "You cannot delete that calendar.");
  await prisma.calendar.delete({ where: { id } });
  await writeAudit({ userId: user.id, action: "calendar.delete", entityType: "Calendar", entityId: id });
  await scanConflicts({ ownerId: existing.ownerId, actorId: user.id, notify: false });
  go(returnTo, "notice", "Calendar deleted, along with its events.");
}
