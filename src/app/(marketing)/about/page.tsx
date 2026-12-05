import type { Metadata } from "next";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <section className="narrow section">
      <p className="kicker">About</p>
      <h1>A calendar that admits when two things cannot both happen.</h1>
      <p>Meridian is a local workspace for people who keep their own events and want an honest answer when those events collide. The product does not sign in to Google or Outlook. You type the event, set a priority from 1 to 5, and the scan does the rest.</p>
      <p>Staff can run the console, the queue, and the content. They cannot delete a user or rewrite who is allowed to change roles. That split is stored as permissions, not as a hidden check on a job title.</p>
      <p>Working hours default to 09:00–17:00 on weekdays. The resolver will not offer a late-night slot just because the grid looks empty there. If you want a different fence, an administrator changes the setting and the next scan follows it.</p>
      <p>Accepting a proposal is the only way an event moves. Until then it is a suggestion with a reason you can read.</p>
    </section>
  );
}
