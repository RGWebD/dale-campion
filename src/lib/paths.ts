export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || "./";
  const clean = path.replace(/^\.\//, "").replace(/^\//, "");
  return `${base}${clean}`;
}

export const MEDIA = {
  clip1: assetUrl("media/clip-1.mp4"),
  clip1Poster: assetUrl("media/clip-1-poster.jpg"),
  clip2: assetUrl("media/clip-2.mp4"),
  clip2Poster: assetUrl("media/clip-2-poster.jpg"),
};
