"use client";

import { useMemo, useState, type DragEvent, type FormEvent } from "react";
import { capturePoster, readImageSize } from "@/lib/poster";
import { navigate, useHashRoute } from "@/lib/router";
import { addPostMedia, createPost, deleteMedia, updatePost } from "@/lib/store";
import { SECTIONS, type FamilyGroup, type SectionId } from "@/lib/types";
import { useArchive, useCanEdit } from "./Providers";

const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";
const VIDEO_ACCEPT = "video/mp4,video/webm,video/quicktime,.mp4,.mov,.webm";

export function ComposeView() {
  const { query } = useHashRoute();
  const { archive, refresh } = useArchive();
  const canEdit = useCanEdit();
  const editing = archive.posts.find((post) => post.id === query.get("id"));
  const initialSection = (query.get("section") as SectionId | null) ?? editing?.section ?? "journal";

  const [title, setTitle] = useState(editing?.title ?? "");
  const [body, setBody] = useState(editing?.body ?? "");
  const [section, setSection] = useState<SectionId>(
    SECTIONS.includes(initialSection) ? initialSection : "journal",
  );
  const [familyGroup, setFamilyGroup] = useState<FamilyGroup | "">(editing?.familyGroup ?? "");
  const [location, setLocation] = useState(editing?.location ?? "");
  const [occurredOn, setOccurredOn] = useState(editing?.occurredOn ?? "");
  const [routeName, setRouteName] = useState(editing?.routeName ?? "");
  const [mileage, setMileage] = useState(editing?.mileage ?? "");
  const [tags, setTags] = useState(editing?.tags.join(", ") ?? "");
  const [photos, setPhotos] = useState<File[]>([]);
  const [videos, setVideos] = useState<File[]>([]);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  const photoPreviews = useMemo(() => photos.map((file) => URL.createObjectURL(file)), [photos]);

  if (!canEdit) {
    return (
      <div className="compose">
        <p className="kicker">Reader Mode</p>
        <h1>Writing is closed</h1>
        <p className="lede">Switch to Dale’s Mode to add or edit an entry.</p>
      </div>
    );
  }

  function addFiles(list: FileList | File[], kind: "photo" | "video") {
    const files = Array.from(list);
    if (kind === "photo") setPhotos((current) => [...current, ...files.filter((file) => file.type.startsWith("image/"))]);
    else setVideos((current) => [...current, ...files.filter((file) => file.type.startsWith("video/") || /\.(mp4|mov|webm)$/i.test(file.name))]);
  }

  function onDrop(event: DragEvent<HTMLDivElement>, kind: "photo" | "video") {
    event.preventDefault();
    addFiles(event.dataTransfer.files, kind);
  }

  async function uploadMedia(postId: string) {
    for (const file of photos) {
      const size = await readImageSize(file).catch(() => ({ width: 0, height: 0 }));
      await addPostMedia(postId, file, size);
    }
    for (const file of videos) {
      const poster = await capturePoster(file);
      await addPostMedia(postId, file, {
        width: poster.width,
        height: poster.height,
        duration: poster.duration,
        poster: poster.blob,
      });
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setStatus("");
    try {
      const payload = {
        title,
        body,
        section,
        familyGroup: familyGroup || null,
        location,
        occurredOn,
        routeName,
        mileage,
        tags,
      };
      const saved = editing ? await updatePost(editing.id, payload) : await createPost(payload);
      await uploadMedia(saved.id);
      await refresh();
      navigate(`/journal/${saved.id}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The entry could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function removeMedia(id: string) {
    await deleteMedia(id);
    await refresh();
  }

  return (
    <form className="compose" onSubmit={onSubmit}>
      <p className="kicker">{editing ? "Edit entry" : "New entry"}</p>
      <h1>{editing ? "Revise this dispatch" : "Write an entry"}</h1>
      <div className="field">
        <label htmlFor="title">Title</label>
        <input id="title" value={title} onChange={(event) => setTitle(event.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="section">Section</label>
        <select id="section" value={section} onChange={(event) => setSection(event.target.value as SectionId)}>
          <option value="parks">National Park Trips</option>
          <option value="overseas">European & Overseas Trips</option>
          <option value="nancy">Travel with Nancy</option>
          <option value="motorcycle">Motorcycle Adventures</option>
          <option value="family">Family</option>
          <option value="journal">Journal</option>
        </select>
      </div>
      {section === "family" ? (
        <div className="field">
          <label htmlFor="family">Family group</label>
          <select
            id="family"
            value={familyGroup}
            onChange={(event) => setFamilyGroup(event.target.value as FamilyGroup | "")}
          >
            <option value="">All Family</option>
            <option value="kids">Dale & His Three Kids</option>
            <option value="nancy-reese">Dale, Nancy, Reese & Brother</option>
          </select>
        </div>
      ) : null}
      <div className="field">
        <label htmlFor="date">Date</label>
        <input id="date" type="date" value={occurredOn} onChange={(event) => setOccurredOn(event.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="location">Location</label>
        <input id="location" value={location} onChange={(event) => setLocation(event.target.value)} />
      </div>
      {section === "motorcycle" ? (
        <>
          <div className="field">
            <label htmlFor="route">Route name</label>
            <input id="route" value={routeName} onChange={(event) => setRouteName(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="mileage">Mileage / road notes</label>
            <input id="mileage" value={mileage} onChange={(event) => setMileage(event.target.value)} />
          </div>
        </>
      ) : null}
      <div className="field">
        <label htmlFor="tags">Tags</label>
        <input id="tags" value={tags} onChange={(event) => setTags(event.target.value)} placeholder="park, coast, ridge" />
      </div>
      <div className="field">
        <label htmlFor="body">Writing</label>
        <textarea id="body" value={body} onChange={(event) => setBody(event.target.value)} />
      </div>
      <div
        className="dropzone"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => onDrop(event, "photo")}
      >
        <strong>Photographs</strong>
        Drag files here, or choose several at once.
        <div className="toolbar" style={{ justifyContent: "center" }}>
          <label className="quiet-button">
            Choose photos
            <input
              type="file"
              accept={PHOTO_ACCEPT}
              multiple
              hidden
              onChange={(event) => event.target.files && addFiles(event.target.files, "photo")}
            />
          </label>
        </div>
      </div>
      <div className="thumb-row">
        {photoPreviews.map((src) => (
          <figure key={src}>
            <img src={src} alt="" />
          </figure>
        ))}
      </div>
      <div
        className="dropzone"
        style={{ marginTop: 18 }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => onDrop(event, "video")}
      >
        <strong>Short films</strong>
        MP4, MOV, or WebM. A poster frame is captured automatically.
        <div className="toolbar" style={{ justifyContent: "center" }}>
          <label className="quiet-button">
            Choose clips
            <input
              type="file"
              accept={VIDEO_ACCEPT}
              multiple
              hidden
              onChange={(event) => event.target.files && addFiles(event.target.files, "video")}
            />
          </label>
        </div>
      </div>
      {videos.length > 0 ? <p className="notice">{videos.length} clip{videos.length === 1 ? "" : "s"} ready to upload.</p> : null}
      {editing?.media.length ? (
        <div className="thumb-row">
          {editing.media.map((item) => (
            <figure key={item.id}>
              <img src={item.poster || item.src} alt="" />
              <button className="text-link" type="button" onClick={() => removeMedia(item.id)}>
                Remove
              </button>
            </figure>
          ))}
        </div>
      ) : null}
      {status ? <p className="notice">{status}</p> : null}
      <div className="compose-actions">
        <button className="quiet-button" type="submit" disabled={saving}>
          {saving ? "Saving" : "Save entry"}
        </button>
      </div>
    </form>
  );
}
