import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";
import { PERMISSIONS, STAFF_DENIED } from "../src/lib/constants";
import { assertSlotFinder, rangesOverlap } from "../src/lib/slots";
import { enqueueJob, processPendingJobs } from "../src/lib/jobs";

function at(year: number, month: number, day: number, hour: number, minute: number) {
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

async function main() {
  assertSlotFinder();

  await prisma.job.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.proposal.deleteMany();
  await prisma.conflict.deleteMany();
  await prisma.event.deleteMany();
  await prisma.calendar.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.blogPost.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.testimonial.deleteMany();
  await prisma.pricingPlan.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.user.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.role.deleteMany();

  const permissions = [];
  for (const item of PERMISSIONS) {
    permissions.push(await prisma.permission.create({ data: item }));
  }

  const adminRole = await prisma.role.create({
    data: {
      key: "ADMIN",
      name: "Administrator",
      description: "Full control of people, calendars, the resolver, and the queue.",
    },
  });
  const staffRole = await prisma.role.create({
    data: {
      key: "STAFF",
      name: "Staff",
      description: "Runs the console but cannot change roles or delete users.",
    },
  });
  const userRole = await prisma.role.create({
    data: {
      key: "USER",
      name: "Member",
      description: "Keeps their own calendars, accepts proposals, and edits their profile.",
    },
  });

  await prisma.rolePermission.createMany({
    data: permissions.map((permission) => ({ roleId: adminRole.id, permissionId: permission.id })),
  });
  await prisma.rolePermission.createMany({
    data: permissions
      .filter((permission) => !STAFF_DENIED.includes(permission.key))
      .map((permission) => ({ roleId: staffRole.id, permissionId: permission.id })),
  });

  const password = (value: string) => bcrypt.hash(value, 10);
  const nadia = await prisma.user.create({
    data: {
      name: "Nadia Rahman",
      email: "admin@calendar.test",
      passwordHash: await password("Admin12345!"),
      roleId: adminRole.id,
      title: "Operations director",
      timezone: "Asia/Dhaka",
    },
  });
  const jonah = await prisma.user.create({
    data: {
      name: "Jonah Ellis",
      email: "staff@calendar.test",
      passwordHash: await password("Staff12345!"),
      roleId: staffRole.id,
      title: "Studio coordinator",
      timezone: "Europe/London",
    },
  });
  const priya = await prisma.user.create({
    data: {
      name: "Priya Shah",
      email: "user@calendar.test",
      passwordHash: await password("User12345!"),
      roleId: userRole.id,
      title: "Product designer",
      timezone: "Asia/Dhaka",
    },
  });

  await prisma.setting.createMany({
    data: [
      { key: "resolverEnabled", value: "true" },
      { key: "workStart", value: "09:00" },
      { key: "workEnd", value: "17:00" },
      { key: "workDays", value: "1,2,3,4,5" },
      { key: "resolveHorizonDays", value: "14" },
      { key: "orgName", value: "Meridian" },
      { key: "supportEmail", value: "hello@meridian.test" },
    ],
  });

  await prisma.pricingPlan.createMany({
    data: [
      {
        name: "Desk",
        slug: "desk",
        priceCents: 0,
        interval: "month",
        description: "For one person who wants overlaps caught before the week fills up.",
        features: JSON.stringify([
          "One personal calendar",
          "Week and list views",
          "Conflict desk",
          "Working-hours proposals",
        ]),
        sortOrder: 0,
        active: true,
      },
      {
        name: "Studio",
        slug: "studio",
        priceCents: 1200,
        interval: "month",
        description: "For a small team that needs a staff console without handing over role control.",
        features: JSON.stringify([
          "Shared conflict desk",
          "Staff console",
          "CSV export",
          "Audit log",
          "Resolver feature flag",
        ]),
        highlighted: true,
        sortOrder: 1,
        active: true,
      },
      {
        name: "House",
        slug: "house",
        priceCents: 2900,
        interval: "month",
        description: "For several teams that want roles kept separate from the calendar.",
        features: JSON.stringify([
          "Custom roles",
          "Permission matrix",
          "Media library",
          "Queued conflict scans",
          "Named administrator",
        ]),
        sortOrder: 2,
        active: true,
      },
    ],
  });

  await prisma.testimonial.createMany({
    data: [
      {
        quote: "We stopped negotiating the double-booked hour in chat. The lower-priority review gets a time, and the protected one stays.",
        author: "Helen Cho",
        role: "Operations lead",
        company: "Fieldnote",
      },
      {
        quote: "The suggestion landed inside the workday and missed the supplier call. Accepting it took one button.",
        author: "Marcus Adeyemi",
        role: "Program manager",
        company: "Harbor & Co",
      },
      {
        quote: "I can see the overlap before I walk into the room. Nothing moves until I accept it.",
        author: "Sofia Berg",
        role: "Studio producer",
        company: "Northline",
      },
    ],
  });

  await prisma.blogPost.create({
    data: {
      slug: "the-protected-meeting-stays",
      title: "The protected meeting stays",
      excerpt: "When two events overlap, Meridian moves the one with the weaker priority and leaves the other alone.",
      published: true,
      publishedAt: new Date(2026, 10, 12, 9, 0, 0),
      authorId: nadia.id,
      content: `A calendar conflict is not a tie. One of the two events was marked more important when it was created. Meridian reads that number and proposes a new slot only for the lower-priority event.

Priority 1 is protected. Priority 5 is movable. If both events carry the same number, the later one is the one we offer to move. The duration stays the same. The new time has to sit inside working hours and miss every other confirmed event on that person's calendars.

Nothing is rewritten until you accept. Rejecting a proposal leaves both events where they are and remembers that slot so the next scan tries a different one.

- Set priority when you create the event.
- Keep the resolver on if you want proposals, not just a list of overlaps.
- Accept only when the new time is actually free for you.`,
    },
  });

  await prisma.blogPost.create({
    data: {
      slug: "working-hours-are-a-fence",
      title: "Working hours are a fence",
      excerpt: "A free slot at 19:40 is not a kindness. The resolver stays inside the hours you set.",
      published: true,
      publishedAt: new Date(2026, 11, 1, 9, 0, 0),
      authorId: priya.id,
      content: `Default working hours are 09:00 to 17:00, Monday to Friday. Those values live in settings, and an administrator can change them. The scan will not offer a slot that starts before the opening time or ends after the closing time.

The search walks the original day first, in 15-minute steps, then the following working days up to the horizon (14 days unless you change it). Weekends are skipped when they are not listed in the working-days setting.

If the event is longer than the working window, Meridian records the overlap and does not invent a slot. You can shorten the event or widen the hours, then scan again.

Proposed events, the ones you have not confirmed, do not create conflicts and do not block a slot. Confirm them when they are real.`,
    },
  });

  await prisma.mediaAsset.create({
    data: {
      filename: "mark.svg",
      mimeType: "image/svg+xml",
      sizeBytes: 480,
      url: "/brand/mark.svg",
      alt: "Meridian calendar mark",
      uploadedById: nadia.id,
    },
  });

  await prisma.contactMessage.create({
    data: {
      name: "Helen Cho",
      email: "helen@fieldnote.test",
      company: "Fieldnote",
      topic: "product",
      message: "Can staff see every calendar without being allowed to delete a user or edit roles? We need that split before we move the studio over.",
      status: "new",
    },
  });

  const priyaCal = await prisma.calendar.create({
    data: {
      name: "Priya · Product",
      description: "Design reviews, readouts, and the hours Priya actually holds.",
      color: "#155e75",
      ownerId: priya.id,
    },
  });
  const jonahCal = await prisma.calendar.create({
    data: {
      name: "Jonah · Studio",
      description: "Hiring and the studio schedule Jonah keeps for the floor.",
      color: "#9a3412",
      ownerId: jonah.id,
    },
  });
  const nadiaCal = await prisma.calendar.create({
    data: {
      name: "Nadia · Leadership",
      description: "Board prep and the reviews Nadia will not move.",
      color: "#3f6212",
      ownerId: nadia.id,
    },
  });

  const rows: {
    calendarId: string;
    createdById: string;
    title: string;
    location: string;
    notes: string;
    start: Date;
    end: Date;
    priority: number;
    status: string;
  }[] = [
    {
      calendarId: priyaCal.id,
      createdById: priya.id,
      title: "Research interview",
      location: "Room 2",
      notes: "Customer call about the week view. No other hold on Thursday.",
      start: at(2026, 12, 3, 11, 0),
      end: at(2026, 12, 3, 12, 0),
      priority: 3,
      status: "confirmed",
    },
    {
      calendarId: priyaCal.id,
      createdById: priya.id,
      title: "Release readout",
      location: "Board room",
      notes: "Protected. The December release status stays in this hour.",
      start: at(2026, 12, 4, 10, 0),
      end: at(2026, 12, 4, 11, 30),
      priority: 1,
      status: "confirmed",
    },
    {
      calendarId: priyaCal.id,
      createdById: priya.id,
      title: "Copy review",
      location: "Studio table",
      notes: "Overlaps the readout. Priority 4, so this is the event that should move.",
      start: at(2026, 12, 4, 11, 0),
      end: at(2026, 12, 4, 12, 0),
      priority: 4,
      status: "confirmed",
    },
    {
      calendarId: priyaCal.id,
      createdById: priya.id,
      title: "Sketch review",
      location: "Desk",
      notes: "Not confirmed. It overlaps the readout and must not open a conflict.",
      start: at(2026, 12, 4, 10, 15),
      end: at(2026, 12, 4, 10, 45),
      priority: 5,
      status: "proposed",
    },
    {
      calendarId: priyaCal.id,
      createdById: priya.id,
      title: "Office hours",
      location: "Open studio",
      notes: "Afternoon hold. The morning is the place a moved review can land.",
      start: at(2026, 12, 4, 15, 0),
      end: at(2026, 12, 4, 16, 0),
      priority: 3,
      status: "confirmed",
    },
    {
      calendarId: priyaCal.id,
      createdById: priya.id,
      title: "Roadmap workshop",
      location: "Workshop bay",
      notes: "Long Monday block. A shorter critique sits inside it.",
      start: at(2026, 12, 7, 9, 30),
      end: at(2026, 12, 7, 11, 30),
      priority: 2,
      status: "confirmed",
    },
    {
      calendarId: priyaCal.id,
      createdById: priya.id,
      title: "Design critique",
      location: "Workshop bay",
      notes: "Overlaps the workshop. This one should be offered a later hour.",
      start: at(2026, 12, 7, 10, 30),
      end: at(2026, 12, 7, 11, 30),
      priority: 5,
      status: "confirmed",
    },
    {
      calendarId: priyaCal.id,
      createdById: priya.id,
      title: "Supplier call",
      location: "Phone",
      notes: "Clear of the workshop.",
      start: at(2026, 12, 7, 14, 0),
      end: at(2026, 12, 7, 15, 0),
      priority: 2,
      status: "confirmed",
    },
    {
      calendarId: jonahCal.id,
      createdById: jonah.id,
      title: "Studio standup",
      location: "Floor",
      notes: "Short Tuesday start. Leaves the late morning open.",
      start: at(2026, 12, 8, 9, 30),
      end: at(2026, 12, 8, 10, 0),
      priority: 3,
      status: "confirmed",
    },
    {
      calendarId: jonahCal.id,
      createdById: jonah.id,
      title: "Hiring sync",
      location: "Room 4",
      notes: "Protected relative to the debrief that starts before it ends.",
      start: at(2026, 12, 8, 13, 0),
      end: at(2026, 12, 8, 14, 30),
      priority: 2,
      status: "confirmed",
    },
    {
      calendarId: jonahCal.id,
      createdById: jonah.id,
      title: "Candidate debrief",
      location: "Room 4",
      notes: "Overlaps hiring sync. Priority 4, so this is the movable hour.",
      start: at(2026, 12, 8, 14, 0),
      end: at(2026, 12, 8, 15, 0),
      priority: 4,
      status: "confirmed",
    },
    {
      calendarId: nadiaCal.id,
      createdById: nadia.id,
      title: "Board briefing",
      location: "Board room",
      notes: "Priority 1. Do not move this.",
      start: at(2026, 12, 9, 9, 0),
      end: at(2026, 12, 9, 10, 30),
      priority: 1,
      status: "confirmed",
    },
    {
      calendarId: nadiaCal.id,
      createdById: nadia.id,
      title: "Budget review",
      location: "Board room",
      notes: "Overlaps the briefing by half an hour. This is the event to reslot.",
      start: at(2026, 12, 9, 10, 0),
      end: at(2026, 12, 9, 11, 30),
      priority: 3,
      status: "confirmed",
    },
  ];

  for (const row of rows) {
    await prisma.event.create({ data: row });
  }

  await enqueueJob("CONFLICT_SCAN", { requestedBy: nadia.id }, nadia.id);
  const summary = await processPendingJobs();
  const scanJob = summary.jobs.find((job) => job.type === "CONFLICT_SCAN");
  if (!scanJob || scanJob.status !== "completed") {
    throw new Error(scanJob?.detail || "CONFLICT_SCAN did not complete.");
  }

  const pending = await prisma.proposal.count({ where: { status: "pending" } });
  if (pending < 4) throw new Error(`Expected at least 4 proposals, found ${pending}.`);
  const openConflicts = await prisma.conflict.count({ where: { status: { in: ["open", "proposed"] } } });
  if (openConflicts < 4) throw new Error(`Expected at least 4 conflicts, found ${openConflicts}.`);

  const sketch = await prisma.event.findFirst({ where: { title: "Sketch review", status: "proposed" } });
  if (!sketch) throw new Error("Sketch review was not seeded.");
  const sketchHits = await prisma.conflict.count({
    where: { OR: [{ eventAId: sketch.id }, { eventBId: sketch.id }] },
  });
  if (sketchHits !== 0) throw new Error("A proposed event must not open a conflict.");

  const pairs: [string, string][] = [
    ["Copy review", "Release readout"],
    ["Design critique", "Roadmap workshop"],
    ["Candidate debrief", "Hiring sync"],
    ["Budget review", "Board briefing"],
  ];
  for (const [moved, kept] of pairs) {
    const event = await prisma.event.findFirst({
      where: { title: moved },
      include: { proposals: { where: { status: "pending" } } },
    });
    const other = await prisma.event.findFirst({ where: { title: kept } });
    const proposal = event?.proposals[0];
    if (!event || !other || !proposal) throw new Error(`Missing a proposal that moves ${moved}.`);
    if (proposal.eventId !== event.id) throw new Error(`${moved} should be the event that moves.`);
    const startMin = proposal.newStart.getHours() * 60 + proposal.newStart.getMinutes();
    const endMin = proposal.newEnd.getHours() * 60 + proposal.newEnd.getMinutes();
    const day = proposal.newStart.getDay();
    if (day === 0 || day === 6) throw new Error(`${moved} was proposed on a weekend.`);
    if (startMin < 9 * 60 || endMin > 17 * 60 || endMin <= startMin) {
      throw new Error(`${moved} was proposed outside 09:00–17:00.`);
    }
    if (proposal.newStart.toDateString() !== proposal.newEnd.toDateString()) {
      throw new Error(`${moved} proposal crosses midnight.`);
    }
    if (rangesOverlap(proposal.newStart, proposal.newEnd, other.start, other.end)) {
      throw new Error(`${moved} still overlaps ${kept}.`);
    }
  }

  const staff = await prisma.role.findUnique({
    where: { key: "STAFF" },
    include: { permissions: { include: { permission: true } } },
  });
  const staffKeys = new Set(staff?.permissions.map((row) => row.permission.key));
  for (const denied of STAFF_DENIED) {
    if (staffKeys.has(denied)) throw new Error(`Staff should not have ${denied}.`);
  }
  if (!staffKeys.has("admin.access") || !staffKeys.has("jobs.manage")) {
    throw new Error("Staff should reach the console and the job queue.");
  }
  const adminCount = await prisma.rolePermission.count({ where: { roleId: adminRole.id } });
  if (adminCount !== PERMISSIONS.length) throw new Error("Administrator is missing permissions.");
  const memberCount = await prisma.rolePermission.count({ where: { roleId: userRole.id } });
  if (memberCount !== 0) throw new Error("Members should rely on ownership, not global permissions.");

  const stored = await prisma.job.findFirst({ where: { type: "CONFLICT_SCAN", status: "completed" } });
  if (!stored?.result.includes("overlaps")) throw new Error("The scan result was not stored on the job.");

  console.log(`Seed ready. ${pending} pending proposals from ${scanJob.detail}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error instanceof Error ? error.message : error);
    await prisma.$disconnect();
    process.exit(1);
  });
