import type { Metadata } from "next";

export const metadata: Metadata = { title: "Features" };

const items = [
  ["Real overlaps", "An overlap is start-before-end, on confirmed events that belong to the same person. Touching at a boundary is not a conflict. A draft marked proposed is ignored until you confirm it."],
  ["Priority decides who moves", "1 is protected and 5 is movable. Equal priorities move the later event. The proposal keeps the original duration."],
  ["Working hours", "The default fence is 09:00–17:00, Monday to Friday. Administrators change the clock, the days, and how many days ahead the scan may look."],
  ["Accept or reject", "The conflict desk shows both events and the suggested slot. Accepting updates the event and resolves the pair. Rejecting keeps the old time and blocks that exact slot next time."],
  ["Resolver flag", "resolverEnabled can be turned off. Scans still record overlaps. They stop filing new proposals until the flag is on again. Pending proposals can still be accepted."],
  ["Queue", "CONFLICT_SCAN runs from the admin jobs page or from npm run jobs. The same scanner runs when you save an event, so the desk does not wait on the queue."],
  ["Roles", "Administrators, staff, and members are stored with permissions. Staff can run the console. They cannot delete users, assign roles, or edit the permission matrix."],
  ["No outside calendar", "Events are entered in Meridian. There is no Google or Outlook connection, and no paid API."],
];

export default function FeaturesPage() {
  return (
    <section className="wrap section">
      <p className="kicker">What the desk actually does</p>
      <h1>A scan, a slot, and a decision.</h1>
      <p className="lede">The week view shows the hours. The conflict desk shows the pairs that cannot both stay. The queue is there when you want the scan to run on its own.</p>
      <div className="grid-2">
        {items.map(([title, body]) => (
          <article className="card" key={title}>
            <h2>{title}</h2>
            <p>{body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
