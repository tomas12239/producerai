/**
 * Paid gating for full MP3 downloads of generated songs.
 *
 * IMPORTANT: Paid gating MUST use `is_recharged` (never `is_pro`), because free
 * trial credits set `is_pro = true` while `is_recharged` is strictly true only
 * after a real paid order exists.
 */
export function canDownloadGeneratedMusic(
  user: { credits?: { is_recharged?: boolean } } | null | undefined,
): boolean {
  return Boolean(user?.credits?.is_recharged);
}

/**
 * Derive a clean fallback song title in Lyrics mode when the user leaves the
 * optional Title input blank, stripping section markers like `[Verse 1]`.
 */
export function deriveFallbackSongTitle(
  lyrics: string | null | undefined,
  fallbackLabel = "Untitled Track",
  maxLength = 48,
): string {
  const lines = (lyrics || "")
    .split(/\r?\n/)
    .map((line) => line.replace(/\[[^\]]*\]/g, "").trim())
    .filter(Boolean);
  const firstLine = lines[0]?.replace(/\s+/g, " ").trim();
  if (!firstLine) {
    return fallbackLabel.slice(0, maxLength);
  }
  return firstLine.slice(0, maxLength).trim() || fallbackLabel.slice(0, maxLength);
}
