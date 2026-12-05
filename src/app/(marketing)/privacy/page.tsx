import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <section className="narrow section">
      <p className="kicker">Privacy</p>
      <h1>What Meridian stores.</h1>
      <p>Accounts keep a name, email, password hash, title, theme, and time zone. Calendars keep the events you type: title, place, notes, start, end, priority, and status. Conflicts and proposals are derived from those events.</p>
      <p>Passwords are hashed with bcrypt. The session is an httpOnly cookie signed with JWT. Meridian does not send your calendar to Google, Outlook, or a paid API.</p>
      <p>Contact messages store the name, email, company, topic, and the note you wrote. Audit rows record who changed a record. You can ask an administrator to delete a contact message or, after calendars are removed, an account.</p>
      <p>The database is a SQLite file on the machine that runs the app. Treat that file as private.</p>
    </section>
  );
}
