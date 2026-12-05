import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <section className="narrow section">
      <p className="kicker">Terms</p>
      <h1>How to use the desk.</h1>
      <p>Meridian proposes times. It does not attend meetings for you, and it does not move an event until someone with the right to that calendar accepts the proposal. You are responsible for the events you enter and for the priority you assign.</p>
      <p>Staff may operate the console. They may not delete users or edit roles unless an administrator grants those permissions. The seeded staff role does not have them.</p>
      <p>The resolver can be switched off. While it is off, overlaps are still recorded and existing proposals can still be accepted. Do not treat a scan as a promise that every future week is free.</p>
      <p>Working hours are a setting, not a law outside this app. If your real day runs later, change the setting before you rely on the suggestions.</p>
    </section>
  );
}
