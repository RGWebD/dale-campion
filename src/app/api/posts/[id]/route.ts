import { requireWriter } from "@/lib/auth";
import { sql } from "@/lib/db";
import {
  asDate,
  asFamilyGroup,
  asOptionalText,
  asSection,
  asTags,
  asText,
} from "@/lib/validate";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireWriter(request);
  if (denied) return denied;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "Invalid post." }, { status: 400 });

  const title = asText(body.title, 180) || "Untitled entry";
  const section = asSection(body.section);
  if (!section) {
    return Response.json({ error: "A section is required." }, { status: 400 });
  }

  const familyGroup = section === "family" ? asFamilyGroup(body.familyGroup) : null;
  const updated = await sql<{ id: string }>(
    `update posts
     set title = $2, body = $3, section = $4, family_group = $5, location = $6, occurred_on = $7,
         route_name = $8, mileage = $9, tags = $10, starter = false, updated_at = now()
     where id = $1
     returning id`,
    [
      id,
      title,
      asText(body.body, 40000),
      section,
      familyGroup,
      asOptionalText(body.location),
      asDate(body.occurredOn),
      asOptionalText(body.routeName),
      asOptionalText(body.mileage, 80),
      asTags(body.tags),
    ],
  );
  if (updated.length === 0) return Response.json({ error: "Post not found." }, { status: 404 });
  return Response.json({ id });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireWriter(request);
  if (denied) return denied;
  const { id } = await context.params;
  const deleted = await sql<{ id: string }>("delete from posts where id = $1 returning id", [id]);
  if (deleted.length === 0) return Response.json({ error: "Post not found." }, { status: 404 });
  return new Response(null, { status: 204 });
}
