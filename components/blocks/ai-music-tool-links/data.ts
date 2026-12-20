export type MusicToolCard = {
  key: string;
  slug: string;
  title: string;
  href: string;
  category: "generators" | "lyrics" | "editing" | "models";
  description: string;
  labelKey: string;
  logoSrc?: string;
  accent: string;
  surface: string;
  edge: string;
};

export const AI_MUSIC_TOOL_CARDS: MusicToolCard[] = [
  {
    "key": "ai_drill_beat_generator",
    "slug": "ai-drill-beat-generator",
    "title": "AI Drill Beat Generator",
    "href": "/tools/ai-drill-beat-generator",
    "category": "generators",
    "description": "Craft UK and NY drill instrumentals with octave-sliding 808 glides, beat-four counter-snares, and dark minor pianos.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#f43f5e",
    "surface": "#f43f5e24",
    "edge": "#f43f5e44"
  },
  {
    "key": "ai_afrobeat_generator",
    "slug": "ai-afrobeat-generator",
    "title": "AI Afrobeat Generator",
    "href": "/tools/ai-afrobeat-generator",
    "category": "generators",
    "description": "Produce warm Lagos Afropop bounce, 16th cabasa shaker grooves, and woody Amapiano log-drum instrumentals online.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#10b981",
    "surface": "#10b98124",
    "edge": "#10b98144"
  },
  {
    "key": "ai_reggaeton_beat_generator",
    "slug": "ai-reggaeton-beat-generator",
    "title": "AI Reggaeton Beat Generator",
    "href": "/tools/ai-reggaeton-beat-generator",
    "category": "generators",
    "description": "Generate punchy 3+3+2 dembow rhythms, perreo club grooves, and melodic Latin urban instrumentals with two takes per run.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#c084fc",
    "surface": "#c084fc24",
    "edge": "#c084fc44"
  },
  {
    "key": "ai_trap_beat_generator",
    "slug": "ai-trap-beat-generator",
    "title": "AI Trap Beat Generator",
    "href": "/tools/ai-trap-beat-generator",
    "category": "generators",
    "description": "Generate dark 808 trap beats, UK/NY drill instrumentals, and crisp 1/32 hi-hat rolls online.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#f59e0b",
    "surface": "#f59e0b24",
    "edge": "#f59e0b44"
  },
  {
    "key": "ai_hip_hop_beat_generator",
    "slug": "ai-hip-hop-beat-generator",
    "title": "AI Hip Hop Beat Generator",
    "href": "/tools/ai-hip-hop-beat-generator",
    "category": "generators",
    "description": "Create 90s boom-bap swing loops, jazz-hop chops, and vocal-ready rap instrumentals fast.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#38bdf8",
    "surface": "#38bdf824",
    "edge": "#38bdf844"
  },
  {
    "key": "producer_tag_generator",
    "slug": "producer-tag-generator",
    "title": "AI Producer Tag Generator",
    "href": "/tools/producer-tag-generator",
    "category": "generators",
    "description": "Create custom AI producer tags, beat tags, and vocal audio signatures in seconds.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#f43f5e",
    "surface": "#f43f5e24",
    "edge": "#f43f5e44"
  },
  {
    "key": "ai_lyrics_generator",
    "slug": "ai-lyrics-generator",
    "title": "AI Lyrics Generator",
    "href": "/tools/ai-lyrics-generator",
    "category": "lyrics",
    "description": "Generate structured song lyrics, hooks, and verses ready to turn into complete AI tracks.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#a855f7",
    "surface": "#a855f724",
    "edge": "#a855f744"
  },
  {
    "key": "ai_vocal_remover",
    "slug": "ai-vocal-remover",
    "title": "AI Vocal Remover",
    "href": "/ai-vocal-remover",
    "category": "editing",
    "description": "Remove vocals from songs, isolate acapella tracks, or split audio into stems online.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#10b981",
    "surface": "#10b98124",
    "edge": "#10b98144"
  },
  {
    "key": "ai_music_remixer",
    "slug": "ai-music-remixer",
    "title": "AI Music Remixer",
    "href": "/ai-music-remixer",
    "category": "editing",
    "description": "Upload a song and remix its genre, instruments, rhythm, and production style online.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#f59e0b",
    "surface": "#f59e0b24",
    "edge": "#f59e0b44"
  },
  {
    "key": "ai_cover_generator",
    "slug": "ai-cover-generator",
    "title": "AI Cover Generator",
    "href": "/ai-cover-generator",
    "category": "editing",
    "description": "Transform an uploaded song into a fresh AI cover with a new genre and vocal feel.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#ec4899",
    "surface": "#ec489924",
    "edge": "#ec489944"
  },
  {
    "key": "add_vocals_to_music",
    "slug": "add-vocals-to-music",
    "title": "Add Vocals to Music",
    "href": "/add-vocals-to-music",
    "category": "editing",
    "description": "Upload an instrumental track, enter lyrics and singing style, and generate full vocals.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#8b5cf6",
    "surface": "#8b5cf624",
    "edge": "#8b5cf644"
  },
  {
    "key": "ai_instrumental_generator",
    "slug": "ai-instrumental-generator",
    "title": "AI Instrumental Generator",
    "href": "/ai-instrumental-generator",
    "category": "generators",
    "description": "Generate backing tracks from text or upload vocals to build a full instrumental arrangement.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#06b6d4",
    "surface": "#06b6d424",
    "edge": "#06b6d444"
  },
  {
    "key": "ai_voice_changer",
    "slug": "ai-voice-changer",
    "title": "AI Voice Changer",
    "href": "/ai-voice-changer",
    "category": "editing",
    "description": "Upload a song and reshape the singing voice range, texture, and vocal delivery online.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#f97316",
    "surface": "#f9731624",
    "edge": "#f9731644"
  },
  {
    "key": "image_to_music",
    "slug": "image-to-music",
    "title": "AI Image to Music",
    "href": "/image-to-music",
    "category": "generators",
    "description": "Turn an image's mood, colors, and story into an original AI song or instrumental soundtrack.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#3b82f6",
    "surface": "#3b82f624",
    "edge": "#3b82f644"
  },
  {
    "key": "ai_music_extender",
    "slug": "ai-music-extender",
    "title": "AI Music Extender",
    "href": "/ai-music-extender",
    "category": "editing",
    "description": "Extend any song clip seamlessly from an exact timestamp with matched tempo, chords, and vocal feel.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#f59e0b",
    "surface": "#f59e0b24",
    "edge": "#f59e0b44"
  },
  {
    "key": "ai_stem_splitter",
    "slug": "ai-stem-splitter",
    "title": "AI Stem Splitter",
    "href": "/ai-stem-splitter",
    "category": "editing",
    "description": "Split stereo tracks into isolated vocals, drums, bass, and instrumental stems for remixing and DJ sets.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#10b981",
    "surface": "#10b98124",
    "edge": "#10b98144"
  },
  {
    "key": "hum_to_song",
    "slug": "hum-to-song",
    "title": "Hum to Song AI",
    "href": "/hum-to-song",
    "category": "generators",
    "description": "Hum a melody into your browser microphone or upload a voice memo to produce a full studio track.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#f97316",
    "surface": "#f9731624",
    "edge": "#f9731644"
  },
  {
    "key": "audio_cutter",
    "slug": "audio-cutter",
    "title": "Online Audio Cutter",
    "href": "/audio-cutter",
    "category": "editing",
    "description": "Trim MP3 and WAV waveforms locally in your browser with smooth fade-in/out and instant WAV export.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#eab308",
    "surface": "#eab30824",
    "edge": "#eab30844"
  },
  {
    "key": "key_bpm_finder",
    "slug": "key-bpm-finder",
    "title": "Key and BPM Finder",
    "href": "/key-bpm-finder",
    "category": "editing",
    "description": "Detect exact song BPM, musical scale, and DJ Camelot wheel code locally in your browser.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#06b6d4",
    "surface": "#06b6d424",
    "edge": "#06b6d444"
  },
  {
    "key": "slowed_and_reverb_generator",
    "slug": "slowed-and-reverb-generator",
    "title": "Slowed & Reverb Generator",
    "href": "/slowed-and-reverb-generator",
    "category": "editing",
    "description": "Shape playback speed, stereo hall reverb decay, and analog warmth in your browser with WAV download.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#c084fc",
    "surface": "#c084fc24",
    "edge": "#c084fc44"
  },
  {
    "key": "flow_music",
    "slug": "flow-music",
    "title": "Flow Music",
    "href": "/tools/flow-music",
    "category": "generators",
    "description": "Use Flow Music for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#38bdf8",
    "surface": "#38bdf824",
    "edge": "#38bdf844"
  },
  {
    "key": "music_gpt",
    "slug": "music-gpt",
    "title": "Music GPT",
    "href": "/tools/music-gpt",
    "category": "generators",
    "description": "Use Music GPT for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "https://www.google.com/s2/favicons?domain=musicgpt.com&sz=128",
    "accent": "#f97316",
    "surface": "#f9731624",
    "edge": "#f9731644"
  },
  {
    "key": "mureka_ai",
    "slug": "mureka-ai",
    "title": "Mureka AI",
    "href": "/tools/mureka-ai",
    "category": "generators",
    "description": "Use Mureka AI for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "https://www.google.com/s2/favicons?domain=mureka.ai&sz=128",
    "accent": "#6366f1",
    "surface": "#6366f124",
    "edge": "#6366f144"
  },
  {
    "key": "tad_ai",
    "slug": "tad-ai",
    "title": "Tad AI",
    "href": "/tools/tad-ai",
    "category": "generators",
    "description": "Use Tad AI for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "https://www.google.com/s2/favicons?domain=tad.ai&sz=128",
    "accent": "#eab308",
    "surface": "#eab30824",
    "edge": "#eab30844"
  },
  {
    "key": "soniva_music_ai",
    "slug": "soniva-music-ai",
    "title": "Soniva Music AI",
    "href": "/tools/soniva-music-ai",
    "category": "generators",
    "description": "Use Soniva Music AI for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#ec4899",
    "surface": "#ec489924",
    "edge": "#ec489944"
  },
  {
    "key": "ace_step_ai",
    "slug": "ace-step-ai",
    "title": "ACE-Step AI",
    "href": "/tools/ace-step-ai",
    "category": "models",
    "description": "Use ACE-Step AI for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "https://www.google.com/s2/favicons?domain=ace-step.github.io&sz=128",
    "accent": "#22c55e",
    "surface": "#22c55e24",
    "edge": "#22c55e44"
  },
  {
    "key": "aiva_music",
    "slug": "aiva-music",
    "title": "AIVA Music",
    "href": "/tools/aiva-music",
    "category": "generators",
    "description": "Use AIVA Music for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#14b8a6",
    "surface": "#14b8a624",
    "edge": "#14b8a644"
  },
  {
    "key": "beatoven_ai",
    "slug": "beatoven-ai",
    "title": "Beatoven AI",
    "href": "/tools/beatoven-ai",
    "category": "generators",
    "description": "Use Beatoven AI for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#a855f7",
    "surface": "#a855f724",
    "edge": "#a855f744"
  },
  {
    "key": "boomy_ai",
    "slug": "boomy-ai",
    "title": "Boomy AI",
    "href": "/tools/boomy-ai",
    "category": "generators",
    "description": "Use Boomy AI for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "https://www.google.com/s2/favicons?domain=boomy.com&sz=128",
    "accent": "#38bdf8",
    "surface": "#38bdf824",
    "edge": "#38bdf844"
  },
  {
    "key": "brev_ai",
    "slug": "brev-ai",
    "title": "Brev AI",
    "href": "/tools/brev-ai",
    "category": "generators",
    "description": "Use Brev AI for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#f97316",
    "surface": "#f9731624",
    "edge": "#f9731644"
  },
  {
    "key": "fadr_ai",
    "slug": "fadr-ai",
    "title": "Fadr AI",
    "href": "/tools/fadr-ai",
    "category": "editing",
    "description": "Use Fadr AI for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#6366f1",
    "surface": "#6366f124",
    "edge": "#6366f144"
  },
  {
    "key": "insmelo_ai",
    "slug": "insmelo-ai",
    "title": "Insmelo AI",
    "href": "/tools/insmelo-ai",
    "category": "generators",
    "description": "Use Insmelo AI for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#eab308",
    "surface": "#eab30824",
    "edge": "#eab30844"
  },
  {
    "key": "loudly_ai",
    "slug": "loudly-ai",
    "title": "Loudly AI",
    "href": "/tools/loudly-ai",
    "category": "generators",
    "description": "Use Loudly AI for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "https://www.google.com/s2/favicons?domain=loudly.com&sz=128",
    "accent": "#ec4899",
    "surface": "#ec489924",
    "edge": "#ec489944"
  },
  {
    "key": "mozart_ai_music",
    "slug": "mozart-ai-music",
    "title": "Mozart AI Music",
    "href": "/tools/mozart-ai-music",
    "category": "generators",
    "description": "Use Mozart AI Music for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#22c55e",
    "surface": "#22c55e24",
    "edge": "#22c55e44"
  },
  {
    "key": "mubert_music",
    "slug": "mubert-music",
    "title": "Mubert Music",
    "href": "/tools/mubert-music",
    "category": "generators",
    "description": "Use Mubert Music for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#14b8a6",
    "surface": "#14b8a624",
    "edge": "#14b8a644"
  },
  {
    "key": "sonauto_ai",
    "slug": "sonauto-ai",
    "title": "Sonauto AI",
    "href": "/tools/sonauto-ai",
    "category": "generators",
    "description": "Use Sonauto AI for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#a855f7",
    "surface": "#a855f724",
    "edge": "#a855f744"
  },
  {
    "key": "soundraw_ai",
    "slug": "soundraw-ai",
    "title": "Soundraw AI",
    "href": "/tools/soundraw-ai",
    "category": "editing",
    "description": "Use Soundraw AI for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "https://www.google.com/s2/favicons?domain=soundraw.io&sz=128",
    "accent": "#38bdf8",
    "surface": "#38bdf824",
    "edge": "#38bdf844"
  },
  {
    "key": "udio_music",
    "slug": "udio-music",
    "title": "Udio Music",
    "href": "/tools/udio-music",
    "category": "generators",
    "description": "Use Udio Music for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#f97316",
    "surface": "#f9731624",
    "edge": "#f9731644"
  },
  {
    "key": "zona_ai_music",
    "slug": "zona-ai-music",
    "title": "Zona AI Music",
    "href": "/tools/zona-ai-music",
    "category": "generators",
    "description": "Use Zona AI Music for AI music generation, model comparison, and production-ready song drafts.",
    "labelKey": "card_label",
    "logoSrc": "",
    "accent": "#6366f1",
    "surface": "#6366f124",
    "edge": "#6366f144"
  }
];

