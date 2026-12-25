import { useState } from "react";
import { byFolderOrder, formatDate, sectionMeta, SECTIONS, type Post } from "@/lib/types";
import { Link } from "./Link";
import { PhotoGrid } from "./MediaStage";
import { FaceCrop } from "./PeopleView";
import { useArchive, useCanEdit } from "./Providers";

/** One picture at a time, chosen at random, to look back on. */
function Memory({ posts }: { posts: Post[] }) {
  const pictures = posts.flatMap((post) =>
    post.media
      .filter((item) => item.kind === "photo" && (item.width ?? 0) >= (item.height ?? 0))
      .map((item) => ({ item, post })),
  );
  const [pick, setPick] = useState(() => Math.random());
  if (!pictures.length) return null;
  const index = Math.floor(pick * pictures.length);
  const { item, post } = pictures[index];

  function another() {
    if (pictures.length < 2) return;
    const next = (index + 1 + Math.floor(Math.random() * (pictures.length - 1))) % pictures.length;
    setPick((next + 0.5) / pictures.length);
  }

  return (
    <figure className="memory">
      <Link href={`/journal/${post.id}`} aria-label={`Open ${post.title}`}>
        <img src={item.src} alt={item.caption ?? ""} />
      </Link>
      <figcaption>
        <div>
          <strong>{item.caption || post.title}</strong>
          <span>{[item.place ?? post.location, formatDate(post.occurredOn)].filter(Boolean).join(" · ")}</span>
        </div>
        <button className="quiet-button" type="button" onClick={another}>Another memory</button>
      </figcaption>
    </figure>
  );
}

function FolderRow({ post }: { post: Post }) {
  const [opening, ...rest] = post.body.split(/\n{2,}/).filter(Boolean);
  return (
    <article className={`home-folder${post.media.length ? "" : " is-text"}`}>
      <div>
        <h3>
          <Link href={`/journal/${post.id}`}>{post.title}</Link>
        </h3>
        <p className="folder-meta">{[post.location, formatDate(post.occurredOn)].filter(Boolean).join(" · ")}</p>
        {opening ? <p className="home-story">{opening}</p> : null}
        {rest.length && !post.media.length ? (
          <Link href={`/journal/${post.id}`} className="home-link">Read the rest</Link>
        ) : null}
      </div>
      {post.media.length ? (
        <div>
          <PhotoGrid items={post.media} limit={4} />
        </div>
      ) : null}
    </article>
  );
}

export function HomeView() {
  const { archive } = useArchive();
  const canEdit = useCanEdit();

  // Unused starter prompts stay in their sections until Dale fills them in.
  const filled = archive.posts.filter((post) => post.media.length > 0 || !post.starter).sort(byFolderOrder);
  const sections = [...SECTIONS, ...archive.categories.map((category) => category.id)]
    .map((id) => ({ id, ...sectionMeta(id, archive), posts: filled.filter((post) => post.section === id) }))
    .filter((section) => section.posts.length > 0);

  const media = new Map(filled.flatMap((post) => post.media).map((item) => [item.id, item]));
  const people = archive.people.flatMap((person) => {
    const face = archive.faces.find((entry) => entry.personId === person.id && media.has(entry.mediaId));
    return person.name && !person.hidden && face ? [{ person, face, src: media.get(face.mediaId)!.src }] : [];
  });
  const gear = archive.gear.filter((item) => !item.starter || item.photo);

  const jumps = [
    ...sections.map(({ id, label }) => ({ id, label })),
    ...(people.length ? [{ id: "people", label: "People" }] : []),
    ...(archive.places.length ? [{ id: "places", label: "Visited Places" }] : []),
    ...(gear.length ? [{ id: "gear", label: "Gear" }] : []),
  ];

  return (
    <>
      <header className="home-head">
        <h1>Dale Campion</h1>
        <p className="lede">Rides, parks, photographs, short films, and notes from the road with Nancy.</p>
        <nav className="home-jumps" aria-label="On this page">
          {jumps.map((jump) => (
            <button
              key={jump.id}
              className="pill pill-lg"
              type="button"
              onClick={() => document.getElementById(`home-${jump.id}`)?.scrollIntoView()}
            >
              {jump.label}
            </button>
          ))}
        </nav>
      </header>

      <Memory posts={filled} />

      {sections.map((section) => (
        <section key={section.id} id={`home-${section.id}`} className="home-section">
          <header>
            <h2>{section.label}</h2>
            <Link href={section.href} className="home-link">{canEdit ? "Add or edit" : "Open section"}</Link>
          </header>
          {section.posts.map((post) => (
            <FolderRow key={post.id} post={post} />
          ))}
        </section>
      ))}

      {people.length ? (
        <section id="home-people" className="home-section">
          <header>
            <h2>People</h2>
            <Link href="/people" className="home-link">See their photos</Link>
          </header>
          <div className="people-grid">
            {people.map(({ person, face, src }) => (
              <Link key={person.id} href="/people" className="person-card">
                <FaceCrop face={face} src={src} />
                <h3>{person.name}</h3>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {archive.places.length ? (
        <section id="home-places" className="home-section">
          <header>
            <h2>Visited Places</h2>
            <Link href="/places" className="home-link">{canEdit ? "Add or edit" : "Open section"}</Link>
          </header>
          <ul className="home-list">
            {archive.places.map((place) => (
              <li key={place.id}>
                <strong>{place.name}</strong>
                <span>{[place.region, formatDate(place.visitedOn)].filter(Boolean).join(" · ")}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {gear.length ? (
        <section id="home-gear" className="home-section">
          <header>
            <h2>Gear</h2>
            <Link href="/gear" className="home-link">{canEdit ? "Add or edit" : "Open section"}</Link>
          </header>
          <ul className="home-list">
            {gear.map((item) => (
              <li key={item.id}>
                <strong>{item.name}</strong>
                <span>{[item.brand, item.model].filter(Boolean).join(" ")}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
