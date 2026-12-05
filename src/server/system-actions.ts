"use server";

import { prisma } from "@/lib/prisma";
import { hasPerm, requireUser } from "@/lib/session";
import { REQUIRED_SETTINGS } from "@/lib/constants";
import { checked, parseClock, parseIntIn, parseWorkDays, requireText, text } from "@/lib/validators";
import { go } from "@/lib/redirects";
import { writeAudit } from "@/lib/audit";
import { enqueueJob, processPendingJobs } from "@/lib/jobs";
import { actionError } from "@/lib/errors";
import { clockToMinutes } from "@/lib/slots";

function settingKey(value: string) {
  return /^[A-Za-z][A-Za-z0-9._-]{0,40}$/.test(value);
}

export async function saveWorkspace(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "settings.write")) go("/admin/settings", "error", "You cannot change settings.");
  const workStart = parseClock(text(formData.get("workStart")));
  const workEnd = parseClock(text(formData.get("workEnd")));
  const workDays = parseWorkDays(text(formData.get("workDays")));
  const horizon = parseIntIn(text(formData.get("resolveHorizonDays")), "Horizon", 1, 30);
  const orgName = requireText(text(formData.get("orgName")), "Workspace name", 2, 80);
  const supportEmail = text(formData.get("supportEmail"));
  if (!workStart.ok) go("/admin/settings", "error", workStart.error);
  if (!workEnd.ok) go("/admin/settings", "error", workEnd.error);
  if (!workDays.ok) go("/admin/settings", "error", workDays.error);
  if (!horizon.ok) go("/admin/settings", "error", horizon.error);
  if (!orgName.ok) go("/admin/settings", "error", orgName.error);
  const startMin = clockToMinutes(workStart.value);
  const endMin = clockToMinutes(workEnd.value);
  if (startMin === null || endMin === null || startMin >= endMin) {
    go("/admin/settings", "error", "Working hours must start before they end.");
  }
  if (supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) {
    go("/admin/settings", "error", "Enter a valid support email or leave it blank.");
  }
  const resolverEnabled = checked(formData.get("resolverEnabled")) ? "true" : "false";
  const pairs: [string, string][] = [
    ["resolverEnabled", resolverEnabled],
    ["workStart", workStart.value],
    ["workEnd", workEnd.value],
    ["workDays", workDays.value],
    ["resolveHorizonDays", String(horizon.value)],
    ["orgName", orgName.value],
    ["supportEmail", supportEmail],
  ];
  for (const [key, value] of pairs) {
    await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  await writeAudit({
    userId: user.id,
    action: "settings.update",
    entityType: "Setting",
    entityId: "workspace",
    meta: { resolverEnabled, workStart: workStart.value, workEnd: workEnd.value },
  });
  go("/admin/settings", "notice", resolverEnabled === "true" ? "Workspace saved. The resolver is on." : "Workspace saved. The resolver is off.");
}

export async function saveSetting(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "settings.write")) go("/admin/settings", "error", "You cannot change settings.");
  const key = text(formData.get("key"));
  const value = text(formData.get("value"));
  if (!settingKey(key)) go("/admin/settings", "error", "Setting keys use letters, numbers, dots, or dashes.");
  if (value.length > 2000) go("/admin/settings", "error", "That value is too long.");
  if (key === "resolverEnabled" && value !== "true" && value !== "false") {
    go("/admin/settings", "error", "resolverEnabled must be true or false.");
  }
  await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  await writeAudit({ userId: user.id, action: "settings.update", entityType: "Setting", entityId: key, meta: { value } });
  go("/admin/settings", "notice", `${key} saved.`);
}

export async function deleteSetting(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "settings.write")) go("/admin/settings", "error", "You cannot change settings.");
  const key = text(formData.get("key"));
  if ((REQUIRED_SETTINGS as readonly string[]).includes(key)) {
    go("/admin/settings", "error", "That setting is required.");
  }
  await prisma.setting.delete({ where: { key } }).catch(() => null);
  await writeAudit({ userId: user.id, action: "settings.delete", entityType: "Setting", entityId: key });
  go("/admin/settings", "notice", "Setting removed.");
}