export const AI_MUSIC_TOOL_CATEGORIES = ["generators", "lyrics", "editing", "models"] as const;

const HOME_ORDER = [
  "/tools/mureka-ai",
  "/tools/tad-ai",
  "/tools/music-gpt",
  "/tools/ace-step-ai",
  "/tools/soniva-music-ai",
  "/tools/flow-music",
  "/tools/loudly-ai",
  "/tools/boomy-ai",
  "/tools/soundraw-ai",
  "/tools/aiva-music",
  "/tools/beatoven-ai",
  "/tools/brev-ai",
  "/tools/fadr-ai",
  "/tools/insmelo-ai",
  "/tools/mozart-ai-music",
  "/tools/mubert-music",
  "/tools/sonauto-ai",
  "/tools/udio-music",
  "/tools/zona-ai-music"
];

const DEFAULT_RELATED = [
  "/ai-music-extender",
  "/ai-stem-splitter",
  "/hum-to-song",
  "/audio-cutter",
  "/key-bpm-finder",
  "/slowed-and-reverb-generator",
  "/ai-vocal-remover",
  "/ai-music-remixer",
  "/ai-cover-generator",
  "/add-vocals-to-music",
  "/ai-instrumental-generator",
  "/ai-voice-changer",
  "/image-to-music",
];

export function getMusicToolByHref(href: string) {
  return AI_MUSIC_TOOL_CARDS.find((card) => card.href === href);
}

export function getHomeMusicTools() {
  return HOME_ORDER
    .map(getMusicToolByHref)
    .filter((card): card is MusicToolCard => Boolean(card));
}

export function getRelatedMusicTools(currentHref: string) {
  const fallback = AI_MUSIC_TOOL_CARDS.map((card) => card.href);
  return [...DEFAULT_RELATED, ...fallback]
    .filter((href) => href !== currentHref)
    .filter((href, index, list) => list.indexOf(href) === index)
    .map(getMusicToolByHref)
    .filter((card): card is MusicToolCard => Boolean(card))
    .slice(0, 12);
}
