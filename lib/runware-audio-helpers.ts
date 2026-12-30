export const RUNWARE_AUDIO_TASK_PREFIX = "runware:";
export const RUNWARE_FALLBACK_PENDING_TASK_ID = "runware:pending";
export const RUNWARE_AUDIO_MIN_SECONDS = 1;
export const RUNWARE_AUDIO_MAX_SECONDS = 300;
export const EXTEND_AUDIO_MIN_SECONDS = 6;
export const RUNWARE_AUDIO_TASK_TIMEOUT_MS = 5 * 60 * 1000;

const RUNWARE_UNSUPPORTED_AUDIO_EXTS = new Set([
  "m4a",
  "mp4",
  "mov",
  "m4v",
  "webm",
  "aac",
  "3gp",
  "3gpp",
]);

export function isRunwareAudioTaskId(taskId?: string | null): boolean {
  return typeof taskId === "string" && taskId.startsWith(RUNWARE_AUDIO_TASK_PREFIX);
}

export function extractRunwareAudioTaskUuid(taskId?: string | null): string {
  if (!isRunwareAudioTaskId(taskId)) return "";
  const raw = String(taskId).slice(RUNWARE_AUDIO_TASK_PREFIX.length).trim();
  return raw === "pending" ? "" : raw;
}

export function extractAudioUrlExtension(audioUrl?: string | null): string {
  if (!audioUrl) return "";
  try {
    const pathname = new URL(audioUrl.trim()).pathname;
    const lastSeg = pathname.split("/").pop() || "";
    const dot = lastSeg.lastIndexOf(".");
    if (dot < 0) return "";
    return lastSeg.slice(dot + 1).toLowerCase();
  } catch {
    return "";
  }
}

/**
 * Runware ACE-Step `inputs.audio` accepts MP3/WAV/OGG/FLAC URLs and rejects M4A/MP4 containers
 * with `Invalid value for 'inputs[audio]' parameter`.
 */
export function isRunwareCompatibleAudioUrl(audioUrl?: string | null): boolean {
  if (!audioUrl || typeof audioUrl !== "string") return false;
  const trimmed = audioUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  const ext = extractAudioUrlExtension(trimmed);
  if (!ext) return true;
  return !RUNWARE_UNSUPPORTED_AUDIO_EXTS.has(ext);
}

export function validateRunwareAudioInput(input: {
  sourceAudioUrl?: string | null;
  sourceDuration?: number | null;
}):
  | { ok: true }
  | {
      ok: false;
      error:
        | "runware_unsupported_audio_format"
        | "runware_audio_too_long"
        | "runware_audio_too_short";
    } {
  if (!isRunwareCompatibleAudioUrl(input.sourceAudioUrl)) {
    return { ok: false, error: "runware_unsupported_audio_format" };
  }
  if (
    typeof input.sourceDuration === "number" &&
    Number.isFinite(input.sourceDuration)
  ) {
    if (input.sourceDuration < RUNWARE_AUDIO_MIN_SECONDS) {
      return { ok: false, error: "runware_audio_too_short" };
    }
    if (input.sourceDuration > RUNWARE_AUDIO_MAX_SECONDS) {
      return { ok: false, error: "runware_audio_too_long" };
    }
  }
  return { ok: true };
}

export function isRunwareAudioTaskTimedOut(
  updatedAt?: string | null,
  now = Date.now(),
  timeoutMs = RUNWARE_AUDIO_TASK_TIMEOUT_MS,
): boolean {
  if (!updatedAt) return false;
  const updatedMs = Date.parse(updatedAt);
  if (!Number.isFinite(updatedMs)) return false;
  return now - updatedMs >= timeoutMs;
}

export function isCopyrightCatalogRejection(
  errorMessage?: string | null,
  statusCode?: number | null,
): boolean {
  if (statusCode === 413) return true;
  const msg = String(errorMessage || "").toLowerCase();
  if (!msg) return false;
  return (
    msg.includes("existing recording") ||
    msg.includes("matches an existing") ||
    msg.includes("existing work") ||
    msg.includes("audio_matched_existing_work") ||
    msg.includes("audio_catalog_match") ||
    msg.includes("copyright") ||
    msg.includes("catalog")
  );
}
