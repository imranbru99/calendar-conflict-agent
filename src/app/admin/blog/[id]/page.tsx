import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { savePost } from "@/server/content-actions";

export const metadata = { title: "Edit post" };

export default async function EditPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) notFound();
  return (
    <>
      <PageIntro title={post.title} />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <form action={savePost} className="form-grid card">
        <input type="hidden" name="id" value={post.id} />
        <label className="field">Title<input className="input" name="title" required defaultValue={post.title} /></label>
        <label className="field">Slug<input className="input" name="slug" defaultValue={post.slug} /></label>
        <label className="field">Excerpt<textarea className="textarea" name="excerpt" required defaultValue={post.excerpt} /></label>
        <label className="field">Content<textarea className="textarea" name="content" required defaultValue={post.content} style={{ minHeight: "16rem" }} /></label>
        <label className="cluster"><input type="checkbox" name="published" value="true" defaultChecked={post.published} /> Published</label>
        <button className="btn btn-primary" type="submit">Save post</button>
      </form>
    </>
  );
}
