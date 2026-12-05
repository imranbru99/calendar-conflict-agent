import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AdminFrame } from "@/components/site-chrome";
import { ApplyTheme } from "@/components/apply-theme";
import { hasPerm } from "@/lib/access";
import { currentPath } from "@/lib/path";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  if (!hasPerm(user, "admin.access")) {
    redirect("/dashboard?error=" + encodeURIComponent("That area is for staff and administrators."));
  }
  const path = await currentPath();
  return (
    <>
      <ApplyTheme theme={user.theme} />
      <AdminFrame user={user} path={path}>
        <main id="main">{children}</main>
      </AdminFrame>
    </>
  );
}
