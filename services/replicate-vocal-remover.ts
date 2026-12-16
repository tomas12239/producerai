import { assertSafeRemoteMediaUrl } from "@/lib/safe-remote-media-url";
import {
  buildVocalRemoverTracks,
  extractKieVocalOutputMap,
  type VocalRemoverMode,
  type VocalRemoverTrack,
} from "@/lib/vocal-remover-parser";

const KIE_API_BASE = (process.env.KIE_API_BASE_URL || "https://kieai.erweima.ai").replace(/\/$/, "");

export type { VocalRemoverMode, VocalRemoverTrack };

export type ReplicatePrediction = {
  id: string;
  status: "starting" | "processing" | "succeeded" | "failed" | "canceled";
  output?: Record<string, string | null> | null;
  error?: string | null;
};

function getKieApiKey() {
  const token = (process.env.KIE_API_KEY || process.env.SUNO_API_KEY || "").trim();
  if (!token) throw new Error("service_not_configured");
  return token;
}

function getCallbackUrl() {
  const configured = process.env.AI_VOCAL_REMOVER_WEBHOOK_URL?.trim();
  if (configured) return configured;
  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art").replace(/\/$/, "");
  return `${baseUrl}/api/ping`;
}

async function kieVocalRequest(path: string, init?: RequestInit) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch(`${KIE_API_BASE}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${getKieApiKey()}`,
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(init?.headers || {}),
      },
      signal: controller.signal,
      cache: "no-store",
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new Error("service_not_configured");
      if (response.status === 402) throw new Error("provider_balance_required");
      if (response.status === 429) throw new Error("provider_rate_limited");
      throw new Error(typeof payload?.msg === "string" && payload.msg ? payload.msg : "provider_failed");
    }
    const code = Number(payload?.code ?? 200);
    if (code !== 200) {
      if (code === 401 || code === 403) throw new Error("service_not_configured");
      if (code === 402) throw new Error("provider_balance_required");
      if (code === 429 || code === 408) throw new Error("provider_rate_limited");
      throw new Error(typeof payload?.msg === "string" && payload.msg ? payload.msg : "provider_failed");
    }
    return payload;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new Error("provider_timeout");
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function createVocalRemoverPrediction(input: {
  sourceUrl: string;
  mode: VocalRemoverMode;
}): Promise<ReplicatePrediction> {
  assertSafeRemoteMediaUrl(input.sourceUrl);
  const payload = await kieVocalRequest("/api/v1/vocal-removal/generate", {
    method: "POST",
    body: JSON.stringify({
      audioUrl: input.sourceUrl,
      type: input.mode === "split_stem" ? "split_stem" : "separate_vocal",
      callBackUrl: getCallbackUrl(),
    }),
  });
  const taskId = typeof payload?.data?.taskId === "string" ? payload.data.taskId.trim() : "";
  if (!taskId) throw new Error("provider_failed");
  return { id: taskId, status: "processing" };
}

export async function getVocalRemoverPrediction(predictionId: string): Promise<ReplicatePrediction> {
  if (!/^[a-zA-Z0-9_-]{6,128}$/.test(predictionId)) throw new Error("provider_failed");
  const payload = await kieVocalRequest(`/api/v1/vocal-removal/record-info?taskId=${encodeURIComponent(predictionId)}`, {
    method: "GET",
  });
  const data = payload?.data;
  if (!data || typeof data !== "object") {
    return { id: predictionId, status: "processing" };
  }

  const flag = String(data.successFlag || data.status || "").toUpperCase();
  if (flag === "SUCCESS" || flag === "COMPLETED") {
    return {
      id: predictionId,
      status: "succeeded",
      output: extractKieVocalOutputMap(data.response),
    };
  }
  if (flag.includes("FAIL") || flag.includes("ERROR") || flag.includes("EXCEPTION")) {
    return {
      id: predictionId,
      status: "failed",
      error: typeof data.errorMessage === "string" ? data.errorMessage : "provider_failed",
    };
  }
  return { id: predictionId, status: "processing" };
}

export async function cancelVocalRemoverPrediction(_predictionId: string) {
  // Kie vocal removal tasks do not expose a cancel endpoint; credits are refunded server-side on failure.
}

export function parseVocalRemoverTracks(
  output: ReplicatePrediction["output"],
  mode: VocalRemoverMode,
): VocalRemoverTrack[] {
  return buildVocalRemoverTracks(output, mode, assertSafeRemoteMediaUrl);
}
