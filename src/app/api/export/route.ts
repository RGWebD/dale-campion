import { requireWriter } from "@/lib/auth";
import { getArchive } from "@/lib/archive";
import { asBuffer, sql } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const denied = await requireWriter(request);
  if (denied) return denied;

  const archive = await getArchive();
  const mediaRows = await sql<{
    id: string;
    post_id: string | null;
    gear_id: string | null;
    kind: string;
    mime: string;
    filename: string | null;
    width: number | null;
    height: number | null;
    duration: number | null;
    sort_order: number;
    static_src: string | null;
    static_poster: string | null;
    bytes: unknown;
    poster_bytes: unknown;
    poster_mime: string | null;
  }>(
    `select id, post_id, gear_id, kind, mime, filename, width, height, duration, sort_order,
            static_src, static_poster, bytes, poster_bytes, poster_mime
     from media
     order by sort_order asc`,
  );

  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    posts: archive.posts.map(({ media: _media, ...post }) => post),
    gear: archive.gear.map(({ photo: _photo, ...item }) => item),
    places: archive.places,
    media: mediaRows.map((row) => ({
      id: row.id,
      postId: row.post_id,
      gearId: row.gear_id,
      kind: row.kind,
      mime: row.mime,
      filename: row.filename,
      width: row.width,
      height: row.height,
      duration: row.duration,
      sortOrder: row.sort_order,
      staticSrc: row.static_src,
      staticPoster: row.static_poster,
      bytesBase64: row.bytes ? asBuffer(row.bytes).toString("base64") : null,
      posterBase64: row.poster_bytes ? asBuffer(row.poster_bytes).toString("base64") : null,
      posterMime: row.poster_mime,
    })),
  };

  return new Response(JSON.stringify(payload), {
    headers: {
      "content-type": "application/json",
      "content-disposition": 'attachment; filename="dale-campion-archive.json"',
      "cache-control": "private, no-store",
    },
  });
}
