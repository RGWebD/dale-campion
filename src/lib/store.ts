import { classifyFile, mimeFromFile } from "./files";
import { newId } from "./ids";
import preloaded from "./preloaded.json";
import { assetUrl } from "./paths";
import type {
  Archive,
  FamilyGroup,
  GearCategory,
  GearItem,
  MediaItem,
  MediaKind,
  CustomCategory,
  DetectedFace,
  Face,
  Person,
  Place,
  PlaceKind,
  Post,
  SectionText,
} from "./types";
import { isBuiltinSection } from "./types";
import {
  MAX_PHOTO_BYTES,
  MAX_POSTER_BYTES,
  MAX_VIDEO_BYTES,
  asDate,
  asFamilyGroup,
  asGearCategory,
  asOptionalText,
  asPlaceKind,
  asTags,
  asText,
} from "./validate";

const DB_NAME = "dale-campion-pages";
const DB_VERSION = 1;
const STATE_KEY = "archive";

interface StoredMedia {
  id: string;
  postId: string | null;
  gearId: string | null;
  kind: MediaKind;
  mime: string;
  filename: string | null;
  width: number | null;
  height: number | null;
  duration: number | null;
  sortOrder: number;
  staticSrc: string | null;
  staticPoster: string | null;
  caption?: string | null;
  place?: string | null;
  lat?: number | null;
  lng?: number | null;
}

interface StoredPost {
  id: string;
  title: string;
  body: string;
  section: string;
  familyGroup: FamilyGroup | null;
  location: string | null;
  occurredOn: string | null;
  routeName: string | null;
  mileage: string | null;
  tags: string[];
  starter: boolean;
  createdAt: string;
  updatedAt: string;
  position?: number | null;
  coverId?: string | null;
}

interface StoredGear {
  id: string;
  name: string;
  brand: string | null;
  model: string | null;
  category: GearCategory;
  notes: string;
  starter: boolean;
  sortOrder: number;
}

interface StoredState {
  posts: StoredPost[];
  gear: StoredGear[];
  places: Place[];
  media: StoredMedia[];
  categories: CustomCategory[];
  people: Person[];
  faces: Face[];
  scanned: string[];
  sectionText?: SectionText;
  /** Which set of preloaded entries this browser already received. */
  preloadedVersion?: number;
}

export interface PostInput {
  title?: unknown;
  body?: unknown;
  section?: unknown;
  familyGroup?: unknown;
  location?: unknown;
  occurredOn?: unknown;
  routeName?: unknown;
  mileage?: unknown;
  tags?: unknown;
}

export interface GearInput {
  name?: unknown;
  brand?: unknown;
  model?: unknown;
  category?: unknown;
  notes?: unknown;
}

export interface PlaceInput {
  name?: unknown;
  kind?: unknown;
  region?: unknown;
  notes?: unknown;
  visitedOn?: unknown;
}

const objectUrls = new Map<string, string>();

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("state")) db.createObjectStore("state");
      if (!db.objectStoreNames.contains("blobs")) db.createObjectStore("blobs");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readState(): Promise<StoredState | null> {
  const db = await openDb();
  try {
    const tx = db.transaction("state", "readonly");
    const value = await requestToPromise(tx.objectStore("state").get(STATE_KEY));
    return (value as StoredState | undefined) ?? null;
  } finally {
    db.close();
  }
}

