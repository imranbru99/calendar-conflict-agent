import Link from "next/link";
import { formatRange, priorityLabel } from "@/lib/format";
import { StatusBadge } from "./ui";
import { ConfirmSubmit } from "./confirm-submit";
import {
  acceptProposal,
  ignoreConflict,
  rejectProposal,
  reopenConflict,
  scanOwner,
} from "@/server/conflict-actions";

type EventSide = {
  id: string;
  title: string;
  start: Date;
  end: Date;
  priority: number;
  status: string;
  calendar: { name: string; owner: { id: string; name: string } };
};

export function ConflictPanel({
  conflict,
  returnTo,
  canAct,
}: {
  conflict: {
    id: string;
    status: string;
    eventA: EventSide;
    eventB: EventSide;
    proposals: {
      id: string;
      eventId: string;
      newStart: Date;
      newEnd: Date;
      reason: string;
      status: string;
      event: { title: string };
    }[];
  };
  returnTo: string;
  canAct: boolean;
}) {
  const pending = conflict.proposals.find((item) => item.status === "pending");
  const ownerId = conflict.eventA.calendar.owner.id;
  return (
    <div className="stack">
      <section className="card">
        <div className="cluster" style={{ justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>The overlap</h2>
          <StatusBadge status={conflict.status} />
        </div>
        <div className="grid-2" style={{ marginTop: "1rem" }}>
          {[conflict.eventA, conflict.eventB].map((event) => (
            <div key={event.id}>
              <Link href={`/events/${event.id}`}><strong>{event.title}</strong></Link>
              <p className="muted" style={{ margin: "0.2rem 0" }}>{event.calendar.name} · {event.calendar.owner.name}</p>
              <p style={{ margin: 0 }}>{formatRange(event.start, event.end)}</p>
              <p className="muted">{priorityLabel(event.priority)} · {event.status}</p>
            </div>
          ))}
        </div>
      </section>

      {pending ? (
        <section className="card">
          <p className="kicker">Proposal</p>
          <h2 style={{ marginTop: 0 }}>Move {pending.event.title}</h2>
          <p>{formatRange(pending.newStart, pending.newEnd)}</p>
          <p className="muted">{pending.reason}</p>
          {canAct ? (
            <div className="cluster">
              <form action={acceptProposal}>
                <input type="hidden" name="proposalId" value={pending.id} />
                <input type="hidden" name="returnTo" value={returnTo} />
                <button className="btn btn-primary" type="submit">Accept new time</button>
              </form>
              <form action={rejectProposal}>
                <input type="hidden" name="proposalId" value={pending.id} />
                <input type="hidden" name="returnTo" value={returnTo} />
                <button className="btn btn-secondary" type="submit">Reject</button>
              </form>
            </div>
          ) : <p>You can read this proposal. Only the owner or staff can accept it.</p>}
        </section>
      ) : (
        <p className="card">No pending proposal. If the resolver is on, scan again. Rejected slots are skipped the next time.</p>
      )}

      {conflict.proposals.filter((item) => item.status !== "pending").length > 0 ? (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Earlier proposals</h2>
          <ul>
            {conflict.proposals.filter((item) => item.status !== "pending").map((item) => (
              <li key={item.id}>
                <StatusBadge status={item.status} /> {item.event.title}: {formatRange(item.newStart, item.newEnd)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {canAct ? (
        <div className="cluster">
          {conflict.status === "ignored" ? (
            <form action={reopenConflict}>
              <input type="hidden" name="conflictId" value={conflict.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <button className="btn btn-secondary" type="submit">Reopen and scan</button>
            </form>
          ) : (
            <form action={ignoreConflict}>
              <input type="hidden" name="conflictId" value={conflict.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <ConfirmSubmit label="Ignore this pair" message="Ignore this overlap until someone reopens it?" />
            </form>
          )}
          <form action={scanOwner}>
            <input type="hidden" name="ownerId" value={ownerId} />
            <input type="hidden" name="returnTo" value={returnTo} />
            <button className="btn btn-secondary" type="submit">Scan this person</button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
