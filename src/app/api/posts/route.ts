import { requireWriter } from "@/lib/auth";
import { sql } from "@/lib/db";
import { newId } from "@/lib/ids";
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

export async function POST(request: Request) {
  const denied = await requireWriter(request);
  if (denied) return denied;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "Invalid post." }, { status: 400 });

  const title = asText(body.title, 180) || "Untitled entry";
  const section = asSection(body.section);
  if (!section) {
    return Response.json({ error: "A section is required." }, { status: 400 });
  }

  const id = newId("post");
  const familyGroup = section === "family" ? asFamilyGroup(body.familyGroup) : null;
  await sql(
    `insert into posts (id, title, body, section, family_group, location, occurred_on, route_name, mileage, tags, starter)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, false)`,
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

  return Response.json({ id }, { status: 201 });
}
