import { Pathnames } from "next-intl/routing";

// Supported locales
export const locales = [
  "en",
  "pt-BR",
  "nl",
  "ko",
  "de",
  "th",
  "es",
  "fr",
  "it",
  "ja",
  "ar",
] as const;

export type Locale = (typeof locales)[number];

// Display names for locales (used in UI and structured data)
export const localeNames: Record<Locale, string> = {
  en: "English",
  "pt-BR": "Português (Brasil)",
  nl: "Nederlands",
  ko: "한국어",
  de: "Deutsch",
  th: "ไทย",
  es: "Español",
  fr: "Français",
  it: "Italiano",
  ja: "日本語",
  ar: "العربية",
};

export const defaultLocale: Locale = "en";

export const localePrefix = "as-needed"; // 只在需要时显示语言前缀

export const localeDetection = false; // 禁用自动语言检测，默认使用英语

export const pathnames = {
  "/": "/",
  "/pricing": "/pricing",
  "/showcase": "/showcase",
  "/featured-on": "/featured-on",
  "/my-images": "/my-images",
  "/my-orders": "/my-orders",
  "/my-credits": "/my-credits",
  "/my-subscription": "/my-subscription",
  "/cookie-settings": "/cookie-settings",
  "/auth/signin": "/auth/signin",
  "/auth/error": "/auth/error",
  "/pay-success/[session_id]": "/pay-success/[session_id]",
  "/i/[code]": "/i/[code]",
  "/ai-tools": "/ai-tools",
  "/tools": "/tools",
  "/tools/[slug]": "/tools/[slug]",
  "/tools/producer-tag-generator": "/tools/producer-tag-generator",
  "/ai-vocal-remover": "/ai-vocal-remover",
  "/ai-music-remixer": "/ai-music-remixer",
  "/ai-cover-generator": "/ai-cover-generator",
  "/add-vocals-to-music": "/add-vocals-to-music",
  "/ai-instrumental-generator": "/ai-instrumental-generator",
  "/ai-voice-changer": "/ai-voice-changer",
  "/image-to-music": "/image-to-music",
  "/ai-music-extender": "/ai-music-extender",
  "/ai-stem-splitter": "/ai-stem-splitter",
  "/hum-to-song": "/hum-to-song",
  "/audio-cutter": "/audio-cutter",
  "/key-bpm-finder": "/key-bpm-finder",
  "/slowed-and-reverb-generator": "/slowed-and-reverb-generator",
  "/tools/ai-lyrics-generator": "/tools/ai-lyrics-generator",
  "/commercial-license": "/commercial-license",
  "/use-cases/youtube-music": "/use-cases/youtube-music",
  "/guides/producer-ai-vs-suno": "/guides/producer-ai-vs-suno",
  "/tools/seedmusic-1-0": "/tools/seedmusic-1-0",
  "/tools/tad-ai": "/tools/tad-ai",
  "/tools/mureka-ai": "/tools/mureka-ai",
  "/tools/loudly-ai": "/tools/loudly-ai",
  "/tools/soniva-music-ai": "/tools/soniva-music-ai",
  "/tools/flow-music": "/tools/flow-music",
  "/tools/music-gpt": "/tools/music-gpt",
  "/tools/boomy-ai": "/tools/boomy-ai",
  "/tools/ace-step-ai": "/tools/ace-step-ai",
  "/tools/soundraw-ai": "/tools/soundraw-ai",
  "/tools/udio-music": "/tools/udio-music",
  "/tools/mubert-music": "/tools/mubert-music",
  "/tools/brev-ai": "/tools/brev-ai",
  "/tools/sonauto-ai": "/tools/sonauto-ai",
  "/tools/aiva-music": "/tools/aiva-music",
  "/tools/fadr-ai": "/tools/fadr-ai",
  "/tools/insmelo-ai": "/tools/insmelo-ai",
  "/tools/zona-ai-music": "/tools/zona-ai-music",
  "/tools/mozart-ai-music": "/tools/mozart-ai-music",
  "/tools/beatoven-ai": "/tools/beatoven-ai",
  "/creations": "/creations",
} satisfies Pathnames<typeof locales>;
