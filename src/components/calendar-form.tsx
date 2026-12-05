import { saveCalendar } from "@/server/calendar-actions";

export function CalendarForm({
  calendar,
  owners,
  back,
  returnTo,
  submitLabel,
}: {
  calendar?: { id: string; name: string; description: string; color: string; ownerId: string };
  owners?: { id: string; name: string }[];
  back: string;
  returnTo: string;
  submitLabel: string;
}) {
  return (
    <form action={saveCalendar} className="form-grid card">
      {calendar ? <input type="hidden" name="id" value={calendar.id} /> : null}
      <input type="hidden" name="back" value={back} />
      <input type="hidden" name="returnTo" value={returnTo} />
      <label className="field">Name
        <input className="input" name="name" required minLength={2} maxLength={80} defaultValue={calendar?.name} />
      </label>
      <label className="field">Description
        <textarea className="textarea" name="description" maxLength={400} defaultValue={calendar?.description} />
      </label>
      <label className="field">Color
        <input className="input" name="color" defaultValue={calendar?.color || "#155e75"} pattern="#[0-9A-Fa-f]{6}" />
      </label>
      {owners ? (
        <label className="field">Owner
          <select className="select" name="ownerId" defaultValue={calendar?.ownerId || owners[0]?.id}>
            {owners.map((owner) => (
              <option key={owner.id} value={owner.id}>{owner.name}</option>
            ))}
          </select>
        </label>
      ) : null}
      <button className="btn btn-primary" type="submit">{submitLabel}</button>
    </form>
  );
}
