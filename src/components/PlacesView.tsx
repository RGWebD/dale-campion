"use client";

import { useMemo, useState, type FormEvent } from "react";
import { createPlace, deletePlace, updatePlace } from "@/lib/store";
import type { Place, PlaceKind } from "@/lib/types";
import { AddButton } from "./AddButton";
import { useArchive, useCanEdit } from "./Providers";

const FILTERS: { id: "all" | PlaceKind; label: string }[] = [
  { id: "all", label: "All" },
  { id: "park", label: "National Parks" },
  { id: "country", label: "Overseas Countries" },
  { id: "route", label: "Motorcycle Routes" },
];

export function PlacesView() {
  const { archive, refresh } = useArchive();
  const canEdit = useCanEdit();
  const [filter, setFilter] = useState<"all" | PlaceKind>("all");
  const [editing, setEditing] = useState<Place | null>(null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<PlaceKind>("park");
  const [region, setRegion] = useState("");
  const [notes, setNotes] = useState("");
  const [visitedOn, setVisitedOn] = useState("");

  const places = useMemo(
    () => archive.places.filter((place) => filter === "all" || place.kind === filter),
    [archive.places, filter],
  );

  function reset() {
    setEditing(null);
    setName("");
    setKind("park");
    setRegion("");
    setNotes("");
    setVisitedOn("");
  }

  function startEdit(place: Place) {
    setEditing(place);
    setName(place.name);
    setKind(place.kind);
    setRegion(place.region ?? "");
    setNotes(place.notes);
    setVisitedOn(place.visitedOn ?? "");
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const payload = { name, kind, region, notes, visitedOn };
    if (editing) await updatePlace(editing.id, payload);
    else await createPlace(payload);
    await refresh();
    reset();
  }

  async function onDelete(place: Place) {
    if (!window.confirm("Remove this place?")) return;
    await deletePlace(place.id);
    await refresh();
  }

  return (
    <>
      <header className="section-head">
        <div>
          <p className="kicker">Adventure log</p>
          <h1>Visited places</h1>
          <p>A simple list of national parks, overseas countries, and motorcycle routes.</p>
        </div>
        <AddButton section="journal" label="+ Upload" />
      </header>
      <div className="filter-row">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            className="pill"
            type="button"
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {places.length === 0 ? (
        <p className="empty-copy">No places logged yet. Add a park, a country, or a route when you are ready.</p>
      ) : (
        <div className="place-list">
          {places.map((place) => (
            <article key={place.id} className="place-row">
              <p className="meta">
                {place.kind}
                {place.visitedOn ? ` · ${place.visitedOn}` : ""}
              </p>
              <div>
                <h3>{place.name}</h3>
                <p className="notice">{[place.region, place.notes].filter(Boolean).join(" · ")}</p>
              </div>
              {canEdit ? (
                <div className="toolbar">
                  <button className="text-link" type="button" onClick={() => startEdit(place)}>
                    Edit
                  </button>
                  <button className="text-link" type="button" onClick={() => onDelete(place)}>
                    Delete
                  </button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
      {canEdit ? (
        <form className="place-form" onSubmit={onSubmit} style={{ marginTop: 40 }}>
          <p className="kicker">{editing ? "Edit place" : "Add a place"}</p>
          <div className="field">
            <label htmlFor="place-name">Name</label>
            <input id="place-name" value={name} onChange={(event) => setName(event.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="place-kind">Kind</label>
            <select id="place-kind" value={kind} onChange={(event) => setKind(event.target.value as PlaceKind)}>
              <option value="park">National Park</option>
              <option value="country">Overseas Country</option>
              <option value="route">Motorcycle Route</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="place-region">Region</label>
            <input id="place-region" value={region} onChange={(event) => setRegion(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="place-date">Date</label>
            <input id="place-date" type="date" value={visitedOn} onChange={(event) => setVisitedOn(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="place-notes">Notes</label>
            <textarea id="place-notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
          </div>
          <div className="toolbar">
            <button className="quiet-button" type="submit">
              {editing ? "Save place" : "Add place"}
            </button>
            {editing ? (
              <button className="quiet-button" type="button" onClick={reset}>
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      ) : null}
    </>
  );
}
