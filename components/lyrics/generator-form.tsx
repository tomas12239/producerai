"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Copy, Check, ChevronDown, ChevronUp, Wand2, Music, Sparkles, Maximize2 } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { useAppContext } from "@/contexts/app";
import { getInsufficientCreditsDelayMsForUser, hasInsufficientCredits, runInsufficientCreditsFakeLoading } from "@/lib/insufficient-credits-flow";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/routing";
import { saveStudioHandoff } from "@/lib/studio-handoff";

const MOODS = ["Auto", "Happy", "Sad", "Energetic", "Romantic", "Melancholic", "Dark", "Inspiring", "Dreamy", "Aggressive"];
const STRUCTURES = ["Auto", "Verse-Chorus", "Verse-Chorus-Bridge", "Verse-Only", "Chorus-Only", "Freeform"];
const STYLES = ["Auto", "Pop", "Rock", "Hip Hop", "R&B", "Country", "Electronic", "Jazz", "Folk", "Classical", "Metal", "Indie"];
const LANGUAGES = ["Auto", "English", "Spanish", "French", "German", "Italian", "Portuguese", "Japanese", "Korean", "Chinese"];
const MAX_TASK_PROMPT_LENGTH = 200;

const SAMPLE_LYRICS = [
  {
    title: "The Words Unsaid",
    text: "[Verse 1]\nI left my words out on the table\nWatched them fade like morning dew\nEvery moment, every fable\nCame undone before I knew\n\n[Chorus]\nNow the silence fills the room\nEchoes of a love immune\nTo the chances that we blew\nThe words unsaid belong to you",
  },
  {
    title: "Take Your Breath Away",
    text: "[Verse]\nStanding at the edge of something new\nThe world below is painted gold and blue\nEvery step I take feels like a leap\nInto a dream I've always wanted to keep\n\n[Chorus]\nAnd it takes your breath away\nLike the breaking of the day\nWhen the shadows fade to gray\nAnd you know you're here to stay",
  },
];

