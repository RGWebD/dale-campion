"use client";

import { useState, type FormEvent } from "react";
import { exportArchive, importArchive } from "@/lib/store";
import { useArchive, useCanEdit } from "./Providers";

export function SettingsView() {
  const { refresh, mode, setMode, hasPasscode, setPasscode } = useArchive();
  const canEdit = useCanEdit();
  const [passcode, setPasscodeValue] = useState("");
  const [status, setStatus] = useState("");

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
            <p className="lede">Download a JSON archive of posts, gear, places, and uploaded media.</p>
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
