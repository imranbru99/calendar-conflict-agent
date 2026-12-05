import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { first } from "@/lib/query";
import { Flash, PageIntro } from "@/components/ui";
import { deleteMedia, saveMedia } from "@/server/content-actions";

export const metadata = { title: "Media" };

export default async function MediaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const query = await searchParams;
  const assets = await prisma.mediaAsset.findMany({ include: { uploadedBy: true }, orderBy: { createdAt: "desc" } });
  const canWrite = hasPerm(actor, "media.write");
  return (
    <>
      <PageIntro title="Media" lede="Upload an image or save a link. Files land in public/uploads." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      {canWrite ? (
        <form action={saveMedia} className="form-grid card" style={{ marginBottom: "1rem" }}>
          <label className="field">File<input className="input" type="file" name="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" /></label>
          <label className="field">Or URL<input className="input" name="url" placeholder="/brand/mark.svg" /></label>
          <label className="field">Alt text<input className="input" name="alt" /></label>
          <button className="btn btn-primary" type="submit">Save media</button>
        </form>
      ) : null}
      <div className="grid-3">
        {assets.map((asset) => (
          <article className="card" key={asset.id}>
            {asset.mimeType.startsWith("image/") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={asset.url} alt={asset.alt || asset.filename} style={{ width: "100%", maxHeight: 140, objectFit: "contain" }} />
            ) : null}
            <strong>{asset.filename}</strong>
            <p className="muted">{asset.mimeType} · {asset.sizeBytes} bytes · {asset.uploadedBy?.name || "Unknown"}</p>
            <p>{asset.alt || "No alt text."}</p>
            <p><a href={asset.url}>{asset.url}</a></p>
            {canWrite ? (
              <form action={deleteMedia}>
                <input type="hidden" name="id" value={asset.id} />
                <button className="btn btn-danger btn-small" type="submit">Remove</button>
              </form>
            ) : null}
          </article>
        ))}
      </div>
    </>
  );
}
