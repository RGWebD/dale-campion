"use client";

import { navigate } from "@/lib/router";
import { deletePost } from "@/lib/store";
import { SECTION_META } from "@/lib/types";
import { Link } from "./Link";
import { MediaOpener } from "./MediaStage";
import { useArchive, useCanEdit } from "./Providers";

export function EssayView({ id }: { id: string }) {
  const { archive, refresh } = useArchive();
  const canEdit = useCanEdit();
  const post = archive.posts.find((item) => item.id === id);

  if (!post) {
    return (
      <div className="essay">
        <p className="kicker">Journal</p>
        <h1>Entry not found</h1>
        <Link href="/journal" className="text-link">
          Back to the journal
        </Link>
      </div>
    );
  }

  const paragraphs = post.body.split(/\n{2,}/).filter(Boolean);

  async function onDelete() {
    if (!post || !window.confirm("Delete this entry?")) return;
    await deletePost(post.id);
    await refresh();
    navigate(SECTION_META[post.section].href);
  }

  return (
    <article className="essay">
      <p className="kicker">{SECTION_META[post.section].label}</p>
      <h1>{post.title}</h1>
      {[post.occurredOn, post.location, post.routeName, post.mileage].filter(Boolean).length > 0 ? (
        <p className="date-line">
          {[post.occurredOn, post.location, post.routeName, post.mileage].filter(Boolean).join(" · ")}
        </p>
      ) : null}
      {canEdit ? (
        <div className="essay-actions">
          <Link href={`/compose?id=${post.id}`} className="quiet-button">
            Edit
          </Link>
          <button className="quiet-button" type="button" onClick={onDelete}>
            Delete
          </button>
        </div>
      ) : null}
      <div className="essay-body">
        {paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      {post.media.map((item) => (
        <figure
          key={item.id}
          className={`essay-media${item.height && item.width && item.height > item.width ? " portrait" : ""}`}
        >
          {item.kind === "video" ? (
            <video src={item.src} poster={item.poster ?? undefined} controls playsInline />
          ) : (
            <img src={item.src} alt="" />
          )}
        </figure>
      ))}
      {post.media.length > 1 ? <MediaOpener items={post.media} /> : null}
      <p style={{ marginTop: 36 }}>
        <Link href={SECTION_META[post.section].href} className="text-link">
          Back to {SECTION_META[post.section].label}
        </Link>
      </p>
    </article>
  );
}
