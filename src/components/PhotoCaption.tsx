import type { MediaItem } from "@/lib/types";
import { useArchive } from "./Providers";

export function PhotoCaption({ item }: { item: MediaItem }) {
  const { archive } = useArchive();
  const ids = new Set(archive.faces.filter((face) => face.mediaId === item.id).map((face) => face.personId));
  const names = archive.people.filter((person) => ids.has(person.id) && person.name && !person.hidden).map((person) => person.name);
  const located = item.lat !== null && item.lng !== null;
  if (!item.caption && !names.length && !item.place && !located) return null;
  return (
    <p className="photo-caption">
      {item.caption ? <strong>{item.caption}</strong> : null}
      {[names.join(", "), item.place].filter(Boolean).join(" · ")}
      {located ? (
        <a href={`https://www.google.com/maps?q=${item.lat},${item.lng}`} target="_blank" rel="noreferrer">
          View on map
        </a>
      ) : null}
    </p>
  );
}
