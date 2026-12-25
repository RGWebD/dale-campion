"use client";

import { useEffect, useMemo, useState } from "react";
import type { MediaItem } from "@/lib/types";
import { PhotoCaption } from "./PhotoCaption";

function isPortrait(item: MediaItem) {
  return Boolean(item.width && item.height && item.height > item.width);
}

export function Gallery({
  items,
  onOpen,
}: {
  items: MediaItem[];
  onOpen: (item: MediaItem, index: number) => void;
}) {
  if (items.length === 0) return null;
  return (
    <div className="gallery">
      {items.map((item, index) => (
        <button
          key={item.id}
          className="gallery-item"
          type="button"
          onClick={() => onOpen(item, index)}
          aria-label={item.kind === "video" ? "Play short film" : "Open photograph"}
        >
          <img src={item.poster || item.src} alt="" loading="lazy" width={item.width ?? undefined} height={item.height ?? undefined} />
        </button>
      ))}
    </div>
  );
}

export function Cinema({ item, onClose }: { item: MediaItem; onClose: () => void }) {
  const portrait = isPortrait(item);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className={`cinema${portrait ? " portrait" : ""}`} role="dialog" aria-modal="true" aria-label="Short film">
      <div className="overlay-bar">
        <span>Short film</span>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
      <video src={item.src} poster={item.poster ?? undefined} controls autoPlay playsInline />
    </div>
  );
}

export function Lightbox({
  items,
  index,
  onClose,
  onIndex,
}: {
  items: MediaItem[];
  index: number;
  onClose: () => void;
  onIndex: (index: number) => void;
}) {
  const photos = useMemo(() => items.filter((item) => item.kind === "photo"), [items]);
  const current = photos[index] ?? photos[0];

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") onIndex((index + 1) % photos.length);
      if (event.key === "ArrowLeft") onIndex((index - 1 + photos.length) % photos.length);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, onClose, onIndex, photos.length]);

  if (!current) return null;

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="Photograph">
      <div className="overlay-bar">
        <span>
          {index + 1} / {photos.length}
        </span>
        <div className="overlay-actions">
          {photos.length > 1 ? (
            <>
              <button type="button" onClick={() => onIndex((index - 1 + photos.length) % photos.length)}>
                Previous
              </button>
              <button type="button" onClick={() => onIndex((index + 1) % photos.length)}>
                Next
              </button>
            </>
          ) : null}
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
      <img src={current.src} alt="" />
      <PhotoCaption item={current} />
    </div>
  );
}

export function MediaOpener({ items }: { items: MediaItem[] }) {
  const [cinema, setCinema] = useState<MediaItem | null>(null);
  const [photoIndex, setPhotoIndex] = useState<number | null>(null);
  const photos = items.filter((item) => item.kind === "photo");

  return (
    <>
      <Gallery
        items={items}
        onOpen={(item) => {
          if (item.kind === "video") setCinema(item);
          else setPhotoIndex(Math.max(0, photos.findIndex((photo) => photo.id === item.id)));
        }}
      />
      {cinema ? <Cinema item={cinema} onClose={() => setCinema(null)} /> : null}
      {photoIndex !== null ? (
        <Lightbox
          items={photos}
          index={photoIndex}
          onClose={() => setPhotoIndex(null)}
          onIndex={setPhotoIndex}
        />
      ) : null}
    </>
  );
}

export function FeatureFrame({ item, onOpen }: { item: MediaItem; onOpen: () => void }) {
  const portrait = isPortrait(item);
  return (
    <button
      className={`frame ${portrait ? "portrait" : "landscape"}`}
      type="button"
      onClick={onOpen}
      aria-label="Play short film"
    >
      <img src={item.poster || item.src} alt="" />
      <span className="play-mark">Play film</span>
    </button>
  );
}
