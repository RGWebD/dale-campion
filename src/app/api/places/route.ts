import { requireWriter } from "@/lib/auth";
import { sql } from "@/lib/db";
import { newId } from "@/lib/ids";
import { asDate, asOptionalText, asPlaceKind, asText } from "@/lib/validate";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const denied = await requireWriter(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "Invalid place." }, { status: 400 });
  const name = asText(body.name, 160);
  const kind = asPlaceKind(body.kind);
  if (!name || !kind) {
    return Response.json({ error: "A name and kind are required." }, { status: 400 });
  }
  const id = newId("place");
  await sql(
    `insert into places (id, name, kind, region, notes, visited_on)
     values ($1, $2, $3, $4, $5, $6)`,
    [id, name, kind, asOptionalText(body.region), asText(body.notes, 2000), asDate(body.visitedOn)],
  );
  return Response.json({ id }, { status: 201 });
}
