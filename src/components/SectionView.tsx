import { useMemo, useState } from "react";
import { navigate } from "@/lib/router";
import { deleteCategory, renameCategory } from "@/lib/store";
import { categoryMeta, isBuiltinSection, type FamilyGroup, type MediaItem } from "@/lib/types";
import { AddButton } from "./AddButton";
import { Link } from "./Link";
import { Cinema, FeatureFrame, MediaOpener } from "./MediaStage";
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
  const known = !custom || archive.categories.some((category) => category.id === section);
  const meta = categoryMeta(section, archive.categories);
  const [family, setFamily] = useState<"all" | FamilyGroup>("all");
  const [cinema, setCinema] = useState<MediaItem | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [nextLabel, setNextLabel] = useState(meta.label);
  const [status, setStatus] = useState("");

  const posts = useMemo(() => {
    return archive.posts.filter((post) => {
      if (post.section !== section) return false;
      if (section === "family" && family !== "all") return post.familyGroup === family;
      return true;
    });
  }, [archive.posts, family, section]);

  const featured = posts.flatMap((post) => post.media).find((item) => item.kind === "video");
  const gallery = posts.flatMap((post) => post.media).filter((item) => item.id !== featured?.id);

  if (!known) {
    return (
      <div className="essay">
        <p className="kicker">Archive</p>
        <h1>Category not found</h1>
        <p className="lede">That category is not in this archive.</p>
        <Link href="/" className="text-link">
          Return home
        </Link>
      </div>
    );
  }

  async function onRename() {
    setStatus("");
    try {
      await renameCategory(section, nextLabel);
      await refresh();
      setRenaming(false);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The category could not be renamed.");
    }
  }

  async function onDelete() {
    const message = posts.length
      ? `Delete ${meta.label}? Its entries will move to the Journal.`
      : `Delete ${meta.label}?`;
    if (!window.confirm(message)) return;
    await deleteCategory(section);
    await refresh();
    navigate("/");
  }

  return (
    <>
      <header className="section-head">
        <div>
          <p className="kicker">{meta.kicker}</p>
          <h1>{meta.label}</h1>
          <p>{meta.intro}</p>
        </div>
        <AddButton section={section} familyGroup={section === "family" && family !== "all" ? family : ""} />
      </header>

      {canEdit && custom ? (
        <div className="category-manage">
          {renaming ? (
            <form
              className="category-create"
              onSubmit={(event) => {
                event.preventDefault();
                void onRename();
              }}
            >
              <label className="sr-only" htmlFor="rename-category">
                Rename category
              </label>
              <input
                id="rename-category"
                value={nextLabel}
                onChange={(event) => setNextLabel(event.target.value)}
                autoFocus
              />
              <button className="quiet-button" type="submit">
                Save name
              </button>
              <button className="quiet-button" type="button" onClick={() => setRenaming(false)}>
                Cancel
              </button>
            </form>
          ) : (
            <div className="toolbar">
              <button
                className="quiet-button"
                type="button"
                onClick={() => {
                  setNextLabel(meta.label);
                  setRenaming(true);
                }}
              >
                Rename
              </button>
              <button className="quiet-button" type="button" onClick={() => void onDelete()}>
                Delete category
              </button>
            </div>
          )}
          {status ? <p className="notice">{status}</p> : null}
        </div>
      ) : null}

      {section === "family" ? (
        <div className="filter-row" role="tablist" aria-label="Family archive">
          {FAMILY_FILTERS.map((filter) => (
            <button
              key={filter.id}
              className="pill"
              type="button"
              aria-pressed={family === filter.id}
              onClick={() => setFamily(filter.id)}
            >
              {filter.label}
            </button>
          ))}
        </div>
      ) : null}

      {featured ? (
        <div className="feature-stage">
          <FeatureFrame item={featured} onOpen={() => setCinema(featured)} />
        </div>
      ) : null}

      {gallery.length > 0 ? <MediaOpener items={gallery} /> : null}

      <div className="dispatch-list" style={{ marginTop: 36 }}>
        {posts.map((post) => (
          <article key={post.id} className="dispatch">
            <p className="meta">
              {post.location || post.routeName || meta.kicker}
              {post.mileage ? ` · ${post.mileage}` : ""}
              {post.occurredOn ? ` · ${post.occurredOn}` : ""}
            </p>
            <h3>
              <Link href={`/journal/${post.id}`}>{post.title}</Link>
            </h3>
            {canEdit ? (
              <div className="toolbar">
                <Link href={`/compose?id=${post.id}`} className="text-link">
                  Edit
                </Link>
              </div>
            ) : null}
          </article>
        ))}
      </div>
      {cinema ? <Cinema item={cinema} onClose={() => setCinema(null)} /> : null}
    </>
  );
}
