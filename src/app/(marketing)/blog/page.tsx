import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatDay } from "@/lib/format";

export const metadata: Metadata = { title: "Journal" };
export const dynamic = "force-dynamic";

export default async function BlogPage() {
  const posts = await prisma.blogPost.findMany({
    where: { published: true },
    orderBy: { publishedAt: "desc" },
    include: { author: true },
  });
  return (
    <section className="wrap section">
      <p className="kicker">Journal</p>
      <h1>Notes on overlaps, priority, and working hours.</h1>
      <div className="stack">
        {posts.map((post) => (
          <article className="card" key={post.id}>
            <p className="muted">{post.publishedAt ? formatDay(post.publishedAt) : "Draft"} · {post.author?.name || "Meridian"}</p>
            <h2><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2>
            <p>{post.excerpt}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
