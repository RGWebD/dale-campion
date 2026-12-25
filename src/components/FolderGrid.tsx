import type { ReactNode } from "react";
import { formatDate, type Post } from "@/lib/types";
import { Link } from "./Link";

export function folderCover(post: Post) {
  return post.media.find((item) => item.id === post.coverId) ?? post.media[0] ?? null;
}

export function FolderGrid({ posts, tools }: { posts: Post[]; tools?: (post: Post) => ReactNode }) {
  return (
    <div className="folder-grid">
      {posts.map((post) => {
        const cover = folderCover(post);
        return (
          <article key={post.id} className="folder">
            <Link href={`/journal/${post.id}`} className="folder-link">
              <span className="folder-cover">
                {cover ? <img src={cover.poster || cover.src} alt="" loading="lazy" /> : <span>No photos yet</span>}
              </span>
              <h3>{post.title}</h3>
            </Link>
            <p className="folder-meta">
              {[post.location, formatDate(post.occurredOn)].filter(Boolean).join(" · ")}
            </p>
            <p className="folder-meta">
              {post.media.length} {post.media.length === 1 ? "item" : "items"}
            </p>
            {tools?.(post)}
          </article>
        );
      })}
    </div>
  );
}
