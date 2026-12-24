"use client";

import { useMemo, useState, type FormEvent } from "react";
import { readImageSize } from "@/lib/poster";
import { createGear, deleteGear, setGearPhoto, updateGear } from "@/lib/store";
import type { GearCategory, GearItem } from "@/lib/types";
import { AddButton } from "./AddButton";
import { useArchive, useCanEdit } from "./Providers";

const FILTERS: { id: "all" | GearCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "camera", label: "Camera" },
  { id: "motorcycle", label: "Motorcycle" },
  { id: "travel", label: "Travel" },
  { id: "hiking", label: "Hiking" },
];

const emptyForm = {
  name: "",
  brand: "",
  model: "",
  category: "camera" as GearCategory,
  notes: "",
};

export function GearView() {
  const { archive, refresh } = useArchive();
  const canEdit = useCanEdit();
  const [filter, setFilter] = useState<"all" | GearCategory>("all");
  const [editing, setEditing] = useState<GearItem | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");

  const items = useMemo(
    () => archive.gear.filter((item) => filter === "all" || item.category === filter),
    [archive.gear, filter],
  );

  function startCreate() {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
    setStatus("");
  }

  function startEdit(item: GearItem) {
    setEditing(item);
    setForm({
      name: item.name,
      brand: item.brand ?? "",
      model: item.model ?? "",
      category: item.category,
      notes: item.notes,
    });
    setOpen(true);
    setStatus("");
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    try {
      if (editing) await updateGear(editing.id, form);
      else await createGear(form);
    } catch {
      setStatus("The gear card could not be saved.");
      return;
    }
    await refresh();
    setOpen(false);
  }

  async function onDelete(item: GearItem) {
    if (!window.confirm("Remove this gear card?")) return;
    await deleteGear(item.id);
    await refresh();
  }

  async function onPhoto(item: GearItem, file: File) {
    const size = await readImageSize(file).catch(() => ({ width: 0, height: 0 }));
    await setGearPhoto(item.id, file, size);
    await refresh();
  }

  return (
    <>
      <header className="section-head">
        <div>
          <p className="kicker">Kit</p>
          <h1>Gear</h1>
          <p>The cameras, motorcycle kit, travel pieces, and trail gear that come along.</p>
        </div>
        <div className="toolbar">
          <AddButton section="journal" label="+ Upload" />
          {canEdit ? (
            <button className="add-button" type="button" onClick={startCreate}>
              + Add Gear
            </button>
          ) : null}
        </div>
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
      <div className="gear-list">
        {items.map((item) => (
          <article key={item.id} className="gear-row">
            <div className={`gear-photo${item.photo ? "" : " empty"}`}>
              {item.photo ? <img src={item.photo.src} alt="" /> : <span>No photo</span>}
            </div>
            <div>
              <p className="meta">
                {item.category}
                {item.brand || item.model ? ` · ${[item.brand, item.model].filter(Boolean).join(" ")}` : ""}
              </p>
              <h3>{item.name}</h3>
              <p>{item.notes}</p>
              {canEdit ? (
                <div className="toolbar">
                  <button className="text-link" type="button" onClick={() => startEdit(item)}>
                    Edit
                  </button>
                  <label className="text-link">
                    Add photo
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      hidden
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void onPhoto(item, file);
                      }}
                    />
                  </label>
                  <button className="text-link" type="button" onClick={() => onDelete(item)}>
                    Delete
                  </button>
                </div>
              ) : null}
            </div>
          </article>
        ))}
      </div>
      {open ? (
        <form className="gear-form" onSubmit={onSubmit} style={{ marginTop: 36 }}>
          <p className="kicker">{editing ? "Edit gear" : "New gear"}</p>
          <div className="field">
            <label htmlFor="gear-name">Name</label>
            <input
              id="gear-name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="gear-brand">Brand</label>
            <input
              id="gear-brand"
              value={form.brand}
              onChange={(event) => setForm({ ...form, brand: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="gear-model">Model</label>
            <input
              id="gear-model"
              value={form.model}
              onChange={(event) => setForm({ ...form, model: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="gear-category">Category</label>
            <select
              id="gear-category"
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value as GearCategory })}
            >
              <option value="camera">Camera</option>
              <option value="motorcycle">Motorcycle</option>
              <option value="travel">Travel</option>
              <option value="hiking">Hiking</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="gear-notes">Why it comes along</label>
            <textarea
              id="gear-notes"
              value={form.notes}
              onChange={(event) => setForm({ ...form, notes: event.target.value })}
            />
          </div>
          {status ? <p className="notice">{status}</p> : null}
          <div className="toolbar">
            <button className="quiet-button" type="submit">
              Save gear
            </button>
            <button className="quiet-button" type="button" onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : null}
    </>
  );
}
