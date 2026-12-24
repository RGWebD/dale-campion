"use client";

import { useEffect, useMemo, useState, type DragEvent, type FormEvent } from "react";
import { classifyFile, defaultTitle } from "@/lib/files";
import { capturePoster, readImageSize } from "@/lib/poster";
import { addPostMedia, createPost } from "@/lib/store";
import { SECTION_META, type FamilyGroup, type SectionId } from "@/lib/types";
import { useArchive } from "./Providers";
import { useUpload, type UploadDraft } from "./UploadProvider";

const SECTIONS: { id: SectionId; label: string }[] = [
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

interface Preview {
  file: File;
  kind: "photo" | "video";
  url: string;
}

export function QuickUpload() {
  const { draft } = useUpload();
  if (!draft) return null;
  return <QuickUploadForm key={`${draft.section}-${draft.files.length}-${draft.files[0]?.name ?? "empty"}`} draft={draft} />;
}

function QuickUploadForm({ draft }: { draft: UploadDraft }) {
  const { closeUpload, showToast } = useUpload();
  const { refresh } = useArchive();
  const [section, setSection] = useState<SectionId>(draft.section);
  const [familyGroup, setFamilyGroup] = useState<FamilyGroup | "">(draft.familyGroup ?? "");
  const [files, setFiles] = useState<File[]>(draft.files);
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [body, setBody] = useState("");
  const [longForm, setLongForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [dragging, setDragging] = useState(false);

  const previews = useMemo<Preview[]>(() => {
    return files
      .map((file) => {
        const kind = classifyFile(file);
        if (!kind) return null;
        return { file, kind, url: URL.createObjectURL(file) };
      })
      .filter((item): item is Preview => item !== null);
  }, [files]);

  useEffect(() => {
    return () => {
      for (const preview of previews) URL.revokeObjectURL(preview.url);
    };
  }, [previews]);

  function addFiles(list: FileList | File[]) {
    const next = Array.from(list).filter((file) => classifyFile(file));
    setFiles((current) => [...current, ...next]);
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  }

  async function uploadMedia(postId: string) {
    for (const preview of previews) {
      if (preview.kind === "photo") {
        const size = await readImageSize(preview.file).catch(() => ({ width: 0, height: 0 }));
        await addPostMedia(postId, preview.file, size);
      } else {
        const poster = await capturePoster(preview.file).catch(() => null);
        await addPostMedia(postId, preview.file, {
          width: poster?.width,
          height: poster?.height,
          duration: poster?.duration,
          poster: poster?.blob ?? null,
        });
      }
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (previews.length === 0 && !title.trim() && !body.trim()) {
      setStatus("Add a photo, a clip, or a few words first.");
      return;
    }
    setSaving(true);
    setStatus("");
    try {
      const photos = previews.filter((item) => item.kind === "photo").length;
      const videos = previews.filter((item) => item.kind === "video").length;
      const saved = await createPost({
        title: title.trim() || defaultTitle(photos, videos, body),
        body,
        section,
        familyGroup: familyGroup || null,
        location,
      });
      await uploadMedia(saved.id);
      await refresh();
      showToast(`Saved to ${SECTION_META[section].label}`);
      closeUpload();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The upload could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="upload-modal" role="dialog" aria-modal="true" aria-labelledby="upload-title">
      <form className="upload-panel" onSubmit={onSubmit}>
        <div className="upload-panel-head">
          <div>
            <p className="kicker">Dale’s Mode</p>
            <h2 id="upload-title">Add photos and clips</h2>
          </div>
          <button className="quiet-button" type="button" onClick={closeUpload}>
            Close
          </button>
        </div>

        <div className="upload-panel-body">
          <p className="notice">Save to</p>
          <div className="filter-row">
            {SECTIONS.map((item) => (
              <button
                key={item.id}
                className="pill pill-lg"
                type="button"
                aria-pressed={section === item.id}
                onClick={() => setSection(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {section === "family" ? (
            <div className="filter-row">
              {FAMILY.map((item) => (
                <button
                  key={item.label}
                  className="pill pill-lg"
                  type="button"
                  aria-pressed={familyGroup === item.id}
                  onClick={() => setFamilyGroup(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}

          <label
            className={`upload-drop${dragging ? " is-dragging" : ""}`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            <input
              type="file"
              accept="image/*,video/*"
              multiple
              onChange={(event) => {
                if (event.target.files) addFiles(event.target.files);
                event.target.value = "";
              }}
            />
            <strong>Tap to add photos and clips</strong>
            <span>Choose several at once from the Photo Library or your computer, or drop them here.</span>
          </label>

          {previews.length > 0 ? (
            <div className="upload-previews">
              {previews.map((preview) => (
                <figure key={preview.url}>
                  {preview.kind === "video" ? (
                    <video src={preview.url} muted playsInline />
                  ) : (
                    <img src={preview.url} alt="" />
                  )}
                  <button
                    className="text-link"
                    type="button"
                    onClick={() => setFiles((current) => current.filter((file) => file !== preview.file))}
                  >
                    Remove
                  </button>
                </figure>
              ))}
            </div>
          ) : null}

          <div className="field">
            <label htmlFor="quick-title">Title, if you want one</label>
            <input id="quick-title" value={title} onChange={(event) => setTitle(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="quick-location">Location, optional</label>
            <input id="quick-location" value={location} onChange={(event) => setLocation(event.target.value)} />
          </div>

          <button
            className="story-toggle"
            type="button"
            aria-pressed={longForm}
            onClick={() => setLongForm((value) => !value)}
          >
            {longForm ? "Hide the longer story" : "Write a longer journal post"}
          </button>
          {longForm ? (
            <div className="field">
              <label htmlFor="quick-body">Story</label>
              <textarea id="quick-body" value={body} onChange={(event) => setBody(event.target.value)} />
            </div>
          ) : null}

          {status ? <p className="notice">{status}</p> : null}
        </div>

        <div className="upload-actions">
          <button className="add-button" type="submit" disabled={saving}>
            {saving ? "Saving" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
