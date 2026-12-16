export type AIToolCard = {
  key: string;
  slug: string;
  title: string;
  href: string;
  category: "generators" | "lyrics" | "editing" | "models";
  description: string;
  accent: string;
  surface: string;
  edge: string;
};

export const AI_TOOL_CATEGORIES = ["generators", "lyrics", "editing", "models"] as const;

export const AI_TOOL_CARDS: AIToolCard[] = [
  {
    "key": "flow_music",
    "slug": "flow-music",
    "title": "Flow Music",
    "href": "/tools/flow-music",
    "category": "generators",
    "description": "Use Flow Music for AI music generation, model comparison, and production-ready song drafts.",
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
    "accent": "#a855f7",
    "surface": "#a855f724",
    "edge": "#a855f744"
  },
  {
    "key": "mureka_ai",
    "slug": "mureka-ai",
    "title": "Mureka AI",
    "href": "/tools/mureka-ai",
    "category": "generators",
    "description": "Use Mureka AI for AI music generation, model comparison, and production-ready song drafts.",
    "accent": "#22c55e",
    "surface": "#22c55e24",
    "edge": "#22c55e44"
  },
  {
    "key": "tad_ai",
    "slug": "tad-ai",
    "title": "Tad AI",
    "href": "/tools/tad-ai",
    "category": "generators",
    "description": "Use Tad AI for AI music generation, model comparison, and production-ready song drafts.",
    "accent": "#f97316",
    "surface": "#f9731624",
    "edge": "#f9731644"
  },
  {
    "key": "soniva_music_ai",
    "slug": "soniva-music-ai",
    "title": "Soniva Music AI",
    "href": "/tools/soniva-music-ai",
    "category": "generators",
    "description": "Use Soniva Music AI for AI music generation, model comparison, and production-ready song drafts.",
    "accent": "#6366f1",
    "surface": "#6366f124",
    "edge": "#6366f144"
  },
  {
    "key": "loudly_ai",
    "slug": "loudly-ai",
    "title": "Loudly AI",
    "href": "/tools/loudly-ai",
    "category": "generators",
    "description": "Use Loudly AI for AI music generation, model comparison, and production-ready song drafts.",
    "accent": "#14b8a6",
    "surface": "#14b8a624",
    "edge": "#14b8a644"
  },
  {
    "key": "boomy_ai",
    "slug": "boomy-ai",
    "title": "Boomy AI",
    "href": "/tools/boomy-ai",
    "category": "generators",
    "description": "Use Boomy AI for AI music generation, model comparison, and production-ready song drafts.",
    "accent": "#eab308",
    "surface": "#eab30824",
    "edge": "#eab30844"
  },
  {
    "key": "ace_step_ai",
    "slug": "ace-step-ai",
    "title": "ACE-Step AI",
    "href": "/tools/ace-step-ai",
    "category": "generators",
    "description": "Use ACE-Step AI for AI music generation, model comparison, and production-ready song drafts.",
    "accent": "#ec4899",
    "surface": "#ec489924",
    "edge": "#ec489944"
  },
  {
    "key": "soundraw_ai",
    "slug": "soundraw-ai",
    "title": "Soundraw AI",
    "href": "/tools/soundraw-ai",
    "category": "generators",
    "description": "Use Soundraw AI for AI music generation, model comparison, and production-ready song drafts.",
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
    "accent": "#a855f7",
    "surface": "#a855f724",
    "edge": "#a855f744"
  },
  {
    "key": "mubert_music",
    "slug": "mubert-music",
    "title": "Mubert Music",
    "href": "/tools/mubert-music",
    "category": "generators",
    "description": "Use Mubert Music for AI music generation, model comparison, and production-ready song drafts.",
    "accent": "#22c55e",
    "surface": "#22c55e24",
    "edge": "#22c55e44"
  },
  {
    "key": "brev_ai",
    "slug": "brev-ai",
    "title": "Brev AI",
    "href": "/tools/brev-ai",
    "category": "generators",
    "description": "Use Brev AI for AI music generation, model comparison, and production-ready song drafts.",
    "accent": "#f97316",
    "surface": "#f9731624",
    "edge": "#f9731644"
  },
  {
    "key": "sonauto_ai",
    "slug": "sonauto-ai",
    "title": "Sonauto AI",
    "href": "/tools/sonauto-ai",
    "category": "generators",
    "description": "Use Sonauto AI for AI music generation, model comparison, and production-ready song drafts.",
    "accent": "#6366f1",
    "surface": "#6366f124",
    "edge": "#6366f144"
  },
  {
    "key": "aiva_music",
    "slug": "aiva-music",
    "title": "AIVA Music",
    "href": "/tools/aiva-music",
    "category": "generators",
    "description": "Use AIVA Music for AI music generation, model comparison, and production-ready song drafts.",
    "accent": "#14b8a6",
    "surface": "#14b8a624",
    "edge": "#14b8a644"
  },
  {
    "key": "fadr_ai",
    "slug": "fadr-ai",
    "title": "Fadr AI",
    "href": "/tools/fadr-ai",
    "category": "generators",
    "description": "Use Fadr AI for AI music generation, model comparison, and production-ready song drafts.",
    "accent": "#eab308",
    "surface": "#eab30824",
    "edge": "#eab30844"
  },
  {
    "key": "insmelo_ai",
    "slug": "insmelo-ai",
    "title": "Insmelo AI",
    "href": "/tools/insmelo-ai",
    "category": "generators",
    "description": "Use Insmelo AI for AI music generation, model comparison, and production-ready song drafts.",
    "accent": "#ec4899",
    "surface": "#ec489924",
    "edge": "#ec489944"
  },
  {
    "key": "zona_ai_music",
    "slug": "zona-ai-music",
    "title": "Zona AI Music",
    "href": "/tools/zona-ai-music",
    "category": "generators",
    "description": "Use Zona AI Music for AI music generation, model comparison, and production-ready song drafts.",
    "accent": "#38bdf8",
    "surface": "#38bdf824",
    "edge": "#38bdf844"
  },
  {
    "key": "mozart_ai_music",
    "slug": "mozart-ai-music",
    "title": "Mozart AI Music",
    "href": "/tools/mozart-ai-music",
    "category": "generators",
    "description": "Use Mozart AI Music for AI music generation, model comparison, and production-ready song drafts.",
    "accent": "#a855f7",
    "surface": "#a855f724",
    "edge": "#a855f744"
  },
  {
    "key": "beatoven_ai",
    "slug": "beatoven-ai",
    "title": "Beatoven AI",
    "href": "/tools/beatoven-ai",
    "category": "generators",
    "description": "Use Beatoven AI for AI music generation, model comparison, and production-ready song drafts.",
    "accent": "#22c55e",
    "surface": "#22c55e24",
    "edge": "#22c55e44"
  }
];
