import type { Metadata } from "next";
import { Flash } from "@/components/ui";
import { first } from "@/lib/query";
import { register } from "@/server/auth-actions";

export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  return (
    <section className="narrow section">
      <p className="kicker">Create account</p>
      <h1>Start with one calendar.</h1>
      <p className="lede">New accounts are members. An administrator can later grant staff access. You get a personal calendar as soon as you register.</p>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <form action={register} className="form-grid card">
        <label className="field">Name<input className="input" name="name" required minLength={2} /></label>
        <label className="field">Email<input className="input" type="email" name="email" required /></label>
        <label className="field">Password<input className="input" type="password" name="password" required minLength={8} autoComplete="new-password" /></label>
        <label className="field">Confirm password<input className="input" type="password" name="confirm" required minLength={8} autoComplete="new-password" /></label>
        <button className="btn btn-primary" type="submit">Create account</button>
      </form>
    </section>
  );
}
