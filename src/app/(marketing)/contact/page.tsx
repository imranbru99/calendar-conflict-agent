import type { Metadata } from "next";
import { CONTACT_TOPICS } from "@/lib/constants";
import { Flash } from "@/components/ui";
import { first } from "@/lib/query";
import { sendContact } from "@/server/content-actions";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  return (
    <section className="narrow section">
      <p className="kicker">Contact</p>
      <h1>Write to the desk.</h1>
      <p className="lede">Questions about roles, the resolver flag, or a studio rollout land in the contact list. There is no chatbot on this form.</p>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <form action={sendContact} className="form-grid card">
        <label className="hp">Company site<input name="company_site" tabIndex={-1} autoComplete="off" /></label>
        <label className="field">Name<input className="input" name="name" required minLength={2} /></label>
        <label className="field">Email<input className="input" type="email" name="email" required /></label>
        <label className="field">Company<input className="input" name="company" /></label>
        <label className="field">Topic
          <select className="select" name="topic" defaultValue="product">
            {CONTACT_TOPICS.map((topic) => <option key={topic} value={topic}>{topic}</option>)}
          </select>
        </label>
        <label className="field">Message<textarea className="textarea" name="message" required minLength={10} /></label>
        <button className="btn btn-primary" type="submit">Send</button>
      </form>
    </section>
  );
}
