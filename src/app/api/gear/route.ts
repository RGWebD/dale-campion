import { requireWriter } from "@/lib/auth";
import { sql } from "@/lib/db";
import { newId } from "@/lib/ids";
import { asGearCategory, asOptionalText, asText } from "@/lib/validate";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const denied = await requireWriter(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "Invalid gear." }, { status: 400 });
  const name = asText(body.name, 160);
  const category = asGearCategory(body.category);
  if (!name || !category) {
    return Response.json({ error: "A name and category are required." }, { status: 400 });
  }
  const order = await sql<{ next: number }>("select coalesce(max(sort_order), -1) + 1 as next from gear");
  const id = newId("gear");
  await sql(
    `insert into gear (id, name, brand, model, category, notes, starter, sort_order)
     values ($1, $2, $3, $4, $5, $6, false, $7)`,
    [
      id,
      name,
      asOptionalText(body.brand, 80),
      asOptionalText(body.model, 80),
      category,
      asText(body.notes, 4000),
      order[0]?.next ?? 0,
    ],
  );
  return Response.json({ id }, { status: 201 });
}
