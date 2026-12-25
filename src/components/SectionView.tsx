import { useState, type FormEvent } from "react";
import { navigate } from "@/lib/router";
import { createPost, deleteCategory, deletePost, renameCategory, reorderPosts, setSectionText } from "@/lib/store";
import { byFolderOrder, isBuiltinSection, sectionMeta, type FamilyGroup, type Post } from "@/lib/types";
import { FolderGrid } from "./FolderGrid";
import { Link } from "./Link";
import { useArchive, useCanEdit } from "./Providers";

const FAMILY_FILTERS: { id: "all" | FamilyGroup; label: string }[] = [
  { id: "all", label: "All Family" },
  { id: "kids", label: "Dale & His Three Kids" },
  { id: "nancy-reese", label: "Dale, Nancy, Reese & Brother" },
];

export function SectionView({ section }: { section: string }) {
  const { archive, refresh } = useArchive();
  const canEdit = useCanEdit();
  const custom = !isBuiltinSection(section);
  const meta = sectionMeta(section, archive);
  const [family, setFamily] = useState<"all" | FamilyGroup>("all");
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState("");

  const all = archive.posts.filter((post) => post.section === section).sort(byFolderOrder);
  const posts = section === "family" && family !== "all" ? all.filter((post) => post.familyGroup === family) : all;

  async function onNew() {
    const created = await createPost({
      title: "New folder",
      section,
      familyGroup: section === "family" && family !== "all" ? family : null,
    });
    await refresh();
    navigate(`/journal/${created.id}?edit=1`);
  }

  async function onSaveSection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      if (custom && form.get("label") !== meta.label) await renameCategory(section, form.get("label"));
      await setSectionText(section, custom ? "" : form.get("label"), form.get("intro"));
      await refresh();
      setEditing(false);
      setStatus("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The section could not be saved.");
    }
  }

  async function onDeleteSection() {
    if (!window.confirm(`Delete ${meta.label}?${all.length ? " Its folders will move to the Journal." : ""}`)) return;
    await deleteCategory(section);
    await refresh();
    navigate("/");
  }

  async function onNudge(post: Post, by: -1 | 1) {
    const neighbor = posts[posts.indexOf(post) + by];
    const ids = all.map((entry) => entry.id).filter((id) => id !== post.id);
    ids.splice(ids.indexOf(neighbor.id) + (by === 1 ? 1 : 0), 0, post.id);
    await reorderPosts(ids);
    await refresh();
  }

  async function onDelete(post: Post) {
    const inside = post.media.length ? ` and the ${post.media.length} items inside it` : "";
    if (!window.confirm(`Delete “${post.title}”${inside}?`)) return;
    await deletePost(post.id);
    await refresh();
  }

  return (
    <>
      <header className="section-head">
        <div>
          <p className="kicker">{meta.kicker}</p>
          <h1>{meta.label}</h1>
          <p>{meta.intro}</p>
        </div>
      </header>
      {canEdit ? (
        <div className="toolbar">
          <button className="add-button" type="button" onClick={() => void onNew()}>+ New folder</button>
          <button className="quiet-button" type="button" aria-expanded={editing} onClick={() => setEditing(!editing)}>
            {editing ? "Cancel" : "Edit section"}
          </button>
        </div>
      ) : null}
      {canEdit && editing ? (
        <form className="folder-form" onSubmit={(event) => void onSaveSection(event)}>
          <div className="field">
            <label htmlFor="section-label">Section name</label>
            <input id="section-label" name="label" defaultValue={meta.label} maxLength={60} required />
          </div>
          <div className="field">
            <label htmlFor="section-intro">Description</label>
            <input id="section-intro" name="intro" defaultValue={meta.intro} maxLength={240} />
          </div>
          {status ? <p className="notice" role="status">{status}</p> : null}
          <div className="toolbar">
            <button className="add-button" type="submit">Save section</button>
            {custom ? (
              <button className="quiet-button" type="button" onClick={() => void onDeleteSection()}>Delete section</button>
            ) : null}
          </div>
        </form>
      ) : null}

      {section === "family" ? (
        <div className="filter-row" role="group" aria-label="Family archive">
          {FAMILY_FILTERS.map((filter) => (
            <button key={filter.id} className="pill" type="button" aria-pressed={family === filter.id} onClick={() => setFamily(filter.id)}>
              {filter.label}
            </button>
          ))}
        </div>
      ) : null}

      {posts.length ? (
        <FolderGrid
          posts={posts}
          tools={
            canEdit
              ? (post) => (
                  <div className="folder-tools">
                    <Link href={`/journal/${post.id}?edit=1`}>Edit</Link>
                    <button type="button" onClick={() => void onDelete(post)}>Delete</button>
                    <button type="button" aria-label={`Move ${post.title} earlier`} disabled={post === posts[0]} onClick={() => void onNudge(post, -1)}>←</button>
                    <button type="button" aria-label={`Move ${post.title} later`} disabled={post === posts[posts.length - 1]} onClick={() => void onNudge(post, 1)}>→</button>
                  </div>
                )
              : undefined
          }
        />
      ) : (
        <p className="notice">No folders here yet.</p>
      )}
    </>
  );
}
