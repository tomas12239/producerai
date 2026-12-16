import { instrumentalSeoLocales } from "./seo-locales";

export type SeoItem = { title: string; description: string };
export type SeoReview = SeoItem;
export type SeoFaq = { question: string; answer: string };

export type InstrumentalSeoCopy = {
  metadataTitle: string;
  metadataDescription: string;
  heroTitle: string;
  heroDescription: string;
  reviewsEyebrow: string;
  reviewsTitle: string;
  reviewsDescription: string;
  reviews: SeoReview[];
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
  faqEyebrow: string;
  faqTitle: string;
  faqDescription: string;
  faqs: SeoFaq[];
  ctaTitle: string;
  ctaDescription: string;
  ctaButton: string;
  imageAlts: string[];
};

const en: InstrumentalSeoCopy = {
  metadataTitle: "AI Instrumental Generator – Make Music Online | Producer AI",
  metadataDescription: "Generate instrumental music from text, or upload audio and add instruments with AI. Make background music and backing tracks online.",
  heroTitle: "AI Instrumental Music Generator",
  heroDescription: "Describe the instrumental music you need, or upload a track and ask AI to add instruments. Preview your new backing track before downloading it.",
  reviewsEyebrow: "Why use it",
  reviewsTitle: "Why Choose Our AI Instrumental Generator?",
  reviewsDescription: "Create a complete instrumental track without recording every part yourself, then preview and download the finished music online.",
  reviews: [
    { title: "Create Music Without Lead Vocals", description: "Make a backing track for a video, podcast, game, live performance, presentation, or original song." },
    { title: "Start From a Text Prompt", description: "Turn a description of genre, mood, tempo, and instruments into a complete instrumental track." },
    { title: "Develop an Existing Recording", description: "Upload audio you control and ask for more accompaniment or a different instrumental texture." },
    { title: "Create Different Musical Styles", description: "Generate another complete track with a different mood, genre, pace, or lead instrument." },
    { title: "Create Music for a Specific Use", description: "Generate an instrumental for a video, podcast, game, song, presentation, or other project." },
    { title: "Judge the Track Before Saving", description: "Listen online first, then download only the instrumental that works for your project." },
  ],
  howEyebrow: "How it works",
  howTitle: "How Do You Generate Instrumental Music?",
  howDescription: "Choose whether to begin with words or your own audio, give the AI a clear musical direction, then play and download the finished track.",
  steps: [
    { title: "Choose text or audio", description: "Write a text prompt for new music, or upload an MP3, WAV, M4A, or MP4 track you are allowed to use." },
    { title: "Set the musical direction", description: "Name the genre, mood, tempo feel, key instruments, and intended use so the request has a clear target." },
    { title: "Generate and listen online", description: "Create the instrumental, follow its progress, play the completed audio, and download the result you prefer." },
  ],
  featureEyebrow: "AI features",
  featureTitle: "What Can the AI Instrumental Generator Do?",
  featureDescription: "Make a new instrumental from a written brief or build more accompaniment around audio you already have.",
  features: [
    { title: "Text-to-Instrumental Mode", description: "Describe the scene or sound in plain language and generate music without a lead vocal." },
    { title: "Add-Instruments Mode", description: "Use an authorized recording as the base and request a fuller accompaniment around it." },
    { title: "Genre, Mood, and Instrument Notes", description: "Guide the sound with familiar music terms, then add details that matter to your particular project." },
    { title: "Supported-File Check", description: "Confirm the true audio format, file size, and duration before an uploaded track enters the queue." },
    { title: "Generation Progress", description: "See when the request is waiting, creating the instrumental, or ready for playback." },
    { title: "Preview and Download", description: "Play the new track in your browser and save the version you want to edit or publish later." },
  ],
  usesEyebrow: "Popular uses",
  usesTitle: "Where Can You Use AI Instrumental Music?",
  usesDescription: "Create complete music beds, backing tracks, and soundtracks for common video, audio, game, and songwriting projects.",
  uses: [
    { title: "YouTube Background Music", description: "Make an instrumental that follows the mood and pace of a tutorial, vlog, trailer, or short film." },
    { title: "Podcast Intros and Music Beds", description: "Create an opening theme or low-key background track that leaves room for spoken audio." },
    { title: "Game Music and Character Themes", description: "Create music for menus, levels, characters, scenes, trailers, and other game content." },
    { title: "Beats and Songwriting Backing Tracks", description: "Generate a full backing track for melodies and lyrics, or add instruments around an existing recording." },
  ],
  faqEyebrow: "FAQ",
  faqTitle: "AI Instrumental Music Generator FAQ",
  faqDescription: "Common questions about text prompts, audio uploads, background music, vocals, processing time, results, and usage rights.",
  faqs: [
    { question: "What is an AI instrumental generator?", answer: "It is an online tool that can create music without a lead vocal from a text description. This page can also add instrumental accompaniment to an uploaded audio track." },
    { question: "How are the two generator modes different?", answer: "Text to Instrumental begins with a written music prompt. Add Instruments to Music begins with an audio file and builds new accompaniment from your instructions." },
    { question: "What audio files can I upload?", answer: "The upload mode accepts real MP3, WAV, M4A, and MP4 files smaller than 10 MB and shorter than eight minutes." },
    { question: "What makes a good instrumental music prompt?", answer: "Include a main genre, mood, tempo feel, two or three important instruments, and where the music will be used. Avoid asking for a named artist's exact style." },
    { question: "Will the generated track have vocals?", answer: "Text-to-Instrumental mode asks for music without a lead vocal. Add-Instruments mode is meant to build accompaniment around the source audio you provide." },
    { question: "How long does instrumental generation take?", answer: "Time varies with the input and current queue. You can follow the status on the page and play the audio as soon as processing finishes." },
    { question: "Can I add instruments to any song?", answer: "Only upload music you own or have permission to process. A new arrangement does not transfer rights to someone else's recording or composition." },
    { question: "How can I improve the next version?", answer: "Change one musical instruction at a time—such as the lead instrument, mood, energy, or pace—then compare the new result with the first." },
  ],
  ctaTitle: "Ready to Generate Instrumental Music?",
  ctaDescription: "Describe a track or upload audio you can use, choose the sound, and create an instrumental online.",
  ctaButton: "Generate an instrumental",
  imageAlts: [
    "AI instrumental generator used for video background music",
    "Podcast editor preparing an instrumental music bed",
    "Game artwork paired with an AI-generated soundtrack",
    "Producer listening to a new instrumental arrangement",
  ],
};

