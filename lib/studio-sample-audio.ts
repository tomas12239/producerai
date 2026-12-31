export const STUDIO_SAMPLE_AUDIO_URL = "/audio/showworks/3.mp3";
export const STUDIO_SAMPLE_AUDIO_FILENAME = "producer-ai-sample.mp3";

const SAMPLE_AUDIO_CTA_LABELS: Record<string, { idle: string; loading: string }> = {
  en: { idle: "Try Sample Audio (9s MP3)", loading: "Loading sample audio..." },
  de: { idle: "Beispiel-Audio testen (9s MP3)", loading: "Beispiel-Audio wird geladen..." },
  es: { idle: "Probar audio de ejemplo (9s MP3)", loading: "Cargando audio de ejemplo..." },
  fr: { idle: "Essayer l'audio d'exemple (9s MP3)", loading: "Chargement de l'exemple..." },
  it: { idle: "Prova audio di esempio (9s MP3)", loading: "Caricamento audio di esempio..." },
  ja: { idle: "サンプル音声で試す (9秒 MP3)", loading: "サンプル音声を読み込み中..." },
  ko: { idle: "샘플 오디오로 바로 체험 (9초 MP3)", loading: "샘플 오디오 불러오는 중..." },
  nl: { idle: "Probeer voorbeeld-audio (9s MP3)", loading: "Voorbeeld-audio laden..." },
  "pt-br": { idle: "Testar áudio de exemplo (9s MP3)", loading: "Carregando áudio de exemplo..." },
  th: { idle: "ลองใช้เสียงตัวอย่าง (9 วินาที MP3)", loading: "กำลังโหลดเสียงตัวอย่าง..." },
  ar: { idle: "جرّب مقطعًا صوتيًا تجريبيًا (9 ثوانٍ MP3)", loading: "جارٍ تحميل المقطع التجريبي..." },
};

export function getSampleAudioCtaCopy(locale: string): { idle: string; loading: string } {
  const normalized = (locale || "en").trim().toLowerCase();
  if (SAMPLE_AUDIO_CTA_LABELS[normalized]) {
    return SAMPLE_AUDIO_CTA_LABELS[normalized];
  }
  const base = normalized.split("-")[0];
  return SAMPLE_AUDIO_CTA_LABELS[base] || SAMPLE_AUDIO_CTA_LABELS.en;
}

export async function fetchSampleStudioAudioFile(timeoutMs = 15_000): Promise<File> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(STUDIO_SAMPLE_AUDIO_URL, {
      signal: controller.signal,
      cache: "force-cache",
    });
    if (!response.ok) {
      throw new Error(`sample_audio_http_${response.status}`);
    }
    const blob = await response.blob();
    if (!blob.size) {
      throw new Error("sample_audio_empty");
    }
    return new File([blob], STUDIO_SAMPLE_AUDIO_FILENAME, {
      type: blob.type || "audio/mpeg",
    });
  } finally {
    window.clearTimeout(timer);
  }
}
