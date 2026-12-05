import type { ReactNode } from "react";
import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";
import { Wordmark } from "./wordmark";
import { logout } from "@/server/auth-actions";
import type { SessionUser } from "@/lib/access";
import { hasPerm } from "@/lib/access";

const links = [
  ["Features", "/features"],
  ["Pricing", "/pricing"],
  ["Journal", "/blog"],
  ["About", "/about"],
  ["Contact", "/contact"],
];

function active(path: string, href: string) {
  if (href === "/admin" || href === "/dashboard") return path === href;
  return path === href || path.startsWith(`${href}/`);
}

export function MarketingHeader({ user }: { user: SessionUser | null }) {
  return (
    <header className="wrap site-header">
      <Wordmark />
      <nav className="desktop-nav nav-links" aria-label="Primary">
        {links.map(([label, href]) => (
          <Link key={href} href={href} className="nav-link">{label}</Link>
        ))}
        <ThemeToggle />
        {user ? (
          <Link className="btn btn-primary btn-small" href="/dashboard">Open desk</Link>
        ) : (
          <>
            <Link className="nav-link" href="/login">Log in</Link>
            <Link className="btn btn-primary btn-small" href="/register">Create account</Link>
          </>
        )}
      </nav>
      <details className="menu">
        <summary>Menu</summary>
        <nav aria-label="Mobile">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className="nav-link">{label}</Link>
          ))}
          <ThemeToggle />
          {user ? <Link href="/dashboard">Open desk</Link> : <Link href="/login">Log in</Link>}
        </nav>
      </details>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div>
          <Wordmark />
          <p>Meridian keeps calendars in this app, finds real overlaps, and proposes a working-hours slot for the lower-priority event. You accept or reject it.</p>
        </div>
        <div>
          <strong>Product</strong>
          <div style={{ display: "grid", gap: "0.35rem", marginTop: "0.4rem" }}>
            <Link href="/features">Features</Link>
            <Link href="/pricing">Pricing</Link>
            <Link href="/blog">Journal</Link>
            <Link href="/contact">Contact</Link>
          </div>
        </div>
        <div>
          <strong>Legal</strong>
          <div style={{ display: "grid", gap: "0.35rem", marginTop: "0.4rem" }}>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/about">About</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function AppFrame({
  user,
  path,
  unread,
  children,
}: {
  user: SessionUser;
  path: string;
  unread: number;
  children: ReactNode;
}) {
  const items = [
    ["/dashboard", "Dashboard"],
    ["/week", "Week"],
    ["/calendars", "Calendars"],
    ["/events", "Events"],
    ["/conflicts", "Conflict desk"],
    ["/notifications", unread ? `Inbox (${unread})` : "Inbox"],
    ["/profile", "Profile"],
  ];
  if (hasPerm(user, "admin.access")) items.push(["/admin", "Admin"]);
  return (
    <div className="wrap" style={{ paddingBottom: "3rem" }}>
      <header className="app-header">
        <Wordmark />
        <div className="cluster">
          <span className="muted">{user.name} · {user.role.name}</span>
          <ThemeToggle />
          <form action={logout}><button className="btn btn-secondary btn-small">Log out</button></form>
        </div>
      </header>
      <div className="app-shell">
        <nav className="side-nav" aria-label="Workspace">
          {items.map(([href, label]) => (
            <Link key={href} href={href} className="nav-link" data-active={active(path, href)}>
              {label}
            </Link>
          ))}
        </nav>
        <div>{children}</div>
      </div>
    </div>
  );
}

export function AdminFrame({
  user,
  path,
  children,
}: {
  user: SessionUser;
  path: string;
  children: ReactNode;
}) {
  const items = [
    ["/admin", "Overview"],
    ["/admin/calendars", "Calendars"],
    ["/admin/events", "Events"],
    ["/admin/conflicts", "Conflicts"],
    ["/admin/proposals", "Proposals"],
    ["/admin/users", "Users"],
    ["/admin/roles", "Roles"],
    ["/admin/permissions", "Permissions"],
    ["/admin/notifications", "Notifications"],
    ["/admin/audit", "Audit"],
    ["/admin/jobs", "Jobs"],
    ["/admin/settings", "Settings"],
    ["/admin/blog", "Journal"],
    ["/admin/contacts", "Contacts"],
    ["/admin/testimonials", "Testimonials"],
    ["/admin/pricing", "Pricing"],
    ["/admin/media", "Media"],
  ];
  return (
    <div className="wrap" style={{ paddingBottom: "3rem" }}>
      <header className="app-header">
        <Wordmark />
        <div className="cluster">
          <Link className="nav-link" href="/dashboard">Back to desk</Link>
          <span className="muted">{user.name}</span>
          <ThemeToggle />
          <form action={logout}><button className="btn btn-secondary btn-small">Log out</button></form>
        </div>
      </header>
      <div className="app-shell">
        <nav className="side-nav" aria-label="Admin">
          {items.map(([href, label]) => (
            <Link key={href} href={href} className="nav-link" data-active={active(path, href)}>
              {label}
            </Link>
          ))}
        </nav>
        <div>{children}</div>
      </div>
    </div>
  );
}
