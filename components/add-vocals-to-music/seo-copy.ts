import { addVocalsSeoLocales } from "./seo-locales";

export type AddVocalsSeoCopy = {
  metadataTitle: string; metadataDescription: string; heroTitle: string; heroDescription: string;
  workflowEyebrow: string; workflowTitle: string; workflowDescription: string; workflowRole: string;
  workflows: { title: string; description: string; profession?: string }[];
  howEyebrow: string; howTitle: string; howDescription: string; steps: { title: string; description: string }[];
  featureEyebrow: string; featureTitle: string; featureDescription: string; features: { title: string; description: string }[];
  usesEyebrow: string; usesTitle: string; usesDescription: string; uses: { title: string; description: string; tag: string }[];
  faqEyebrow: string; faqTitle: string; faqDescription: string; faqs: { question: string; answer: string }[];
  ctaTitle: string; ctaDescription: string; ctaButton: string; imageAlts: string[];
};

const en: AddVocalsSeoCopy = {
  metadataTitle: "Add Vocals to an Instrumental Online | Producer AI",
  metadataDescription: "Add vocals to a beat or instrumental with AI. Upload your music, enter original lyrics, choose a singing style, and create a complete song online.",
  heroTitle: "Add Vocals to Music Online",
  heroDescription: "Upload your beat, paste in original lyrics, and describe the singer you need. AI adds the vocal performance and creates a complete song you can download.",
  workflowEyebrow: "Why use it", workflowTitle: "Why Use Our Tool to Add AI Vocals?", workflowDescription: "Turn your instrumental and original lyrics into a complete vocal song without recording the singing yourself.", workflowRole: "Product benefit",
  workflows: [
    { title: "Build on Your Instrumental", description: "Keep your own beat or backing track as the musical foundation for the generated singing." },
    { title: "Hear Written Lyrics Performed", description: "Turn verses, hooks, and choruses into a vocal line you can judge in the context of the music." },
    { title: "Direct the Singing Style", description: "Ask for a gentle, bright, deep, emotional, or high-energy performance without naming a real artist." },
    { title: "Complete Your Instrumental", description: "Turn a beat or backing track into a full song with generated singing and your original lyrics." },
    { title: "Generate More Than One Version", description: "Revise the lyrics or singing notes, create another full song, and choose the delivery that fits the beat." },
    { title: "Choose the Right Vocal Delivery", description: "Generate another complete version with different phrasing, tone, or energy when you want a new result." },
  ],
  howEyebrow: "How it works", howTitle: "How Do You Add Vocals to an Instrumental?", howDescription: "Bring together your backing track, lyrics, and vocal direction in three straightforward steps.",
  steps: [
    { title: "Upload the backing track", description: "Choose an MP3, WAV, M4A, or MP4 instrumental under 10 MB and eight minutes that you have permission to use." },
    { title: "Enter lyrics and vocal notes", description: "Add your words, label sections such as verse and chorus, and describe the genre, mood, range, or delivery." },
    { title: "Generate and download the song", description: "Create the vocal version, play it online, and download the complete song that works best with your instrumental." },
  ],
  featureEyebrow: "AI features", featureTitle: "What Can You Set Before Adding AI Vocals?", featureDescription: "Choose the words, song sections, vocal character, genre, and mood while your uploaded instrumental stays underneath the performance.",
  features: [
    { title: "Beat and Instrumental Upload", description: "Start with a beat, backing track, or instrumental song already saved on your device." },
    { title: "Original Lyrics", description: "Paste complete lyrics or organize the words with labels such as [Verse], [Chorus], and [Bridge]." },
    { title: "Singing Voice Direction", description: "Explain how the vocal should feel using familiar words for range, tone, emotion, and intensity." },
    { title: "Up to Three Music Styles", description: "Select compatible genre tags, then use your written direction to make the target sound more precise." },
    { title: "Visible Generation Status", description: "Track the request while the vocal performance and full song version are being prepared." },
    { title: "In-Browser Listening", description: "Play the completed song without leaving the page, then download the version you choose." },
  ],
  usesEyebrow: "Popular uses", usesTitle: "When Should You Add AI Vocals to Music?", usesDescription: "Create complete songs from beats, original lyrics, and vocal directions for music and creator projects.",
  uses: [
    { tag: "Beat making", title: "Turn a Beat Into a Complete Song", description: "Add generated singing to an instrumental and download a full vocal version with your original lyrics." },
    { tag: "Songwriting", title: "Create Songs From Original Lyrics", description: "Use your verses, hooks, choruses, and bridges to generate a complete performance over the backing track." },
    { tag: "Creator music", title: "Make Vocal Music for Videos", description: "Create an authorized vocal song for YouTube videos, reels, podcasts, intros, and other creator content." },
    { tag: "Personal songs", title: "Generate Personalized Songs", description: "Combine your own lyrics and instrumental with a vocal style that fits a person, story, event, or occasion." },
  ],
  faqEyebrow: "FAQ", faqTitle: "Add Vocals to Music FAQ", faqDescription: "Answers about beats, lyrics, generated singing, supported uploads, failed requests, downloads, and music rights.",
  faqs: [
    { question: "Can AI add vocals to my instrumental?", answer: "Yes. The tool creates sung vocals from your lyrics and performance notes, then places them over the backing track you uploaded." },
    { question: "Which audio formats can I use?", answer: "Upload a genuine MP3, WAV, M4A, or MP4 file smaller than 10 MB and shorter than eight minutes." },
    { question: "Do I need a vocal recording?", answer: "No. You provide the lyrics and describe the singing direction. This workflow does not require or accept a separate voice-cloning sample." },
    { question: "How should I write the lyrics?", answer: "Use clear lines and add optional section labels such as [Verse], [Chorus], or [Bridge] when you want to show the song structure." },
    { question: "Can the vocals sound like a famous singer?", answer: "The tool is not designed to copy a real performer. Use general words such as warm, breathy, clear, low, soft, or powerful to describe the voice." },
    { question: "Why did my vocal generation fail?", answer: "Common causes include an invalid upload, restricted lyric content, matched protected audio, temporary service limits, or another processing problem." },
    { question: "Will failed generation use my credits?", answer: "Reserved credits are returned when a request fails under the site's current credit rules. Read the task message before starting another attempt." },
    { question: "Can I use any beat I find online?", answer: "No. Upload only an instrumental you own or have permission to use. Adding generated vocals does not give you rights to the backing track." },
  ],
  ctaTitle: "Ready to Add Vocals to Your Beat?", ctaDescription: "Upload your instrumental, enter original lyrics, and create a complete vocal song in your browser.", ctaButton: "Add vocals to music",
  imageAlts: ["Uploading a beat to the AI vocal generator", "Lyrics arranged into verse and chorus sections", "Singing tone and music style controls", "Online player for a completed AI vocal song"],
};

