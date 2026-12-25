import { useEffect, useRef, useState, type FormEvent } from "react";
import { deleteMedia, labelMedia, moveMedia, reorderMedia, setCover } from "@/lib/store";
import type { MediaItem } from "@/lib/types";
import { PhotoCaption } from "./PhotoCaption";
import { useArchive, useCanEdit } from "./Providers";

function isPortrait(item: MediaItem) {
  return Boolean(item.width && item.height && item.height > item.width);
}

/** Even square tiles. Opening one shows the whole picture with its label. */
export function PhotoGrid({
  items,
  arrange = false,
  selected,
  onSelect,
}: {
  items: MediaItem[];
  /** The items are one folder, in order, so they can be rearranged. */
  arrange?: boolean;
  selected?: string[];
  onSelect?: (id: string) => void;
}) {
  const { refresh } = useArchive();
  const canEdit = useCanEdit();
  const [openId, setOpenId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const canDrag = arrange && canEdit && !onSelect;

  async function dropOn(targetId: string) {
    if (!dragId || dragId === targetId) return;
    const ids = items.map((item) => item.id);
    const to = ids.indexOf(targetId);
    ids.splice(ids.indexOf(dragId), 1);
    ids.splice(to, 0, dragId);
    setDragId(null);
    await reorderMedia(ids);
    await refresh();
  }

  return (
    <>
      <div className="photo-grid">
        {items.map((item, index) => {
          const name = item.caption || `${item.kind === "video" ? "Film" : "Photo"} ${index + 1}`;
          return (
            <figure key={item.id} className={dragId === item.id ? "is-dragging" : undefined}>
              <button
                type="button"
                className="photo-tile"
                aria-label={onSelect ? `Select ${name}` : `Open ${name}`}
                aria-pressed={onSelect ? selected?.includes(item.id) : undefined}
                draggable={canDrag}
                onDragStart={(event) => {
                  event.dataTransfer.setData("text/plain", item.id);
                  setDragId(item.id);
                }}
                onDragEnd={() => setDragId(null)}
                onDragOver={(event) => {
                  if (dragId) event.preventDefault();
                }}
                onDrop={(event) => {
                  if (!dragId) return;
                  event.preventDefault();
                  void dropOn(item.id);
                }}
                onClick={() => (onSelect ? onSelect(item.id) : setOpenId(item.id))}
              >
                <img src={item.poster || item.src} alt="" loading="lazy" draggable={false} />
                {item.kind === "video" ? <span className="play-mark">Play film</span> : null}
              </button>
              {item.caption ? <figcaption>{item.caption}</figcaption> : null}
            </figure>
          );
        })}
      </div>
      {openId ? <Viewer items={items} id={openId} arrange={arrange} onId={setOpenId} /> : null}
    </>
  );
}

function Viewer({
  items,
  id,
  arrange,
  onId,
}: {
  items: MediaItem[];
  id: string;
  arrange: boolean;
  onId: (id: string | null) => void;
}) {
  const { archive, refresh } = useArchive();
  const canEdit = useCanEdit();
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);
  const index = items.findIndex((item) => item.id === id);
  const item = items[index];
  const folder = archive.posts.find((post) => post.id === item?.postId);

  function step(by: number) {
    setStatus("");
    onId(items[(index + by + items.length) % items.length].id);
  }

  useEffect(() => {
    closeRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onId(null);
      if (event.target instanceof HTMLElement && event.target.closest("input, select, video")) return;
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!item) return null;

  async function run(action: () => Promise<void>, done: string) {
    try {
      await action();
      await refresh();
      setStatus(done);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "That could not be saved.");
    }
  }

  function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run(() => labelMedia(item.id, form.get("caption"), form.get("place")), "Saved");
  }

  /** Runs a change that takes the picture out of this list, then shows its neighbor. */
  function leave(action: () => Promise<void>) {
    const next = items[index + 1] ?? items[index - 1];
    void run(async () => {
      await action();
      onId(next?.id ?? null);
    }, "");
  }

  function nudge(by: number) {
    const ids = items.map((entry) => entry.id);
    ids.splice(index, 1);
    ids.splice(index + by, 0, item.id);
    void run(() => reorderMedia(ids), "Order saved");
  }

  return (
    <div className={`viewer${editing ? " is-editing" : ""}`} role="dialog" aria-modal="true" aria-label={item.caption || "Photograph"}>
      <div className="viewer-bar">
        <span>
          {index + 1} / {items.length}
        </span>
        <div>
          {canEdit ? (
            <button type="button" aria-expanded={editing} onClick={() => setEditing(!editing)}>
              {editing ? "Done" : "Edit"}
            </button>
          ) : null}
          {items.length > 1 ? (
            <>
              <button type="button" onClick={() => step(-1)}>Previous</button>
              <button type="button" onClick={() => step(1)}>Next</button>
            </>
          ) : null}
          <button ref={closeRef} type="button" onClick={() => onId(null)}>Close</button>
        </div>
      </div>
      <div className="viewer-stage">
        {item.kind === "video" ? (
          <video key={item.id} src={item.src} poster={item.poster ?? undefined} controls playsInline />
        ) : (
          <img key={item.id} src={item.src} alt={item.caption ?? ""} />
        )}
      </div>
      <PhotoCaption item={item} />
      {canEdit && editing ? (
        <div className="viewer-edit">
          <form key={item.id} onSubmit={onSave}>
            <label>
              Label
              <input name="caption" defaultValue={item.caption ?? ""} placeholder="What is this picture?" maxLength={240} />
            </label>
            <label>
              Place
              <input name="place" defaultValue={item.place ?? ""} placeholder="Where was it taken?" maxLength={240} />
            </label>
            <button className="viewer-save" type="submit">Save</button>
          </form>
          <div className="viewer-actions">
            <label>
              Folder
              <select
                value={item.postId ?? ""}
                onChange={(event) => {
                  const target = event.target.value;
                  if (arrange) leave(() => moveMedia([item.id], target));
                  else void run(() => moveMedia([item.id], target), "Moved");
                }}
              >
                {archive.posts.map((post) => (
                  <option key={post.id} value={post.id}>{post.title}</option>
                ))}
              </select>
            </label>
            {arrange ? (
              <>
                <button type="button" disabled={index === 0} onClick={() => nudge(-1)}>Move earlier</button>
                <button type="button" disabled={index === items.length - 1} onClick={() => nudge(1)}>Move later</button>
              </>
            ) : null}
            {folder ? (
              <button type="button" onClick={() => void run(() => setCover(folder.id, item.id), "Now the folder cover")}>
                Make cover
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Remove this from the archive?")) leave(() => deleteMedia(item.id));
              }}
            >
              Remove
            </button>
            <span role="status">{status}</span>
          </div>
        </div>
      ) : null}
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
