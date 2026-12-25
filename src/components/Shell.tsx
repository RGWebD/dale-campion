"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { sectionFromPath } from "@/lib/files";
import { useHashRoute } from "@/lib/router";
import { categoryHref, categoryLabel } from "@/lib/types";
import { Link } from "./Link";
import { useArchive, useCanEdit } from "./Providers";
import { QuickUpload } from "./QuickUpload";
import { useUpload } from "./UploadProvider";

const NAV_START = [
  { href: "/", label: "Home" },
  { href: "/parks", label: "Parks" },
  { href: "/overseas", label: "Overseas" },
  { href: "/nancy", label: "Nancy" },
  { href: "/motorcycle", label: "Motorcycle" },
  { href: "/family", label: "Family" },
];

const NAV_END = [
  { href: "/gear", label: "Gear" },
  { href: "/journal", label: "Journal" },
  { href: "/places", label: "Places" },
  { href: "/people", label: "People" },
  { href: "/organize", label: "Organize" },
  { href: "/settings", label: "Settings" },
];

export function Shell({ children }: { children: ReactNode }) {
  const { path: pathname } = useHashRoute();
  const { archive, mode, setMode, unlocked, unlock, hasPasscode } = useArchive();
  const canEdit = useCanEdit();
  const { openUpload, toast } = useUpload();
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [dropActive, setDropActive] = useState(false);
  const section = sectionFromPath(pathname);
  const folder = archive.posts.find((post) => pathname === `/journal/${post.id}`);
  const sectionLabel = folder?.title ?? categoryLabel(section, archive.categories);

  useEffect(() => {
    if (!canEdit) return;
    let depth = 0;

    function hasFiles(event: DragEvent) {
      return Array.from(event.dataTransfer?.types ?? []).includes("Files");
    }

    function onDragEnter(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth += 1;
      setDropActive(true);
    }

    function onDragOver(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
    }

    function onDragLeave(event: DragEvent) {
      if (!hasFiles(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDropActive(false);
    }

    function onDrop(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth = 0;
      setDropActive(false);
      const files = Array.from(event.dataTransfer?.files ?? []);
      if (files.length === 0) return;
      openUpload(folder ? { section: folder.section, postId: folder.id, files } : { section, files });
    }

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [canEdit, openUpload, section, folder]);

  async function onUnlock(event: FormEvent) {
    event.preventDefault();
    const ok = await unlock(passcode);
    setError(ok ? "" : "That passcode did not match.");
  }

  if (hasPasscode && !unlocked && mode === "dale") {
    return (
      <div className="pass-gate">
        <form onSubmit={onUnlock}>
          <p className="kicker">Dale Campion</p>
          <h1>Archive locked</h1>
          <p className="lede">Enter the local passcode to open Dale’s Mode.</p>
          <div className="field">
            <label htmlFor="passcode">Passcode</label>
            <input
              id="passcode"
              type="password"
              value={passcode}
              onChange={(event) => setPasscode(event.target.value)}
              autoComplete="current-password"
            />
          </div>
          {error ? <p className="notice">{error}</p> : null}
          <div className="toolbar">
            <button className="quiet-button" type="submit">
              Unlock
            </button>
            <button className="quiet-button" type="button" onClick={() => setMode("reader")}>
              Continue as reader
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <Link href="/" className="wordmark">
            Dale Campion
            <span>Photographs, rides, and notes</span>
          </Link>
          <div className="header-tools">
            {canEdit ? (
              <button className="add-button" type="button" onClick={() => openUpload({ section })}>
                + Upload
              </button>
            ) : null}
            <button
              className="mode-toggle"
              type="button"
              aria-pressed={mode === "dale"}
              onClick={() => setMode(mode === "dale" ? "reader" : "dale")}
            >
              {mode === "dale" ? "Dale’s Mode" : "Reader Mode"}
            </button>
          </div>
        </div>
        <nav className="nav-row" aria-label="Sections">
          {NAV_START.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="nav-link"
              aria-current={pathname === item.href ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
          {archive.categories.map((category) => (
            <Link
              key={category.id}
              href={categoryHref(category.id)}
              className="nav-link"
              aria-current={pathname === categoryHref(category.id) ? "page" : undefined}
            >
              {category.label}
            </Link>
          ))}
          {NAV_END.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="nav-link"
              aria-current={pathname === item.href ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="page">{children}</main>
      <footer className="site-footer">
        <div className="site-footer-inner">
          <span>Dale Campion</span>
          <span>Nancy Gibbs</span>
        </div>
      </footer>
      {dropActive ? (
        <div className="drop-overlay" aria-live="polite">
          <p>Drop to add to {sectionLabel}</p>
        </div>
      ) : null}
      <QuickUpload />
      {toast ? (
        <div className="toast" role="status">
          {toast}
        </div>
      ) : null}
    </>
  );
}
