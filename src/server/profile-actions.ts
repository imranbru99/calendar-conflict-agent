"use server";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { THEMES, TIMEZONES } from "@/lib/constants";
import { oneOf, parsePassword, requireText, text } from "@/lib/validators";
import { go } from "@/lib/redirects";
import { writeAudit } from "@/lib/audit";
import bcrypt from "bcryptjs";

export async function updateProfile(formData: FormData) {
  const user = await requireUser();
  const name = requireText(text(formData.get("name")), "Name", 2, 80);
  const title = text(formData.get("title"));
  const timezone = oneOf(text(formData.get("timezone")), TIMEZONES, "time zone");
  const theme = oneOf(text(formData.get("theme")), THEMES, "theme");
  if (!name.ok) go("/profile", "error", name.error);
  if (title.length > 80) go("/profile", "error", "Title must be 80 characters or fewer.");
  if (!timezone.ok) go("/profile", "error", timezone.error);
  if (!theme.ok) go("/profile", "error", theme.error);

  await prisma.user.update({
    where: { id: user.id },
    data: { name: name.value, title, timezone: timezone.value, theme: theme.value },
  });
  await writeAudit({ userId: user.id, action: "profile.update", entityType: "User", entityId: user.id });
  go("/profile", "notice", "Profile saved. The week grid still uses the server clock so it stays aligned with working hours.");
}

export async function updatePassword(formData: FormData) {
  const user = await requireUser();
  const current = text(formData.get("current"));
  const next = parsePassword(text(formData.get("password")));
  const confirm = text(formData.get("confirm"));
  if (!next.ok) go("/profile", "error", next.error);
  if (next.value !== confirm) go("/profile", "error", "New passwords do not match.");
  const row = await prisma.user.findUnique({ where: { id: user.id } });
  if (!row || !(await bcrypt.compare(current, row.passwordHash))) {
    go("/profile", "error", "The current password is not right.");
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(next.value, 10) },
  });
  await writeAudit({ userId: user.id, action: "profile.password", entityType: "User", entityId: user.id });
  go("/profile", "notice", "Password updated.");
}
