export const SECTIONS = [
  "parks",
  "overseas",
  "nancy",
  "motorcycle",
  "family",
  "journal",
] as const;

export type SectionId = (typeof SECTIONS)[number];

export interface CustomCategory {
  id: string;
  label: string;
  createdAt: string;
}

export type FamilyGroup = "kids" | "nancy-reese";

export type GearCategory = "camera" | "motorcycle" | "travel" | "hiking";

export type PlaceKind = "park" | "country" | "route";

export type MediaKind = "photo" | "video";

export interface MediaItem {
  id: string;
  postId: string | null;
  gearId: string | null;
  kind: MediaKind;
  mime: string;
  filename: string | null;
  width: number | null;
  height: number | null;
  duration: number | null;
  sortOrder: number;
  src: string;
  poster: string | null;
  caption: string | null;
  place: string | null;
  lat: number | null;
  lng: number | null;
}

export interface Person {
  id: string;
  name: string;
  hidden: boolean;
}

export interface DetectedFace {
  /** Left, top, width and height as fractions of the photograph. */
  box: [number, number, number, number];
  descriptor: number[];
}

export interface Face extends DetectedFace {
  id: string;
  mediaId: string;
  personId: string;
}

export interface Post {
  id: string;
  title: string;
  body: string;
  section: string;
  familyGroup: FamilyGroup | null;
  location: string | null;
  occurredOn: string | null;
  routeName: string | null;
  mileage: string | null;
  tags: string[];
  starter: boolean;
  createdAt: string;
  updatedAt: string;
  /** Set once Dale arranges a section by hand. */
  position: number | null;
  coverId: string | null;
  media: MediaItem[];
}

export interface GearItem {
  id: string;
  name: string;
  brand: string | null;
  model: string | null;
  category: GearCategory;
  notes: string;
  starter: boolean;
  sortOrder: number;
  photo: MediaItem | null;
}

export interface Place {
  id: string;
  name: string;
  kind: PlaceKind;
  region: string | null;
  notes: string;
  visitedOn: string | null;
}

export interface Archive {
  posts: Post[];
  gear: GearItem[];
  places: Place[];
  categories: CustomCategory[];
  people: Person[];
  faces: Face[];
  scanned: string[];
  sectionText: SectionText;
}

/** Dale's own wording for a section, where he has changed it. */
export type SectionText = Record<string, { label: string; intro: string }>;

export function sectionMeta(section: string, archive: Pick<Archive, "categories" | "sectionText">) {
  const meta = categoryMeta(section, archive.categories);
  const own = archive.sectionText[section];
  return { ...meta, label: own?.label || meta.label, intro: own?.intro || meta.intro };
}

/** Hand-arranged order first, then newest. Folders added since the last arranging lead. */
export function byFolderOrder(a: Post, b: Post): number {
  return (
    (a.position ?? -1) - (b.position ?? -1) ||
    (b.occurredOn ?? b.createdAt).localeCompare(a.occurredOn ?? a.createdAt)
  );
}

export function formatDate(value: string | null): string {
  if (!value) return "";
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

export function isBuiltinSection(value: string): value is SectionId {
  return (SECTIONS as readonly string[]).includes(value);
}

export function categoryHref(section: string): string {
  if (isBuiltinSection(section)) return SECTION_META[section].href;
  return `/c/${section}`;
}

export function categoryLabel(section: string, categories: CustomCategory[]): string {
  if (isBuiltinSection(section)) return SECTION_META[section].label;
  return categories.find((category) => category.id === section)?.label ?? "Journal";
}

export function categoryMeta(
  section: string,
  categories: CustomCategory[],
): { href: string; label: string; kicker: string; intro: string } {
  if (isBuiltinSection(section)) return SECTION_META[section];
  const custom = categories.find((category) => category.id === section);
  return {
    href: categoryHref(section),
    label: custom?.label ?? "Category",
    kicker: "Category",
    intro: "Photographs, short films, and notes saved to this category.",
  };
}

export const SECTION_META: Record<
  Exclude<SectionId, "journal"> | "journal",
  { href: string; label: string; kicker: string; intro: string }
> = {
  parks: {
    href: "/parks",
    label: "National Park Trips",
    kicker: "United States",
    intro: "Photo essays, short films, and notes from the parks.",
  },
  overseas: {
    href: "/overseas",
    label: "European & Overseas Trips",
    kicker: "Abroad",
    intro: "An international archive of cities, coasts, and long journeys.",
  },
  nancy: {
    href: "/nancy",
    label: "Travel with Nancy",
    kicker: "Together",
    intro: "Road trips and travels with Nancy.",
  },
  motorcycle: {
    href: "/motorcycle",
    label: "Motorcycle Adventures",
    kicker: "On two wheels",
    intro: "Routes, road notes, photographs, and ride films.",
  },
  family: {
    href: "/family",
    label: "Family",
    kicker: "Home",
    intro: "Photographs and stories from both sides of the family.",
  },
  journal: {
    href: "/journal",
    label: "Journal",
    kicker: "Writing",
    intro: "Every dispatch, in one quiet chronological stream.",
  },
};
