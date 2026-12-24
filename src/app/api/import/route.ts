import { requireWriter } from "@/lib/auth";
import { sql } from "@/lib/db";
import {
  asDate,
  asFamilyGroup,
  asGearCategory,
  asOptionalText,
  asPlaceKind,
  asSection,
  asTags,
  asText,
} from "@/lib/validate";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface ImportMedia {
  id?: unknown;
  postId?: unknown;
  gearId?: unknown;
  kind?: unknown;
  mime?: unknown;
  filename?: unknown;
  width?: unknown;
  height?: unknown;
  duration?: unknown;
  sortOrder?: unknown;
  staticSrc?: unknown;
  staticPoster?: unknown;
  bytesBase64?: unknown;
  posterBase64?: unknown;
  posterMime?: unknown;
}

export async function POST(request: Request) {
  const denied = await requireWriter(request);
  if (denied) return denied;

  const body = (await request.json().catch(() => null)) as {
    posts?: unknown;
    gear?: unknown;
    places?: unknown;
    media?: unknown;
  } | null;
  if (!body || !Array.isArray(body.posts) || !Array.isArray(body.gear) || !Array.isArray(body.places)) {
    return Response.json({ error: "That file is not a Dale Campion archive." }, { status: 400 });
  }

  await sql("delete from media");
  await sql("delete from posts");
  await sql("delete from gear");
  await sql("delete from places");

  for (const raw of body.posts) {
    const post = raw as Record<string, unknown>;
    const id = asText(post.id, 80);
    const title = asText(post.title, 180);
    const section = asSection(post.section);
    if (!id || !title || !section) continue;
    await sql(
      `insert into posts (id, title, body, section, family_group, location, occurred_on, route_name, mileage, tags, starter)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        id,
        title,
        asText(post.body, 40000),
        section,
        section === "family" ? asFamilyGroup(post.familyGroup) : null,
        asOptionalText(post.location),
        asDate(post.occurredOn),
        asOptionalText(post.routeName),
        asOptionalText(post.mileage, 80),
        asTags(post.tags),
        Boolean(post.starter),
      ],
    );
  }

  for (const raw of body.gear) {
    const item = raw as Record<string, unknown>;
    const id = asText(item.id, 80);
    const name = asText(item.name, 160);
    const category = asGearCategory(item.category);
    if (!id || !name || !category) continue;
    await sql(
      `insert into gear (id, name, brand, model, category, notes, starter, sort_order)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        id,
        name,
        asOptionalText(item.brand, 80),
        asOptionalText(item.model, 80),
        category,
        asText(item.notes, 4000),
        Boolean(item.starter),
        typeof item.sortOrder === "number" ? item.sortOrder : 0,
      ],
    );
  }

  for (const raw of body.places) {
    const place = raw as Record<string, unknown>;
    const id = asText(place.id, 80);
    const name = asText(place.name, 160);
    const kind = asPlaceKind(place.kind);
    if (!id || !name || !kind) continue;
    await sql(
      `insert into places (id, name, kind, region, notes, visited_on)
       values ($1, $2, $3, $4, $5, $6)`,
      [id, name, kind, asOptionalText(place.region), asText(place.notes, 2000), asDate(place.visitedOn)],
    );
  }

  const media = Array.isArray(body.media) ? (body.media as ImportMedia[]) : [];
  for (const item of media) {
    const id = asText(item.id, 80);
    const mime = asText(item.mime, 80);
    const kind = item.kind === "video" ? "video" : item.kind === "photo" ? "photo" : null;
    if (!id || !mime || !kind) continue;
    const bytes =
      typeof item.bytesBase64 === "string" && item.bytesBase64 !== ""
        ? Buffer.from(item.bytesBase64, "base64")
        : null;
    const poster =
      typeof item.posterBase64 === "string" && item.posterBase64 !== ""
        ? Buffer.from(item.posterBase64, "base64")
        : null;
    await sql(
      `insert into media (id, post_id, gear_id, kind, mime, filename, width, height, duration, sort_order,
                          static_src, static_poster, bytes, poster_bytes, poster_mime)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
      [
        id,
        asOptionalText(item.postId, 80),
        asOptionalText(item.gearId, 80),
        kind,
        mime,
        asOptionalText(item.filename, 180),
        typeof item.width === "number" ? item.width : null,
        typeof item.height === "number" ? item.height : null,
        typeof item.duration === "number" ? item.duration : null,
        typeof item.sortOrder === "number" ? item.sortOrder : 0,
        asOptionalText(item.staticSrc, 240),
        asOptionalText(item.staticPoster, 240),
        bytes,
        poster,
        asOptionalText(item.posterMime, 80),
      ],
    );
  }

  return Response.json({ ok: true });
}
