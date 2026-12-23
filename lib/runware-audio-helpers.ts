export const RUNWARE_AUDIO_TASK_PREFIX = "runware:";
export const RUNWARE_FALLBACK_PENDING_TASK_ID = "runware:pending";

export function isRunwareAudioTaskId(taskId?: string | null): boolean {
  return typeof taskId === "string" && taskId.startsWith(RUNWARE_AUDIO_TASK_PREFIX);
}

export function extractRunwareAudioTaskUuid(taskId?: string | null): string {
  if (!isRunwareAudioTaskId(taskId)) return "";
  const raw = String(taskId).slice(RUNWARE_AUDIO_TASK_PREFIX.length).trim();
  return raw === "pending" ? "" : raw;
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
    msg.includes("copyright") ||
    msg.includes("catalog")
  );
}
