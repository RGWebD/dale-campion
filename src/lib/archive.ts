import { sql } from "./db";
import type {
  Archive,
  FamilyGroup,
  GearCategory,
  GearItem,
  MediaItem,
  MediaKind,
  Place,
  PlaceKind,
  Post,
  SectionId,
} from "./types";

interface PostRow {
  id: string;
  title: string;
  body: string;
  section: SectionId;
  family_group: FamilyGroup | null;
  location: string | null;
  occurred_on: string | Date | null;
  route_name: string | null;
  mileage: string | null;
  tags: string[] | null;
  starter: boolean;
  created_at: string | Date;
  updated_at: string | Date;
}

interface MediaRow {
  id: string;
  post_id: string | null;
  gear_id: string | null;
  kind: MediaKind;
  mime: string;
  filename: string | null;
  width: number | null;
  height: number | null;
  duration: number | null;
  sort_order: number;
  static_src: string | null;
  static_poster: string | null;
  has_bytes: boolean;
  has_poster: boolean;
}

interface GearRow {
  id: string;
  name: string;
  brand: string | null;
  model: string | null;
  category: GearCategory;
  notes: string;
  starter: boolean;
  sort_order: number;
}

interface PlaceRow {
  id: string;
  name: string;
  kind: PlaceKind;
  region: string | null;
  notes: string;
  visited_on: string | Date | null;
}

function asDate(value: string | Date | null): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function asIso(value: string | Date): string {
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

export function mapMedia(row: MediaRow): MediaItem {
  const src = row.static_src
    ? row.static_src
    : row.has_bytes
      ? `/api/media/${row.id}`
      : "";
  const poster = row.static_poster
    ? row.static_poster
    : row.has_poster
      ? `/api/media/${row.id}/poster`
      : row.kind === "photo"
        ? src
        : null;
  return {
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
    src,
    poster,
  };
}

export async function getArchive(): Promise<Archive> {
  const [posts, media, gear, places] = await Promise.all([
    sql<PostRow>(
      `select id, title, body, section, family_group, location, occurred_on, route_name, mileage, tags, starter, created_at, updated_at
       from posts
       order by coalesce(occurred_on, created_at::date) desc, created_at desc`,
    ),
    sql<MediaRow>(
      `select id, post_id, gear_id, kind, mime, filename, width, height, duration, sort_order, static_src, static_poster,
              (bytes is not null) as has_bytes, (poster_bytes is not null) as has_poster
       from media
       order by sort_order asc, created_at asc`,
    ),
    sql<GearRow>(
      `select id, name, brand, model, category, notes, starter, sort_order
       from gear
       order by sort_order asc, created_at asc`,
    ),
    sql<PlaceRow>(
      `select id, name, kind, region, notes, visited_on
       from places
       order by coalesce(visited_on, created_at::date) desc, created_at desc`,
    ),
  ]);

  const mediaItems = media.map(mapMedia);
  const byPost = new Map<string, MediaItem[]>();
  const byGear = new Map<string, MediaItem>();
  for (const item of mediaItems) {
    if (item.postId) {
      const list = byPost.get(item.postId) ?? [];
      list.push(item);
      byPost.set(item.postId, list);
    }
    if (item.gearId && item.kind === "photo") {
      byGear.set(item.gearId, item);
    }
  }

  return {
    posts: posts.map((row) => ({
      id: row.id,
      title: row.title,
      body: row.body,
      section: row.section,
      familyGroup: row.family_group,
      location: row.location,
      occurredOn: asDate(row.occurred_on),
      routeName: row.route_name,
      mileage: row.mileage,
      tags: row.tags ?? [],
      starter: row.starter,
      createdAt: asIso(row.created_at),
      updatedAt: asIso(row.updated_at),
      media: byPost.get(row.id) ?? [],
    })),
    gear: gear.map((row) => ({
      id: row.id,
      name: row.name,
      brand: row.brand,
      model: row.model,
      category: row.category,
      notes: row.notes,
      starter: row.starter,
      sortOrder: row.sort_order,
      photo: byGear.get(row.id) ?? null,
    })),
    places: places.map((row) => ({
      id: row.id,
      name: row.name,
      kind: row.kind,
      region: row.region,
      notes: row.notes,
      visitedOn: asDate(row.visited_on),
    })),
  };
}

export async function getPost(id: string): Promise<Post | null> {
  const archive = await getArchive();
  return archive.posts.find((post) => post.id === id) ?? null;
}
