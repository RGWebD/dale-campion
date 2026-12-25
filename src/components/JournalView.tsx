"use client";

import { useMemo, useState } from "react";
import { sectionMeta } from "@/lib/types";
import { AddButton } from "./AddButton";
import { FolderGrid } from "./FolderGrid";
import { useArchive } from "./Providers";

const FILTERS: { id: string; label: string }[] = [
  { id: "all", label: "All" },
  { id: "parks", label: "Parks" },
  { id: "overseas", label: "Overseas" },
  { id: "nancy", label: "Nancy" },
  { id: "motorcycle", label: "Motorcycle" },
  { id: "family", label: "Family" },
  { id: "journal", label: "Journal" },
];

export function JournalView() {
  const { archive } = useArchive();
  const meta = sectionMeta("journal", archive);
  const [query, setQuery] = useState("");
  const [section, setSection] = useState("all");
  const filters = [
    ...FILTERS,
    ...archive.categories.map((category) => ({ id: category.id, label: category.label })),
  ];

  const posts = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return archive.posts.filter((post) => {
      if (section !== "all" && post.section !== section) return false;
      if (!needle) return true;
      const haystack = [post.title, post.body, post.location, post.routeName, post.tags.join(" ")]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [archive.posts, query, section]);

  return (
    <>
      <header className="section-head">
        <div>
          <p className="kicker">{meta.kicker}</p>
          <h1>{meta.label}</h1>
          <p>{meta.intro}</p>
        </div>
        <AddButton section="journal" />
      </header>
      <div className="field">
        <label htmlFor="journal-search">Search</label>
        <input
          id="journal-search"
          className="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Title, place, or phrase"
        />
      </div>
      <div className="filter-row">
        {filters.map((filter) => (
          <button
            key={filter.id}
            className="pill"
            type="button"
            aria-pressed={section === filter.id}
            onClick={() => setSection(filter.id)}
          >
            {filter.label}
          </button>
        ))}
      </div>
      <FolderGrid posts={posts} />
    </>
  );
}
