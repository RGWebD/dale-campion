import { useState } from "react";
import { createPost, deleteMedia, moveMedia, nudgeMedia, setMediaPlace } from "@/lib/store";
import { Link } from "./Link";
import { useArchive, useCanEdit } from "./Providers";

export function OrganizeView() {
  const { archive, refresh } = useArchive();
  const canEdit = useCanEdit();
  const [picked, setPicked] = useState<string[]>([]);
  const [target, setTarget] = useState("");
  const [title, setTitle] = useState("");
  const [place, setPlace] = useState("");
  const [status, setStatus] = useState("");

  if (!canEdit) {
    return (
      <div className="compose">
        <p className="kicker">Reader Mode</p>
        <h1>Organizing is closed</h1>
        <p className="lede">Switch to Dale’s Mode to arrange the photographs.</p>
      </div>
    );
  }

  const count = `${picked.length} ${picked.length === 1 ? "item" : "items"}`;

  async function run(action: () => Promise<void>, done: string) {
    try {
      await action();
      await refresh();
      setPicked([]);
      setStatus(done);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "That could not be saved.");
    }
  }

  function onMove() {
    void run(async () => {
      if (target !== "new") return moveMedia(picked, target);
      const from = archive.posts.find((post) => post.media.some((item) => picked.includes(item.id)));
      const created = await createPost({ title, section: from?.section ?? "journal", familyGroup: from?.familyGroup });
      await moveMedia(picked, created.id);
      setTitle("");
    }, `Moved ${count}.`);
  }

  return (
    <>
      <header className="section-head">
        <div>
          <p className="kicker">Dale’s Mode</p>
          <h1>Organize photos</h1>
          <p>Select photographs, then move them together. Use the arrows to change their order.</p>
        </div>
      </header>
      <div className="organize-bar">
        <span className="meta" role="status">{picked.length ? `${count} selected` : status || "Nothing selected"}</span>
        <select aria-label="Move to entry" value={target} onChange={(event) => setTarget(event.target.value)}>
          <option value="">Move to…</option>
          <option value="new">A new entry</option>
          {archive.posts.map((post) => (
            <option key={post.id} value={post.id}>{post.title}</option>
          ))}
        </select>
        {target === "new" ? (
          <input aria-label="New entry title" placeholder="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
        ) : null}
        <button className="quiet-button" type="button" disabled={!picked.length || !target || (target === "new" && !title.trim())} onClick={onMove}>
          Move
        </button>
        <input aria-label="Place" placeholder="Place name" value={place} onChange={(event) => setPlace(event.target.value)} />
        <button
          className="quiet-button"
          type="button"
          disabled={!picked.length || !place.trim()}
          onClick={() => void run(() => setMediaPlace(picked, place), `Place saved for ${count}.`)}
        >
          Set place
        </button>
        <button
          className="quiet-button"
          type="button"
          disabled={!picked.length}
          onClick={() => {
            if (!window.confirm(`Remove ${count} from the archive?`)) return;
            void run(async () => {
              for (const id of picked) await deleteMedia(id);
            }, `Removed ${count}.`);
          }}
        >
          Remove
        </button>
      </div>
      {archive.posts.filter((post) => post.media.length > 0).map((post) => (
        <section key={post.id} className="organize-group">
          <h2>{post.title}</h2>
          <Link href={`/compose?id=${post.id}`} className="text-link">Edit title, category and story</Link>
          <div className="organize-grid">
            {post.media.map((item, index) => (
              <div key={item.id} className="organize-item">
                <label>
                  <input
                    type="checkbox"
                    checked={picked.includes(item.id)}
                    onChange={(event) =>
                      setPicked((current) => (event.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id)))
                    }
                  />
                  <img src={item.poster || item.src} alt={`${post.title}, ${index + 1}`} loading="lazy" />
                </label>
                <div className="person-actions">
                  <button type="button" aria-label="Move earlier" disabled={index === 0} onClick={() => void nudgeMedia(item.id, -1).then(refresh)}>←</button>
                  <button type="button" aria-label="Move later" disabled={index === post.media.length - 1} onClick={() => void nudgeMedia(item.id, 1).then(refresh)}>→</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
