import type { Metadata } from "next";
import { Flash } from "@/components/ui";
import { first } from "@/lib/query";
import { safeNext } from "@/lib/validators";
import { login } from "@/server/auth-actions";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const next = safeNext(first(query.next));
  return (
    <section className="narrow section">
      <p className="kicker">Log in</p>
      <h1>Back to the week.</h1>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <form action={login} className="form-grid card">
        <input type="hidden" name="next" value={next} />
        <label className="field">Email<input className="input" type="email" name="email" required autoComplete="username" /></label>
        <label className="field">Password<input className="input" type="password" name="password" required autoComplete="current-password" /></label>
        <button className="btn btn-primary" type="submit">Log in</button>
      </form>
      <p className="muted">Seeded desks: admin@calendar.test, staff@calendar.test, and user@calendar.test. Passwords are in the README.</p>
    </section>
  );
}
