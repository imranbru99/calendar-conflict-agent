import { prisma } from "./prisma";

export async function writeAudit(entry: {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string;
  meta?: Record<string, unknown>;
}) {
  await prisma.auditLog.create({
    data: {
      userId: entry.userId || null,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId || "",
      meta: JSON.stringify(entry.meta ?? {}),
    },
  });
}
