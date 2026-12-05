import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { dollars, parseFeatures } from "@/lib/format";
import { Flash, PageIntro } from "@/components/ui";
import { deletePlan, savePlan } from "@/server/content-actions";

export const metadata = { title: "Pricing" };

export default async function PricingAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const query = await searchParams;
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  const canWrite = hasPerm(actor, "pricing.write");
  return (
    <>
      <PageIntro title="Pricing" lede="Active plans are shown on the public pricing page." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      {canWrite ? (
        <form action={savePlan} className="form-grid card" style={{ marginBottom: "1rem" }}>
          <h2 style={{ margin: 0 }}>New plan</h2>
          <label className="field">Name<input className="input" name="name" required /></label>
          <label className="field">Slug<input className="input" name="slug" placeholder="optional" /></label>
          <label className="field">Price in dollars<input className="input" name="price" required placeholder="12.00" /></label>
          <label className="field">Interval
            <select className="select" name="interval" defaultValue="month">
              <option value="month">month</option>
              <option value="year">year</option>
            </select>
          </label>
          <label className="field">Sort<input className="input" name="sortOrder" defaultValue="0" /></label>
          <label className="field">Description<textarea className="textarea" name="description" required /></label>
          <label className="field">Features, one per line<textarea className="textarea" name="features" /></label>
          <label className="cluster"><input type="checkbox" name="highlighted" value="true" /> Highlighted</label>
          <label className="cluster"><input type="checkbox" name="active" value="true" defaultChecked /> Active</label>
          <button className="btn btn-primary" type="submit">Save plan</button>
        </form>
      ) : null}
      <div className="stack">
        {plans.map((plan) => (
          <form action={savePlan} className="form-grid card" key={plan.id}>
            <input type="hidden" name="id" value={plan.id} />
            <label className="field">Name<input className="input" name="name" required defaultValue={plan.name} disabled={!canWrite} /></label>
            <label className="field">Slug<input className="input" name="slug" defaultValue={plan.slug} disabled={!canWrite} /></label>
            <label className="field">Price<input className="input" name="price" required defaultValue={dollars(plan.priceCents)} disabled={!canWrite} /></label>
            <label className="field">Interval
              <select className="select" name="interval" defaultValue={plan.interval} disabled={!canWrite}>
                <option value="month">month</option>
                <option value="year">year</option>
              </select>
            </label>
            <label className="field">Sort<input className="input" name="sortOrder" defaultValue={String(plan.sortOrder)} disabled={!canWrite} /></label>
            <label className="field">Description<textarea className="textarea" name="description" required defaultValue={plan.description} disabled={!canWrite} /></label>
            <label className="field">Features<textarea className="textarea" name="features" defaultValue={parseFeatures(plan.features).join("\n")} disabled={!canWrite} /></label>
            <label className="cluster"><input type="checkbox" name="highlighted" value="true" defaultChecked={plan.highlighted} disabled={!canWrite} /> Highlighted</label>
            <label className="cluster"><input type="checkbox" name="active" value="true" defaultChecked={plan.active} disabled={!canWrite} /> Active</label>
            {canWrite ? <button className="btn btn-secondary" type="submit">Update</button> : null}
            {canWrite ? <button className="btn btn-danger btn-small" formAction={deletePlan} type="submit">Delete</button> : null}
            <ul>{parseFeatures(plan.features).map((item) => <li key={item}>{item}</li>)}</ul>
          </form>
        ))}
      </div>
    </>
  );
}
