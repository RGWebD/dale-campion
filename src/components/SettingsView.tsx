"use client";

import { useState, type FormEvent } from "react";
import { deleteCategory, exportArchive, importArchive, renameCategory } from "@/lib/store";
import { useArchive, useCanEdit } from "./Providers";

export function SettingsView() {
  const { archive, refresh, mode, setMode, hasPasscode, setPasscode } = useArchive();
  const canEdit = useCanEdit();
  const [passcode, setPasscodeValue] = useState("");
  const [status, setStatus] = useState("");
  const [editingId, setEditingId] = useState("");
  const [editingLabel, setEditingLabel] = useState("");

  async function onExport() {
    let blob: Blob;
    try {
      blob = await exportArchive();
    } catch {
      setStatus("The archive could not be exported.");
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "dale-campion-archive.json";
    link.click();
    URL.revokeObjectURL(url);
    setStatus("Archive exported.");
  }

  async function onImport(file: File) {
    const text = await file.text();
    try {
      await importArchive(text);
    } catch {
      setStatus("That file could not be imported.");
      return;
    }
    await refresh();
    setStatus("Archive imported.");
  }

  async function onPasscode(event: FormEvent) {
    event.preventDefault();
    await setPasscode(passcode.trim() === "" ? null : passcode.trim());
    setPasscodeValue("");
    setStatus(passcode.trim() === "" ? "Passcode cleared." : "Local passcode saved.");
  }

  return (
    <div className="settings-panel">
      <header className="section-head">
        <div>
          <p className="kicker">Archive</p>
          <h1>Settings</h1>
          <p>Keep a private copy of the whole archive, and choose how the site opens.</p>
        </div>
      </header>
      <div className="toolbar">
        <button className="quiet-button" type="button" onClick={() => setMode(mode === "dale" ? "reader" : "dale")}>
          {mode === "dale" ? "Switch to Reader Mode" : "Switch to Dale’s Mode"}
        </button>
      </div>
      {canEdit ? (
        <>
          <div className="section-block">
            <p className="kicker">Backup</p>
            <h2>Export and import</h2>
            <p className="lede">Download a JSON archive of posts, gear, places, custom categories, and uploaded media.</p>
            <div className="toolbar">
              <button className="quiet-button" type="button" onClick={onExport}>
                Export archive
              </button>
              <label className="quiet-button">
                Import archive
                <input
                  type="file"
                  accept="application/json"
                  hidden
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void onImport(file);
                  }}
                />
              </label>
            </div>
          </div>
          <div className="section-block">
            <p className="kicker">Categories</p>
            <h2>Custom categories</h2>
            <p className="lede">Rename or remove a category you created while uploading. Entries in a removed category move to the Journal.</p>
            {archive.categories.length === 0 ? (
              <p className="notice">No custom categories yet. Create one from Save to when you upload.</p>
            ) : (
              <div className="category-list">
                {archive.categories.map((category) => {
                  const count = archive.posts.filter((post) => post.section === category.id).length;
                  return (
                    <div key={category.id} className="category-list-row">
                      {editingId === category.id ? (
                        <div className="category-create">
                          <input
                            value={editingLabel}
                            aria-label={`Rename ${category.label}`}
                            onChange={(event) => setEditingLabel(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                void renameCategory(category.id, editingLabel)
                                  .then(() => refresh())
                                  .then(() => {
                                    setEditingId("");
                                    setStatus("Category renamed.");
                                  })
                                  .catch((error: unknown) => {
                                    setStatus(error instanceof Error ? error.message : "The category could not be renamed.");
                                  });
                              }
                            }}
                          />
                          <button
                            className="quiet-button"
                            type="button"
                            onClick={() => {
                              void renameCategory(category.id, editingLabel)
                                .then(() => refresh())
                                .then(() => {
                                  setEditingId("");
                                  setStatus("Category renamed.");
                                })
                                .catch((error: unknown) => {
                                  setStatus(error instanceof Error ? error.message : "The category could not be renamed.");
                                });
                            }}
                          >
                            Save name
                          </button>
                        </div>
                      ) : (
                        <>
                          <div>
                            <h3>{category.label}</h3>
                            <p className="meta">{count === 1 ? "1 entry" : `${count} entries`}</p>
                          </div>
                          <div className="toolbar">
                            <button
                              className="quiet-button"
                              type="button"
                              onClick={() => {
                                setEditingId(category.id);
                                setEditingLabel(category.label);
                              }}
                            >
                              Rename
                            </button>
                            <button
                              className="quiet-button"
                              type="button"
                              onClick={() => {
                                const message = count
                                  ? `Delete ${category.label}? Its entries will move to the Journal.`
                                  : `Delete ${category.label}?`;
                                if (!window.confirm(message)) return;
                                void deleteCategory(category.id)
                                  .then(() => refresh())
                                  .then(() => setStatus("Category deleted."));
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <form className="section-block" onSubmit={onPasscode}>
            <p className="kicker">Local lock</p>
            <h2>Optional passcode</h2>
            <p className="lede">
              A passcode stays on this device and only gates Dale’s Mode. Leave it blank and save to clear it.
            </p>
            <div className="field">
              <label htmlFor="new-passcode">{hasPasscode ? "Replace passcode" : "Set a passcode"}</label>
              <input
                id="new-passcode"
                type="password"
                value={passcode}
                onChange={(event) => setPasscodeValue(event.target.value)}
              />
            </div>
            <button className="quiet-button" type="submit">
              Save passcode
            </button>
          </form>
        </>
      ) : (
        <p className="lede">Reader Mode is on. Switch back to Dale’s Mode to export, import, or change the lock.</p>
      )}
      {status ? <p className="notice">{status}</p> : null}
    </div>
  );
}
