"use client";

import { useMemo, useState } from "react";
import { SECTION_META, type FamilyGroup, type MediaItem, type SectionId } from "@/lib/types";
import { AddButton } from "./AddButton";
import { Link } from "./Link";
import { Cinema, FeatureFrame, MediaOpener } from "./MediaStage";
import { useArchive, useCanEdit } from "./Providers";

const FAMILY_FILTERS: { id: "all" | FamilyGroup; label: string }[] = [
  { id: "all", label: "All Family" },
  { id: "kids", label: "Dale & His Three Kids" },
  { id: "nancy-reese", label: "Dale, Nancy, Reese & Brother" },
];

export function SectionView({ section }: { section: Exclude<SectionId, "journal"> }) {
  const { archive } = useArchive();
  const canEdit = useCanEdit();
  const meta = SECTION_META[section];
  const [family, setFamily] = useState<"all" | FamilyGroup>("all");
  const [cinema, setCinema] = useState<MediaItem | null>(null);

  const posts = useMemo(() => {
    return archive.posts.filter((post) => {
      if (post.section !== section) return false;
      if (section === "family" && family !== "all") return post.familyGroup === family;
      return true;
    });
  }, [archive.posts, family, section]);

  const featured = posts.flatMap((post) => post.media).find((item) => item.kind === "video");
  const gallery = posts.flatMap((post) => post.media).filter((item) => item.id !== featured?.id);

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
