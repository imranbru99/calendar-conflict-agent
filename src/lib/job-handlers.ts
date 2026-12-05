import { scanConflicts } from "./scan";
import { AppError } from "./errors";

export type JobPayload = Record<string, unknown>;

export async function runJobHandler(type: string, payload: JobPayload) {
  if (type === "CONFLICT_SCAN") {
    const ownerId = typeof payload.ownerId === "string" && payload.ownerId ? payload.ownerId : undefined;
    const actorId = typeof payload.requestedBy === "string" ? payload.requestedBy : null;
    return scanConflicts({ ownerId, actorId, notify: true });
  }
  throw new AppError("No handler is registered for this job. The queue runs CONFLICT_SCAN.");
}
