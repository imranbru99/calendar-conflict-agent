import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { deleteTestimonial, saveTestimonial } from "@/server/content-actions";

export const metadata = { title: "Testimonials" };

export default async function TestimonialsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const query = await searchParams;
  const rows = await prisma.testimonial.findMany({ orderBy: { createdAt: "desc" } });
  const canWrite = hasPerm(actor, "testimonials.write");
  return (
    <>
      <PageIntro title="Testimonials" lede="Published quotes appear on the home page." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      {canWrite ? (
        <form action={saveTestimonial} className="form-grid card" style={{ marginBottom: "1rem" }}>
          <h2 style={{ margin: 0 }}>New quote</h2>
          <label className="field">Quote<textarea className="textarea" name="quote" required /></label>
          <label className="field">Author<input className="input" name="author" required /></label>
          <label className="field">Role<input className="input" name="role" required /></label>
          <label className="field">Company<input className="input" name="company" required /></label>
          <label className="cluster"><input type="checkbox" name="published" value="true" defaultChecked /> Published</label>
          <button className="btn btn-primary" type="submit">Save quote</button>
        </form>
      ) : null}
      <div className="stack">
        {rows.map((row) => (
          <form action={saveTestimonial} className="form-grid card" key={row.id}>
            <input type="hidden" name="id" value={row.id} />
            <label className="field">Quote<textarea className="textarea" name="quote" required defaultValue={row.quote} disabled={!canWrite} /></label>
            <label className="field">Author<input className="input" name="author" required defaultValue={row.author} disabled={!canWrite} /></label>
            <label className="field">Role<input className="input" name="role" required defaultValue={row.role} disabled={!canWrite} /></label>
            <label className="field">Company<input className="input" name="company" required defaultValue={row.company} disabled={!canWrite} /></label>
            <label className="cluster"><input type="checkbox" name="published" value="true" defaultChecked={row.published} disabled={!canWrite} /> Published</label>
            {canWrite ? <button className="btn btn-secondary" type="submit">Update</button> : null}
            {canWrite ? (
              <button className="btn btn-danger btn-small" formAction={deleteTestimonial} type="submit">Delete</button>
            ) : null}
          </form>
        ))}
      </div>
    </>
  );
}
