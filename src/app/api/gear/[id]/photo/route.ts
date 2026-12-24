import { requireWriter } from "@/lib/auth";
import { sql } from "@/lib/db";
import { newId } from "@/lib/ids";
import { MAX_PHOTO_BYTES, PHOTO_TYPES, extensionFor } from "@/lib/validate";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireWriter(request);
  if (denied) return denied;
  const { id } = await context.params;
  const gear = await sql<{ id: string }>("select id from gear where id = $1", [id]);
  if (gear.length === 0) return Response.json({ error: "Gear not found." }, { status: 404 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Choose a photograph." }, { status: 400 });
  if (!PHOTO_TYPES.has(file.type) || file.size > MAX_PHOTO_BYTES) {
    return Response.json({ error: "Use a JPEG, PNG, WebP, or GIF under 25 MB." }, { status: 400 });
  }

  await sql("delete from media where gear_id = $1", [id]);
  const mediaId = newId("media");
  const bytes = Buffer.from(await file.arrayBuffer());
  const width = Number(form?.get("width"));
  const height = Number(form?.get("height"));
  await sql(
    `insert into media (id, gear_id, kind, mime, filename, width, height, sort_order, bytes)
     values ($1, $2, 'photo', $3, $4, $5, $6, 0, $7)`,
    [
      mediaId,
      id,
      file.type,
      extensionFor(file.type, file.name || null),
      Number.isFinite(width) && width > 0 ? Math.round(width) : null,
      Number.isFinite(height) && height > 0 ? Math.round(height) : null,
      bytes,
    ],
  );
  await sql("update gear set starter = false, updated_at = now() where id = $1", [id]);
  return Response.json({ id: mediaId }, { status: 201 });
}
