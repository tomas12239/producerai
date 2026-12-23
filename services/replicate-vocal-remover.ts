import { assertSafeRemoteMediaUrl } from "@/lib/safe-remote-media-url";
import {
  buildVocalRemoverTracks,
  extractKieVocalOutputMap,
  type VocalRemoverMode,
  type VocalRemoverTrack,
} from "@/lib/vocal-remover-parser";

const REPLICATE_API_BASE = "https://api.replicate.com/v1";
const REPLICATE_DEMUCS_VERSION =
  process.env.REPLICATE_DEMUCS_VERSION?.trim() ||
  "25a173108cff36ef9f80f854c162d01df9e6528be175794b81158fa03836d953";
const KIE_API_BASE = (process.env.KIE_API_BASE_URL || "https://kieai.erweima.ai").replace(/\/$/, "");

export type VocalRemoverProvider = "replicate" | "kie";
export type { VocalRemoverMode, VocalRemoverTrack };

export type ReplicatePrediction = {
  id: string;
  provider?: VocalRemoverProvider;
  status: "starting" | "processing" | "succeeded" | "failed" | "canceled";
  output?: Record<string, string | null> | null;
  error?: string | null;
};

function getReplicateToken() {
  const token = (process.env.REPLICATE_API_TOKEN || "").trim();
  if (!token) throw new Error("service_not_configured");
  return token;
}

function getKieApiKey() {
  const token = (process.env.KIE_API_KEY || process.env.SUNO_API_KEY || "").trim();
  if (!token) throw new Error("service_not_configured");
  return token;
}

async function replicateRequest(path: string, init?: RequestInit) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch(`${REPLICATE_API_BASE}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${getReplicateToken()}`,
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": "producerai/1.0",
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
      throw new Error(typeof payload?.detail === "string" && payload.detail ? payload.detail : "provider_failed");
    }
    return payload;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new Error("provider_timeout");
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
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

/**
 * Primary engine: Replicate Meta Hybrid Transformer Demucs (cjwbw/demucs).
 * Open-source DSP/AI audio source separation with ZERO commercial-song copyright rejections:
 * - separate_vocal -> htdemucs (stem="vocals") -> Vocals + Instrumental (~4s)
 * - split_stem     -> htdemucs_6s -> Vocals, Drums, Bass, Guitar, Piano, Other (~11s)
 */
export async function createVocalRemoverPrediction(input: {
  sourceUrl: string;
  mode: VocalRemoverMode;
}): Promise<ReplicatePrediction> {
  assertSafeRemoteMediaUrl(input.sourceUrl);
  const demucsInput: Record<string, unknown> =
    input.mode === "split_stem"
      ? {
          audio: input.sourceUrl,
          model_name: "htdemucs_6s",
          output_format: "mp3",
          mp3_bitrate: 192,
        }
      : {
          audio: input.sourceUrl,
          model_name: "htdemucs",
          stem: "vocals",
          output_format: "mp3",
          mp3_bitrate: 192,
        };

  const payload = await replicateRequest("/predictions", {
    method: "POST",
    body: JSON.stringify({
      version: REPLICATE_DEMUCS_VERSION,
      input: demucsInput,
    }),
  });
  const id = typeof payload?.id === "string" ? payload.id.trim() : "";
  if (!id) throw new Error("provider_failed");
  return {
    id,
    provider: "replicate",
    status: payload.status || "starting",
  };
}

export async function getVocalRemoverPrediction(
  predictionId: string,
  provider: VocalRemoverProvider = "replicate",
): Promise<ReplicatePrediction> {
  if (!/^[a-zA-Z0-9_-]{6,128}$/.test(predictionId)) throw new Error("provider_failed");

  if (provider === "kie") {
    const payload = await kieVocalRequest(`/api/v1/vocal-removal/record-info?taskId=${encodeURIComponent(predictionId)}`, {
      method: "GET",
    });
    const data = payload?.data;
    if (!data || typeof data !== "object") {
      return { id: predictionId, provider: "kie", status: "processing" };
    }
    const flag = String(data.successFlag || data.status || "").toUpperCase();
    if (flag === "SUCCESS" || flag === "COMPLETED") {
      return {
        id: predictionId,
        provider: "kie",
        status: "succeeded",
        output: extractKieVocalOutputMap(data.response),
      };
    }
    if (flag.includes("FAIL") || flag.includes("ERROR") || flag.includes("EXCEPTION")) {
      return {
        id: predictionId,
        provider: "kie",
        status: "failed",
        error: typeof data.errorMessage === "string" ? data.errorMessage : "provider_failed",
      };
    }
    return { id: predictionId, provider: "kie", status: "processing" };
  }

  const payload = await replicateRequest(`/predictions/${encodeURIComponent(predictionId)}`, {
    method: "GET",
  });
  const status = String(payload?.status || "processing").toLowerCase();
  if (status === "succeeded") {
    const output = payload?.output && typeof payload.output === "object"
      ? (payload.output as Record<string, string | null>)
      : null;
    return { id: predictionId, provider: "replicate", status: "succeeded", output };
  }
  if (status === "failed" || status === "canceled") {
    return {
      id: predictionId,
      provider: "replicate",
      status: status === "canceled" ? "canceled" : "failed",
      error: typeof payload?.error === "string" ? payload.error : "provider_failed",
    };
  }
  return {
    id: predictionId,
    provider: "replicate",
    status: status === "starting" ? "starting" : "processing",
  };
}

export async function cancelVocalRemoverPrediction(
  predictionId: string,
  provider: VocalRemoverProvider = "replicate",
) {
  if (provider !== "replicate" || !/^[a-zA-Z0-9_-]{6,128}$/.test(predictionId)) return;
  await replicateRequest(`/predictions/${encodeURIComponent(predictionId)}/cancel`, {
    method: "POST",
  }).catch(() => undefined);
}

export function parseVocalRemoverTracks(
  output: ReplicatePrediction["output"],
  mode: VocalRemoverMode,
): VocalRemoverTrack[] {
  return buildVocalRemoverTracks(output, mode, assertSafeRemoteMediaUrl);
}
