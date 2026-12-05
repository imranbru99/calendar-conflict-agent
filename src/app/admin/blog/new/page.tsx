import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { savePost } from "@/server/content-actions";

export const metadata = { title: "New post" };

export default async function NewPostPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  return (
    <>
      <PageIntro title="New post" lede="Separate paragraphs with a blank line. A block of lines that start with “- ” becomes a list." />
      <Flash error={first(query.error)} />
      <form action={savePost} className="form-grid card">
        <label className="field">Title<input className="input" name="title" required /></label>
        <label className="field">Slug<input className="input" name="slug" placeholder="optional" /></label>
        <label className="field">Excerpt<textarea className="textarea" name="excerpt" required /></label>
        <label className="field">Content<textarea className="textarea" name="content" required style={{ minHeight: "16rem" }} /></label>
        <label className="cluster"><input type="checkbox" name="published" value="true" /> Published</label>
        <button className="btn btn-primary" type="submit">Save post</button>
      </form>
    </>
  );
}
