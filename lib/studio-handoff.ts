/**
 * Cross-tool Studio Handoff Bridge (pure TS, no path aliases).
 * Lets users pass generated tracks, stems, or lyrics seamlessly between Studio tools
 * via sessionStorage without re-uploading files.
 */

export type StudioHandoffKind = "audio" | "lyrics";

export interface StudioHandoffPayload {
  kind: StudioHandoffKind;
  audioUrl?: string;
  r2Key?: string;
  title?: string;
  duration?: number;
  lyrics?: string;
  style?: string;
  sourceTool?: string;
  targetMode?: string;
  createdAt: number;
}

const STORAGE_KEY = "producerai_studio_handoff_v1";
const HANDOFF_TTL_MS = 15 * 60 * 1000;

export function saveStudioHandoff(
  payload: Omit<StudioHandoffPayload, "createdAt">,
  now: number = Date.now(),
): StudioHandoffPayload | null {
  if (typeof window === "undefined") return null;
  const full: StudioHandoffPayload = { ...payload, createdAt: now };
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(full));
    if (payload.kind === "lyrics" && payload.lyrics) {
      window.localStorage.setItem("pending_lyrics", payload.lyrics);
      window.localStorage.setItem("pending_lyrics_tab", "lyrics");
      if (payload.title) {
        window.localStorage.setItem("pending_lyrics_title", payload.title);
      }
    }
    return full;
  } catch {
    return null;
  }
}

export function parseStudioHandoffRaw(
  raw: string | null,
  expectedKind?: StudioHandoffKind,
  now: number = Date.now(),
): StudioHandoffPayload | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StudioHandoffPayload;
    if (!parsed || typeof parsed !== "object") return null;
    if (!parsed.createdAt || now - parsed.createdAt > HANDOFF_TTL_MS) return null;
    if (expectedKind && parsed.kind !== expectedKind) return null;
    if (parsed.kind === "audio" && !parsed.audioUrl) return null;
    if (parsed.kind === "lyrics" && !parsed.lyrics) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function consumeStudioHandoff(
  expectedKind?: StudioHandoffKind,
): StudioHandoffPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    const parsed = parseStudioHandoffRaw(raw, expectedKind);
    if (parsed) {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return parsed;
    }
    if (expectedKind === "lyrics") {
      const legacyLyrics = window.localStorage.getItem("pending_lyrics");
      if (legacyLyrics) {
        const legacyTitle = window.localStorage.getItem("pending_lyrics_title") || undefined;
        window.localStorage.removeItem("pending_lyrics");
        window.localStorage.removeItem("pending_lyrics_tab");
        window.localStorage.removeItem("pending_lyrics_title");
        return {
          kind: "lyrics",
          lyrics: legacyLyrics,
          title: legacyTitle,
          sourceTool: "ai-lyrics-generator",
          createdAt: Date.now(),
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeAudioFileName(title?: string, fallbackExt = "mp3"): string {
  const clean = (title || "studio-track")
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
  return `${clean || "studio-track"}.${fallbackExt}`;
}

export function buildHandoffAudioCandidates(
  audioUrl: string,
  filename: string,
  r2Key?: string,
): string[] {
  const candidates: string[] = [];
  const cleanKey = (r2Key || "").trim().replace(/^\/+/, "");
  const cleanUrl = (audioUrl || "").trim();

  if (cleanKey.startsWith("generated-music/") && !cleanKey.includes("..") && !cleanKey.includes("\\")) {
    candidates.push(
      `/api/download-music?key=${encodeURIComponent(cleanKey)}&filename=${encodeURIComponent(filename)}&inline=1`,
    );
  }

  if (cleanUrl && /^https:\/\//i.test(cleanUrl)) {
    candidates.push(
      `/api/download-music?url=${encodeURIComponent(cleanUrl)}&filename=${encodeURIComponent(filename)}&inline=1`,
    );
  }

  if (cleanUrl && !candidates.includes(cleanUrl)) {
    candidates.push(cleanUrl);
  }

  return candidates;
}

export async function fetchHandoffAudioAsFile(
  audioUrl: string,
  title?: string,
  r2Key?: string,
): Promise<File> {
  const filename = sanitizeAudioFileName(title, "mp3");
  const candidates = buildHandoffAudioCandidates(audioUrl, filename, r2Key);

  let lastErr: unknown;
  for (const url of candidates) {
    try {
      const res = await fetch(url, { mode: url.startsWith("/") ? "same-origin" : "cors" });
      if (!res.ok) continue;
      const blob = await res.blob();
      if (!blob.size) continue;
      const ext = blob.type.includes("wav") ? "wav" : blob.type.includes("mp4") || blob.type.includes("m4a") ? "m4a" : "mp3";
      return new File([blob], sanitizeAudioFileName(title, ext), {
        type: blob.type || "audio/mpeg",
      });
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("handoff_fetch_failed");
}
