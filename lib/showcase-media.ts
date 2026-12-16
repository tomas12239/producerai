const SHOWCASE_ARTWORK_FALLBACKS = [
  "/imgs/music/1.jpeg",
  "/imgs/music/2.jpeg",
  "/imgs/music/3.jpeg",
  "/imgs/music/4.jpeg",
  "/imgs/music/5.jpeg",
  "/imgs/music/6.jpeg",
] as const;

const SHOWCASE_AUDIO_TRACKS = [
  "/audio/music-gallery/1.mp3",
  "/audio/music-gallery/2.mp3",
  "/audio/music-gallery/3.mp3",
  "/audio/music-gallery/4.mp3",
  "/audio/music-gallery/5.mp3",
  "/audio/music-gallery/6.mp3",
] as const;

function resolveShowcaseIndex(image: string | undefined, fallbackIndex: number): number {
  const match = image?.match(/\/imgs\/useshowcases\/(\d+)\./);
  if (match) {
    const parsed = Number(match[1]);
    if (Number.isInteger(parsed) && parsed >= 1) {
      return (parsed - 1) % SHOWCASE_ARTWORK_FALLBACKS.length;
    }
  }
  const safe = Number.isInteger(fallbackIndex) && fallbackIndex >= 0 ? fallbackIndex : 0;
  return safe % SHOWCASE_ARTWORK_FALLBACKS.length;
}

/**
 * Map legacy template `/imgs/useshowcases/*.webp` stock photos (headshots,
 * landscapes, medicine pill) to real Producer AI music cover artwork without
 * touching localized landing JSON files.
 */
export function resolveShowcaseArtwork(image: string | undefined, index: number): string {
  if (image && !image.includes("/imgs/useshowcases/")) {
    return image;
  }
  return SHOWCASE_ARTWORK_FALLBACKS[resolveShowcaseIndex(image, index)];
}

export function resolveShowcaseAudio(image: string | undefined, index: number): string {
  return SHOWCASE_AUDIO_TRACKS[resolveShowcaseIndex(image, index)];
}
