export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

export function text(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

export function requireText(value: string, label: string, min: number, max: number): Parsed<string> {
  if (value.length < min) return { ok: false, error: `${label} must be at least ${min} characters.` };
  if (value.length > max) return { ok: false, error: `${label} must be ${max} characters or fewer.` };
  return { ok: true, value };
}

export function parseEmail(value: string): Parsed<string> {
  const email = value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    return { ok: false, error: "Enter a valid email address." };
  }
  return { ok: true, value: email };
}

export function parsePassword(value: string): Parsed<string> {
  if (value.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
  if (value.length > 72) return { ok: false, error: "Password must be 72 characters or fewer." };
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    return { ok: false, error: "Password must include a letter and a number." };
  }
  return { ok: true, value };
}

export function parseIntIn(value: string, label: string, min: number, max: number): Parsed<number> {
  if (!/^-?\d+$/.test(value)) return { ok: false, error: `${label} must be a whole number.` };
  const n = Number(value);
  if (n < min || n > max) return { ok: false, error: `${label} must be between ${min} and ${max}.` };
  return { ok: true, value: n };
}

export function parseDateTimeLocal(value: string): Parsed<Date> {
  if (!value) return { ok: false, error: "Date and time are required." };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { ok: false, error: "Enter a valid date and time." };
  return { ok: true, value: date };
}

export function parseMoney(value: string): Parsed<number> {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) {
    return { ok: false, error: "Enter a price such as 0 or 18.00." };
  }
  const cents = Math.round(Number(value) * 100);
  if (cents < 0 || cents > 10_000_000) return { ok: false, error: "That price is out of range." };
  return { ok: true, value: cents };
}

export function oneOf<T extends string>(value: string, allowed: readonly T[], label: string): Parsed<T> {
  if ((allowed as readonly string[]).includes(value)) return { ok: true, value: value as T };
  return { ok: false, error: `Choose a valid ${label}.` };
}

export function safeNext(value: string | null | undefined) {
  if (!value) return "/dashboard";
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || value.includes("://")) {
    return "/dashboard";
  }
  return value;
}

export function safeReturn(value: FormDataEntryValue | null, fallback: string) {
  const raw = typeof value === "string" ? value : "";
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\") || raw.includes("://") || raw.includes("?")) {
    return fallback;
  }
  return raw;
}

export function slugify(value: string) {
  const slug = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "post";
}

export function checked(value: FormDataEntryValue | null) {
  return value === "on" || value === "true" || value === "1";
}

export function parseColor(value: string): Parsed<string> {
  if (!/^#[0-9a-fA-F]{6}$/.test(value)) return { ok: false, error: "Use a hex color such as #155e75." };
  return { ok: true, value };
}

export function parseClock(value: string): Parsed<string> {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    return { ok: false, error: "Use a time like 09:00." };
  }
  return { ok: true, value };
}

export function parseWorkDays(value: string): Parsed<string> {
  if (!/^[0-6](,[0-6])*$/.test(value)) {
    return { ok: false, error: "Working days are comma-separated numbers from 0 (Sunday) to 6 (Saturday)." };
  }
  const unique = Array.from(new Set(value.split(","))).sort();
  return { ok: true, value: unique.join(",") };
}
