import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { formatWhen, statusLabel } from "@/lib/format";
import { Flash, PageIntro, StatusBadge } from "@/components/ui";
import { enqueueScanJob, retryJob, runPendingJobs } from "@/server/system-actions";

export const metadata = { title: "Jobs" };

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const query = await searchParams;
  const [jobs, users] = await Promise.all([
    prisma.job.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.user.findMany({ orderBy: { name: "asc" } }),
  ]);
  const canRun = hasPerm(actor, "jobs.manage");
  return (
    <>
      <PageIntro title="Jobs" lede="CONFLICT_SCAN checks overlaps and, when the resolver is on, files a slot. Run the queue here or with npm run jobs." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      {canRun ? (
        <div className="grid-2" style={{ marginBottom: "1rem" }}>
          <form action={enqueueScanJob} className="form-grid card">
            <label className="field">Person
              <select className="select" name="ownerId" defaultValue="">
                <option value="">Everyone</option>
                {users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
              </select>
            </label>
            <button className="btn btn-primary" type="submit">Queue CONFLICT_SCAN</button>
          </form>
          <form action={runPendingJobs} className="card">
            <h2 style={{ marginTop: 0 }}>Run the queue</h2>
            <p className="muted">Pending jobs are claimed one at a time. A failed job can be returned to the queue.</p>
            <button className="btn btn-secondary" type="submit">Run pending jobs</button>
          </form>
        </div>
      ) : null}
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Type</th><th>Status</th><th>When</th><th>Result</th><th></th></tr></thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id}>
                <td>{job.type}<div className="muted">{job.payload}</div></td>
                <td><StatusBadge status={job.status} /> <span className="muted">{statusLabel(job.status)} · try {job.attempts}</span></td>
                <td>{formatWhen(job.createdAt)}</td>
                <td>{job.lastError || job.result.slice(0, 180)}</td>
                <td>
                  {canRun && job.status !== "pending" ? (
                    <form action={retryJob}>
                      <input type="hidden" name="id" value={job.id} />
                      <button className="btn btn-secondary btn-small" type="submit">Retry</button>
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {jobs.length === 0 ? <p className="muted">The queue is empty.</p> : null}
      </div>
    </>
  );
}
