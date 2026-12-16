/**
 * Pure TypeScript Web Audio & DSP utilities (no @/ path aliases -> unit-testable in Node).
 * Powers Audio Cutter, Key & BPM Finder, Slowed & Reverb Generator, and Hum-to-Song WAV recording.
 */

export interface KeyBpmAnalysisResult {
  bpm: number;
  halfBpm: number;
  doubleBpm: number;
  key: string;
  scale: "Major" | "Minor";
  fullKey: string;
  camelot: string;
  confidence: number; // 0..100
  energy: number; // 0..100
  durationSeconds: number;
}

const NOTE_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"] as const;

// Krumhansl-Schmuckler tonal key profiles
const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

const CAMELOT_MAJOR = ["8B", "3B", "10B", "5B", "12B", "7B", "2B", "9B", "4B", "11B", "6B", "1B"] as const;
const CAMELOT_MINOR = ["5A", "12A", "7A", "2A", "9A", "4A", "11A", "6A", "1A", "8A", "3A", "10A"] as const;

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i += 1) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

/**
 * Encodes raw float32 channel arrays (-1..1) into a standard 16-bit PCM WAV ArrayBuffer.
 */
export function encodePcmToWavBuffer(
  channels: Float32Array[],
  sampleRate: number,
): ArrayBuffer {
  const numChannels = Math.max(1, channels.length);
  const frameCount = channels[0]?.length || 0;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = frameCount * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // 16-bit
  writeString(view, 36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < frameCount; i += 1) {
    for (let ch = 0; ch < numChannels; ch += 1) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i] || 0));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return buffer;
}

export function encodeAudioBufferToWavBlob(audioBuffer: AudioBuffer): Blob {
  const channels: Float32Array[] = [];
  for (let ch = 0; ch < audioBuffer.numberOfChannels; ch += 1) {
    channels.push(audioBuffer.getChannelData(ch));
  }
  const arrayBuffer = encodePcmToWavBuffer(channels, audioBuffer.sampleRate);
  return new Blob([arrayBuffer], { type: "audio/wav" });
}

export function trimAudioBuffer(
  audioBuffer: AudioBuffer,
  startSec: number,
  endSec: number,
  fadeInSec: number = 0,
  fadeOutSec: number = 0,
): AudioBuffer {
  const sr = audioBuffer.sampleRate;
  const startSample = Math.max(0, Math.min(audioBuffer.length - 1, Math.floor(startSec * sr)));
  const endSample = Math.max(startSample + 1, Math.min(audioBuffer.length, Math.floor(endSec * sr)));
  const newLength = endSample - startSample;
  const ctx = new OfflineAudioContext(audioBuffer.numberOfChannels, newLength, sr);
  const out = ctx.createBuffer(audioBuffer.numberOfChannels, newLength, sr);

  const fadeInSamples = Math.min(Math.floor(Math.max(0, fadeInSec) * sr), Math.floor(newLength / 2));
  const fadeOutSamples = Math.min(Math.floor(Math.max(0, fadeOutSec) * sr), Math.floor(newLength / 2));

  for (let ch = 0; ch < audioBuffer.numberOfChannels; ch += 1) {
    const src = audioBuffer.getChannelData(ch);
    const dst = out.getChannelData(ch);
    for (let i = 0; i < newLength; i += 1) {
      let gain = 1;
      if (fadeInSamples > 0 && i < fadeInSamples) {
        gain *= i / fadeInSamples;
      }
      if (fadeOutSamples > 0 && i >= newLength - fadeOutSamples) {
        gain *= (newLength - i) / fadeOutSamples;
      }
      dst[i] = src[startSample + i] * gain;
    }
  }
  return out;
}

/**
 * Creates a deterministic stereo synthetic hall impulse response for Web Audio ConvolverNode.
 */
export function buildReverbImpulse(
  ctx: BaseAudioContext,
  decaySeconds: number,
  damping: number = 0.55,
): AudioBuffer {
  const sr = ctx.sampleRate;
  const length = Math.max(sr * 0.4, Math.floor(sr * Math.min(8, Math.max(0.5, decaySeconds))));
  const impulse = ctx.createBuffer(2, length, sr);
  let seed = 133791;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };
  for (let ch = 0; ch < 2; ch += 1) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i += 1) {
      const progress = i / length;
      const env = Math.pow(1 - progress, 2.4);
      const raw = nextRand();
      lp = lp * damping + raw * (1 - damping);
      data[i] = lp * env;
    }
  }
  return impulse;
}

