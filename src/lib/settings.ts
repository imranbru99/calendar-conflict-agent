import { prisma } from "./prisma";

export async function getSetting(key: string, fallback = "") {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row?.value ?? fallback;
}

export async function isResolverEnabled() {
  return (await getSetting("resolverEnabled", "true")) === "true";
}
