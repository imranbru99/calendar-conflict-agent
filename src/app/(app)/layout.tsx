import type { ReactNode } from "react";
import { AppFrame } from "@/components/site-chrome";
import { ApplyTheme } from "@/components/apply-theme";
import { prisma } from "@/lib/prisma";
import { currentPath } from "@/lib/path";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const [path, unread] = await Promise.all([
    currentPath(),
    prisma.notification.count({ where: { userId: user.id, read: false } }),
  ]);
  return (
    <>
      <ApplyTheme theme={user.theme} />
      <AppFrame user={user} path={path} unread={unread}>
        <main id="main">{children}</main>
      </AppFrame>
    </>
  );
}
