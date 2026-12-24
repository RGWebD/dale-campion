
const IMAGE_EXT = /\.(jpe?g|png|webp|gif|heic|heif|bmp)$/i;
const VIDEO_EXT = /\.(mp4|mov|webm|m4v)$/i;

export function classifyFile(file: File): "photo" | "video" | null {
  const type = file.type.toLowerCase();
  if (type.startsWith("image/") || IMAGE_EXT.test(file.name)) return "photo";
  if (type.startsWith("video/") || VIDEO_EXT.test(file.name)) return "video";
  return null;
}

export function sectionFromPath(pathname: string): string {
  if (pathname.startsWith("/parks")) return "parks";
  if (pathname.startsWith("/overseas")) return "overseas";
  if (pathname.startsWith("/nancy")) return "nancy";
  if (pathname.startsWith("/motorcycle")) return "motorcycle";
  if (pathname.startsWith("/family")) return "family";
  if (pathname.startsWith("/c/")) return decodeURIComponent(pathname.slice(3));
  return "journal";
}

export function defaultTitle(photos: number, videos: number, body: string): string {
  if (body.trim()) return "Journal entry";
  if (photos > 0 && videos > 0) return "Photographs and film";
  if (videos > 1) return "Short films";
  if (videos === 1) return "Short film";
  if (photos > 1) return "Photographs";
  if (photos === 1) return "Photograph";
  return "Untitled entry";
}

export function mimeFromFile(file: File): string {
  if (file.type) return file.type;
  const name = file.name.toLowerCase();
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".gif")) return "image/gif";
  if (name.endsWith(".heic")) return "image/heic";
  if (name.endsWith(".heif")) return "image/heif";
  if (name.endsWith(".webm")) return "video/webm";
  if (name.endsWith(".mov")) return "video/quicktime";
  if (name.endsWith(".mp4") || name.endsWith(".m4v")) return "video/mp4";
  if (classifyFile(file) === "video") return "video/mp4";
  return "image/jpeg";
}
