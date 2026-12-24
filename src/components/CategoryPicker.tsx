import { useState, type KeyboardEvent } from "react";
import { createCategory } from "@/lib/store";
import type { FamilyGroup } from "@/lib/types";
import { useArchive, useCanEdit } from "./Providers";

const BUILTIN: { id: string; label: string }[] = [
  { id: "parks", label: "Parks" },
  { id: "overseas", label: "Overseas" },
  { id: "nancy", label: "Nancy" },
  { id: "motorcycle", label: "Motorcycle" },
  { id: "family", label: "Family" },
  { id: "journal", label: "Journal" },
];

const FAMILY: { id: FamilyGroup | ""; label: string }[] = [
  { id: "", label: "All Family" },
  { id: "kids", label: "Dale & His Three Kids" },
  { id: "nancy-reese", label: "Dale, Nancy, Reese & Brother" },
];

export function CategoryPicker({
  value,
  familyGroup,
  onChange,
  onFamilyGroup,
  showJournal = true,
}: {
  value: string;
  familyGroup: FamilyGroup | "";
  onChange: (section: string) => void;
  onFamilyGroup: (group: FamilyGroup | "") => void;
  showJournal?: boolean;
}) {
  const { archive, refresh } = useArchive();
  const canEdit = useCanEdit();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  const options = [
    ...BUILTIN.filter((item) => showJournal || item.id !== "journal"),
    ...archive.categories.map((category) => ({ id: category.id, label: category.label })),
  ];

  async function onCreate() {
    if (!name.trim()) {
      setStatus("Give the category a name.");
      return;
    }
    setSaving(true);
    setStatus("");
    try {
      const category = await createCategory(name);
      await refresh();
      onChange(category.id);
      setName("");
      setCreating(false);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The category could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  function onKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      void onCreate();
    }
  }

  return (
    <div className="category-picker">
      <p className="notice">Save to</p>
      <div className="filter-row">
        {options.map((item) => (
          <button
            key={item.id}
            className="pill pill-lg"
            type="button"
            aria-pressed={value === item.id}
            onClick={() => onChange(item.id)}
          >
            {item.label}
          </button>
        ))}
        {canEdit ? (
          <button
            className="pill pill-lg new-category"
            type="button"
            aria-pressed={creating}
            onClick={() => {
              setCreating((open) => !open);
              setStatus("");
            }}
          >
            + New category
          </button>
        ) : null}
      </div>

      {creating ? (
        <div className="category-create">
          <label className="sr-only" htmlFor="new-category-name">
            New category name
          </label>
          <input
            id="new-category-name"
            value={name}
            placeholder="e.g. Alaska 2027, Fishing, Grandkids..."
            onChange={(event) => setName(event.target.value)}
            onKeyDown={onKey}
            autoFocus
          />
          <button className="quiet-button" type="button" disabled={saving} onClick={() => void onCreate()}>
            {saving ? "Saving" : "Create"}
          </button>
        </div>
      ) : null}
      {status ? <p className="notice">{status}</p> : null}

      {value === "family" ? (
        <div className="filter-row">
          {FAMILY.map((item) => (
            <button
              key={item.label}
              className="pill pill-lg"
              type="button"
              aria-pressed={familyGroup === item.id}
              onClick={() => onFamilyGroup(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
