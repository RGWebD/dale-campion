import { asBuffer, sql } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const rows = await sql<{
    poster_mime: string | null;
    poster_bytes: unknown;
    static_poster: string | null;
    mime: string;
    bytes: unknown;
    kind: string;
  }>(
    "select poster_mime, poster_bytes, static_poster, mime, bytes, kind from media where id = $1",
    [id],
  );
  const row = rows[0];
  if (!row) return new Response("Not found", { status: 404 });
  if (row.static_poster) {
    return new Response(null, { status: 302, headers: { Location: row.static_poster } });
  }
  if (row.poster_bytes) {
    const bytes = asBuffer(row.poster_bytes);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "content-type": row.poster_mime || "image/jpeg",
        "content-length": String(bytes.length),
        "cache-control": "private, max-age=3600",
      },
    });
  }
  if (row.kind === "photo" && row.bytes) {
    const bytes = asBuffer(row.bytes);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "content-type": row.mime,
        "content-length": String(bytes.length),
        "cache-control": "private, max-age=3600",
      },
    });
  }
  return new Response("Not found", { status: 404 });
}
