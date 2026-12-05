import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { money, parseFeatures } from "@/lib/format";

export const metadata: Metadata = { title: "Pricing" };
export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const plans = await prisma.pricingPlan.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
  return (
    <section className="wrap section">
      <p className="kicker">Pricing</p>
      <h1>Pay for the console, not for a calendar connection.</h1>
      <p className="lede">Desk is enough for one person. Studio adds staff who can see the queue without editing roles. House is the full permission matrix.</p>
      <div className="grid-3">
        {plans.map((plan) => (
          <article className="card" key={plan.id} style={plan.highlighted ? { borderColor: "var(--accent)" } : undefined}>
            <h2>{plan.name}</h2>
            <p className="serif" style={{ fontSize: "2.4rem", margin: 0 }}>{money(plan.priceCents)}</p>
            <p className="muted">per {plan.interval}</p>
            <p>{plan.description}</p>
            <ul>{parseFeatures(plan.features).map((item) => <li key={item}>{item}</li>)}</ul>
            <Link className="btn btn-primary" href="/register">Start on {plan.name}</Link>
          </article>
        ))}
      </div>
    </section>
  );
}
