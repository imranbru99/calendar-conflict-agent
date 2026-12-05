import { prisma } from "./prisma";
import { runJobHandler, type JobPayload } from "./job-handlers";
import { writeAudit } from "./audit";

export async function enqueueJob(type: string, payload: JobPayload, userId?: string | null) {
  const job = await prisma.job.create({
    data: {
      type,
      payload: JSON.stringify(payload),
      status: "pending",
      runAt: new Date(),
    },
  });
  await writeAudit({
    userId,
    action: "job.enqueue",
    entityType: "Job",
    entityId: job.id,
    meta: { type },
  });
  return job;
}

export type JobRun = {
  id: string;
  type: string;
  status: string;
  detail: string;
};

export async function processPendingJobs() {
  await prisma.job.updateMany({
    where: { status: "running" },
    data: { status: "pending" },
  });

  const queued = await prisma.job.findMany({
    where: { status: "pending", runAt: { lte: new Date() } },
    orderBy: { createdAt: "asc" },
    take: 25,
  });

  const jobs: JobRun[] = [];
  for (const job of queued) {
    const claimed = await prisma.job.updateMany({
      where: { id: job.id, status: "pending" },
      data: { status: "running", attempts: { increment: 1 } },
    });
    if (claimed.count === 0) continue;

    try {
      const payload = JSON.parse(job.payload || "{}") as JobPayload;
      const result = await runJobHandler(job.type, payload);
      const detail = "message" in result ? result.message : "Completed";
      await prisma.job.update({
        where: { id: job.id },
        data: { status: "completed", result: JSON.stringify(result), lastError: "" },
      });
      jobs.push({ id: job.id, type: job.type, status: "completed", detail });
    } catch (error) {
      const current = await prisma.job.findUnique({ where: { id: job.id } });
      const message = error instanceof Error ? error.message : "Job failed";
      const attempts = current?.attempts ?? 1;
      const maxAttempts = current?.maxAttempts ?? 3;
      const status = attempts >= maxAttempts ? "failed" : "pending";
      await prisma.job.update({
        where: { id: job.id },
        data: { status, lastError: message },
      });
      jobs.push({ id: job.id, type: job.type, status, detail: message });
    }
  }

  return { processed: jobs.length, jobs };
}
