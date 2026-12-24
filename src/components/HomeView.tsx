"use client";

import { useState } from "react";
import { categoryLabel, SECTION_META, type MediaItem } from "@/lib/types";
import { AddButton } from "./AddButton";
import { Link } from "./Link";
import { Cinema, FeatureFrame } from "./MediaStage";
import { useArchive } from "./Providers";

export function HomeView() {
  const { archive } = useArchive();
  const [cinema, setCinema] = useState<MediaItem | null>(null);
  const ride = archive.posts.find((post) => post.id === "post-ride-country-road")?.media[0]
    ?? archive.posts.flatMap((post) => post.media).find((item) => item.src.includes("clip-1"));
  const steam = archive.posts.find((post) => post.id === "post-park-steam-vent")?.media[0]
    ?? archive.posts.flatMap((post) => post.media).find((item) => item.src.includes("clip-2"));
  const latest = archive.posts.slice(0, 5);

  const cards = [
    SECTION_META.parks,
    SECTION_META.overseas,
    SECTION_META.nancy,
    SECTION_META.motorcycle,
    SECTION_META.family,
    ...archive.categories.map((category) => ({
      href: `/c/${category.id}`,
      label: category.label,
      kicker: "Category",
      intro: "Photographs, short films, and notes saved to this category.",
    })),
    { href: "/gear", label: "Gear", kicker: "Kit", intro: "Cameras, the motorcycle, travel, and trail gear." },
    SECTION_META.journal,
    { href: "/places", label: "Visited Places", kicker: "Log", intro: "Parks, countries, and motorcycle routes." },
  ];

  return (
    <>
      <section className="hero">
        <p className="kicker">Personal archive</p>
        <h1>Dale Campion</h1>
        <p className="lede">
          Retired traveler, photographer, and motorcyclist. A quiet home for rides, parks, photographs,
          short films, and notes from the road with Nancy.
        </p>
        <div className="toolbar">
          <AddButton section="journal" label="+ Upload" />
        </div>
        <div className="reel">
          {ride ? <FeatureFrame item={ride} onOpen={() => setCinema(ride)} /> : null}
          {steam ? <FeatureFrame item={steam} onOpen={() => setCinema(steam)} /> : null}
        </div>
      </section>

      <section className="section-block">
        <div className="section-head">
          <div>
            <p className="kicker">Index</p>
            <h2>The archive</h2>
          </div>
        </div>
        <div className="index-grid">
          {cards.map((card) => (
            <Link key={card.href} href={card.href} className="index-card">
              <p className="kicker">{card.kicker}</p>
              <h3>{card.label}</h3>
              <p>{card.intro}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="section-block">
        <div className="section-head">
          <div>
            <p className="kicker">Journal</p>
            <h2>Latest dispatches</h2>
          </div>
          <Link href="/journal" className="text-link">
            All writing
          </Link>
        </div>
        <div className="dispatch-list">
          {latest.map((post) => (
            <Link key={post.id} href={`/journal/${post.id}`} className="dispatch">
              <p className="meta">
                {categoryLabel(post.section, archive.categories)}
                {post.location ? ` · ${post.location}` : ""}
                {post.occurredOn ? ` · ${post.occurredOn}` : ""}
              </p>
              <h3>{post.title}</h3>
            </Link>
          ))}
        </div>
      </section>
      {cinema ? <Cinema item={cinema} onClose={() => setCinema(null)} /> : null}
    </>
  );
}
