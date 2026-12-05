import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Server error" };

export default function ServerErrorPage() {
  return (
    <main id="main" className="narrow section">
      <p className="kicker">Server error</p>
      <h1>Meridian could not complete that request.</h1>
      <p className="lede">
        This is the server error page. A failed view uses the app error boundary first. Use this page when you need a stable address for a failure that is not a missing record.
      </p>
      <ul>
        <li>Check the form you just sent and try it again.</li>
        <li>If a scan was running, open the job queue and read the last error.</li>
        <li>Your calendars stay as they were. A proposal is never applied by an error.</li>
      </ul>
      <div className="cluster">
        <Link className="btn btn-primary" href="/">Home</Link>
        <Link className="btn btn-secondary" href="/dashboard">Desk</Link>
        <Link className="btn btn-secondary" href="/contact">Contact</Link>
      </div>
    </main>
  );
}
