import type { ReactNode } from "react";
import { statusLabel } from "@/lib/format";

export function Flash({ notice, error }: { notice?: string; error?: string }) {
  if (!notice && !error) return null;
  return (
    <p role="status" className={error ? "banner banner-bad" : "banner banner-ok"}>
      {error || notice}
    </p>
  );
}

export function PageIntro({
  kicker,
  title,
  lede,
  children,
}: {
  kicker?: string;
  title: string;
  lede?: string;
  children?: ReactNode;
}) {
  return (
    <div className="cluster" style={{ justifyContent: "space-between", alignItems: "end", marginBottom: "1rem" }}>
      <div>
        {kicker ? <p className="kicker">{kicker}</p> : null}
        <h1 style={{ fontSize: "clamp(2rem, 4vw, 3.1rem)" }}>{title}</h1>
        {lede ? <p className="lede">{lede}</p> : null}
      </div>
      {children ? <div className="cluster">{children}</div> : null}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge badge-${status}`}>{statusLabel(status)}</span>;
}

export function MeterList({ title, rows }: { title: string; rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <section className="card" aria-label={title}>
      <h2 style={{ marginTop: 0 }}>{title}</h2>
      {rows.length === 0 ? <p className="muted">Nothing to chart yet.</p> : null}
      <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.8rem" }}>
        {rows.map((row) => (
          <li key={row.label}>
            <div className="cluster" style={{ justifyContent: "space-between" }}>
              <span>{row.label}</span>
              <strong>{row.value}</strong>
            </div>
            <div className="meter" aria-hidden="true">
              <span style={{ width: `${(row.value / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Prose({ content }: { content: string }) {
  const blocks = content.trim().split(/\n\s*\n/);
  return (
    <div className="prose">
      {blocks.map((block) => {
        const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
        if (lines.length > 0 && lines.every((line) => line.startsWith("- "))) {
          return (
            <ul key={block}>
              {lines.map((line) => (
                <li key={line}>{line.slice(2)}</li>
              ))}
            </ul>
          );
        }
        return <p key={block}>{block}</p>;
      })}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="card muted">{children}</p>;
}
