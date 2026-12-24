import { requireWriter } from "@/lib/auth";
import { sql } from "@/lib/db";
import { asGearCategory, asOptionalText, asText } from "@/lib/validate";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireWriter(request);
  if (denied) return denied;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "Invalid gear." }, { status: 400 });
  const name = asText(body.name, 160);
  const category = asGearCategory(body.category);
  if (!name || !category) {
    return Response.json({ error: "A name and category are required." }, { status: 400 });
  }
  const updated = await sql<{ id: string }>(
    `update gear
     set name = $2, brand = $3, model = $4, category = $5, notes = $6, starter = false, updated_at = now()
     where id = $1
     returning id`,
    [id, name, asOptionalText(body.brand, 80), asOptionalText(body.model, 80), category, asText(body.notes, 4000)],
  );
  if (updated.length === 0) return Response.json({ error: "Gear not found." }, { status: 404 });
  return Response.json({ id });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireWriter(request);
  if (denied) return denied;
  const { id } = await context.params;
  await sql("delete from media where gear_id = $1", [id]);
  const deleted = await sql<{ id: string }>("delete from gear where id = $1 returning id", [id]);
  if (deleted.length === 0) return Response.json({ error: "Gear not found." }, { status: 404 });
  return new Response(null, { status: 204 });
}
