import { requireWriter } from "@/lib/auth";
import { sql } from "@/lib/db";
import { newId } from "@/lib/ids";
import {
  MAX_PHOTO_BYTES,
  MAX_POSTER_BYTES,
  MAX_VIDEO_BYTES,
  PHOTO_TYPES,
  VIDEO_TYPES,
  extensionFor,
} from "@/lib/validate";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireWriter(request);
  if (denied) return denied;
  const { id } = await context.params;
  const posts = await sql<{ id: string }>("select id from posts where id = $1", [id]);
  if (posts.length === 0) return Response.json({ error: "Post not found." }, { status: 404 });

  const form = await request.formData().catch(() => null);
  if (!form) return Response.json({ error: "Expected a media upload." }, { status: 400 });

  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Choose a photo or clip." }, { status: 400 });

  const inferred = inferMime(file);
  const mime = inferred;
  const isPhoto = PHOTO_TYPES.has(mime) || mime.startsWith("image/");
  const isVideo = VIDEO_TYPES.has(mime) || mime.startsWith("video/");
  if (!isPhoto && !isVideo) {
    return Response.json({ error: "Use a JPEG, PNG, WebP, GIF, MP4, MOV, or WebM file." }, { status: 400 });
  }
  if (isPhoto && file.size > MAX_PHOTO_BYTES) {
    return Response.json({ error: "Photos must be 25 MB or smaller." }, { status: 400 });
  }
  if (isVideo && file.size > MAX_VIDEO_BYTES) {
    return Response.json({ error: "Clips must be 80 MB or smaller." }, { status: 400 });
  }

  const poster = form.get("poster");
  let posterBytes: Buffer | null = null;
  let posterMime: string | null = null;
  if (isVideo && poster instanceof File && poster.size > 0) {
    if (!PHOTO_TYPES.has(poster.type) || poster.size > MAX_POSTER_BYTES) {
      return Response.json({ error: "The poster frame could not be saved." }, { status: 400 });
    }
    posterBytes = Buffer.from(await poster.arrayBuffer());
    posterMime = poster.type;
  }

  const width = Number(form.get("width"));
  const height = Number(form.get("height"));
  const duration = Number(form.get("duration"));
  const orderRows = await sql<{ next: number }>(
    "select coalesce(max(sort_order), -1) + 1 as next from media where post_id = $1",
    [id],
  );
  const mediaId = newId("media");
  const bytes = Buffer.from(await file.arrayBuffer());

  await sql(
    `insert into media (id, post_id, kind, mime, filename, width, height, duration, sort_order, bytes, poster_bytes, poster_mime)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [
      mediaId,
      id,
      isPhoto ? "photo" : "video",
      mime,
      extensionFor(mime, file.name || null),
      Number.isFinite(width) && width > 0 ? Math.round(width) : null,
      Number.isFinite(height) && height > 0 ? Math.round(height) : null,
      Number.isFinite(duration) && duration > 0 ? duration : null,
      orderRows[0]?.next ?? 0,
      bytes,
      posterBytes,
      posterMime,
    ],
  );

  return Response.json({ id: mediaId }, { status: 201 });
}

function inferMime(file: File): string {
  if (file.type) return file.type;
  const name = file.name.toLowerCase();
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".gif")) return "image/gif";
  if (name.endsWith(".heic")) return "image/heic";
  if (name.endsWith(".heif")) return "image/heif";
  if (name.endsWith(".webm")) return "video/webm";
  if (name.endsWith(".mov")) return "video/quicktime";
  if (name.endsWith(".mp4") || name.endsWith(".m4v")) return "video/mp4";
  return "application/octet-stream";
}
