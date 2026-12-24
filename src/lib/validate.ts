import { SECTIONS, type FamilyGroup, type GearCategory, type PlaceKind, type SectionId } from "./types";

export const PHOTO_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/heic",
  "image/heif",
  "image/bmp",
]);
export const VIDEO_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime", "video/x-m4v"]);
export const MAX_PHOTO_BYTES = 40 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 80 * 1024 * 1024;
export const MAX_POSTER_BYTES = 5 * 1024 * 1024;

export function asSection(value: unknown): SectionId | null {
  return typeof value === "string" && (SECTIONS as readonly string[]).includes(value)
    ? (value as SectionId)
    : null;
}

export function asFamilyGroup(value: unknown): FamilyGroup | null {
  return value === "kids" || value === "nancy-reese" ? value : null;
}

export function asGearCategory(value: unknown): GearCategory | null {
  return value === "camera" || value === "motorcycle" || value === "travel" || value === "hiking"
    ? value
    : null;
}

export function asPlaceKind(value: unknown): PlaceKind | null {
  return value === "park" || value === "country" || value === "route" ? value : null;
}

export function asText(value: unknown, max = 20000): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

export function asOptionalText(value: unknown, max = 240): string | null {
  const text = asText(value, max);
  return text === "" ? null : text;
}

export function asDate(value: unknown): string | null {
  if (typeof value !== "string" || value.trim() === "") return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

export function asTags(value: unknown): string[] {
  if (!Array.isArray(value)) {
    if (typeof value === "string") {
      return value
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean)
        .slice(0, 12);
    }
    return [];
  }
  return value
    .filter((tag): tag is string => typeof tag === "string")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 12);
}

export function extensionFor(mime: string, filename: string | null): string {
  if (filename && /\.[a-z0-9]+$/i.test(filename)) return filename;
  if (mime === "image/jpeg") return "photo.jpg";
  if (mime === "image/png") return "photo.png";
  if (mime === "image/webp") return "photo.webp";
  if (mime === "image/gif") return "photo.gif";
  if (mime === "image/heic") return "photo.heic";
  if (mime === "image/heif") return "photo.heif";
  if (mime === "video/webm") return "clip.webm";
  if (mime === "video/quicktime") return "clip.mov";
  return "clip.mp4";
}
