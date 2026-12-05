"use server";

import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { hasPerm, requireUser } from "@/lib/session";
import { CONTACT_STATUSES, CONTACT_TOPICS } from "@/lib/constants";
import {
  checked,
  oneOf,
  parseEmail,
  parseMoney,
  requireText,
  slugify,
  text,
} from "@/lib/validators";
import { go } from "@/lib/redirects";
import { writeAudit } from "@/lib/audit";
import { actionError } from "@/lib/errors";

export async function sendContact(formData: FormData) {
  if (text(formData.get("company_site"))) go("/contact", "notice", "Thanks. We have the note.");
  const name = requireText(text(formData.get("name")), "Name", 2, 80);
  const email = parseEmail(text(formData.get("email")));
  const company = text(formData.get("company"));
  const topic = oneOf(text(formData.get("topic")) || "product", CONTACT_TOPICS, "topic");
  const message = requireText(text(formData.get("message")), "Message", 10, 4000);
  if (!name.ok) go("/contact", "error", name.error);
  if (!email.ok) go("/contact", "error", email.error);
  if (!topic.ok) go("/contact", "error", topic.error);
  if (!message.ok) go("/contact", "error", message.error);
  if (company.length > 120) go("/contact", "error", "Company must be 120 characters or fewer.");
  await prisma.contactMessage.create({
    data: { name: name.value, email: email.value, company, topic: topic.value, message: message.value },
  });
  go("/contact", "notice", "Message received. A person on the Meridian desk will reply by email.");
}

export async function updateContact(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "contacts.write")) go("/admin/contacts", "error", "You cannot update messages.");
  const id = text(formData.get("id"));
  const status = oneOf(text(formData.get("status")), CONTACT_STATUSES, "status");
  const assigneeId = text(formData.get("assigneeId"));
  if (!status.ok) go("/admin/contacts", "error", status.error);
  await prisma.contactMessage.update({
    where: { id },
    data: { status: status.value, assigneeId: assigneeId || null },
  });
  await writeAudit({ userId: user.id, action: "contact.update", entityType: "ContactMessage", entityId: id });
  go("/admin/contacts", "notice", "Message updated.");
}

export async function deleteContact(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "contacts.write")) go("/admin/contacts", "error", "You cannot delete messages.");
  const id = text(formData.get("id"));
  await prisma.contactMessage.delete({ where: { id } });
  await writeAudit({ userId: user.id, action: "contact.delete", entityType: "ContactMessage", entityId: id });
  go("/admin/contacts", "notice", "Message deleted.");
}

export async function savePost(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "blog.write")) go("/admin/blog", "error", "You cannot edit the journal.");
  const id = text(formData.get("id"));
  const back = id ? `/admin/blog/${id}` : "/admin/blog/new";
  const title = requireText(text(formData.get("title")), "Title", 4, 140);
  const excerpt = requireText(text(formData.get("excerpt")), "Excerpt", 10, 280);
  const content = requireText(text(formData.get("content")), "Content", 20, 20000);
  const slugInput = text(formData.get("slug"));
  const published = checked(formData.get("published"));
  if (!title.ok) go(back, "error", title.error);
  if (!excerpt.ok) go(back, "error", excerpt.error);
  if (!content.ok) go(back, "error", content.error);
  const slug = slugify(slugInput || title.value);
  try {
    if (id) {
      const existing = await prisma.blogPost.findUnique({ where: { id } });
      if (!existing) go("/admin/blog", "error", "That post was not found.");
      await prisma.blogPost.update({
        where: { id },
        data: {
          title: title.value,
          excerpt: excerpt.value,
          content: content.value,
          slug,
          published,
          publishedAt: published ? existing.publishedAt ?? new Date() : null,
        },
      });
      await writeAudit({ userId: user.id, action: "blog.update", entityType: "BlogPost", entityId: id });
    } else {
      const created = await prisma.blogPost.create({
        data: {
          title: title.value,
          excerpt: excerpt.value,
          content: content.value,
          slug,
          published,
          publishedAt: published ? new Date() : null,
          authorId: user.id,
        },
      });
      await writeAudit({ userId: user.id, action: "blog.create", entityType: "BlogPost", entityId: created.id });
    }
  } catch (error) {
    go(back, "error", actionError(error, "Could not save that post."));
  }
  go("/admin/blog", "notice", "Post saved.");
}

export async function deletePost(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "blog.write")) go("/admin/blog", "error", "You cannot delete posts.");
  const id = text(formData.get("id"));
  await prisma.blogPost.delete({ where: { id } });
  await writeAudit({ userId: user.id, action: "blog.delete", entityType: "BlogPost", entityId: id });
  go("/admin/blog", "notice", "Post deleted.");
}

export async function saveTestimonial(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "testimonials.write")) go("/admin/testimonials", "error", "You cannot edit testimonials.");
  const id = text(formData.get("id"));
  const quote = requireText(text(formData.get("quote")), "Quote", 12, 500);
  const author = requireText(text(formData.get("author")), "Author", 2, 80);
  const role = requireText(text(formData.get("role")), "Role", 2, 80);
  const company = requireText(text(formData.get("company")), "Company", 2, 80);
  if (!quote.ok) go("/admin/testimonials", "error", quote.error);
  if (!author.ok) go("/admin/testimonials", "error", author.error);
  if (!role.ok) go("/admin/testimonials", "error", role.error);
  if (!company.ok) go("/admin/testimonials", "error", company.error);
  const published = checked(formData.get("published"));
  const data = {
    quote: quote.value,
    author: author.value,
    role: role.value,
    company: company.value,
    published,
  };
  const row = id
    ? await prisma.testimonial.update({ where: { id }, data })
    : await prisma.testimonial.create({ data });
  await writeAudit({ userId: user.id, action: id ? "testimonial.update" : "testimonial.create", entityType: "Testimonial", entityId: row.id });
  go("/admin/testimonials", "notice", "Testimonial saved.");
}

