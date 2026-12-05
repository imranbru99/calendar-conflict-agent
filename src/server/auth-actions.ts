"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { clearSession, getCurrentUser, setSession } from "@/lib/session";
import { parseEmail, parsePassword, requireText, safeNext, text } from "@/lib/validators";
import { go } from "@/lib/redirects";
import { writeAudit } from "@/lib/audit";

export async function login(formData: FormData) {
  const next = safeNext(text(formData.get("next")));
  const emailResult = parseEmail(text(formData.get("email")));
  const password = text(formData.get("password"));
  const back = `/login?next=${encodeURIComponent(next)}`;
  if (!emailResult.ok) go(back, "error", emailResult.error);
  if (!password) go(back, "error", "Enter your password.");

  const user = await prisma.user.findUnique({
    where: { email: emailResult.value },
    include: { role: true },
  });
  const matches = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !matches) {
    await writeAudit({
      action: "auth.login_failed",
      entityType: "User",
      meta: { email: emailResult.value },
    });
    go(back, "error", "Invalid email or password.");
  }

  await setSession(user);
  await writeAudit({ userId: user.id, action: "auth.login", entityType: "User", entityId: user.id });
  redirect(next);
}

export async function register(formData: FormData) {
  const name = requireText(text(formData.get("name")), "Name", 2, 80);
  const email = parseEmail(text(formData.get("email")));
  const password = parsePassword(text(formData.get("password")));
  const confirm = text(formData.get("confirm"));
  if (!name.ok) go("/register", "error", name.error);
  if (!email.ok) go("/register", "error", email.error);
  if (!password.ok) go("/register", "error", password.error);
  if (password.value !== confirm) go("/register", "error", "Passwords do not match.");

  const role = await prisma.role.findUnique({ where: { key: "USER" } });
  if (!role) go("/register", "error", "Registration is unavailable until roles are seeded.");

  const existing = await prisma.user.findUnique({ where: { email: email.value } });
  if (existing) go("/register", "error", "An account with that email already exists.");

  const user = await prisma.user.create({
    data: {
      name: name.value,
      email: email.value,
      passwordHash: await bcrypt.hash(password.value, 10),
      roleId: role.id,
      calendars: {
        create: {
          name: "Personal",
          description: "Events you add yourself.",
          color: "#155e75",
        },
      },
    },
    include: { role: true },
  });
  await setSession(user);
  await writeAudit({ userId: user.id, action: "auth.register", entityType: "User", entityId: user.id });
  redirect("/dashboard?notice=" + encodeURIComponent("Welcome. Your personal calendar is ready."));
}

export async function logout() {
  const user = await getCurrentUser();
  if (user) {
    await writeAudit({ userId: user.id, action: "auth.logout", entityType: "User", entityId: user.id });
  }
  await clearSession();
  redirect("/");
}
