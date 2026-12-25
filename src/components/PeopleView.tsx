import { useState, type FormEvent } from "react";
import { scanPhotos } from "@/lib/faces";
import { hidePerson, namePerson, showHiddenPeople, splitFace } from "@/lib/store";
import type { Face, Person } from "@/lib/types";
import { PhotoGrid } from "./MediaStage";
import { useArchive, useCanEdit } from "./Providers";

export function FaceCrop({ face, src }: { face: Face; src: string }) {
  const [x, y, w, h] = face.box;
  const at = (start: number, size: number) => (size >= 1 ? 0 : (start / (1 - size)) * 100);
  return (
    <span
      className="face-crop"
      aria-hidden="true"
      style={{
        backgroundImage: `url("${src}")`,
        backgroundSize: `${100 / w}% ${100 / h}%`,
        backgroundPosition: `${at(x, w)}% ${at(y, h)}%`,
      }}
    />
  );
}

export function PeopleView() {
  const { archive, refresh } = useArchive();
  const canEdit = useCanEdit();
  const [selected, setSelected] = useState<string | null>(null);
  const [progress, setProgress] = useState<string>("");
  const [busy, setBusy] = useState(false);

  const photos = archive.posts.flatMap((post) => post.media).filter((item) => item.kind === "photo");
  const unscanned = photos.filter((item) => !archive.scanned.includes(item.id));
  const byId = new Map(photos.map((item) => [item.id, item]));
  const facesOf = (person: Person) => archive.faces.filter((face) => face.personId === person.id && byId.has(face.mediaId));
  const all = archive.people.map((person) => ({ person, faces: facesOf(person) })).filter((entry) => entry.faces.length > 0);
  const people = all
    .filter((entry) => !entry.person.hidden && (canEdit || entry.person.name))
    .sort((a, b) => Number(!a.person.name) - Number(!b.person.name) || b.faces.length - a.faces.length);
  const hidden = all.filter((entry) => entry.person.hidden).length;
  const open = people.find((entry) => entry.person.id === selected);

  async function onScan() {
    setBusy(true);
    setProgress("Getting ready");
    try {
      const failed = await scanPhotos(unscanned, (done) => setProgress(`Looking at photograph ${done} of ${unscanned.length}`));
      setProgress(failed ? `${failed} photographs could not be read. You can try again.` : "");
    } catch {
      setProgress("Face finding could not start in this browser.");
    } finally {
      await refresh();
      setBusy(false);
    }
  }

  async function onName(event: FormEvent<HTMLFormElement>, person: Person) {
    event.preventDefault();
    const id = await namePerson(person.id, new FormData(event.currentTarget).get("name"));
    if (selected === person.id) setSelected(id);
    await refresh();
  }

  return (
    <>
      <header className="section-head">
        <div>
          <p className="kicker">Faces</p>
          <h1>People</h1>
          <p>Everyone in the photographs. Give two groups the same name and they become one person.</p>
        </div>
      </header>
      {canEdit && unscanned.length > 0 ? (
        <div className="toolbar">
          <button className="add-button" type="button" disabled={busy} onClick={() => void onScan()}>
            {archive.scanned.length ? `Look through ${unscanned.length} new photographs` : "Find faces"}
          </button>
        </div>
      ) : null}
      {progress ? <p className="notice" role="status">{progress}</p> : null}
      {canEdit ? <p className="notice">Faces are found on this device. Nothing is sent anywhere.</p> : null}

      <div className="people-grid">
        {people.map(({ person, faces }) => (
          <div key={person.id} className="person-card">
            <button
              type="button"
              aria-pressed={selected === person.id}
              aria-label={`Show photographs of ${person.name || "this person"}`}
              onClick={() => setSelected(selected === person.id ? null : person.id)}
            >
              <FaceCrop face={faces[0]} src={byId.get(faces[0].mediaId)!.src} />
            </button>
            {canEdit ? (
              <form key={person.name} onSubmit={(event) => void onName(event, person)}>
                <input name="name" defaultValue={person.name} placeholder="Who is this?" aria-label="Name" maxLength={80} />
                <div className="person-actions">
                  <button className="text-link" type="submit">Save</button>
                  <button className="text-link" type="button" onClick={() => void hidePerson(person.id).then(refresh)}>
                    Hide
                  </button>
                </div>
              </form>
            ) : (
              <h3>{person.name}</h3>
            )}
            <p className="meta">{faces.length} {faces.length === 1 ? "photo" : "photos"}</p>
          </div>
        ))}
      </div>
      {canEdit && hidden > 0 ? (
        <button className="text-link" type="button" onClick={() => void showHiddenPeople().then(refresh)}>
          Show {hidden} hidden
        </button>
      ) : null}

      {open ? (
        <section className="section-block">
          <h2>{open.person.name || "Unnamed person"}</h2>
          {canEdit && open.faces.length > 1 ? (
            <>
              <p className="notice">Wrong face? Choose it to separate it from this group.</p>
              <div className="face-row">
                {open.faces.map((face) => (
                  <button key={face.id} type="button" aria-label="Separate this face" onClick={() => void splitFace(face.id).then(refresh)}>
                    <FaceCrop face={face} src={byId.get(face.mediaId)!.src} />
                  </button>
                ))}
              </div>
            </>
          ) : null}
          <PhotoGrid items={[...new Set(open.faces.map((face) => face.mediaId))].map((id) => byId.get(id)!)} />
        </section>
      ) : null}
    </>
  );
}