const localeOverrides: Record<string, Partial<AddVocalsSeoCopy>> = {
  "pt-BR": { metadataTitle: "Adicionar vocais à música com IA | Producer AI", metadataDescription: "Envie um instrumental, adicione letra e direção vocal e crie uma versão completa com voz no navegador.", heroTitle: "Adicione vocais à música com IA", heroDescription: "Transforme um instrumental em música completa com letra e direção vocal.", workflowEyebrow: "Fluxos vocais", workflowTitle: "Formas de adicionar vocais a instrumentais", howEyebrow: "Como funciona", howTitle: "Adicione voz à música em três passos", featureEyebrow: "Recursos de IA", featureTitle: "Controles para um rascunho vocal claro", usesEyebrow: "Usos comuns", usesTitle: "Do instrumental à versão com voz", faqTitle: "Perguntas sobre adicionar vocais", ctaTitle: "Transforme seu instrumental em uma música com voz", ctaButton: "Adicionar vocais agora" },
  nl: { metadataTitle: "Zang toevoegen aan muziek met AI | Producer AI", metadataDescription: "Upload een instrumentale track, voeg tekst en zangrichting toe en maak in je browser een volledige versie met zang.", heroTitle: "Zang toevoegen aan muziek met AI", heroDescription: "Maak van een instrumental een volledig nummer met eigen tekst en zangrichting.", workflowEyebrow: "Zangworkflows", workflowTitle: "Manieren om zang aan instrumentals toe te voegen", howEyebrow: "Zo werkt het", howTitle: "Voeg zang toe in drie stappen", featureEyebrow: "AI-functies", featureTitle: "Bediening voor een heldere zangdemo", usesEyebrow: "Populaire toepassingen", usesTitle: "Van instrumental naar zangversie", faqTitle: "Veelgestelde vragen over zang toevoegen", ctaTitle: "Maak van je instrumental een zangdemo", ctaButton: "Nu zang toevoegen" },
  ko: { metadataTitle: "AI로 음악에 보컬 추가 | Producer AI", metadataDescription: "반주를 업로드하고 가사와 보컬 방향을 입력해 브라우저에서 완성된 보컬 버전을 만드세요.", heroTitle: "AI로 음악에 보컬 추가", heroDescription: "반주에 직접 쓴 가사와 보컬 스타일을 더해 완성된 곡으로 만드세요.", workflowEyebrow: "보컬 워크플로", workflowTitle: "반주에 보컬을 추가하는 방법", howEyebrow: "사용 방법", howTitle: "세 단계로 음악에 보컬 추가", featureEyebrow: "AI 기능", featureTitle: "명확한 보컬 데모를 위한 제어", usesEyebrow: "활용 방법", usesTitle: "반주에서 보컬 버전까지", faqTitle: "보컬 추가 자주 묻는 질문", ctaTitle: "반주를 보컬 곡 초안으로 바꾸세요", ctaButton: "지금 보컬 추가" },
  de: { metadataTitle: "Gesang mit KI zu Musik hinzufügen | Producer AI", metadataDescription: "Lade ein Instrumental hoch, ergänze Text und Gesangsrichtung und erstelle im Browser eine vollständige Gesangsversion.", heroTitle: "Gesang mit KI zu Musik hinzufügen", heroDescription: "Verwandle ein Instrumental mit eigenem Text und klarer Gesangsrichtung in einen vollständigen Song.", workflowEyebrow: "Gesangsabläufe", workflowTitle: "So wird aus einem Instrumental ein Song mit Gesang", howEyebrow: "So funktioniert es", howTitle: "Gesang in drei Schritten hinzufügen", featureEyebrow: "KI-Funktionen", featureTitle: "Steuerung für einen klaren Gesangsentwurf", usesEyebrow: "Einsatzbereiche", usesTitle: "Vom Instrumental zur Gesangsversion", faqTitle: "Fragen zum Hinzufügen von Gesang", ctaTitle: "Mach aus deinem Instrumental einen Gesangsentwurf", ctaButton: "Jetzt Gesang hinzufügen" },
  th: { metadataTitle: "เพิ่มเสียงร้องลงในเพลงด้วย AI | Producer AI", metadataDescription: "อัปโหลดดนตรี ใส่เนื้อร้องและแนวทางการร้อง แล้วสร้างเพลงเวอร์ชันมีเสียงร้องในเบราว์เซอร์", heroTitle: "เพิ่มเสียงร้องลงในเพลงด้วย AI", heroDescription: "เปลี่ยนดนตรีบรรเลงให้เป็นเพลงพร้อมเสียงร้องด้วยเนื้อร้องและสไตล์ของคุณ", workflowEyebrow: "ขั้นตอนเสียงร้อง", workflowTitle: "วิธีเพิ่มเสียงร้องลงในดนตรี", howEyebrow: "วิธีใช้งาน", howTitle: "เพิ่มเสียงร้องในสามขั้นตอน", featureEyebrow: "ฟีเจอร์ AI", featureTitle: "ตัวควบคุมสำหรับเพลงร่างที่ชัดเจน", usesEyebrow: "การใช้งาน", usesTitle: "จากดนตรีสู่เวอร์ชันเสียงร้อง", faqTitle: "คำถามเกี่ยวกับการเพิ่มเสียงร้อง", ctaTitle: "เปลี่ยนดนตรีของคุณเป็นเพลงพร้อมเสียงร้อง", ctaButton: "เพิ่มเสียงร้องตอนนี้" },
  es: { metadataTitle: "Añade voces a la música con IA | Producer AI", metadataDescription: "Sube un instrumental, añade letra y dirección vocal y crea en el navegador una versión completa con voz.", heroTitle: "Añade voces a la música con IA", heroDescription: "Convierte un instrumental en una canción completa con tu letra y una dirección vocal clara.", workflowEyebrow: "Flujos vocales", workflowTitle: "Formas de añadir voces a instrumentales", howEyebrow: "Cómo funciona", howTitle: "Añade voz a la música en tres pasos", featureEyebrow: "Funciones de IA", featureTitle: "Controles para un borrador vocal claro", usesEyebrow: "Usos populares", usesTitle: "Del instrumental a la versión vocal", faqTitle: "Preguntas sobre añadir voces", ctaTitle: "Convierte tu instrumental en un borrador vocal", ctaButton: "Añadir voces ahora" },
};

export function getAddVocalsSeoCopy(locale: string): AddVocalsSeoCopy {
  const normalized = locale.toLowerCase() === "pt-br" ? "pt-BR" : locale.split("-")[0].toLowerCase();
  return addVocalsSeoLocales[normalized] ?? en;
}
