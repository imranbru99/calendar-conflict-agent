import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./prisma";
import { COOKIE, readSession, signSession } from "./jwt";
import { hasPerm, userInclude, type SessionUser } from "./access";

export async function getCurrentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const session = await readSession(token);
  if (!session) return null;
  return prisma.user.findUnique({
    where: { id: session.sub },
    include: userInclude,
  });
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requirePerm(key: string) {
  const user = await requireUser();
  if (!hasPerm(user, key)) {
    redirect("/dashboard?error=" + encodeURIComponent("You do not have access to that area."));
  }
  return user;
}

export async function setSession(user: { id: string; email: string; name: string; role: { key: string } }) {
  const token = await signSession({
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role.key,
  });
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export { hasPerm };
