export const APP_NAME = "Meridian";
export const APP_TAGLINE = "Autonomous Calendar Conflict Resolver";

export const PERMISSIONS: { key: string; description: string }[] = [
  { key: "admin.access", description: "Open the staff console" },
  { key: "calendars.read", description: "View every calendar" },
  { key: "calendars.write", description: "Create and edit any calendar" },
  { key: "calendars.delete", description: "Delete any calendar" },
  { key: "events.read", description: "View every event" },
  { key: "events.write", description: "Create and edit any event" },
  { key: "events.delete", description: "Delete any event" },
  { key: "conflicts.read", description: "View every conflict" },
  { key: "conflicts.write", description: "Resolve, ignore, and scan any calendar" },
  { key: "users.read", description: "View user accounts" },
  { key: "users.write", description: "Create and edit user accounts" },
  { key: "users.delete", description: "Delete user accounts" },
  { key: "users.roles", description: "Change the role assigned to a user" },
  { key: "roles.write", description: "Create roles and change their permissions" },
  { key: "notifications.write", description: "Send and remove notifications" },
  { key: "audit.read", description: "Read the audit log" },
  { key: "jobs.manage", description: "Enqueue and run background jobs" },
  { key: "settings.write", description: "Change workspace settings" },
  { key: "blog.write", description: "Publish and edit blog posts" },
  { key: "contacts.read", description: "Read contact form messages" },
  { key: "contacts.write", description: "Update and delete contact messages" },
  { key: "testimonials.write", description: "Edit testimonials" },
  { key: "pricing.write", description: "Edit pricing plans" },
  { key: "media.write", description: "Upload and edit media" },
  { key: "export.csv", description: "Export every event as CSV" },
];

export const STAFF_DENIED = ["users.delete", "users.roles", "roles.write"];

export const SYSTEM_ROLE_KEYS = ["ADMIN", "STAFF", "USER"];

export const EVENT_STATUSES = ["confirmed", "proposed"] as const;
export const CONFLICT_STATUSES = ["open", "proposed", "resolved", "ignored"] as const;
export const PROPOSAL_STATUSES = ["pending", "accepted", "rejected"] as const;
export const CONTACT_STATUSES = ["new", "read", "archived"] as const;
export const CONTACT_TOPICS = ["product", "support", "security", "press", "other"] as const;
export const THEMES = ["system", "light", "dark"] as const;
export const TIMEZONES = [
  "UTC",
  "Asia/Dhaka",
  "Asia/Singapore",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
] as const;

export const PRIORITY_LABELS: Record<number, string> = {
  1: "Protected",
  2: "High",
  3: "Standard",
  4: "Flexible",
  5: "Movable",
};

export const REGISTERED_JOB_TYPES = ["CONFLICT_SCAN"] as const;

export const REQUIRED_SETTINGS = ["resolverEnabled", "workStart", "workEnd", "workDays", "orgName"];
