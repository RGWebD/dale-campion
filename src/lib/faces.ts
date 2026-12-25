import { assetUrl } from "./paths";
import { saveFaces } from "./store";
import type { DetectedFace, MediaItem } from "./types";

// Detection runs entirely in this browser. No photograph or face data is uploaded.
type FaceApi = typeof import("@vladmandic/face-api");
let ready: Promise<FaceApi> | null = null;

function loadFaceApi(): Promise<FaceApi> {
  ready ??= (async () => {
    const api = await import("@vladmandic/face-api");
    const url = assetUrl("models");
    await Promise.all([
      api.nets.ssdMobilenetv1.loadFromUri(url),
      api.nets.faceLandmark68Net.loadFromUri(url),
      api.nets.faceRecognitionNet.loadFromUri(url),
    ]);
    return api;
  })().catch((error) => {
    ready = null;
    throw error;
  });
  return ready;
}

export async function scanPhotos(items: MediaItem[], onProgress: (done: number) => void): Promise<number> {
  const api = await loadFaceApi();
  const options = new api.SsdMobilenetv1Options({ minConfidence: 0.6 });
  let failed = 0;
  for (const [index, item] of items.entries()) {
    try {
      const image = new Image();
      image.src = item.src;
      await image.decode();
      const found = await api.detectAllFaces(image, options).withFaceLandmarks().withFaceDescriptors();
      const { naturalWidth: width, naturalHeight: height } = image;
      const faces: DetectedFace[] = found
        .filter(({ detection }) => detection.box.width >= 36)
        .map(({ detection: { box }, descriptor }) => {
          const size = Math.min(Math.max(box.width, box.height) * 1.35, width, height);
          const left = Math.min(Math.max(0, box.x + box.width / 2 - size / 2), width - size);
          const top = Math.min(Math.max(0, box.y + box.height / 2 - size / 2), height - size);
          return {
            box: [left / width, top / height, size / width, size / height],
            descriptor: Array.from(descriptor),
          };
        });
      await saveFaces(item.id, faces);
    } catch {
      failed += 1;
    }
    onProgress(index + 1);
  }
  return failed;
}
