import { vocalRemoverSeoLocales } from "./seo-locales";

export type SeoItem = { title: string; description: string };
export type SeoFaq = { question: string; answer: string };

export type VocalRemoverSeoCopy = {
  metadataTitle: string;
  metadataDescription: string;
  heroTitle: string;
  heroDescription: string;
  workflowEyebrow: string;
  workflowTitle: string;
  workflowDescription: string;
  workflows: SeoItem[];
  howEyebrow: string;
  howTitle: string;
  howDescription: string;
  steps: SeoItem[];
  featureEyebrow: string;
  featureTitle: string;
  featureDescription: string;
  features: SeoItem[];
  usesEyebrow: string;
  usesTitle: string;
  usesDescription: string;
  uses: SeoItem[];
  imageAlts: string[];
  faqEyebrow: string;
  faqTitle: string;
  faqDescription: string;
  faqs: SeoFaq[];
  ctaTitle: string;
  ctaDescription: string;
  ctaButton: string;
};

const en: VocalRemoverSeoCopy = {
  metadataTitle: "AI Vocal Remover – Remove Vocals Online | Producer AI",
  metadataDescription: "Remove vocals from a song, isolate vocals, or split music into available stems online. Preview and download each separated audio track.",
  heroTitle: "AI Vocal Remover Online",
  heroDescription: "Upload a song and separate the vocals from the instrumental. You can also isolate the voice or download available music stems for karaoke, remixing, and mixing.",
  workflowEyebrow: "Why use it",
  workflowTitle: "Why Use Our Online Vocal Remover?",
  workflowDescription: "Get the part of a recording you actually need—an instrumental, an isolated vocal, or separate stems—without cutting the track apart by hand.",
  workflows: [
    { title: "Make an Instrumental Version", description: "Take the main singing out of a track and keep the backing music for practice or another authorized project." },
    { title: "Extract the Vocal Track", description: "Hear the singer more clearly when you want to study phrasing, harmonies, timing, or performance details." },
    { title: "Download Separate Stems", description: "Receive additional parts such as drums or bass when they are included in the separation mode you choose." },
    { title: "Edit Parts on Their Own", description: "Move the returned files into your audio editor and adjust the balance, effects, timing, or arrangement by track." },
    { title: "Check Every Result First", description: "Play the separated files online before deciding which vocal, instrumental, or stem downloads you need." },
    { title: "Complete the Job Online", description: "Upload, choose a separation mode, listen, and download from one browser page." },
  ],
  howEyebrow: "How it works",
  howTitle: "How Do You Remove Vocals from a Song?",
  howDescription: "Choose an audio file, tell the tool which parts to separate, and listen to the returned tracks before saving them.",
  steps: [
    { title: "Add your audio file", description: "Upload an MP3, WAV, M4A, or MP4 track under 10 MB that you own or have permission to process." },
    { title: "Select the output you need", description: "Choose vocal removal for voice and instrumental files, or select an available multi-stem option for more parts." },
    { title: "Listen to the separated tracks", description: "Preview each result in the browser and download only the audio files that belong in your workflow." },
  ],
  featureEyebrow: "Features",
  featureTitle: "What Can the AI Vocal Remover Separate?",
  featureDescription: "Split a mixed song into the vocal, instrumental, and any extra stem files supported by your chosen mode.",
  features: [
    { title: "Vocals and Instrumental", description: "Receive the singing voice and backing music as separate audio files from one uploaded mix." },
    { title: "Available Music Stems", description: "Use the supported stem mode when you also need parts such as drums, bass, or other accompaniment." },
    { title: "File Validation Before Processing", description: "Check the true format, file size, readability, and allowed duration before separation starts." },
    { title: "Online Stem Preview", description: "Play each returned layer by itself, so you can check the separation before downloading anything." },
    { title: "Controls for Smaller Screens", description: "Choose files, switch modes, listen to outputs, and download tracks from a mobile-sized layout." },
    { title: "Unchanged Source Upload", description: "Keep the original recording intact while the service creates new separated output files." },
  ],
  usesEyebrow: "Popular uses",
  usesTitle: "Where Can You Use Separated Audio Tracks?",
  usesDescription: "Work with the instrumental, vocal, and available stems in familiar karaoke, remixing, learning, and editing projects.",
  uses: [
    { title: "Karaoke and Singing Practice", description: "Remove the main vocal and use the instrumental backing for rehearsal or an authorized performance." },
    { title: "Remixes and Mashups", description: "Bring an isolated vocal, instrumental, or supported stem into your editor as material for a new arrangement." },
    { title: "Vocal Study and Transcription", description: "Listen closely to an acapella when learning lyrics, harmony, timing, pronunciation, or phrasing." },
    { title: "Stem Mixing and Audio Cleanup", description: "Adjust individual returned parts before placing them back together in a cleaner or differently balanced mix." },
  ],
  imageAlts: [
    "Online vocal remover preparing a karaoke instrumental",
    "Audio editor displaying separated music stems",
    "Headphones used to check an isolated vocal track",
    "Producer balancing vocal instrumental and drum stems",
  ],
  faqEyebrow: "FAQ",
  faqTitle: "AI Vocal Remover FAQ",
  faqDescription: "Answers about removing vocals online, isolated audio quality, supported formats, stem outputs, credits, and permission to process music.",
  faqs: [
    { question: "How does an AI vocal remover work?", answer: "It analyzes a mixed audio file and returns the vocal, instrumental, or other available stems as separate tracks. Results depend on the source recording and selected mode." },
    { question: "Which file types can I upload?", answer: "The page accepts genuine MP3, WAV, M4A, and MP4 files under 10 MB. The allowed duration depends on the connected service and your account plan." },
    { question: "What is the difference between removing vocals and splitting stems?", answer: "Vocal removal focuses on two outputs: voice and accompaniment. Stem separation can provide more layers, such as drums or bass, when that mode supports them." },
    { question: "Will every vocal be removed perfectly?", answer: "No separation tool can promise a flawless result for every mix. Reverb, doubled voices, effects, and instruments sharing the same frequencies may remain in more than one output." },
    { question: "Does the tool change my original file?", answer: "No. Your upload remains the source file, and each vocal, instrumental, or stem result is created as a separate output." },
    { question: "Can I remove vocals from copyrighted music?", answer: "Only process and use a recording when you have the necessary rights or permission. Separating a song does not grant permission to publish, sample, perform, or distribute it." },
  ],
  ctaTitle: "Ready to Remove Vocals from a Song?",
  ctaDescription: "Upload audio you can process, choose the separation you need, and listen to every returned track online.",
  ctaButton: "Remove vocals now",
};

