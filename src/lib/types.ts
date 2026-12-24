export const SECTIONS = [
  "parks",
  "overseas",
  "nancy",
  "motorcycle",
  "family",
  "journal",
] as const;

export type SectionId = (typeof SECTIONS)[number];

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
}

export interface Post {
  id: string;
  title: string;
  body: string;
  section: SectionId;
  familyGroup: FamilyGroup | null;
  location: string | null;
  occurredOn: string | null;
  routeName: string | null;
  mileage: string | null;
  tags: string[];
  starter: boolean;
  createdAt: string;
  updatedAt: string;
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