export async function deleteTestimonial(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "testimonials.write")) go("/admin/testimonials", "error", "You cannot delete testimonials.");
  const id = text(formData.get("id"));
  await prisma.testimonial.delete({ where: { id } });
  await writeAudit({ userId: user.id, action: "testimonial.delete", entityType: "Testimonial", entityId: id });
  go("/admin/testimonials", "notice", "Testimonial deleted.");
}

export async function savePlan(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "pricing.write")) go("/admin/pricing", "error", "You cannot edit pricing.");
  const id = text(formData.get("id"));
  const name = requireText(text(formData.get("name")), "Name", 2, 60);
  const description = requireText(text(formData.get("description")), "Description", 8, 280);
  const price = parseMoney(text(formData.get("price")));
  const interval = text(formData.get("interval")) === "year" ? "year" : "month";
  const features = text(formData.get("features"))
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 12);
  const sort = Number(text(formData.get("sortOrder")) || "0");
  if (!name.ok) go("/admin/pricing", "error", name.error);
  if (!description.ok) go("/admin/pricing", "error", description.error);
  if (!price.ok) go("/admin/pricing", "error", price.error);
  if (!Number.isInteger(sort) || sort < 0 || sort > 50) go("/admin/pricing", "error", "Sort order must be from 0 to 50.");
  const data = {
    name: name.value,
    slug: slugify(text(formData.get("slug")) || name.value),
    description: description.value,
    priceCents: price.value,
    interval,
    features: JSON.stringify(features),
    highlighted: checked(formData.get("highlighted")),
    active: checked(formData.get("active")),
    sortOrder: sort,
  };
  try {
    const row = id
      ? await prisma.pricingPlan.update({ where: { id }, data })
      : await prisma.pricingPlan.create({ data });
    await writeAudit({ userId: user.id, action: id ? "pricing.update" : "pricing.create", entityType: "PricingPlan", entityId: row.id });
  } catch (error) {
    go("/admin/pricing", "error", actionError(error, "Could not save that plan."));
  }
  go("/admin/pricing", "notice", "Plan saved.");
}

export async function deletePlan(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "pricing.write")) go("/admin/pricing", "error", "You cannot delete plans.");
  const id = text(formData.get("id"));
  await prisma.pricingPlan.delete({ where: { id } });
  await writeAudit({ userId: user.id, action: "pricing.delete", entityType: "PricingPlan", entityId: id });
  go("/admin/pricing", "notice", "Plan deleted.");
}

const ALLOWED_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
};

export async function saveMedia(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "media.write")) go("/admin/media", "error", "You cannot edit media.");
  const alt = text(formData.get("alt")).slice(0, 160);
  const file = formData.get("file");
  const urlInput = text(formData.get("url"));

  if (file instanceof File && file.size > 0) {
    if (file.size > 1_500_000) go("/admin/media", "error", "Files must be 1.5 MB or smaller.");
    const ext = ALLOWED_MIME[file.type];
    if (!ext) go("/admin/media", "error", "Upload a PNG, JPEG, WebP, GIF, or SVG.");
    const filename = `${Date.now()}-${slugify(file.name.replace(/\.[^.]+$/, ""))}.${ext}`;
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    const bytes = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(dir, filename), bytes);
    const row = await prisma.mediaAsset.create({
      data: {
        filename,
        mimeType: file.type,
        sizeBytes: bytes.length,
        url: `/uploads/${filename}`,
        alt,
        uploadedById: user.id,
      },
    });
    await writeAudit({ userId: user.id, action: "media.create", entityType: "MediaAsset", entityId: row.id });
    go("/admin/media", "notice", "File stored in the media library.");
  }

  if (!urlInput.startsWith("/") && !urlInput.startsWith("https://")) {
    go("/admin/media", "error", "Add a file, or a URL that starts with / or https://.");
  }
  const filename = urlInput.split("/").pop() || "asset";
  const row = await prisma.mediaAsset.create({
    data: {
      filename,
      mimeType: "text/uri-list",
      sizeBytes: 0,
      url: urlInput,
      alt,
      uploadedById: user.id,
    },
  });
  await writeAudit({ userId: user.id, action: "media.create", entityType: "MediaAsset", entityId: row.id });
  go("/admin/media", "notice", "Media link saved.");
}

export async function deleteMedia(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "media.write")) go("/admin/media", "error", "You cannot delete media.");
  const id = text(formData.get("id"));
  const row = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!row) go("/admin/media", "error", "That file was not found.");
  if (row.url.startsWith("/uploads/")) {
    const filename = path.basename(row.url);
    await unlink(path.join(process.cwd(), "public", "uploads", filename)).catch(() => null);
  }
  await prisma.mediaAsset.delete({ where: { id } });
  await writeAudit({ userId: user.id, action: "media.delete", entityType: "MediaAsset", entityId: id });
  go("/admin/media", "notice", "Media removed.");
}