const localizedCore: Record<string, Partial<InstrumentalSeoCopy>> = {
  "pt-BR": { metadataTitle: "Gerador de instrumental IA — Crie instrumentais | Producer AI", metadataDescription: "Crie música instrumental a partir de texto ou adicione instrumentos à sua própria faixa. Escolha clima, gênero e arranjo online.", heroTitle: "Gerador de Instrumental com IA", heroDescription: "Descreva uma faixa instrumental original ou envie sua música e adicione um novo arranjo com controles claros de estilo." },
  nl: { metadataTitle: "AI instrumentale generator — Maak instrumentals | Producer AI", metadataDescription: "Maak instrumentale muziek uit tekst of voeg instrumenten toe aan je eigen track. Kies sfeer, genre en arrangement online.", heroTitle: "AI Instrumentale Generator", heroDescription: "Beschrijf een originele instrumentale track of upload je muziek en voeg een nieuw arrangement toe." },
  ko: { metadataTitle: "AI 연주곡 생성기 — 온라인 연주 음악 제작 | Producer AI", metadataDescription: "텍스트로 연주곡을 만들거나 내 트랙에 악기를 추가하세요. 분위기, 장르, 악기와 편곡을 선택할 수 있습니다.", heroTitle: "AI 연주곡 생성기", heroDescription: "새 연주곡을 설명하거나 음악을 업로드해 원하는 스타일의 악기 편곡을 추가하세요." },
  de: { metadataTitle: "KI-Instrumental-Generator — Instrumentalmusik erstellen | Producer AI", metadataDescription: "Erstelle Instrumentalmusik aus Text oder füge deinem eigenen Track Instrumente hinzu. Wähle Stimmung, Genre und Arrangement online.", heroTitle: "KI-Instrumental-Generator", heroDescription: "Beschreibe einen neuen Instrumentaltrack oder lade eigene Musik hoch und ergänze ein neues Arrangement." },
  th: { metadataTitle: "เครื่องมือสร้างดนตรีบรรเลง AI | Producer AI", metadataDescription: "สร้างดนตรีบรรเลงจากข้อความหรือเพิ่มเครื่องดนตรีลงในเพลงของคุณ เลือกอารมณ์ แนวเพลง และการเรียบเรียงออนไลน์", heroTitle: "เครื่องมือสร้างดนตรีบรรเลง AI", heroDescription: "อธิบายเพลงบรรเลงใหม่หรืออัปโหลดเพลงของคุณเพื่อเพิ่มการเรียบเรียงเครื่องดนตรี" },
  es: { metadataTitle: "Generador instrumental IA — Crea instrumentales | Producer AI", metadataDescription: "Crea música instrumental desde texto o añade instrumentos a tu propia pista. Elige ambiente, género y arreglo online.", heroTitle: "Generador de Instrumentales con IA", heroDescription: "Describe una pista instrumental original o sube tu música y añade un nuevo arreglo con controles de estilo." },
};

export function getInstrumentalSeoCopy(locale: string): InstrumentalSeoCopy {
  const normalized = locale.toLowerCase() === "pt-br" ? "pt-BR" : locale.split("-")[0].toLowerCase();
  return instrumentalSeoLocales[normalized] ?? en;
}
