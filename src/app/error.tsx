"use client";

import Link from "next/link";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="narrow section">
      <p className="kicker">Something broke</p>
      <h1>This page could not finish.</h1>
      <p className="lede">{error.message || "The view failed while it was loading. You can try again, or open the server error page."}</p>
      <div className="cluster">
        <button className="btn btn-primary" type="button" onClick={() => reset()}>Try again</button>
        <Link className="btn btn-secondary" href="/server-error">Server error page</Link>
        <Link className="btn btn-secondary" href="/">Home</Link>
      </div>
    </main>
  );
}
