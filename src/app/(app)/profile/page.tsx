import { THEMES, TIMEZONES } from "@/lib/constants";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { updatePassword, updateProfile } from "@/server/profile-actions";

export const metadata = { title: "Profile" };

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  return (
    <>
      <PageIntro kicker={user.role.name} title="Profile" lede="Theme is saved on your account. Event times still use the server clock so they stay lined up with working hours." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <form action={updateProfile} className="form-grid card">
        <label className="field">Name<input className="input" name="name" required defaultValue={user.name} /></label>
        <label className="field">Title<input className="input" name="title" defaultValue={user.title} /></label>
        <label className="field">Time zone
          <select className="select" name="timezone" defaultValue={user.timezone}>
            {TIMEZONES.map((zone) => <option key={zone} value={zone}>{zone}</option>)}
          </select>
        </label>
        <label className="field">Theme
          <select className="select" name="theme" defaultValue={user.theme}>
            {THEMES.map((theme) => <option key={theme} value={theme}>{theme}</option>)}
          </select>
        </label>
        <p className="muted">Email: {user.email}</p>
        <button className="btn btn-primary" type="submit">Save profile</button>
      </form>
      <form action={updatePassword} className="form-grid card" style={{ marginTop: "1rem" }}>
        <h2 style={{ margin: 0 }}>Password</h2>
        <label className="field">Current<input className="input" type="password" name="current" required autoComplete="current-password" /></label>
        <label className="field">New<input className="input" type="password" name="password" required minLength={8} autoComplete="new-password" /></label>
        <label className="field">Confirm<input className="input" type="password" name="confirm" required minLength={8} autoComplete="new-password" /></label>
        <button className="btn btn-secondary" type="submit">Update password</button>
      </form>
    </>
  );
}
