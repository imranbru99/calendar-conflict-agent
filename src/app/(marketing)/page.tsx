import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { money, parseFeatures } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [plans, quotes] = await Promise.all([
    prisma.pricingPlan.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, take: 3 }),
    prisma.testimonial.findMany({ where: { published: true }, orderBy: { createdAt: "asc" }, take: 3 }),
  ]);

  return (
    <>
      <section className="wrap hero">
        <div>
          <p className="kicker">Calendars with a referee</p>
          <h1>Overlaps get a new hour. The protected meeting stays.</h1>
          <p className="lede">
            Meridian stores the events you enter here, detects when two of them truly overlap, and proposes a slot inside working hours for the lower-priority one. Nothing moves until you accept.
          </p>
          <div className="cluster">
            <Link className="btn btn-primary" href="/register">Open a desk</Link>
            <Link className="btn btn-secondary" href="/features">See how a scan works</Link>
          </div>
        </div>
        <div className="card sheet" aria-label="Sample Friday">
          <p className="kicker">Friday · Priya</p>
          <div className="sheet-row">
            <span className="muted">09:00</span>
            <div className="block">Copy review <small>Proposed move · priority 4</small></div>
          </div>
          <div className="sheet-row">
            <span className="muted">10:00</span>
            <div className="block hit">Release readout <small>Protected · stays at 10:00–11:30</small></div>
          </div>
          <div className="sheet-row">
            <span className="muted">11:00</span>
            <div className="block hit">Copy review <small>Overlaps the readout · waiting on you</small></div>
          </div>
          <div className="sheet-row">
            <span className="muted">15:00</span>
            <div className="block">Office hours <small>Clear</small></div>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="grid-3">
          <article className="card">
            <h2>Detect</h2>
            <p>Two confirmed events overlap when one starts before the other ends. Proposed drafts do not count, and one person does not collide with another.</p>
          </article>
          <article className="card">
            <h2>Propose</h2>
            <p>The weaker priority keeps its length and is offered the earliest free quarter-hour inside working hours. Rejected slots are not offered again.</p>
          </article>
          <article className="card">
            <h2>Decide</h2>
            <p>Accept writes the new time. Reject leaves both events. Ignore tells later scans to leave that pair alone.</p>
          </article>
        </div>
      </section>

      <section className="wrap section">
        <p className="kicker">From the studios using it</p>
        <div className="grid-3">
          {quotes.map((quote) => (
            <blockquote className="card" key={quote.id}>
              <p>“{quote.quote}”</p>
              <p className="muted">{quote.author}, {quote.role} at {quote.company}</p>
            </blockquote>
          ))}
        </div>
      </section>

      <section className="wrap section">
        <div className="cluster" style={{ justifyContent: "space-between" }}>
          <h2>Plans</h2>
          <Link href="/pricing">Full pricing</Link>
        </div>
        <div className="grid-3">
          {plans.map((plan) => (
            <article className="card" key={plan.id}>
              <h3>{plan.name}</h3>
              <p className="serif" style={{ fontSize: "2rem", margin: "0.2rem 0" }}>{money(plan.priceCents)}<span className="muted" style={{ fontSize: "1rem" }}> / {plan.interval}</span></p>
              <p>{plan.description}</p>
              <ul>{parseFeatures(plan.features).slice(0, 4).map((item) => <li key={item}>{item}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
