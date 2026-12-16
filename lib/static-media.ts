// Bump this value whenever a bundled audio file is replaced in place.
export const STATIC_AUDIO_VERSION = "20260727-1";

export function versionStaticAudio(src: string): string {
  return `${src}?v=${STATIC_AUDIO_VERSION}`;
}