export async function setResolver(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "settings.write")) go("/admin", "error", "You cannot change the resolver.");
  const value = text(formData.get("value")) === "true" ? "true" : "false";
  await prisma.setting.upsert({
    where: { key: "resolverEnabled" },
    update: { value },
    create: { key: "resolverEnabled", value },
  });
  await writeAudit({
    userId: user.id,
    action: "settings.update",
    entityType: "Setting",
    entityId: "resolverEnabled",
    meta: { value },
  });
  go("/admin", "notice", value === "true" ? "Resolver is on." : "Resolver is off. Scans still record overlaps.");
}

export async function enqueueScanJob(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "jobs.manage")) go("/admin/jobs", "error", "You cannot queue jobs.");
  const ownerId = text(formData.get("ownerId"));
  if (ownerId) {
    const owner = await prisma.user.findUnique({ where: { id: ownerId } });
    if (!owner) go("/admin/jobs", "error", "Choose a person or leave the field on everyone.");
  }
  await enqueueJob("CONFLICT_SCAN", { ownerId, requestedBy: user.id }, user.id);
  go("/admin/jobs", "notice", "CONFLICT_SCAN queued. Run it here, or from the terminal with npm run jobs.");
}

export async function runPendingJobs() {
  const user = await requireUser();
  if (!hasPerm(user, "jobs.manage")) go("/admin/jobs", "error", "You cannot run jobs.");
  let notice = "No pending jobs.";
  try {
    const summary = await processPendingJobs();
    await writeAudit({
      userId: user.id,
      action: "job.process",
      entityType: "Job",
      meta: { processed: summary.processed },
    });
    const failed = summary.jobs.filter((job) => job.status !== "completed").length;
    notice =
      summary.processed === 0
        ? "No pending jobs."
        : `Processed ${summary.processed} job(s)${failed ? `, ${failed} need attention` : ""}.`;
  } catch (error) {
    go("/admin/jobs", "error", actionError(error, "Could not run jobs."));
  }
  go("/admin/jobs", "notice", notice);
}

export async function retryJob(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "jobs.manage")) go("/admin/jobs", "error", "You cannot retry jobs.");
  const id = text(formData.get("id"));
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) go("/admin/jobs", "error", "That job was not found.");
  await prisma.job.update({
    where: { id },
    data: { status: "pending", lastError: "", runAt: new Date() },
  });
  await writeAudit({ userId: user.id, action: "job.retry", entityType: "Job", entityId: id });
  go("/admin/jobs", "notice", "Job returned to the queue.");
}

export async function createNotification(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "notifications.write")) go("/admin/notifications", "error", "You cannot send notifications.");
  const userId = text(formData.get("userId"));
  const title = requireText(text(formData.get("title")), "Title", 2, 120);
  const body = requireText(text(formData.get("body")), "Message", 2, 500);
  const href = text(formData.get("href"));
  if (!title.ok) go("/admin/notifications", "error", title.error);
  if (!body.ok) go("/admin/notifications", "error", body.error);
  if (href && (!href.startsWith("/") || href.startsWith("//"))) {
    go("/admin/notifications", "error", "Links must start with a single /.");
  }
  const recipient = await prisma.user.findUnique({ where: { id: userId } });
  if (!recipient) go("/admin/notifications", "error", "Choose a person.");
  const row = await prisma.notification.create({
    data: { userId, title: title.value, body: body.value, href },
  });
  await writeAudit({ userId: user.id, action: "notification.create", entityType: "Notification", entityId: row.id });
  go("/admin/notifications", "notice", "Notification sent.");
}

export async function deleteNotification(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "notifications.write")) go("/admin/notifications", "error", "You cannot delete notifications.");
  const id = text(formData.get("id"));
  await prisma.notification.delete({ where: { id } });
  await writeAudit({ userId: user.id, action: "notification.delete", entityType: "Notification", entityId: id });
  go("/admin/notifications", "notice", "Notification deleted.");
}
