import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatDay } from "@/lib/format";
import { Prose } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  return { title: post?.title || "Journal" };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug }, include: { author: true } });
  if (!post || !post.published) notFound();
  return (
    <article className="narrow section">
      <p className="kicker">{post.publishedAt ? formatDay(post.publishedAt) : "Journal"} · {post.author?.name || "Meridian"}</p>
      <h1>{post.title}</h1>
      <p className="lede">{post.excerpt}</p>
      <Prose content={post.content} />
    </article>
  );
}
