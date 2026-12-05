"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "Georgia, serif", padding: "3rem", background: "#f3efe6", color: "#1c2430" }}>
        <p>Meridian</p>
        <h1>The workspace hit an unexpected error.</h1>
        <p>{error.message || "Reload the page to try again."}</p>
        <button type="button" onClick={() => reset()}>Try again</button>
      </body>
    </html>
  );
}
