import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { deletePost } from "@/server/content-actions";

export const metadata = { title: "Journal" };

export default async function AdminBlogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const query = await searchParams;
  const posts = await prisma.blogPost.findMany({ include: { author: true }, orderBy: { updatedAt: "desc" } });
  return (
    <>
      <PageIntro title="Journal" lede="Published posts appear on the public journal.">
        {hasPerm(actor, "blog.write") ? <Link className="btn btn-primary" href="/admin/blog/new">New post</Link> : null}
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="stack">
        {posts.map((post) => (
          <article className="card" key={post.id}>
            <div className="cluster" style={{ justifyContent: "space-between" }}>
              <h2 style={{ margin: 0 }}><Link href={`/admin/blog/${post.id}`}>{post.title}</Link></h2>
              <span className="muted">{post.published ? "Published" : "Draft"}</span>
            </div>
            <p className="muted">/{post.slug} · {post.author?.name || "No author"}</p>
            <p>{post.excerpt}</p>
            {hasPerm(actor, "blog.write") ? (
              <form action={deletePost}>
                <input type="hidden" name="id" value={post.id} />
                <ConfirmSubmit label="Delete" message="Delete this post?" />
              </form>
            ) : null}
          </article>
        ))}
      </div>
    </>
  );
}
