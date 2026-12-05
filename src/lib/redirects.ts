import { redirect } from "next/navigation";

export function go(path: string, kind: "notice" | "error", message: string): never {
  const [base, query = ""] = path.split("?");
  const params = new URLSearchParams(query);
  params.set(kind, message);
  redirect(`${base}?${params.toString()}`);
}