export async function renderSlowedReverbBuffer(
  sourceBuffer: AudioBuffer,
  options: {
    speedRate: number; // 0.65 .. 1.35
    reverbWet: number; // 0 .. 0.85
    reverbDecay: number; // 1.0 .. 6.0 seconds
    warmthFilterHz?: number; // e.g. 6000..18000
  },
): Promise<AudioBuffer> {
  const rate = Math.max(0.55, Math.min(1.5, options.speedRate));
  const wet = Math.max(0, Math.min(0.85, options.reverbWet));
  const decay = Math.max(0.6, Math.min(6.5, options.reverbDecay));
  const tailSeconds = wet > 0.02 ? Math.min(3.5, decay * 0.65) : 0.1;
  const sr = sourceBuffer.sampleRate;
  const outLength = Math.ceil((sourceBuffer.duration / rate + tailSeconds) * sr);
  const offline = new OfflineAudioContext(2, Math.max(sr, outLength), sr);

  const src = offline.createBufferSource();
  src.buffer = sourceBuffer;
  src.playbackRate.value = rate;

  const filter = offline.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = options.warmthFilterHz || 14000;

  const dryGain = offline.createGain();
  dryGain.gain.value = 1 - wet * 0.35;

  const wetGain = offline.createGain();
  wetGain.gain.value = wet;

  const convolver = offline.createConvolver();
  convolver.buffer = buildReverbImpulse(offline, decay, 0.6);

  const master = offline.createGain();
  master.gain.value = 0.92;

  src.connect(filter);
  filter.connect(dryGain);
  dryGain.connect(master);

  filter.connect(convolver);
  convolver.connect(wetGain);
  wetGain.connect(master);

  master.connect(offline.destination);
  src.start(0);

  return offline.startRendering();
}

function pearsonCorrelation(a: number[], b: number[]): number {
  const n = a.length;
  let meanA = 0;
  let meanB = 0;
  for (let i = 0; i < n; i += 1) {
    meanA += a[i];
    meanB += b[i];
  }
  meanA /= n;
  meanB /= n;
  let num = 0;
  let denA = 0;
  let denB = 0;
  for (let i = 0; i < n; i += 1) {
    const da = a[i] - meanA;
    const db = b[i] - meanB;
    num += da * db;
    denA += da * da;
    denB += db * db;
  }
  const den = Math.sqrt(denA * denB);
  return den > 0 ? num / den : 0;
}

function goertzelPower(samples: Float32Array, start: number, len: number, freq: number, sampleRate: number): number {
  const omega = (2 * Math.PI * freq) / sampleRate;
  const coeff = 2 * Math.cos(omega);
  let s0 = 0;
  let s1 = 0;
  let s2 = 0;
  const end = Math.min(samples.length, start + len);
  for (let i = start; i < end; i += 1) {
    s0 = samples[i] + coeff * s1 - s2;
    s2 = s1;
    s1 = s0;
  }
  return s1 * s1 + s2 * s2 - coeff * s1 * s2;
}

/**
 * Pure-JS BPM (onset-flux autocorrelation) and Musical Key (Goertzel 12-pitch chroma + Krumhansl-Schmuckler) analyzer.
 */
