import { requireWriter } from "@/lib/auth";
import { asBuffer, sql } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const rows = await sql<{ mime: string; bytes: unknown; static_src: string | null }>(
    "select mime, bytes, static_src from media where id = $1",
    [id],
  );
  const row = rows[0];
  if (!row) return new Response("Not found", { status: 404 });
  if (row.static_src) {
    return new Response(null, { status: 302, headers: { Location: row.static_src } });
  }
  if (!row.bytes) return new Response("Not found", { status: 404 });
  const bytes = asBuffer(row.bytes);
  return new Response(new Uint8Array(bytes), {
    headers: {
      "content-type": row.mime,
      "content-length": String(bytes.length),
      "cache-control": "private, max-age=3600",
    },
  });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireWriter(request);
  if (denied) return denied;
  const { id } = await context.params;
  const deleted = await sql<{ id: string }>("delete from media where id = $1 returning id", [id]);
  if (deleted.length === 0) return Response.json({ error: "Media not found." }, { status: 404 });
  return new Response(null, { status: 204 });
}
