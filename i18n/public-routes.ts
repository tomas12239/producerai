/**
 * Indexable routes that have equivalent content in every supported locale.
 * Keep this manifest as the single source of truth for sitemap generation.
 * Each entry carries its genuine last content update date (avoid stamping all URLs with today).
 */
export const localizedPublicRoutes = [
  { path: "", changeFrequency: "daily", priority: 1, lastModified: "2026-12-06" },
  { path: "tools", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-06" },
  { path: "ai-vocal-remover", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-06" },
  { path: "ai-music-remixer", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-06" },
  { path: "ai-cover-generator", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-06" },
  { path: "add-vocals-to-music", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-06" },
  { path: "ai-instrumental-generator", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-06" },
  { path: "ai-voice-changer", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-06" },
  { path: "image-to-music", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-06" },
  { path: "ai-music-extender", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-07" },
  { path: "ai-stem-splitter", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-07" },
  { path: "hum-to-song", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-07" },
  { path: "audio-cutter", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-07" },
  { path: "key-bpm-finder", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-07" },
  { path: "slowed-and-reverb-generator", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-07" },
  { path: "pricing", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-12-06" },
  { path: "showcase", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-11-28" },
  { path: "featured-on", changeFrequency: "monthly", priority: 0.5, lastModified: "2026-10-18" },
  { path: "about", changeFrequency: "monthly", priority: 0.5, lastModified: "2026-11-15" },
  { path: "tools/ai-lyrics-generator", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-12-06" },
  { path: "tools/tad-ai", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/mureka-ai", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/loudly-ai", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/soniva-music-ai", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/flow-music", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-10-03" },
  { path: "tools/music-gpt", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/boomy-ai", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/ace-step-ai", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/soundraw-ai", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/udio-music", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/mubert-music", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/brev-ai", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/sonauto-ai", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/aiva-music", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/fadr-ai", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/insmelo-ai", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/zona-ai-music", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/mozart-ai-music", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/beatoven-ai", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
  { path: "tools/seedmusic-1-0", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-09-20" },
] as const;

/**
 * High-intent English-first pages and legal documents.
 * Intentionally kept English-only (no machine-translated locale sprawl).
 */
export const englishOnlyPublicRoutes: ReadonlyArray<{
  path: string;
  changeFrequency: "weekly" | "monthly";
  priority: number;
  lastModified: string;
}> = [
  { path: "tools/producer-tag-generator", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-06" },
  { path: "tools/ai-trap-beat-generator", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-08" },
  { path: "tools/ai-hip-hop-beat-generator", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-08" },
  { path: "tools/ai-drill-beat-generator", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-20" },
  { path: "tools/ai-afrobeat-generator", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-20" },
  { path: "tools/ai-reggaeton-beat-generator", changeFrequency: "weekly", priority: 0.9, lastModified: "2026-12-20" },
  { path: "commercial-license", changeFrequency: "monthly", priority: 0.8, lastModified: "2026-12-06" },
  { path: "use-cases/youtube-music", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-12-06" },
  { path: "guides/producer-ai-vs-suno", changeFrequency: "weekly", priority: 0.8, lastModified: "2026-12-06" },
  { path: "privacy-policy", changeFrequency: "monthly", priority: 0.3, lastModified: "2026-08-02" },
  { path: "terms-of-service", changeFrequency: "monthly", priority: 0.3, lastModified: "2026-08-19" },
  { path: "refund-policy", changeFrequency: "monthly", priority: 0.3, lastModified: "2026-07-16" },
];
