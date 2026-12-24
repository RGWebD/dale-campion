import { requireWriter } from "@/lib/auth";
import { sql } from "@/lib/db";
import { asDate, asOptionalText, asPlaceKind, asText } from "@/lib/validate";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireWriter(request);
  if (denied) return denied;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "Invalid place." }, { status: 400 });
  const name = asText(body.name, 160);
  const kind = asPlaceKind(body.kind);
  if (!name || !kind) {
    return Response.json({ error: "A name and kind are required." }, { status: 400 });
  }
  const updated = await sql<{ id: string }>(
    `update places set name = $2, kind = $3, region = $4, notes = $5, visited_on = $6 where id = $1 returning id`,
    [id, name, kind, asOptionalText(body.region), asText(body.notes, 2000), asDate(body.visitedOn)],
  );
  if (updated.length === 0) return Response.json({ error: "Place not found." }, { status: 404 });
  return Response.json({ id });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireWriter(request);
  if (denied) return denied;
  const { id } = await context.params;
  const deleted = await sql<{ id: string }>("delete from places where id = $1 returning id", [id]);
  if (deleted.length === 0) return Response.json({ error: "Place not found." }, { status: 404 });
  return new Response(null, { status: 204 });
}
