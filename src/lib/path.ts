import { headers } from "next/headers";

export async function currentPath() {
  const headerList = await headers();
  return headerList.get("x-pathname") || "/";
}
