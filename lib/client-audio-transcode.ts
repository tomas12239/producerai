export const DEFAULT_MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const RUNWARE_SAFE_MAX_SECONDS = 300;
export const KIE_MAX_SECONDS = 8 * 60;

const M4A_OR_MP4_EXT = /\.(m4a|mp4|mov|m4v)$/i;
const M4A_OR_MP4_MIME = /^audio\/(mp4|x-m4a|m4a)$|^video\/mp4$/i;

export function needsWavTranscodeForRunware(file: { name?: string; type?: string }): boolean {
  const name = (file.name || "").trim();
  const type = (file.type || "").trim();
  return M4A_OR_MP4_EXT.test(name) || M4A_OR_MP4_MIME.test(type);
}

/**
 * Picks a mono PCM WAV sample rate that guarantees the encoded file stays strictly
 * under maxBytes (default 10 MB) even for a 300s (5-minute) track.
 */
export function chooseTargetWavSampleRate(
  durationSeconds: number,
  maxBytes = DEFAULT_MAX_UPLOAD_BYTES,
): number {
  const safeBudget = Math.max(256 * 1024, maxBytes - 128 * 1024);
  const safeDuration = Math.max(1, durationSeconds);
  const maxSamplesPerSec = Math.floor(safeBudget / (safeDuration * 2));
  if (maxSamplesPerSec >= 24000) return 24000;
  if (maxSamplesPerSec >= 22050) return 22050;
  if (maxSamplesPerSec >= 16000) return 16000;
  if (maxSamplesPerSec >= 12000) return 12000;
  return 8000;
}

export function checkAudioDurationBounds(
  durationSeconds: number,
  options: { minSeconds?: number; maxSeconds?: number } = {},
): "ok" | "unreadable" | "too_short" | "too_long" {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return "unreadable";
  }
  const minSeconds = options.minSeconds ?? 1;
  const maxSeconds = options.maxSeconds ?? KIE_MAX_SECONDS;
  if (durationSeconds < minSeconds) return "too_short";
  if (durationSeconds > maxSeconds) return "too_long";
  return "ok";
}

export function encodeMonoPcm16Wav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }
  return buffer;
}

function downsampleToMono(audioBuffer: AudioBuffer, targetSampleRate: number): Float32Array {
  const numChannels = Math.max(1, audioBuffer.numberOfChannels);
  const srcLen = audioBuffer.length;
  const srcRate = audioBuffer.sampleRate;
  const targetLen = Math.max(1, Math.round((srcLen * targetSampleRate) / srcRate));
  const out = new Float32Array(targetLen);
  const ratio = srcRate / targetSampleRate;
  const channels = Array.from({ length: numChannels }, (_, idx) =>
    audioBuffer.getChannelData(idx),
  );

  for (let i = 0; i < targetLen; i += 1) {
    const srcPos = i * ratio;
    const idx0 = Math.min(srcLen - 1, Math.floor(srcPos));
    const idx1 = Math.min(srcLen - 1, idx0 + 1);
    const frac = srcPos - idx0;
    let sum = 0;
    for (let ch = 0; ch < numChannels; ch += 1) {
      const data = channels[ch];
      sum += data[idx0] * (1 - frac) + data[idx1] * frac;
    }
    out[i] = sum / numChannels;
  }
  return out;
}

export function readClientAudioDuration(file: File): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const audio = document.createElement("audio");
    const timer = window.setTimeout(() => finish(false), 12_000);
    const finish = (ok: boolean) => {
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      if (ok && Number.isFinite(audio.duration) && audio.duration > 0) {
        resolve(audio.duration);
      } else {
        reject(new Error("unreadable_audio"));
      }
    };
    audio.preload = "metadata";
    audio.onloadedmetadata = () => finish(true);
    audio.onerror = () => finish(false);
    audio.src = url;
  });
}

export async function transcodeFileToCompactWav(
  file: File,
  maxBytes = DEFAULT_MAX_UPLOAD_BYTES,
): Promise<{ file: File; duration: number }> {
  const AudioCtx =
    window.AudioContext ||
    (window as typeof window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) {
    throw new Error("audio_context_unavailable");
  }
  const ctx = new AudioCtx();
  try {
    const arrayBuffer = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const duration = decoded.duration;
    const targetRate = chooseTargetWavSampleRate(duration, maxBytes);
    const mono = downsampleToMono(decoded, targetRate);
    const wavBuffer = encodeMonoPcm16Wav(mono, targetRate);
    if (wavBuffer.byteLength >= maxBytes) {
      throw new Error("transcoded_audio_too_large");
    }
    const baseName = file.name.replace(/\.[^.]+$/, "") || "audio";
    const wavFile = new File([wavBuffer], `${baseName}.wav`, {
      type: "audio/wav",
    });
    return { file: wavFile, duration };
  } finally {
    if (ctx.state !== "closed") {
      await ctx.close().catch(() => {});
    }
  }
}

export type PreparedAudioResult =
  | { ok: true; file: File; duration: number; transcoded: boolean }
  | {
      ok: false;
      reason: "too_large" | "too_short" | "too_long" | "unreadable" | "unsupported_format";
      duration?: number;
      minSeconds?: number;
      maxSeconds?: number;
    };

/**
 * Validates audio duration bounds and transparently converts `.m4a`/`.mp4` files to compact
 * mono `.wav` in the browser so both Runware ACE-Step and Kie Suno accept them reliably.
 */
export async function prepareAudioFileForStudio(
  file: File,
  options: {
    maxBytes?: number;
    minSeconds?: number;
    maxSeconds?: number;
    transcodeM4aMp4?: boolean;
  } = {},
): Promise<PreparedAudioResult> {
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_UPLOAD_BYTES;
  const minSeconds = options.minSeconds ?? 1;
  const maxSeconds = options.maxSeconds ?? KIE_MAX_SECONDS;
  const shouldTranscode =
    (options.transcodeM4aMp4 ?? true) && needsWavTranscodeForRunware(file);

  if (file.size >= maxBytes && !shouldTranscode) {
    return { ok: false, reason: "too_large" };
  }

  let duration: number;
  try {
    duration = await readClientAudioDuration(file);
  } catch {
    if (!shouldTranscode) {
      return { ok: false, reason: "unreadable" };
    }
    try {
      const converted = await transcodeFileToCompactWav(file, maxBytes);
      const bounds = checkAudioDurationBounds(converted.duration, {
        minSeconds,
        maxSeconds,
      });
      if (bounds !== "ok") {
        return {
          ok: false,
          reason: bounds,
          duration: converted.duration,
          minSeconds,
          maxSeconds,
        };
      }
      return { ok: true, file: converted.file, duration: converted.duration, transcoded: true };
    } catch {
      return { ok: false, reason: "unsupported_format" };
    }
  }

  const bounds = checkAudioDurationBounds(duration, { minSeconds, maxSeconds });
  if (bounds !== "ok") {
    return { ok: false, reason: bounds, duration, minSeconds, maxSeconds };
  }

  if (shouldTranscode) {
    try {
      const converted = await transcodeFileToCompactWav(file, maxBytes);
      return {
        ok: true,
        file: converted.file,
        duration: converted.duration || duration,
        transcoded: true,
      };
    } catch {
      return { ok: false, reason: "unsupported_format", duration };
    }
  }

  return { ok: true, file, duration, transcoded: false };
}
