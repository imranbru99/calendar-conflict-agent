import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { REQUIRED_SETTINGS } from "@/lib/constants";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { deleteSetting, saveSetting, saveWorkspace } from "@/server/system-actions";

export const metadata = { title: "Settings" };

function valueOf(rows: { key: string; value: string }[], key: string, fallback: string) {
  return rows.find((row) => row.key === key)?.value ?? fallback;
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const query = await searchParams;
  const settings = await prisma.setting.findMany({ orderBy: { key: "asc" } });
  const canWrite = hasPerm(actor, "settings.write");
  return (
    <>
      <PageIntro title="Settings" lede="Working hours fence the resolver. The feature flag stops new proposals without hiding overlaps." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      {canWrite ? (
        <form action={saveWorkspace} className="form-grid card">
          <label className="field">Workspace name<input className="input" name="orgName" defaultValue={valueOf(settings, "orgName", "Meridian")} /></label>
          <label className="field">Support email<input className="input" name="supportEmail" defaultValue={valueOf(settings, "supportEmail", "")} /></label>
          <div className="grid-2">
            <label className="field">Work starts<input className="input" name="workStart" defaultValue={valueOf(settings, "workStart", "09:00")} /></label>
            <label className="field">Work ends<input className="input" name="workEnd" defaultValue={valueOf(settings, "workEnd", "17:00")} /></label>
          </div>
          <label className="field">Working days
            <input className="input" name="workDays" defaultValue={valueOf(settings, "workDays", "1,2,3,4,5")} />
          </label>
          <p className="muted">0 is Sunday and 6 is Saturday. Default is Monday through Friday.</p>
          <label className="field">Horizon in days<input className="input" name="resolveHorizonDays" defaultValue={valueOf(settings, "resolveHorizonDays", "14")} /></label>
          <label className="cluster">
            <input type="checkbox" name="resolverEnabled" value="true" defaultChecked={valueOf(settings, "resolverEnabled", "true") === "true"} />
            Resolver enabled
          </label>
          <button className="btn btn-primary" type="submit">Save workspace</button>
        </form>
      ) : null}
      <div className="table-wrap card" style={{ marginTop: "1rem" }}>
        <table className="data">
          <thead><tr><th>Key</th><th>Value</th><th></th></tr></thead>
          <tbody>
            {settings.map((setting) => (
              <tr key={setting.id}>
                <td>{setting.key}</td>
                <td>{setting.value}</td>
                <td>
                  {canWrite && !(REQUIRED_SETTINGS as readonly string[]).includes(setting.key) ? (
                    <form action={deleteSetting}>
                      <input type="hidden" name="key" value={setting.key} />
                      <button className="btn btn-danger btn-small" type="submit">Remove</button>
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {canWrite ? (
        <form action={saveSetting} className="form-grid card" style={{ marginTop: "1rem" }}>
          <h2 style={{ margin: 0 }}>Add a setting</h2>
          <label className="field">Key<input className="input" name="key" required /></label>
          <label className="field">Value<input className="input" name="value" required /></label>
          <button className="btn btn-secondary" type="submit">Save setting</button>
        </form>
      ) : null}
    </>
  );
}