export function detectBpmAndKeyFromSamples(
  monoSamples: Float32Array,
  sampleRate: number,
): KeyBpmAnalysisResult {
  const durationSeconds = monoSamples.length / Math.max(1, sampleRate);
  if (monoSamples.length < sampleRate * 0.5) {
    return {
      bpm: 120,
      halfBpm: 60,
      doubleBpm: 240,
      key: "C",
      scale: "Major",
      fullKey: "C Major",
      camelot: "8B",
      confidence: 0,
      energy: 0,
      durationSeconds,
    };
  }

  // Analyze up to 60s from the middle of the track for speed + accuracy
  const maxSamples = Math.min(monoSamples.length, Math.floor(sampleRate * 60));
  const offset = Math.floor((monoSamples.length - maxSamples) / 2);
  const slice = monoSamples.subarray(offset, offset + maxSamples);

  // 1. RMS Energy
  let sumSq = 0;
  for (let i = 0; i < slice.length; i += 4) {
    sumSq += slice[i] * slice[i];
  }
  const rms = Math.sqrt(sumSq / Math.max(1, Math.floor(slice.length / 4)));
  const energy = Math.min(100, Math.round(rms * 320));

  // 2. Onset envelope & autocorrelation BPM (60..190 BPM)
  const hop = Math.max(256, Math.round(sampleRate * 0.01)); // ~10ms frames
  const envLen = Math.floor(slice.length / hop);
  const energies = new Float32Array(envLen);
  for (let f = 0; f < envLen; f += 1) {
    let e = 0;
    const base = f * hop;
    for (let i = 0; i < hop; i += 2) {
      const s = slice[base + i];
      e += s * s;
    }
    energies[f] = Math.sqrt(e / (hop / 2));
  }
  const onset = new Float32Array(envLen);
  for (let f = 1; f < envLen; f += 1) {
    onset[f] = Math.max(0, energies[f] - energies[f - 1]);
  }

  const framesPerSec = sampleRate / hop;
  const minLag = Math.max(1, Math.floor((60 / 185) * framesPerSec));
  const maxLag = Math.min(envLen - 2, Math.ceil((60 / 62) * framesPerSec));

  let bestLag = Math.round((60 / 120) * framesPerSec);
  let bestScore = -1;
  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let corr = 0;
    const count = envLen - lag;
    for (let i = 0; i < count; i += 1) {
      corr += onset[i] * onset[i + lag];
    }
    // Slight perceptual weight favoring 85..155 BPM to reduce octave ambiguity
    const candidateBpm = (60 * framesPerSec) / lag;
    const prior = 1 - Math.abs(candidateBpm - 118) / 260;
    const score = (corr / Math.max(1, count)) * Math.max(0.65, prior);
    if (score > bestScore) {
      bestScore = score;
      bestLag = lag;
    }
  }

  let bpm = Math.round((60 * framesPerSec) / bestLag);
  if (bpm < 65) bpm *= 2;
  if (bpm > 185) bpm = Math.round(bpm / 2);

  // 3. 12-pitch-class chroma via Goertzel across octaves C3..B5
  const chroma = new Array<number>(12).fill(0);
  const winLen = Math.min(4096, slice.length);
  const numWindows = Math.min(18, Math.max(1, Math.floor(slice.length / winLen)));
  const step = Math.max(1, Math.floor((slice.length - winLen) / Math.max(1, numWindows)));

  for (let w = 0; w < numWindows; w += 1) {
    const start = w * step;
    for (let pc = 0; pc < 12; pc += 1) {
      let pitchEnergy = 0;
      for (const octave of [3, 4, 5]) {
        const midi = (octave + 1) * 12 + pc; // C4 = 60
        const freq = 440 * Math.pow(2, (midi - 69) / 12);
        pitchEnergy += goertzelPower(slice, start, winLen, freq, sampleRate);
      }
      chroma[pc] += Math.sqrt(Math.max(0, pitchEnergy));
    }
  }

  let bestKeyIdx = 0;
  let bestScale: "Major" | "Minor" = "Major";
  let bestCorr = -Infinity;
  let secondBestCorr = -Infinity;

  for (let root = 0; root < 12; root += 1) {
    const rotated = chroma.map((_, i) => chroma[(i + root) % 12]);
    const majCorr = pearsonCorrelation(rotated, MAJOR_PROFILE);
    const minCorr = pearsonCorrelation(rotated, MINOR_PROFILE);

    for (const [corrVal, scale] of [
      [majCorr, "Major"] as const,
      [minCorr, "Minor"] as const,
    ]) {
      if (corrVal > bestCorr) {
        secondBestCorr = bestCorr;
        bestCorr = corrVal;
        bestKeyIdx = root;
        bestScale = scale;
      } else if (corrVal > secondBestCorr) {
        secondBestCorr = corrVal;
      }
    }
  }

  const key = NOTE_NAMES[bestKeyIdx];
  const camelot = bestScale === "Major" ? CAMELOT_MAJOR[bestKeyIdx] : CAMELOT_MINOR[bestKeyIdx];
  const gap = Math.max(0, bestCorr - Math.max(0, secondBestCorr));
  const confidence = Math.min(99, Math.max(42, Math.round(52 + bestCorr * 38 + gap * 40)));

  return {
    bpm,
    halfBpm: Math.round(bpm / 2),
    doubleBpm: bpm * 2,
    key,
    scale: bestScale,
    fullKey: `${key} ${bestScale}`,
    camelot,
    confidence,
    energy,
    durationSeconds,
  };
}

export function extractWaveformPeaks(audioBuffer: AudioBuffer, bars: number = 96): number[] {
  const ch0 = audioBuffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(ch0.length / bars));
  const peaks: number[] = [];
  let maxPeak = 0.01;
  for (let i = 0; i < bars; i += 1) {
    const start = i * blockSize;
    let peak = 0;
    const stride = Math.max(1, Math.floor(blockSize / 64));
    for (let j = 0; j < blockSize && start + j < ch0.length; j += stride) {
      const v = Math.abs(ch0[start + j]);
      if (v > peak) peak = v;
    }
    peaks.push(peak);
    if (peak > maxPeak) maxPeak = peak;
  }
  return peaks.map((p) => Math.max(0.06, p / maxPeak));
}
