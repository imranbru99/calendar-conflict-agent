import Link from "next/link";

export function Wordmark() {
  return (
    <Link href="/" className="wordmark">
      <span className="mark" aria-hidden="true">M</span>
      <span>
        <strong>Meridian</strong>
        <small>Conflict resolver</small>
      </span>
    </Link>
  );
}