async function writeState(state: StoredState): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("state", "readwrite");
      tx.objectStore("state").put(state, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

async function putBlob(key: string, blob: Blob): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("blobs", "readwrite");
      tx.objectStore("blobs").put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

async function getBlob(key: string): Promise<Blob | null> {
  const db = await openDb();
  try {
    const tx = db.transaction("blobs", "readonly");
    const value = await requestToPromise(tx.objectStore("blobs").get(key));
    return (value as Blob | undefined) ?? null;
  } finally {
    db.close();
  }
}

async function deleteBlob(key: string): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("blobs", "readwrite");
      tx.objectStore("blobs").delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

async function clearBlobs(): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("blobs", "readwrite");
      tx.objectStore("blobs").clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

function nowIso(): string {
  return new Date().toISOString();
}

const PRELOADED_VERSION = 1;
const REPLACED_STARTERS = ["post-nancy-starter", "post-family-nancy-starter"];

function seedState(): StoredState {
  const createdAt = "2026-01-01T00:00:00.000Z";
  return {
    preloadedVersion: PRELOADED_VERSION,
    people: [],
    faces: [],
    scanned: [],
    posts: [
      ...(preloaded.posts as StoredPost[]),
      {
        id: "post-ride-country-road",
        title: "Country road ride",
        body: "A first-person ride down a sunlit, tree-lined two-lane road. Clear windshield, chrome gauges, right hand on the throttle, then a smooth downshift onto the shoulder.\n\nAdd the route name, mileage, and the rest of the day’s photographs when you are ready.",
        section: "motorcycle",
        familyGroup: null,
        location: null,
        occurredOn: null,
        routeName: null,
        mileage: null,
        tags: ["ride", "short film"],
        starter: true,
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: "post-park-steam-vent",
        title: "Steam on the ridge",
        body: "A boiling geothermal vent sending thick white steam against a pine-topped earthen ridge. The ground is pale and mineral-stained, with a fallen branch in the foreground.\n\nFilmed by Dale at a thermal feature in Yellowstone.",
        section: "parks",
        familyGroup: null,
        location: "Yellowstone National Park",
        occurredOn: null,
        routeName: null,
        mileage: null,
        tags: ["geothermal", "short film"],
        starter: true,
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: "post-overseas-starter",
        title: "Add your first overseas trip",
        body: "Use this entry for a city, a country, or a longer journey abroad. Add the place, the photographs, and any short films from the trip.",
        section: "overseas",
        familyGroup: null,
        location: null,
        occurredOn: null,
        routeName: null,
        mileage: null,
        tags: ["starter"],
        starter: true,
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: "post-family-kids-starter",
        title: "Add a story with your three kids",
        body: "A quiet place for photographs, short clips, and notes from time with your three kids. Edit this entry or replace it with the first story you want to keep.",
        section: "family",
        familyGroup: "kids",
        location: null,
        occurredOn: null,
        routeName: null,
        mileage: null,
        tags: ["starter"],
        starter: true,
        createdAt,
        updatedAt: createdAt,
      },
    ],
    gear: [
      {
        id: "gear-camera-starter",
        name: "Add the camera you carry",
        brand: null,
        model: null,
        category: "camera",
        notes: "Note the body, the lens, and why it comes with you on the road.",
        starter: true,
        sortOrder: 0,
      },
      {
        id: "gear-moto-starter",
        name: "Add the motorcycle you ride",
        brand: null,
        model: null,
        category: "motorcycle",
        notes: "Record the machine, the luggage, and the kit that stays on the bike.",
        starter: true,
        sortOrder: 1,
      },
      {
        id: "gear-travel-starter",
        name: "Add a piece of travel kit",
        brand: null,
        model: null,
        category: "travel",
        notes: "Bags, layers, and the small things that make a long day easier.",
        starter: true,
        sortOrder: 2,
      },
      {
        id: "gear-hiking-starter",
        name: "Add hiking gear",
        brand: null,
        model: null,
        category: "hiking",
        notes: "Boots, pack, and whatever you take onto a park trail.",
        starter: true,
        sortOrder: 3,
      },
    ],
    places: [],
    categories: [],
    media: [
      ...(preloaded.media as StoredMedia[]),
      {
        id: "media-clip-1",
        postId: "post-ride-country-road",
        gearId: null,
        kind: "video",
        mime: "video/mp4",
        filename: "clip-1.mp4",
        width: 1280,
        height: 720,
        duration: 13.95,
        sortOrder: 0,
        staticSrc: "./media/clip-1.mp4",
        staticPoster: "./media/clip-1-poster.jpg",
      },
      {
        id: "media-clip-2",
        postId: "post-park-steam-vent",
        gearId: null,
        kind: "video",
        mime: "video/mp4",
        filename: "clip-2.mp4",
        width: 1080,
        height: 1920,
        duration: 9.58,
        sortOrder: 0,
        staticSrc: "./media/clip-2.mp4",
        staticPoster: "./media/clip-2-poster.jpg",
      },
    ],
  };
}

function relativeStaticPath(path: string | null): string | null {
  if (!path) return null;
  const name = path.split("/").pop();
  if (
    name === "clip-1.mp4" ||
    name === "clip-1-poster.jpg" ||
    name === "clip-2.mp4" ||
    name === "clip-2-poster.jpg"
  ) {
    return `./media/${name}`;
  }
  if (path.startsWith("./") || path.startsWith("blob:") || path.startsWith("data:")) return path;
  if (path.startsWith("media/")) return `./${path}`;
  if (path.startsWith("/")) return `.${path}`;
  return path;
}

function rememberUrl(key: string, blob: Blob): string {
  const existing = objectUrls.get(key);
  if (existing) URL.revokeObjectURL(existing);
  const url = URL.createObjectURL(blob);
  objectUrls.set(key, url);
  return url;
}

function forgetUrl(key: string): void {
  const existing = objectUrls.get(key);
  if (existing) {
    URL.revokeObjectURL(existing);
    objectUrls.delete(key);
  }
}

async function hydrateMedia(row: StoredMedia): Promise<MediaItem> {
  let src = relativeStaticPath(row.staticSrc) ?? "";
  let poster = relativeStaticPath(row.staticPoster);
  if (!row.staticSrc) {
    const blob = await getBlob(row.id);
    if (blob) src = rememberUrl(row.id, blob);
  }
  if (!row.staticPoster) {
    const posterBlob = await getBlob(`${row.id}:poster`);
    if (posterBlob) poster = rememberUrl(`${row.id}:poster`, posterBlob);
  }
  if (src.startsWith("./")) src = assetUrl(src);
  if (poster?.startsWith("./")) poster = assetUrl(poster);
  return {
    id: row.id,
    postId: row.postId,
    gearId: row.gearId,
    kind: row.kind,
    mime: row.mime,
    filename: row.filename,
    width: row.width,
    height: row.height,
    duration: row.duration,
    sortOrder: row.sortOrder,
    src,
    poster,
    caption: row.caption ?? null,
    place: row.place ?? null,
    lat: row.lat ?? null,
    lng: row.lng ?? null,
  };
}

function normalizeState(state: StoredState): StoredState {
  return {
    ...state,
    categories: Array.isArray(state.categories) ? state.categories : [],
    people: Array.isArray(state.people) ? state.people : [],
    faces: Array.isArray(state.faces) ? state.faces : [],
    scanned: Array.isArray(state.scanned) ? state.scanned : [],
  };
}

/** Adds the preloaded entries once to an archive that was opened before they existed. */
function addPreloaded(state: StoredState): StoredState {
  const postIds = new Set(state.posts.map((post) => post.id));
  const mediaIds = new Set(state.media.map((item) => item.id));
  const untouched = (post: StoredPost) =>
    REPLACED_STARTERS.includes(post.id) &&
    post.updatedAt === post.createdAt &&
    !state.media.some((item) => item.postId === post.id);
  return {
    ...state,
    preloadedVersion: PRELOADED_VERSION,
    posts: [
      ...state.posts.filter((post) => !untouched(post)),
      ...(preloaded.posts as StoredPost[]).filter((post) => !postIds.has(post.id)),
    ],
    media: [...state.media, ...(preloaded.media as StoredMedia[]).filter((item) => !mediaIds.has(item.id))],
  };
}

async function ensureState(): Promise<StoredState> {
  const existing = await readState();
  if (existing) {
    const normalized = normalizeState(existing);
    if (existing.preloadedVersion !== PRELOADED_VERSION) {
      const merged = addPreloaded(normalized);
      await writeState(merged);
      return merged;
    }
    return normalized;
  }
  const seeded = seedState();
  await writeState(seeded);
  return seeded;
}

function resolveSection(value: unknown, categories: CustomCategory[]): string | null {
  const section = asText(value, 80);
  if (!section) return null;
  if (isBuiltinSection(section)) return section;
  return categories.some((category) => category.id === section) ? section : null;
}

const RESERVED_LABELS = new Set([
  "parks",
  "national park trips",
  "national parks",
  "overseas",
  "european & overseas trips",
  "nancy",
  "travel with nancy",
  "motorcycle",
  "motorcycle adventures",
  "family",
  "journal",
  "gear",
  "places",
  "settings",
  "home",
]);

function cleanCategoryLabel(value: unknown): string {
  return asText(value, 60);
}

function labelTaken(label: string, categories: CustomCategory[], exceptId?: string): boolean {
  const needle = label.trim().toLowerCase();
  if (RESERVED_LABELS.has(needle)) return true;
  return categories.some((category) => category.id !== exceptId && category.label.trim().toLowerCase() === needle);
}

export async function loadArchive(): Promise<Archive> {
  const state = await ensureState();
  const media = await Promise.all(state.media.map((row) => hydrateMedia(row)));
  const posts: Post[] = state.posts
    .map((post) => ({
      ...post,
      position: post.position ?? null,
      coverId: post.coverId ?? null,
      media: media
        .filter((item) => item.postId === post.id)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const gear: GearItem[] = state.gear
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((item) => ({
      ...item,
      photo: media.find((entry) => entry.gearId === item.id) ?? null,
    }));
  return {
    posts,
    gear,
    places: state.places,
    categories: state.categories,
    people: state.people,
    faces: state.faces,
    scanned: state.scanned,
    sectionText: state.sectionText ?? {},
  };
}

export async function labelMedia(id: string, caption: unknown, place: unknown): Promise<void> {
  const state = await ensureState();
  const item = state.media.find((entry) => entry.id === id);
  if (!item) throw new Error("Photograph not found.");
  item.caption = asOptionalText(caption);
  item.place = asOptionalText(place);
  await writeState(state);
}

export async function reorderMedia(ids: string[]): Promise<void> {
  const state = await ensureState();
  for (const item of state.media) {
    const index = ids.indexOf(item.id);
    if (index >= 0) item.sortOrder = index;
  }
  await writeState(state);
}

export async function reorderPosts(ids: string[]): Promise<void> {
  const state = await ensureState();
  for (const post of state.posts) {
    const index = ids.indexOf(post.id);
    if (index >= 0) post.position = index;
  }
  await writeState(state);
}

export async function setCover(postId: string, mediaId: string): Promise<void> {
  const state = await ensureState();
  const post = state.posts.find((entry) => entry.id === postId);
  if (!post) throw new Error("Folder not found.");
  post.coverId = mediaId;
  await writeState(state);
}

export async function setSectionText(section: string, label: unknown, intro: unknown): Promise<void> {
  const state = await ensureState();
  state.sectionText = { ...state.sectionText, [section]: { label: asText(label, 60), intro: asText(intro, 240) } };
  await writeState(state);
}

function appendOrder(state: StoredState, postId: string): number {
  return state.media.filter((item) => item.postId === postId).reduce((max, item) => Math.max(max, item.sortOrder), -1) + 1;
}

export async function moveMedia(ids: string[], postId: string): Promise<void> {
  const state = await ensureState();
  if (!state.posts.some((post) => post.id === postId)) throw new Error("Entry not found.");
  let order = appendOrder(state, postId);
  for (const id of ids) {
    const item = state.media.find((entry) => entry.id === id);
    if (!item || item.postId === postId) continue;
    item.postId = postId;
    item.sortOrder = order++;
  }
  await writeState(state);
}

export async function nudgeMedia(id: string, step: -1 | 1): Promise<void> {
  const state = await ensureState();
  const item = state.media.find((entry) => entry.id === id);
  if (!item) return;
  const row = state.media.filter((entry) => entry.postId === item.postId).sort((a, b) => a.sortOrder - b.sortOrder);
  const from = row.indexOf(item);
  const to = from + step;
  if (to < 0 || to >= row.length) return;
  row.splice(from, 1);
  row.splice(to, 0, item);
  row.forEach((entry, index) => {
    entry.sortOrder = index;
  });
  await writeState(state);
}

export async function setMediaPlace(ids: string[], value: unknown): Promise<void> {
  const state = await ensureState();
  for (const item of state.media) if (ids.includes(item.id)) item.place = asOptionalText(value);
  await writeState(state);
}

const SAME_PERSON = 0.5;

function faceDistance(a: number[], b: number[]): number {
  return Math.sqrt(a.reduce((sum, value, index) => sum + (value - b[index]) ** 2, 0));
}

/** Files each face with the closest known person, or starts a new unnamed one. */
export async function saveFaces(mediaId: string, found: DetectedFace[]): Promise<void> {
  const state = await ensureState();
  if (state.scanned.includes(mediaId)) return;
  const here = new Set<string>();
  for (const face of found) {
    let personId = "";
    let best = SAME_PERSON;
    for (const person of state.people) {
      if (here.has(person.id)) continue;
      const known = state.faces.filter((entry) => entry.personId === person.id);
      if (!known.length) continue;
      const near = known.map((entry) => faceDistance(entry.descriptor, face.descriptor)).sort((a, b) => a - b).slice(0, 3);
      const distance = near.reduce((sum, value) => sum + value, 0) / near.length;
      if (distance < best) {
        best = distance;
        personId = person.id;
      }
    }
    if (!personId) {
      personId = newId("person");
      state.people.push({ id: personId, name: "", hidden: false });
    }
    here.add(personId);
    state.faces.push({ ...face, id: newId("face"), mediaId, personId });
  }
  state.scanned.push(mediaId);
  await writeState(state);
}

/** Returns the id that now holds the name, since matching names are merged. */
export async function namePerson(id: string, value: unknown): Promise<string> {
  const name = asText(value, 80);
  const state = await ensureState();
  const person = state.people.find((entry) => entry.id === id);
  if (!person) return id;
  const match = name
    ? state.people.find((entry) => entry.id !== id && entry.name.toLowerCase() === name.toLowerCase())
    : undefined;
  if (match) {
    for (const face of state.faces) if (face.personId === id) face.personId = match.id;
    state.people = state.people.filter((entry) => entry.id !== id);
    match.hidden = false;
  } else {
    person.name = name;
  }
  await writeState(state);
  return match?.id ?? id;
}

export async function hidePerson(id: string): Promise<void> {
  const state = await ensureState();
  const person = state.people.find((entry) => entry.id === id);
  if (person) person.hidden = true;
  await writeState(state);
}

export async function showHiddenPeople(): Promise<void> {
  const state = await ensureState();
  for (const person of state.people) person.hidden = false;
  await writeState(state);
}

export async function splitFace(id: string): Promise<void> {
  const state = await ensureState();
  const face = state.faces.find((entry) => entry.id === id);
  if (!face) return;
  face.personId = newId("person");
  state.people.push({ id: face.personId, name: "", hidden: false });
  await writeState(state);
}

export async function createCategory(labelInput: unknown): Promise<CustomCategory> {
  const label = cleanCategoryLabel(labelInput);
  if (!label) throw new Error("Give the category a name.");
  const state = await ensureState();
  if (labelTaken(label, state.categories)) throw new Error("That category name is already in use.");
  const category: CustomCategory = {
    id: newId("cat"),
    label,
    createdAt: nowIso(),
  };
  state.categories.push(category);
  await writeState(state);
  return category;
}

export async function renameCategory(id: string, labelInput: unknown): Promise<void> {
  const label = cleanCategoryLabel(labelInput);
  if (!label) throw new Error("Give the category a name.");
  const state = await ensureState();
  const category = state.categories.find((item) => item.id === id);
  if (!category) throw new Error("Category not found.");
  if (labelTaken(label, state.categories, id)) throw new Error("That category name is already in use.");
  category.label = label;
  await writeState(state);
}

export async function deleteCategory(id: string): Promise<void> {
  const state = await ensureState();
  if (!state.categories.some((item) => item.id === id)) throw new Error("Category not found.");
  state.categories = state.categories.filter((item) => item.id !== id);
  for (const post of state.posts) {
    if (post.section === id) {
      post.section = "journal";
      post.familyGroup = null;
      post.updatedAt = nowIso();
    }
  }
  await writeState(state);
}

export async function createPost(input: PostInput): Promise<{ id: string }> {
  const state = await ensureState();
  const section = resolveSection(input.section, state.categories);
  if (!section) throw new Error("A section is required.");
  const stamp = nowIso();
  const post: StoredPost = {
    id: newId("post"),
    title: asText(input.title, 180) || "Untitled entry",
    body: asText(input.body, 40000),
    section,
    familyGroup: section === "family" ? asFamilyGroup(input.familyGroup) : null,
    location: asOptionalText(input.location),
    occurredOn: asDate(input.occurredOn),
    routeName: asOptionalText(input.routeName),
    mileage: asOptionalText(input.mileage, 80),
    tags: asTags(input.tags),
    starter: false,
    createdAt: stamp,
    updatedAt: stamp,
  };
  state.posts.unshift(post);
  await writeState(state);
  return { id: post.id };
}

export async function updatePost(id: string, input: PostInput): Promise<{ id: string }> {
  const state = await ensureState();
  const post = state.posts.find((item) => item.id === id);
  if (!post) throw new Error("Entry not found.");
  const section = resolveSection(input.section, state.categories) ?? post.section;
  post.title = asText(input.title, 180) || post.title;
  post.body = asText(input.body, 40000);
  if (section !== post.section) post.position = null;
  post.section = section;
  post.familyGroup = section === "family" ? asFamilyGroup(input.familyGroup) : null;
  post.location = asOptionalText(input.location);
  post.occurredOn = asDate(input.occurredOn);
  post.routeName = asOptionalText(input.routeName);
  post.mileage = asOptionalText(input.mileage, 80);
  post.tags = asTags(input.tags);
  post.updatedAt = nowIso();
  await writeState(state);
  return { id };
}

export async function deletePost(id: string): Promise<void> {
  const state = await ensureState();
  const media = state.media.filter((item) => item.postId === id);
  state.posts = state.posts.filter((item) => item.id !== id);
  state.media = state.media.filter((item) => item.postId !== id);
  await writeState(state);
  for (const item of media) {
    forgetUrl(item.id);
    forgetUrl(`${item.id}:poster`);
    await deleteBlob(item.id);
    await deleteBlob(`${item.id}:poster`);
  }
}

export async function addPostMedia(
  postId: string,
  file: File,
  extras: { width?: number; height?: number; duration?: number; poster?: Blob | null } = {},
): Promise<{ id: string }> {
  const state = await ensureState();
  if (!state.posts.some((post) => post.id === postId)) throw new Error("Entry not found.");
  const kind = classifyFile(file);
  if (!kind) throw new Error("Use a photo or a clip.");
  if (kind === "photo" && file.size > MAX_PHOTO_BYTES) throw new Error("That photograph is too large.");
  if (kind === "video" && file.size > MAX_VIDEO_BYTES) throw new Error("That clip is too large.");
  if (extras.poster && extras.poster.size > MAX_POSTER_BYTES) {
    throw new Error("The poster frame could not be saved.");
  }
  const sortOrder =
    state.media.filter((item) => item.postId === postId).reduce((max, item) => Math.max(max, item.sortOrder), -1) + 1;
  const media: StoredMedia = {
    id: newId("media"),
    postId,
    gearId: null,
    kind,
    mime: mimeFromFile(file),
    filename: file.name || null,
    width: extras.width && extras.width > 0 ? Math.round(extras.width) : null,
    height: extras.height && extras.height > 0 ? Math.round(extras.height) : null,
    duration: extras.duration && extras.duration > 0 ? extras.duration : null,
    sortOrder,
    staticSrc: null,
    staticPoster: null,
  };
  await putBlob(media.id, file);
  if (extras.poster) await putBlob(`${media.id}:poster`, extras.poster);
  state.media.push(media);
  await writeState(state);
  return { id: media.id };
}

export async function deleteMedia(id: string): Promise<void> {
  const state = await ensureState();
  state.media = state.media.filter((item) => item.id !== id);
  await writeState(state);
  forgetUrl(id);
  forgetUrl(`${id}:poster`);
  await deleteBlob(id);
  await deleteBlob(`${id}:poster`);
}

export async function createGear(input: GearInput): Promise<{ id: string }> {
  const name = asText(input.name, 160);
  const category = asGearCategory(input.category);
  if (!name || !category) throw new Error("The gear card could not be saved.");
  const state = await ensureState();
  const item: StoredGear = {
    id: newId("gear"),
    name,
    brand: asOptionalText(input.brand, 80),
    model: asOptionalText(input.model, 80),
    category,
    notes: asText(input.notes, 4000),
    starter: false,
    sortOrder: state.gear.reduce((max, gear) => Math.max(max, gear.sortOrder), -1) + 1,
  };
  state.gear.push(item);
  await writeState(state);
  return { id: item.id };
}

export async function updateGear(id: string, input: GearInput): Promise<void> {
  const state = await ensureState();
  const item = state.gear.find((gear) => gear.id === id);
  if (!item) throw new Error("Gear not found.");
  const name = asText(input.name, 160);
  const category = asGearCategory(input.category);
  if (!name || !category) throw new Error("The gear card could not be saved.");
  item.name = name;
  item.brand = asOptionalText(input.brand, 80);
  item.model = asOptionalText(input.model, 80);
  item.category = category;
  item.notes = asText(input.notes, 4000);
  await writeState(state);
}

export async function deleteGear(id: string): Promise<void> {
  const state = await ensureState();
  const photos = state.media.filter((item) => item.gearId === id);
  state.gear = state.gear.filter((item) => item.id !== id);
  state.media = state.media.filter((item) => item.gearId !== id);
  await writeState(state);
  for (const item of photos) {
    forgetUrl(item.id);
    await deleteBlob(item.id);
  }
}

export async function setGearPhoto(
  gearId: string,
  file: File,
  size: { width: number; height: number },
): Promise<void> {
  const state = await ensureState();
  if (!state.gear.some((item) => item.id === gearId)) throw new Error("Gear not found.");
  if (classifyFile(file) !== "photo") throw new Error("Choose a photograph.");
  if (file.size > MAX_PHOTO_BYTES) throw new Error("That photograph is too large.");
  const previous = state.media.filter((item) => item.gearId === gearId);
  state.media = state.media.filter((item) => item.gearId !== gearId);
  const media: StoredMedia = {
    id: newId("media"),
    postId: null,
    gearId,
    kind: "photo",
    mime: mimeFromFile(file),
    filename: file.name || null,
    width: size.width > 0 ? Math.round(size.width) : null,
    height: size.height > 0 ? Math.round(size.height) : null,
    duration: null,
    sortOrder: 0,
    staticSrc: null,
    staticPoster: null,
  };
  await putBlob(media.id, file);
  state.media.push(media);
  await writeState(state);
  for (const item of previous) {
    forgetUrl(item.id);
    await deleteBlob(item.id);
  }
}

export async function createPlace(input: PlaceInput): Promise<{ id: string }> {
  const name = asText(input.name, 160);
  const kind = asPlaceKind(input.kind);
  if (!name || !kind) throw new Error("The place could not be saved.");
  const state = await ensureState();
  const place: Place = {
    id: newId("place"),
    name,
    kind,
    region: asOptionalText(input.region),
    notes: asText(input.notes, 2000),
    visitedOn: asDate(input.visitedOn),
  };
  state.places.push(place);
  await writeState(state);
  return { id: place.id };
}

export async function updatePlace(id: string, input: PlaceInput): Promise<void> {
  const state = await ensureState();
  const place = state.places.find((item) => item.id === id);
  if (!place) throw new Error("Place not found.");
  const name = asText(input.name, 160);
  const kind = asPlaceKind(input.kind);
  if (!name || !kind) throw new Error("The place could not be saved.");
  place.name = name;
  place.kind = kind;
  place.region = asOptionalText(input.region);
  place.notes = asText(input.notes, 2000);
  place.visitedOn = asDate(input.visitedOn);
  await writeState(state);
}

export async function deletePlace(id: string): Promise<void> {
  const state = await ensureState();
  state.places = state.places.filter((item) => item.id !== id);
  await writeState(state);
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      resolve(result.includes(",") ? result.slice(result.indexOf(",") + 1) : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(value: string, mime: string): Blob {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: mime });
}

export async function exportArchive(): Promise<Blob> {
  const state = await ensureState();
  const media = [];
  for (const row of state.media) {
    const blob = row.staticSrc ? null : await getBlob(row.id);
    const posterBlob = row.staticPoster ? null : await getBlob(`${row.id}:poster`);
    media.push({
      ...row,
      bytesBase64: blob ? await blobToBase64(blob) : null,
      posterBase64: posterBlob ? await blobToBase64(posterBlob) : null,
      posterMime: posterBlob?.type || null,
    });
  }
  const payload = {
    version: 1,
    exportedAt: nowIso(),
    posts: state.posts,
    gear: state.gear,
    places: state.places,
    categories: state.categories,
    people: state.people,
    faces: state.faces,
    scanned: state.scanned,
    preloadedVersion: state.preloadedVersion,
    sectionText: state.sectionText,
    media,
  };
  return new Blob([JSON.stringify(payload)], { type: "application/json" });
}

export async function importArchive(text: string): Promise<void> {
  const body = JSON.parse(text) as {
    posts?: unknown;
    gear?: unknown;
    places?: unknown;
    categories?: unknown;
    media?: unknown;
    people?: unknown;
    faces?: unknown;
    scanned?: unknown;
    preloadedVersion?: unknown;
    sectionText?: unknown;
  };
  if (!Array.isArray(body.posts) || !Array.isArray(body.gear) || !Array.isArray(body.places)) {
    throw new Error("That file is not a Dale Campion archive.");
  }

  const next: StoredState = {
    posts: [],
    gear: [],
    places: [],
    media: [],
    categories: [],
    people: [],
    faces: [],
    scanned: Array.isArray(body.scanned) ? body.scanned.filter((id): id is string => typeof id === "string") : [],
    preloadedVersion: typeof body.preloadedVersion === "number" ? body.preloadedVersion : undefined,
    sectionText: {},
  };

  if (body.sectionText && typeof body.sectionText === "object") {
    for (const [id, raw] of Object.entries(body.sectionText as Record<string, Record<string, unknown> | null>)) {
      next.sectionText![id] = { label: asText(raw?.label, 60), intro: asText(raw?.intro, 240) };
    }
  }

  for (const raw of Array.isArray(body.people) ? body.people : []) {
    const person = raw as Record<string, unknown>;
    const id = asText(person.id, 80);
    if (id) next.people.push({ id, name: asText(person.name, 80), hidden: Boolean(person.hidden) });
  }
  const numbers = (value: unknown, length: number): value is number[] =>
    Array.isArray(value) && value.length === length && value.every((entry) => typeof entry === "number");
  for (const raw of Array.isArray(body.faces) ? body.faces : []) {
    const face = raw as Record<string, unknown>;
    const id = asText(face.id, 80);
    const mediaId = asText(face.mediaId, 80);
    const personId = asText(face.personId, 80);
    if (!id || !mediaId || !next.people.some((person) => person.id === personId)) continue;
    if (!numbers(face.box, 4) || !numbers(face.descriptor, 128)) continue;
    next.faces.push({ id, mediaId, personId, box: face.box as Face["box"], descriptor: face.descriptor });
  }

  if (Array.isArray(body.categories)) {
    for (const raw of body.categories) {
      const item = raw as Record<string, unknown>;
      const id = asText(item.id, 80);
      const label = cleanCategoryLabel(item.label);
      if (!id || !label || isBuiltinSection(id) || labelTaken(label, next.categories)) continue;
      next.categories.push({
        id,
        label,
        createdAt: asText(item.createdAt, 40) || nowIso(),
      });
    }
  }

  for (const raw of body.posts) {
    const post = raw as Record<string, unknown>;
    const id = asText(post.id, 80);
    const title = asText(post.title, 180);
    const section = resolveSection(post.section, next.categories) ?? (asText(post.section, 80) ? "journal" : null);
    if (!id || !title || !section) continue;
    next.posts.push({
      id,
      title,
      body: asText(post.body, 40000),
      section,
      familyGroup: section === "family" ? asFamilyGroup(post.familyGroup) : null,
      location: asOptionalText(post.location),
      occurredOn: asDate(post.occurredOn),
      routeName: asOptionalText(post.routeName),
      mileage: asOptionalText(post.mileage, 80),
      tags: asTags(post.tags),
      starter: Boolean(post.starter),
      createdAt: asText(post.createdAt, 40) || nowIso(),
      updatedAt: asText(post.updatedAt, 40) || nowIso(),
      position: typeof post.position === "number" ? post.position : null,
      coverId: asOptionalText(post.coverId, 80),
    });
  }

  for (const raw of body.gear) {
    const item = raw as Record<string, unknown>;
    const id = asText(item.id, 80);
    const name = asText(item.name, 160);
    const category = asGearCategory(item.category);
    if (!id || !name || !category) continue;
    next.gear.push({
      id,
      name,
      brand: asOptionalText(item.brand, 80),
      model: asOptionalText(item.model, 80),
      category,
      notes: asText(item.notes, 4000),
      starter: Boolean(item.starter),
      sortOrder: typeof item.sortOrder === "number" ? item.sortOrder : 0,
    });
  }

  for (const raw of body.places) {
    const place = raw as Record<string, unknown>;
    const id = asText(place.id, 80);
    const name = asText(place.name, 160);
    const kind = asPlaceKind(place.kind) as PlaceKind | null;
    if (!id || !name || !kind) continue;
    next.places.push({
      id,
      name,
      kind,
      region: asOptionalText(place.region),
      notes: asText(place.notes, 2000),
      visitedOn: asDate(place.visitedOn),
    });
  }

  await clearBlobs();
  for (const key of [...objectUrls.keys()]) forgetUrl(key);

  const media = Array.isArray(body.media) ? body.media : [];
  for (const raw of media) {
    const item = raw as Record<string, unknown>;
    const id = asText(item.id, 80);
    const mime = asText(item.mime, 80);
    const kind = item.kind === "video" ? "video" : item.kind === "photo" ? "photo" : null;
    if (!id || !mime || !kind) continue;
    const staticSrc = relativeStaticPath(asOptionalText(item.staticSrc, 240));
    const staticPoster = relativeStaticPath(asOptionalText(item.staticPoster, 240));
    next.media.push({
      id,
      postId: asOptionalText(item.postId, 80),
      gearId: asOptionalText(item.gearId, 80),
      kind,
      mime,
      filename: asOptionalText(item.filename, 180),
      width: typeof item.width === "number" ? item.width : null,
      height: typeof item.height === "number" ? item.height : null,
      duration: typeof item.duration === "number" ? item.duration : null,
      sortOrder: typeof item.sortOrder === "number" ? item.sortOrder : 0,
      staticSrc,
      staticPoster,
      caption: asOptionalText(item.caption),
      place: asOptionalText(item.place),
      lat: typeof item.lat === "number" ? item.lat : null,
      lng: typeof item.lng === "number" ? item.lng : null,
    });
    if (!staticSrc && typeof item.bytesBase64 === "string" && item.bytesBase64) {
      await putBlob(id, base64ToBlob(item.bytesBase64, mime));
    }
    if (!staticPoster && typeof item.posterBase64 === "string" && item.posterBase64) {
      await putBlob(`${id}:poster`, base64ToBlob(item.posterBase64, asText(item.posterMime, 80) || "image/jpeg"));
    }
  }

  await writeState(next);
}