export function LyricsGeneratorForm() {
  const router = useRouter();
  const { data: session } = useSession();
  const { openSignModal, openPricingModal, user } = useAppContext();
  const t = useTranslations("upload");
  const commonT = useTranslations("common");
  const REQUIRED_LYRICS_CREDITS = 3;

  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [mood, setMood] = useState("Auto");
  const [structure, setStructure] = useState("Auto");
  const [style, setStyle] = useState("Auto");
  const [language, setLanguage] = useState("Auto");
  const [showSettings, setShowSettings] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<{ title: string; text: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [itemCopiedIdx, setItemCopiedIdx] = useState<number | null>(null);
  const [fullscreenLyrics, setFullscreenLyrics] = useState<{ title: string; text: string } | null>(null);

  const handleGenerateSong = (lyricsText: string, songTitle?: string) => {
    saveStudioHandoff({
      kind: "lyrics",
      lyrics: lyricsText,
      title: songTitle || title.trim() || undefined,
      sourceTool: "ai-lyrics-generator",
    });
    router.push("/" as any);
  };

  const handleAddVocalsToBeat = (lyricsText: string, songTitle?: string) => {
    saveStudioHandoff({
      kind: "lyrics",
      lyrics: lyricsText,
      title: songTitle || title.trim() || undefined,
      sourceTool: "ai-lyrics-generator",
    });
    router.push("/add-vocals-to-music" as any);
  };

  const OPT_KEYS: Record<string, Record<string, string>> = {
    mood: { Happy: "mood_happy", Sad: "mood_sad", Energetic: "mood_energetic", Romantic: "mood_romantic", Melancholic: "mood_melancholic", Dark: "mood_dark", Inspiring: "mood_inspiring", Dreamy: "mood_dreamy", Aggressive: "mood_aggressive" },
    structure: { "Verse-Chorus": "structure_vc", "Verse-Chorus-Bridge": "structure_vcb", "Verse-Only": "structure_vo", "Chorus-Only": "structure_co", Freeform: "structure_freeform" },
    style: { Pop: "style_pop", Rock: "style_rock", "Hip Hop": "style_hiphop", "R&B": "style_rnb", Country: "style_country", Electronic: "style_electronic", Jazz: "style_jazz", Folk: "style_folk", Classical: "style_classical", Metal: "style_metal", Indie: "style_indie" },
    lang: { English: "lang_english", Spanish: "lang_spanish", French: "lang_french", German: "lang_german", Italian: "lang_italian", Portuguese: "lang_portuguese", Japanese: "lang_japanese", Korean: "lang_korean", Chinese: "lang_chinese" },
  };
  const opt = (prefix: string, value: string): string => {
    if (value === "Auto") return t("auto_option");
    return t(OPT_KEYS[prefix][value]);
  };

  const selectClass = "h-10 text-sm bg-background";

  const startInsufficientCreditsFlow = () => {
    setIsGenerating(true);
    setResult(null);
    setError(null);
    runInsufficientCreditsFakeLoading({
      durationMs: getInsufficientCreditsDelayMsForUser(user),
      onComplete: () => {
        toast.error(<span>{t("error_insufficient_credits")}</span>);
        openPricingModal("lyrics_generator_insufficient_credits", {
          reason: "insufficient_credits",
          tool: "lyrics_generator",
        });
        setIsGenerating(false);
      },
    });
  };

  const handleGenerate = async () => {
    if (!session?.user) { openSignModal("lyrics_generator_auth_gate"); return; }
    if (!prompt.trim()) { toast.error(<span>{t("error_prompt_required")}</span>); return; }
    if (hasInsufficientCredits(user, REQUIRED_LYRICS_CREDITS)) {
      startInsufficientCreditsFlow();
      return;
    }
    setIsGenerating(true); setResult(null); setError(null);
    try {
      let fullPrompt = prompt.trim();
      const extras: string[] = [];
      if (title.trim()) extras.push(`Title: ${title.trim()}`);
      if (mood !== "Auto") extras.push(`Mood: ${mood}`);
      if (structure !== "Auto") extras.push(`Structure: ${structure}`);
      if (style !== "Auto") extras.push(`Style: ${style}`);
      if (language !== "Auto") extras.push(`Language: ${language}`);
      if (extras.length > 0) fullPrompt += `\n\n${extras.join("\n")}`;
      if (fullPrompt.length > MAX_TASK_PROMPT_LENGTH) {
        toast.error(
          <span>{t("api_errors.prompt_too_long", { maxLength: MAX_TASK_PROMPT_LENGTH })}</span>
        );
        setIsGenerating(false);
        return;
      }
      const res = await fetch("/api/task/create", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool: "generate-lyrics", prompt: fullPrompt }),
      });
      const data = await res.json();
      if (!data.success) {
        if (data.error === "insufficient_credits") {
          startInsufficientCreditsFlow();
          return;
        }
        setError(data.error || "generation_failed");
        setIsGenerating(false);
        return;
      }
      pollResult(data.generation_id);
    } catch { setError("network_error"); setIsGenerating(false); }
  };

  const pollResult = async (id: string) => {
    let attempts = 0;
    const poll = async () => {
      attempts++;
      try {
        const res = await fetch(`/api/task/status?id=${id}`);
        const data = await res.json();
        if (data.success && data.data) {
          if (data.data.status === "completed") {
            const items = data.data.result?.items || [];
            console.log("🎵 Lyrics result:", JSON.stringify(items));
            setResult(items);
            setIsGenerating(false);
            return;
          }
          if (data.data.status === "failed") { setError(data.data.error_message || "generation_failed"); setIsGenerating(false); return; }
        }
        if (attempts < 60) setTimeout(poll, 2000);
        else { setError("timeout"); setIsGenerating(false); }
      } catch { if (attempts < 60) setTimeout(poll, 2000); else { setError("timeout"); setIsGenerating(false); } }
    };
    poll();
  };

  const renderLyricsText = (text: string) => {
    return text.split(/(\[.*?\])/g).map((part, i) => {
      if (part.match(/^\[.*?\]$/)) {
        return (
          <div key={i} className="inline-block bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold text-xs px-2.5 py-1 rounded-md mb-2 mt-4 first:mt-0">
            <span>{part.replace(/[\[\]]/g, "")}</span>
          </div>
        );
      }
      return part.trim() ? (
        <p key={i} className="leading-relaxed mb-1 last:mb-0"><span>{part}</span></p>
      ) : null;
    });
  };

  // ── Right Panel ──
  const renderRightPanel = () => {
    if (isGenerating) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-center p-8">
          <div className="relative">
            <Loader2 className="size-10 animate-spin text-amber-500" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="size-3 rounded-full bg-amber-500/20 animate-ping" />
            </div>
          </div>
          <p className="text-sm text-muted-foreground mt-5"><span>{t("generating")}</span></p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex items-center justify-center h-full p-8">
          <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm max-w-sm text-center">
            {error === "timeout" && <span>{t("error_timeout")}</span>}
            {error === "network_error" && <span>{t("error_network")}</span>}
            {error !== "timeout" && error !== "network_error" && <span>{commonT("error")}</span>}
          </div>
        </div>
      );
    }

    // 无结果时显示空白引导状态
    if (!result || result.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-center p-8">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-500/20 to-yellow-500/20 flex items-center justify-center mb-4">
            <Wand2 className="w-7 h-7 text-amber-500" />
          </div>
          <h2 className="text-lg font-semibold text-foreground mb-2"><span>{t("result_title")}</span></h2>
          <p className="text-sm text-muted-foreground max-w-xs">
            <span>{t("prompt_placeholder")}</span>
          </p>
        </div>
      );
    }

    return (
      <div className="h-full flex flex-col">
        <div className="flex-1 p-4 space-y-4 overflow-hidden">
          {result.map((item, idx) => {
            const isItemCopied = itemCopiedIdx === idx;
            return (
              <div key={idx} className="rounded-xl border bg-card shadow-sm overflow-hidden">
                {/* Card header */}
                <div className="flex items-center justify-between px-4 py-3 bg-muted/15 border-b">
                  <span className="text-sm font-semibold">
                    <span>{item.title || `${t("lyrics_label")} ${idx + 1}`}</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => setFullscreenLyrics(item)}>
                      <Maximize2 className="size-3.5" />
                    </Button>
                    <Button variant="ghost" size="sm" className="h-7 shrink-0 whitespace-nowrap gap-1 px-2 text-xs"
                      onClick={() => {
                        navigator.clipboard.writeText(item.text);
                        setItemCopiedIdx(idx);
                        toast.success(<span>{t("copied")}</span>);
                        setTimeout(() => setItemCopiedIdx(null), 2000);
                      }}
                    >
                      {isItemCopied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                      <span>{isItemCopied ? t("copied") : t("copy")}</span>
                    </Button>
                  </div>
                </div>
                {/* Lyrics content */}
                <div
                  translate="no"
                  className="notranslate p-4 text-sm leading-relaxed text-foreground/85 font-serif space-y-0.5 overflow-y-auto max-h-[200px]"
                >
                  {renderLyricsText(item.text)}
                </div>
                {/* Card footer - Generate Song & Add Vocals to Beat */}
                <div className="flex flex-col gap-2 border-t bg-muted/10 px-4 py-3 sm:flex-row">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 flex-1 gap-1.5 border-amber-500/30 text-xs text-amber-600 hover:bg-amber-500/10 hover:text-amber-600"
                    onClick={() => handleGenerateSong(item.text, item.title)}
                  >
                    <Sparkles className="size-3.5" />
                    <span>{t("generate_song_btn")}</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 flex-1 gap-1.5 border-white/15 text-xs text-foreground/85 hover:border-amber-500/40 hover:bg-amber-500/10"
                    onClick={() => handleAddVocalsToBeat(item.text, item.title)}
                  >
                    <Music className="size-3.5" />
                    <span>Add Vocals to Beat</span>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <>
    <div translate="no" className="notranslate w-full grid grid-cols-1 lg:grid-cols-[1fr,1.4fr] gap-5">
      {/* ────────── Left: Form ────────── */}
      <div className="space-y-5">
        {/* Title */}
        <div className="space-y-1.5">
          <Label className="text-sm font-semibold text-foreground/90"><span>{t("title_label")}</span></Label>
          <Input
            placeholder={t("title_placeholder")}
            value={title} onChange={(e) => setTitle(e.target.value)}
            disabled={isGenerating}
            className="h-10 bg-background border-input/80 focus-visible:ring-amber-500/30"
          />
        </div>

        {/* Prompt */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-semibold text-foreground/90"><span>{t("prompt_label")}</span></Label>
            <span className="text-xs tabular-nums text-muted-foreground"><span>{prompt.length}/{MAX_TASK_PROMPT_LENGTH}</span></span>
          </div>
          <Textarea
            placeholder={t("prompt_placeholder")}
            value={prompt} onChange={(e) => setPrompt(e.target.value)}
            className="min-h-[130px] resize-none text-sm bg-background border-input/80 focus-visible:ring-amber-500/30"
            maxLength={MAX_TASK_PROMPT_LENGTH} disabled={isGenerating}
          />
        </div>

        {/* More Settings */}
        <div className="rounded-xl border bg-muted/20 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowSettings(!showSettings)}
            className="w-full flex items-center justify-between px-4 py-3 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors"
          >
            <span className="font-medium">{showSettings ? t("less_settings") : t("more_settings")}</span>
            {showSettings ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
          </button>
          {showSettings && (
            <div className="grid grid-cols-2 gap-3 p-4 pt-2 border-t">
              {[
                { key: "mood", value: mood, set: setMood, label: t("mood_label"), options: MOODS },
                { key: "structure", value: structure, set: setStructure, label: t("structure_label"), options: STRUCTURES },
                { key: "style", value: style, set: setStyle, label: t("style_label"), options: STYLES },
                { key: "lang", value: language, set: setLanguage, label: t("language_label"), options: LANGUAGES },
              ].map(({ key, value, set, label, options }) => (
                <div key={key} className="space-y-1">
                  <Label className="text-xs text-muted-foreground font-medium"><span>{label}</span></Label>
                  <Select value={value} onValueChange={set} disabled={isGenerating}>
                    <SelectTrigger className={selectClass}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {options.map((o) => <SelectItem key={o} value={o}>{opt(key, o)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Generate Button */}
        <Button
          onClick={handleGenerate}
          disabled={isGenerating}
          className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-semibold shadow-md shadow-amber-500/20 h-11 text-base gap-2"
        >
          {isGenerating ? (
            <><Loader2 className="size-5 animate-spin" /><span>{t("generating")}</span></>
          ) : (
            <><Wand2 className="size-5" /><span>{t("generate_btn")}</span></>
          )}
        </Button>
      </div>

      {/* ────────── Right: Results / Samples ────────── */}
      <div
        translate="no"
        className="notranslate rounded-xl border bg-card shadow-sm overflow-hidden flex flex-col h-[500px] lg:h-[650px]"
      >
        {renderRightPanel()}
      </div>
    </div>

    {/* Fullscreen lyrics modal */}
    {fullscreenLyrics && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setFullscreenLyrics(null)}>
        <div
          translate="no"
          className="notranslate relative w-full max-w-2xl max-h-[85vh] rounded-xl border bg-background shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b bg-muted/20">
            <h3 className="font-bold text-base"><span>{fullscreenLyrics.title || t("lyrics_label")}</span></h3>
            <button type="button" onClick={() => setFullscreenLyrics(null)} className="text-muted-foreground hover:text-foreground text-lg leading-none">&times;</button>
          </div>
          <div className="p-5 overflow-y-auto max-h-[70vh]">
            <div
              translate="no"
              className="notranslate text-sm leading-relaxed font-serif space-y-0.5"
            >
              {renderLyricsText(fullscreenLyrics.text)}
            </div>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
