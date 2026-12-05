import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { getCurrentUser } from "@/lib/session";
import { toCsv } from "@/lib/csv";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Sign in required.", { status: 401 });
  const all = hasPerm(user, "export.csv");
  const events = await prisma.event.findMany({
    where: all ? {} : { calendar: { ownerId: user.id } },
    include: { calendar: { include: { owner: true } } },
    orderBy: { start: "asc" },
  });
  const csv = toCsv(
    ["title", "calendar", "owner", "start", "end", "priority", "status", "location"],
    events.map((event) => [
      event.title,
      event.calendar.name,
      event.calendar.owner.name,
      event.start.toISOString(),
      event.end.toISOString(),
      event.priority,
      event.status,
      event.location,
    ]),
  );
  await writeAudit({
    userId: user.id,
    action: "events.export",
    entityType: "Event",
    meta: { count: events.length, scope: all ? "all" : "own" },
  });
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=\"events.csv\"",
    },
  });
}