const localizedHero: Record<string, Partial<VocalRemoverSeoCopy>> = {
  es: { metadataTitle: "Separador de voz y pistas con IA | Producer AI", heroTitle: "Separador de voz y pistas con IA", heroDescription: "Sube música que puedas editar y prepara voz, instrumental o pistas separadas." },
  de: { metadataTitle: "KI-Stimmenentferner & Stem-Splitter | Producer AI", heroTitle: "KI-Stimmenentferner und Stem-Splitter", heroDescription: "Lade Musik hoch, die du bearbeiten darfst, und bereite Gesang, Instrumental oder einzelne Spuren vor." },
  "pt-BR": { metadataTitle: "Removedor de voz e separador de faixas com IA", heroTitle: "Removedor de voz e separador de faixas com IA", heroDescription: "Envie uma música autorizada e prepare voz, instrumental ou faixas separadas." },
  nl: { metadataTitle: "AI-zangverwijderaar en stemsplitser | Producer AI", heroTitle: "AI-zangverwijderaar en stemsplitser", heroDescription: "Upload muziek die je mag bewerken en maak zang, instrumentaal of losse stems klaar." },
  ko: { metadataTitle: "AI 보컬 제거 및 스템 분리기 | Producer AI", heroTitle: "AI 보컬 제거 및 스템 분리기", heroDescription: "편집 권한이 있는 음악을 업로드하고 보컬, 반주 또는 개별 스템을 준비하세요." },
  th: { metadataTitle: "AI ลบเสียงร้องและแยกสเต็ม | Producer AI", heroTitle: "AI ลบเสียงร้องและแยกสเต็ม", heroDescription: "อัปโหลดเพลงที่คุณมีสิทธิ์แก้ไขเพื่อเตรียมเสียงร้อง ดนตรีบรรเลง หรือสเต็มแยก" },
};

export function getVocalRemoverSeoCopy(locale: string): VocalRemoverSeoCopy {
  const normalized = locale.toLowerCase() === "pt-br" ? "pt-BR" : locale.split("-")[0].toLowerCase();
  return vocalRemoverSeoLocales[normalized] ?? en;
}
