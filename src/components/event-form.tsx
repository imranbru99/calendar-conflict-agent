import { PRIORITY_LABELS } from "@/lib/constants";
import { toDatetimeLocal } from "@/lib/format";
import { saveEvent } from "@/server/event-actions";

type CalendarOption = { id: string; name: string };
type EventDefaults = {
  id: string;
  calendarId: string;
  title: string;
  notes: string;
  location: string;
  start: Date;
  end: Date;
  priority: number;
  status: string;
};

export function EventForm({
  calendars,
  event,
  back,
  returnTo,
  submitLabel,
}: {
  calendars: CalendarOption[];
  event?: EventDefaults;
  back: string;
  returnTo: string;
  submitLabel: string;
}) {
  return (
    <form action={saveEvent} className="form-grid card">
      {event ? <input type="hidden" name="id" value={event.id} /> : null}
      <input type="hidden" name="back" value={back} />
      <input type="hidden" name="returnTo" value={returnTo} />
      <label className="field">Calendar
        <select className="select" name="calendarId" required defaultValue={event?.calendarId || calendars[0]?.id}>
          {calendars.map((calendar) => (
            <option key={calendar.id} value={calendar.id}>{calendar.name}</option>
          ))}
        </select>
      </label>
      <label className="field">Title
        <input className="input" name="title" required minLength={2} maxLength={120} defaultValue={event?.title} />
      </label>
      <label className="field">Location
        <input className="input" name="location" maxLength={160} defaultValue={event?.location} />
      </label>
      <div className="grid-2">
        <label className="field">Starts
          <input className="input" type="datetime-local" name="start" required defaultValue={event ? toDatetimeLocal(event.start) : ""} />
        </label>
        <label className="field">Ends
          <input className="input" type="datetime-local" name="end" required defaultValue={event ? toDatetimeLocal(event.end) : ""} />
        </label>
      </div>
      <div className="grid-2">
        <label className="field">Priority
          <select className="select" name="priority" defaultValue={String(event?.priority ?? 3)}>
            {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{value} · {label}</option>
            ))}
          </select>
        </label>
        <label className="field">Status
          <select className="select" name="status" defaultValue={event?.status || "confirmed"}>
            <option value="confirmed">Confirmed</option>
            <option value="proposed">Proposed</option>
          </select>
        </label>
      </div>
      <label className="field">Notes
        <textarea className="textarea" name="notes" maxLength={2000} defaultValue={event?.notes} />
      </label>
      <p className="muted">Priority 1 is protected. Priority 5 is the first event the resolver will offer to move. Proposed events do not create conflicts.</p>
      <button className="btn btn-primary" type="submit">{submitLabel}</button>
    </form>
  );
}
