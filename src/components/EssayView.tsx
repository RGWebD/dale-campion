import { useState, type FormEvent } from "react";
import { navigate, useHashRoute } from "@/lib/router";
import { deleteMedia, deletePost, moveMedia, updatePost } from "@/lib/store";
import { categoryHref, formatDate, sectionMeta, SECTIONS, type FamilyGroup, type Post } from "@/lib/types";
import { Link } from "./Link";
import { PhotoGrid } from "./MediaStage";
import { useArchive, useCanEdit } from "./Providers";
import { useUpload } from "./UploadProvider";

function FolderForm({ post, onDone }: { post: Post; onDone: () => void }) {
  const { archive, refresh } = useArchive();
  const [section, setSection] = useState(post.section);
  const [status, setStatus] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await updatePost(post.id, { routeName: post.routeName, mileage: post.mileage, familyGroup: post.familyGroup, ...form });
      await refresh();
      onDone();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The folder could not be saved.");
    }
  }

  return (
    <form className="folder-form" onSubmit={(event) => void onSubmit(event)}>
      <div className="field">
        <label htmlFor="folder-title">Folder name</label>
        <input id="folder-title" name="title" defaultValue={post.title} maxLength={180} required autoFocus onFocus={(event) => event.target.select()} />
      </div>
      <div className="field-pair">
        <div className="field">
          <label htmlFor="folder-section">Section</label>
          <select id="folder-section" name="section" value={section} onChange={(event) => setSection(event.target.value)}>
            {[...SECTIONS, ...archive.categories.map((category) => category.id)].map((id) => (
              <option key={id} value={id}>{sectionMeta(id, archive).label}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="folder-date">Date</label>
          <input id="folder-date" name="occurredOn" type="date" defaultValue={post.occurredOn ?? ""} />
        </div>
      </div>
      {section === "family" ? (
        <div className="field">
          <label htmlFor="folder-family">Family group</label>
          <select id="folder-family" name="familyGroup" defaultValue={post.familyGroup ?? ("" as FamilyGroup | "")}>
            <option value="">All Family</option>
            <option value="kids">Dale & His Three Kids</option>
            <option value="nancy-reese">Dale, Nancy, Reese & Brother</option>
          </select>
        </div>
      ) : null}
      {section === "motorcycle" ? (
        <div className="field-pair">
          <div className="field">
            <label htmlFor="folder-route">Route</label>
            <input id="folder-route" name="routeName" defaultValue={post.routeName ?? ""} />
          </div>
          <div className="field">
            <label htmlFor="folder-mileage">Mileage</label>
            <input id="folder-mileage" name="mileage" defaultValue={post.mileage ?? ""} />
          </div>
        </div>
      ) : null}
      <div className="field-pair">
        <div className="field">
          <label htmlFor="folder-place">Place</label>
          <input id="folder-place" name="location" defaultValue={post.location ?? ""} />
        </div>
        <div className="field">
          <label htmlFor="folder-tags">Tags</label>
          <input id="folder-tags" name="tags" defaultValue={post.tags.join(", ")} placeholder="park, coast, ridge" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="folder-story">Story</label>
        <textarea id="folder-story" name="body" defaultValue={post.body} />
      </div>
      {status ? <p className="notice" role="status">{status}</p> : null}
      <div className="toolbar">
        <button className="add-button" type="submit">Save folder</button>
        <button className="quiet-button" type="button" onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}

export function EssayView({ id }: { id: string }) {
  const { archive, refresh } = useArchive();
  const canEdit = useCanEdit();
  const { query } = useHashRoute();
  const { openUpload } = useUpload();
  const [picked, setPicked] = useState<string[] | null>(null);
  const post = archive.posts.find((item) => item.id === id);

  if (!post) {
    return (
      <div className="essay">
        <p className="kicker">Archive</p>
        <h1>Folder not found</h1>
        <Link href="/" className="text-link">Return home</Link>
      </div>
    );
  }

  const meta = sectionMeta(post.section, archive);
  const editing = canEdit && query.get("edit") === "1";
  const details = [formatDate(post.occurredOn), post.location, post.routeName, post.mileage].filter(Boolean);
  const { id: postId, media, title, section } = post;

  async function onDelete() {
    const inside = media.length ? ` and the ${media.length} items inside it` : "";
    if (!window.confirm(`Delete “${title}”${inside}?`)) return;
    await deletePost(postId);
    await refresh();
    navigate(categoryHref(section));
  }

  async function finish(action: () => Promise<void>) {
    await action();
    await refresh();
    setPicked(null);
  }

  return (
    <article>
      <Link href={categoryHref(section)} className="text-link">← {meta.label}</Link>
      {editing ? (
        <FolderForm key={postId} post={post} onDone={() => navigate(`/journal/${postId}`)} />
      ) : (
        <>
          <header className="folder-head">
            <h1>{title}</h1>
            {details.length ? <p className="folder-meta">{details.join(" · ")}</p> : null}
          </header>
          <div className="essay-body">
            {post.body.split(/\n{2,}/).filter(Boolean).map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        </>
      )}
      {canEdit && !editing && !picked ? (
        <div className="toolbar">
          <button className="add-button" type="button" onClick={() => openUpload({ section, postId })}>+ Add photos</button>
          <Link href={`/journal/${postId}?edit=1`} className="quiet-button">Edit folder</Link>
          {media.length ? (
            <button className="quiet-button" type="button" onClick={() => setPicked([])}>Select photos</button>
          ) : null}
          <button className="quiet-button" type="button" onClick={() => void onDelete()}>Delete folder</button>
        </div>
      ) : null}
      {canEdit && picked ? (
        <div className="organize-bar">
          <span className="meta" role="status">{picked.length} selected</span>
          <button className="quiet-button" type="button" onClick={() => setPicked(media.map((item) => item.id))}>Select all</button>
          <select
            aria-label="Move selected to folder"
            value=""
            disabled={!picked.length}
            onChange={(event) => {
              const target = event.target.value;
              void finish(() => moveMedia(picked, target));
            }}
          >
            <option value="">Move to folder…</option>
            {archive.posts.filter((entry) => entry.id !== postId).map((entry) => (
              <option key={entry.id} value={entry.id}>{entry.title}</option>
            ))}
          </select>
          <button
            className="quiet-button"
            type="button"
            disabled={!picked.length}
            onClick={() => {
              if (!window.confirm(`Remove ${picked.length} from the archive?`)) return;
              void finish(async () => {
                for (const item of picked) await deleteMedia(item);
              });
            }}
          >
            Remove
          </button>
          <button className="quiet-button" type="button" onClick={() => setPicked(null)}>Done</button>
        </div>
      ) : null}
      {canEdit && !picked && media.length > 1 ? (
        <p className="grid-hint">Open a photo to label it. On a computer, drag photos to change their order.</p>
      ) : null}
      <PhotoGrid
        items={media}
        arrange
        selected={picked ?? undefined}
        onSelect={
          picked
            ? (item) =>
                setPicked((current) =>
                  current?.includes(item) ? current.filter((entry) => entry !== item) : [...(current ?? []), item],
                )
            : undefined
        }
      />
    </article>
  );
}
