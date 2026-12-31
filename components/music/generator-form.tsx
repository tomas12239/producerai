"use client";
import {recordMusicEvent,bindMusicMedia} from "@/lib/music-observability";

import { useState, useRef, useEffect, useCallback } from "react";
import { consumeStudioHandoff } from "@/lib/studio-handoff";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shuffle, Sparkles, Loader2, Check, Maximize2, Minimize2, Plus, Trash2, AlertTriangle, X } from "lucide-react";
import { detectArtistNames, detectCopyrightedLyrics } from "@/lib/artist-keywords";
import { getInsufficientCreditsDelayMsForUser, hasInsufficientCredits, runInsufficientCreditsFakeLoading } from "@/lib/insufficient-credits-flow";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { useAppContext } from "@/contexts/app";
import { useMusicGeneration } from "@/contexts/music-generation-context";
import { useTranslations } from "next-intl";
import { shouldShowLyricsFallbackForUser } from "@/lib/low-credit-lyrics-fallback";
import { trackAnalyticsEvent } from "@/lib/analytics";
import { ensureGuestSessionClient } from "@/lib/guest-client";
import { deriveFallbackSongTitle } from "@/lib/music-download-gate";

export function GeneratorForm({
  defaultPrompt = "",
}: {
  defaultPrompt?: string;
} = {}) {
  const { data: session } = useSession();
  const {
    openSignModal,
    openPricingModal,
    setShowLyricsFallbackModal,
    user,
  } = useAppContext();
  const {
    isGenerating,
    progressPercent,
    generationProgress,
    setIsGenerating,
    setProgressPercent,
    setGenerationProgress,
    setGeneratedMusicUrl,
    setGeneratedMusicTitle,
    setGeneratedMusicTracks,
    generationError,
    setGenerationError,
  } = useMusicGeneration();

  const t = useTranslations("upload");
  const REQUIRED_MUSIC_CREDITS = 10;
  const STUDIO_DRAFT_STORAGE_KEY = "producerai_studio_draft_v1";
  const STUDIO_DRAFT_TTL_MS = 30 * 60 * 1000;

  // 表单状态
  const [lyrics, setLyrics] = useState("");
  const [prompt, setPrompt] = useState(defaultPrompt);
  const [isPreparingSession, setIsPreparingSession] = useState(false);
  const hasRestoredDraftRef = useRef(false);
  const hadPrehydrationInputRef = useRef(false);
  // The server-rendered textarea is editable before React has attached events.
  // Capture its live value at first mount, before any controlled re-render.
  const promptTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lyricsTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const restorePrompt = useCallback((node: HTMLTextAreaElement | null) => {
    promptTextareaRef.current = node;
    if (node && node.value !== node.defaultValue) {
      hadPrehydrationInputRef.current = true;
      setPrompt(node.value.slice(0, 500));
    }
  }, []);
  const restoreLyrics = useCallback((node: HTMLTextAreaElement | null) => {
    lyricsTextareaRef.current = node;
    if (node && node.value !== node.defaultValue) {
      hadPrehydrationInputRef.current = true;
      setLyrics(node.value.slice(0, 5000));
    }
  }, []);
  const [title, setTitle] = useState("");
  const [instrumental, setInstrumental] = useState(false);
  const [activeTab, setActiveTab] = useState("text");

  useEffect(() => {
    const onPrefill = (event: Event) => {
      const custom = event as CustomEvent<{
        prompt?: string;
        instrumental?: boolean;
        style?: string;
      }>;
      const nextPrompt = custom.detail?.prompt?.trim();
      if (!nextPrompt) return;
      setActiveTab("text");
      setPrompt(nextPrompt.slice(0, 500));
      if (typeof custom.detail?.instrumental === "boolean") {
        setInstrumental(custom.detail.instrumental);
      }
      if (custom.detail?.style) {
        setMusicStyles([custom.detail.style]);
      }
      const target = document.getElementById("studio-generator");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    window.addEventListener("producerai:prefill-prompt", onPrefill);
    return () => window.removeEventListener("producerai:prefill-prompt", onPrefill);
  }, []);
  const [selectedModel, setSelectedModel] = useState("chirp-crow");
  const TITLE_MAX_LENGTH = 80;
  const TEXT_PROMPT_MAX_LENGTH = 500;
  const LYRICS_PROMPT_MAX_LENGTH = selectedModel === "chirp-v3-5" || selectedModel === "chirp-v4" ? 3000 : 5000;

  // 音乐风格
  const [musicStyles, setMusicStyles] = useState<string[]>([]);
  const [vocalGender, setVocalGender] = useState<string>("random");
  const [expanded, setExpanded] = useState(false);

  // Mubert 风格的 12 种音乐流派（单选）
  const MUSIC_STYLES = [
    { value: "Country", label: t("genres.country") },
    { value: "Folk", label: t("genres.folk") },
    { value: "Rock", label: t("genres.rock") },
    { value: "Blues", label: t("genres.blues") },
    { value: "Classical", label: t("genres.classical") },
    { value: "Disco", label: t("genres.disco") },
    { value: "Funk", label: t("genres.funk") },
    { value: "Pop", label: t("genres.pop") },
    { value: "Jazz", label: t("genres.jazz") },
    { value: "Electronic", label: t("genres.electronic") },
    { value: "Hip Hop", label: t("genres.hip_hop") },
    { value: "R&B", label: t("genres.r_and_b") },
  ];

  const isGeneratingRef = useRef<boolean>(false);
  const clientRequestIdRef = useRef<string | null>(null);
  const clientRequestFingerprintRef = useRef<string | null>(null);

  // Consume incoming lyrics handoff from AI Lyrics Generator, or restore OAuth-safe studio draft
  useEffect(() => {
    const handoff = consumeStudioHandoff("lyrics");
    if (handoff?.lyrics) {
      setActiveTab("lyrics");
      setInstrumental(false);
      setLyrics(handoff.lyrics.slice(0, 5000));
      if (handoff.title) {
        setTitle(handoff.title.slice(0, TITLE_MAX_LENGTH));
      }
      hasRestoredDraftRef.current = true;
      toast.success(<span>Lyrics loaded into Studio! Pick a style and click Generate.</span>);
      return;
    }

    if (!hadPrehydrationInputRef.current && !defaultPrompt) {
      try {
        const raw = window.localStorage.getItem(STUDIO_DRAFT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            prompt?: string;
            lyrics?: string;
            title?: string;
            activeTab?: string;
            instrumental?: boolean;
            musicStyles?: string[];
            savedAt?: number;
          };
          if (parsed?.savedAt && Date.now() - parsed.savedAt <= STUDIO_DRAFT_TTL_MS) {
            if (typeof parsed.prompt === "string" && parsed.prompt.trim()) {
              setPrompt(parsed.prompt.slice(0, TEXT_PROMPT_MAX_LENGTH));
            }
            if (typeof parsed.lyrics === "string" && parsed.lyrics.trim()) {
              setLyrics(parsed.lyrics.slice(0, 5000));
            }
            if (typeof parsed.title === "string" && parsed.title.trim()) {
              setTitle(parsed.title.slice(0, TITLE_MAX_LENGTH));
            }
            if (parsed.activeTab === "text" || parsed.activeTab === "lyrics") {
              setActiveTab(parsed.activeTab);
            }
            if (typeof parsed.instrumental === "boolean") {
              setInstrumental(parsed.instrumental);
            }
            if (Array.isArray(parsed.musicStyles) && parsed.musicStyles.length > 0) {
              setMusicStyles(parsed.musicStyles.filter((s): s is string => typeof s === "string"));
            }
          } else {
            window.localStorage.removeItem(STUDIO_DRAFT_STORAGE_KEY);
          }
        }
      } catch {
        // Ignore storage errors in private browsing
      }
    }
    hasRestoredDraftRef.current = true;
  }, [defaultPrompt]);

  // Persist user draft so Google OAuth sign-in redirects never erase typed prompts/lyrics
  useEffect(() => {
    if (!hasRestoredDraftRef.current) return;
    try {
      const hasDraft = Boolean(prompt.trim() || lyrics.trim() || title.trim() || musicStyles.length > 0);
      if (!hasDraft) {
        window.localStorage.removeItem(STUDIO_DRAFT_STORAGE_KEY);
        return;
      }
      window.localStorage.setItem(
        STUDIO_DRAFT_STORAGE_KEY,
        JSON.stringify({
          prompt,
          lyrics,
          title,
          activeTab,
          instrumental,
          musicStyles,
          savedAt: Date.now(),
        }),
      );
    } catch {
      // Ignore storage quota or private mode errors
    }
  }, [prompt, lyrics, title, activeTab, instrumental, musicStyles]);
  const isLyricsMode = activeTab === "lyrics";
  const currentPrompt = isLyricsMode ? lyrics : prompt;
  const canSubmit = isLyricsMode
    ? instrumental || Boolean(lyrics.trim())
    : Boolean(prompt.trim());

  const submitTickerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopSubmitTicker = () => {
    if (submitTickerRef.current) {
      clearInterval(submitTickerRef.current);
      submitTickerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (submitTickerRef.current) {
        clearInterval(submitTickerRef.current);
        submitTickerRef.current = null;
      }
    };
  }, []);

  /**
   * Categorize raw error messages into user-friendly messages + actionable hints
   */
  const categorizeError = (rawError: string): { messageKey: string; actionKey?: string } => {
    if (rawError === "timeout") return {
      messageKey: "generation_error_timeout",
      actionKey: "generation_error_service_action",
    };
    if (rawError === "network_error") return {
      messageKey: "generation_error_network",
      actionKey: "generation_error_retry_action",
    };
    if (rawError === "submission_unknown") return {
      messageKey: "generation_error_network",
      actionKey: "generation_error_retry_action",
    };
    if (rawError === "prompt_required") return {
      messageKey: "prompt_required",
      actionKey: "generation_error_retry_action",
    };
    if (rawError === "prompt_required_in_custom_mode") return {
      messageKey: "prompt_required_in_custom_mode",
      actionKey: "generation_error_retry_action",
    };
    if (rawError === "title_required") return {
      messageKey: "title_required",
      actionKey: "generation_error_retry_action",
    };
    if (rawError === "prompt_too_long") return {
      messageKey: "prompt_too_long",
      actionKey: "generation_error_retry_action",
    };
    if (rawError === "style_too_long") return {
      messageKey: "style_too_long",
      actionKey: "generation_error_retry_action",
    };
    if (rawError === "title_too_long") return {
      messageKey: "title_too_long",
      actionKey: "generation_error_retry_action",
    };
    if (rawError === "provider_input_rejected") return {
      messageKey: "generation_error_provider_input",
      actionKey: "generation_error_provider_input_action",
    };
    if (rawError === "provider_insufficient_quota") return {
      messageKey: "generation_error_provider_quota",
      actionKey: "generation_error_provider_quota_action",
    };
    if (rawError === "provider_rate_limited") return {
      messageKey: "generation_error_rate_limited",
      actionKey: "generation_error_rate_limited_action",
    };
    if (
      rawError === "provider_auth_error" ||
      rawError === "provider_unavailable" ||
      rawError === "runware_generation_failed" ||
      rawError === "runware_not_configured"
    ) return {
      messageKey: "generation_error_service",
      actionKey: "generation_error_service_action",
    };
    if (rawError === "provider_bad_response" || rawError === "provider_missing_task") return {
      messageKey: "generation_error_provider_bad_response",
      actionKey: "generation_error_provider_bad_response_action",
    };
    const e = rawError.toLowerCase();
    if (e.includes("artist name")) return {
      messageKey: "generation_error_artist_name",
      actionKey: "generation_error_artist_name_action",
    };
    if (e.includes("copyrighted")) return {
      messageKey: "generation_error_copyright",
      actionKey: "generation_error_copyright_action",
    };
    if (e.includes("moderation") || e.includes("inappropriate")) return {
      messageKey: "generation_error_moderation",
      actionKey: "generation_error_moderation_action",
    };
    if (e.includes("internal error") || e.includes("service issues") || e.includes("upstream")) return {
      messageKey: "generation_error_service",
      actionKey: "generation_error_service_action",
    };
    if (e.includes("audio generation failed")) return {
      messageKey: "generation_error_audio_failed",
      actionKey: "generation_error_audio_failed_action",
    };
    if (e.includes("lyrics are empty") || e.includes("too short") || e.includes("malformed")) return {
      messageKey: "generation_error_lyrics_empty",
      actionKey: "generation_error_lyrics_empty_action",
    };
    return {
      messageKey: "generation_error_generic",
      actionKey: "generation_error_retry_action",
    };
  };

  const handleGenerationError = (
    errorMessage?: string | null,
    options?: { creditStatus?: "refunded" | "not_charged" }
  ) => {
    trackAnalyticsEvent("GenerationFailed", {
      tool: "music_generator",
      model: selectedModel,
      mode: isLyricsMode ? "lyrics" : "text",
      failure_type: errorMessage || "unknown",
      credit_status: options?.creditStatus,
    });
    setIsGenerating(false);
    isGeneratingRef.current = false;
    setProgressPercent(0);
    setGenerationProgress("");

    const { messageKey, actionKey } = categorizeError(errorMessage || "");
    const messageText = t(`generation_errors.${messageKey}`);
    const actionText = actionKey ? t(`generation_errors.${actionKey}`) : undefined;
    setGenerationError({
      message: messageText,
      action: actionText,
      creditStatus: options?.creditStatus,
    });
    toast.error(<span>{messageText}</span>, {
      description: actionText ? <span>{actionText}</span> : undefined,
      duration: 6000,
    });
  };

  const startInsufficientCreditsFlow = () => {
    setIsGenerating(true);
    isGeneratingRef.current = true;
    setGenerationError(null);
    runInsufficientCreditsFakeLoading({
      setProgressPercent,
      setGenerationProgress,
      durationMs: getInsufficientCreditsDelayMsForUser(user),
      onComplete: () => {
        const openUpgradeFromToast = () =>
          openPricingModal("insufficient_credits_toast", {
            reason: "insufficient_credits",
            tool: "music_generator",
          });
        toast.error(
          <button
            type="button"
            onClick={openUpgradeFromToast}
            className="text-left underline-offset-2 hover:underline"
          >
            <span>{t("api_errors.insufficient_credits")}</span>
          </button>,
          {
            action: {
              label: "Upgrade",
              onClick: openUpgradeFromToast,
            },
          },
        );
        if (shouldShowLyricsFallbackForUser(user)) {
          setShowLyricsFallbackModal(true);
        } else {
          openPricingModal("music_generator_insufficient_credits", {
            reason: "insufficient_credits",
            tool: "music_generator",
          });
        }
        setIsGenerating(false);
        isGeneratingRef.current = false;
      },
    });
  };

  /**
   * ✅ 轮询函数（复用图片生成逻辑）
   */
  const pollTaskStatus = async (
    generationId: string,
    statusEndpoint = "/api/music-task-status",
  ) => {
    const maxAttempts = 300; // 最多轮询300次（10分钟）
    let attempts = 0;

    const poll = async () => {
      attempts++;

      // 设置进度（平滑承接前置等待进度，避免回退）
      const baseProgress = 45;
      const maxProgress = 92;
      const progress = Math.min(
        baseProgress + Math.round((1 - Math.exp(-attempts / 12)) * (maxProgress - baseProgress)),
        maxProgress
      );
      setProgressPercent(progress);

      // 根据不同阶段显示不同的进度信息（平滑承接前置 preparing -> initializing）
      if (attempts < 15) {
        setGenerationProgress(t("generation_progress.progress_composing"));
      } else if (attempts < 45) {
        setGenerationProgress(t("generation_progress.progress_instruments"));
      } else if (attempts < 100) {
        setGenerationProgress(t("generation_progress.progress_almost_done"));
      } else {
        setGenerationProgress(t("generation_progress.progress_masterpiece"));
      }

      try {
        // ✅ 调用音乐任务状态查询接口
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        const response = await fetch(`${statusEndpoint}?generation_id=${generationId}`, {
          signal: controller.signal
        });
        clearTimeout(timeoutId);

        const data = await response.json();

        if (data.success && data.data) {
          const { status, generated_music_url, error_message, music_tracks } = data.data;

          // ✅ 完成
          if (status === 'completed') {
            try {
              window.localStorage.setItem("producer_ai_has_generated_song", "1");
              if (!user) {
                window.localStorage.setItem("producer_ai_guest_trial_exhausted", "1");
                window.dispatchEvent(new Event("music:guest-credits-updated"));
              }
            } catch {}
            recordMusicEvent(generationId,'backend_completed',{task_id:generationId});
            if(generated_music_url)bindMusicMedia(generated_music_url,generationId);
            for(const track of music_tracks||[])if(track.audio_url)bindMusicMedia(track.audio_url,generationId);
            trackAnalyticsEvent("GenerationCompleted", {
              tool: "music_generator",
              model: selectedModel,
              mode: isLyricsMode ? "lyrics" : "text",
              result_count:
                music_tracks?.length || (generated_music_url ? 1 : 0),
            });
            setProgressPercent(100);
            setGenerationProgress(t("generation_progress.progress_ready"));
            setTimeout(() => {
              // 优先使用 music_tracks，如果没有则使用单个 URL（向后兼容）
              if (music_tracks && music_tracks.length > 0) {
                setGeneratedMusicTracks(music_tracks);
                // 为了向后兼容，也设置第一个音轨的 URL
                if (music_tracks[0]?.audio_url) {
                  setGeneratedMusicUrl(music_tracks[0].audio_url);
                }
              } else if (generated_music_url) {
                // 向后兼容：如果没有 music_tracks，使用单个 URL
                setGeneratedMusicUrl(generated_music_url);
                setGeneratedMusicTracks([]);
              }
              setGeneratedMusicTitle(music_tracks?.[0]?.title || title || t("generation_progress.default_music_title"));
              toast.success(<span>{t("generation_progress.music_ready_toast")}</span>);
              setIsGenerating(false);
              isGeneratingRef.current = false;
            }, 500);
            return;
          }

          // ✅ 失败
          if (status === 'failed') {
            recordMusicEvent(generationId,'backend_failed',{task_id:generationId,error_code:'backend_failed'});
            handleGenerationError(error_message, { creditStatus: "refunded" });
            return;
          }
        }

        // 继续轮询
        if (attempts < maxAttempts) {
          setTimeout(poll, 2000);
        } else {
          handleGenerationError("timeout");
        }
      } catch (error) {
        console.error("轮询失败:", error);

        if (error instanceof Error && error.name === 'AbortError') {
          console.log("请求超时，继续轮询...");
          if (attempts < maxAttempts) {
            setTimeout(poll, 2000);
          } else {
            handleGenerationError("timeout");
          }
          return;
        }

        if (attempts < maxAttempts) {
          setTimeout(poll, 2000);
        } else {
          handleGenerationError("timeout");
        }
      }
    };

    setIsGenerating(true);
    isGeneratingRef.current = true;
    setGenerationProgress(t("generation_progress.progress_starting"));

    poll();
  };

  /**
   * ✅ 提交生成请求
   */
  const handleGenerate = async () => {
    if (isGeneratingRef.current) return;
    isGeneratingRef.current = true;
    let keepLock = false;
    if (typeof window !== "undefined") {
      (window as unknown as { __produceraiGenerationActive?: boolean }).__produceraiGenerationActive = true;
      window.dispatchEvent(new CustomEvent("producerai:user-engaged"));
    }

    try {
    // 参数验证前置：先校验必填与风格自动兜底，再触发游客建会，避免空点白建 Guest Session
    const rawTrimmedPrompt = currentPrompt.trim();
    const trimmedPrompt =
      !isLyricsMode && !rawTrimmedPrompt && musicStyles.length > 0
        ? `A ${musicStyles.join(", ")} ${instrumental ? "instrumental" : "song"} track`
        : rawTrimmedPrompt;
    const trimmedTitle = title.trim();
    if (!isLyricsMode && !trimmedPrompt) {
      toast.error(<span>{t("api_errors.prompt_required")}</span>);
      promptTextareaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      promptTextareaRef.current?.focus();
      return;
    }

    if (!isLyricsMode && trimmedPrompt.length > TEXT_PROMPT_MAX_LENGTH) {
      toast.error(<span>{t("api_errors.prompt_too_long", { maxLength: TEXT_PROMPT_MAX_LENGTH })}</span>);
      return;
    }

    if (isLyricsMode && trimmedTitle.length > TITLE_MAX_LENGTH) {
      toast.error(<span>{t("api_errors.title_too_long", { maxLength: TITLE_MAX_LENGTH })}</span>);
      return;
    }

    const effectiveTitle = isLyricsMode
      ? trimmedTitle || deriveFallbackSongTitle(trimmedPrompt, t("generation_progress.default_music_title"), TITLE_MAX_LENGTH)
      : trimmedTitle;

    if (isLyricsMode && !instrumental && !trimmedPrompt) {
      toast.error(<span>{t("api_errors.lyrics_required")}</span>);
      lyricsTextareaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      lyricsTextareaRef.current?.focus();
      return;
    }

    if (isLyricsMode && !instrumental && trimmedPrompt.length > LYRICS_PROMPT_MAX_LENGTH) {
      toast.error(<span>{t("api_errors.prompt_too_long", { maxLength: LYRICS_PROMPT_MAX_LENGTH })}</span>);
      return;
    }

    // 双轨防薅免登录体验（Dola AI 设备指纹+墓碑表 + VideoAny DAW-1413 免登录付费）
    if (!session?.user) {
      setIsPreparingSession(true);
      const guestRes = await ensureGuestSessionClient("trial");
      setIsPreparingSession(false);
      if (!guestRes.ok) {
        if (guestRes.error === "timeout" || guestRes.error === "network_error") {
          handleGenerationError(guestRes.error);
          return;
        }
        const openGuestUpgrade = () => openPricingModal("guest_trial_exhausted");
        toast.error(
          <button
            type="button"
            onClick={openGuestUpgrade}
            className="text-left underline-offset-2 hover:underline"
          >
            <span>{guestRes.error || t("api_errors.sign_in_required")}</span>
          </button>,
          {
            action: {
              label: "Upgrade",
              onClick: openGuestUpgrade,
            },
          },
        );
        openGuestUpgrade();
        return;
      }
      if ((guestRes.remainingCredits || 0) < 10) {
        openPricingModal("guest_trial_exhausted");
        return;
      }
    }

    // 前端检测：艺人名提示（不阻止，只是提醒）
    const detectedArtists = detectArtistNames(trimmedPrompt);
    if (detectedArtists.length > 0) {
      toast.warning(<span>{t("artist_name_warning_title")}</span>, {
        description: <span>{t("artist_name_warning_desc")}</span>,
        duration: 6000,
        icon: <AlertTriangle className="h-5 w-5 text-amber-500" />,
      });
    }


    // Frontend copyright-lyrics guard: block before charging or submitting.
    if (trimmedPrompt && detectCopyrightedLyrics(trimmedPrompt)) {
      setGenerationError({
        message: t("generation_errors.copyright_block_title"),
        action: t("generation_errors.copyright_block_desc"),
        creditStatus: "not_charged",
      });
      return;
    }

    // 前端检测：侵权歌词提示（不阻止，只是提醒）


    if (hasInsufficientCredits(user, REQUIRED_MUSIC_CREDITS)) {
      keepLock = true;
      startInsufficientCreditsFlow();
      return;
    }

    setGenerationError(null);
    setIsGenerating(true);
    setProgressPercent(6);
    setGenerationProgress(t("generation_progress.progress_preparing"));

    stopSubmitTicker();
    const submitStartedAt = Date.now();
    submitTickerRef.current = setInterval(() => {
      const elapsed = Date.now() - submitStartedAt;
      const nextPct = Math.min(44, 6 + Math.round((elapsed / 16000) * 38));
      setProgressPercent(nextPct);
      if (elapsed < 7000) {
        setGenerationProgress(t("generation_progress.progress_preparing"));
      } else {
        setGenerationProgress(t("generation_progress.progress_initializing"));
      }
    }, 500);

    try {
      // ✅ 构建请求参数
      const requestBody: any = {
        mv: selectedModel,
        make_instrumental: instrumental,
        is_lyrics_mode: isLyricsMode,
        music_style: musicStyles.length > 0 ? musicStyles.join(", ") : undefined,
        // 默认参数（前端不展示但仍传给 KIE）
        exclude_tags: undefined,
        style_weight: 0.65,
        creativity: 0.65,
        audio_consistency: 0.65,
      };

      // Text to Music
      if (!isLyricsMode) {
        requestBody.prompt = trimmedPrompt;
        if (musicStyles.length > 0) requestBody.tags = musicStyles.join(", ");
        if (!instrumental && vocalGender !== "random") {
          requestBody.vocal_gender = vocalGender;
        }
      }
      // Lyrics to Music
      else {
        if (!instrumental) {
          requestBody.prompt = trimmedPrompt;
        }
        requestBody.title = effectiveTitle;
        if (musicStyles.length > 0) requestBody.tags = musicStyles.join(", ");
        if (!instrumental && vocalGender !== "random") {
          requestBody.vocal_gender = vocalGender;
        }
      }

      const requestFingerprint = JSON.stringify(requestBody);
      if (
        !clientRequestIdRef.current
        || clientRequestFingerprintRef.current !== requestFingerprint
      ) {
        clientRequestIdRef.current = typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `music_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      }
      clientRequestFingerprintRef.current = requestFingerprint;
      requestBody.client_request_id = clientRequestIdRef.current;

      // ✅ 调用音乐生成接口
      const isPaidUser = Boolean(user?.credits?.is_recharged);
      const generationEndpoint = "/api/generate-music-runware";
      recordMusicEvent(clientRequestIdRef.current,'submit_started',{context:{model:selectedModel,feature:'text_to_music'}});
      let response: Response;
      let result: any;
      try {
        response = await fetch(generationEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        });

        result = await response.json();

        // The server is authoritative for paid/free status. If the client context
        // was still refreshing, switch once to the route selected by the server.
        if (result.error === "paid_users_use_kie" || result.error === "runware_not_configured" || result.error === "free_users_use_runware") {
          const correctedEndpoint = (result.error === "paid_users_use_kie" || result.error === "runware_not_configured")
            ? "/api/generate-music"
            : "/api/generate-music-runware";
          response = await fetch(correctedEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(requestBody),
          });
          result = await response.json();
        }
      } finally {
        stopSubmitTicker();
      }

      recordMusicEvent(clientRequestIdRef.current,result.success?'submit_response':/insufficient_credits|proxy_vpn_not_allowed|authentication_required/.test(result.error||'')?'business_rejected':'client_failed',{http_status:response.status,error_code:result.success?undefined:result.error||'submit_failed'});
      if (result.success) {
        recordMusicEvent(clientRequestIdRef.current,'task_received',{task_id:result.generation_id});
        clientRequestIdRef.current = null;
        keepLock = true;
        try {
          window.localStorage.removeItem(STUDIO_DRAFT_STORAGE_KEY);
        } catch {
          // Ignore storage errors
        }
        trackAnalyticsEvent("GenerationStarted", {
          tool: "music_generator",
          model: selectedModel,
          mode: isLyricsMode ? "lyrics" : "text",
          instrumental,
        });
        // ✅ 开始轮询
        pollTaskStatus(
          result.generation_id,
          result.status_endpoint || "/api/music-task-status-runware",
        );
      } else {
        // 处理错误
        const errorKey = result.error || "generation_failed";
        if (errorKey === "insufficient_credits") {
          clientRequestIdRef.current = null;
          keepLock = true;
          startInsufficientCreditsFlow();
        } else if (errorKey === "proxy_vpn_not_allowed") {
          toast.error(<span>{t("api_errors.proxy_vpn_not_allowed")}</span>);
          setIsGenerating(false);
          isGeneratingRef.current = false;
          setProgressPercent(0);
          setGenerationProgress("");
        } else {
          if (result.creditStatus !== "reservation_held") {
            clientRequestIdRef.current = null;
          }
          const creditStatus = result.creditStatus === "refunded" || result.creditStatus === "not_charged"
            ? result.creditStatus
            : undefined;
          handleGenerationError(result.error || "generation_failed", {
            creditStatus,
          });
        }
      }
    } catch (error) {
      recordMusicEvent(clientRequestIdRef.current,'client_failed',{error_code:'network_request_failed'});
      console.error("Error generating music:", error);
      handleGenerationError("network_error");
    }
    } finally {
      stopSubmitTicker();
      setIsPreparingSession(false);
      if (!keepLock) isGeneratingRef.current = false;
    }
  };

  const handleRandomPrompt = () => {
    const prompts = t.raw("random_prompts") as string[];
    setPrompt(prompts[Math.floor(Math.random() * prompts.length)]);
  };

  const handleRandomLyrics = () => {
    setLyrics(t("sample_lyrics"));
  };

  return (
    <div translate="no" className="notranslate flex h-full flex-col">
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="flex h-full flex-col"
      >
          <TabsList
            className="mb-4 grid h-auto min-h-12 w-full flex-shrink-0 grid-cols-2 rounded-[10px] border border-[#1e291a] bg-[#172015] p-1"
          >
            <TabsTrigger value="text" className="min-w-0 whitespace-normal rounded-[8px] py-2 text-center text-sm font-bold leading-tight text-[#a7b39a] data-[state=active]:bg-[#ff9f0a] data-[state=active]:text-white data-[state=active]:shadow-none [&>span]:min-w-0 [&>span]:whitespace-normal [&>span>span]:break-words [&>span>span]:whitespace-normal [&>span>span]:[overflow-wrap:anywhere] sm:text-base"><span>{t("tab_text_to_music")}</span></TabsTrigger>
            <TabsTrigger value="lyrics" className="min-w-0 whitespace-normal rounded-[8px] py-2 text-center text-sm font-bold leading-tight text-[#a7b39a] data-[state=active]:bg-[#ff9f0a] data-[state=active]:text-white data-[state=active]:shadow-none [&>span]:min-w-0 [&>span]:whitespace-normal [&>span>span]:break-words [&>span>span]:whitespace-normal [&>span>span]:[overflow-wrap:anywhere] sm:text-base"><span>{t("tab_lyrics_to_music")}</span></TabsTrigger>
          </TabsList>

          {/* 可滚动的表单内容区域 - 为底部按钮预留空间 */}
          <div className="flex-1 overflow-y-auto pb-24 pr-1 sm:pb-4">
            <TabsContent value="text" className="mt-2">
            <div className="space-y-4 pr-1">
          {/* Prompt 输入 */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-lg font-black text-[#f4efe7]"><span>{t("prompt_label")}</span></Label>
              <div className="text-sm font-medium text-[#aebb9e]">
                <span>{prompt.length}/{TEXT_PROMPT_MAX_LENGTH}</span>
              </div>
            </div>
            <div className="overflow-hidden rounded-[10px] border border-[#334128] bg-[#0f0e0d] shadow-inner shadow-black/30 focus-within:ring-2 focus-within:ring-[#ff9f0a]">
              <Textarea
                placeholder={t("prompt_placeholder_music")}
                ref={restorePrompt}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className={`resize-none border-0 bg-transparent px-3 py-3 text-base text-[#f4efe7] shadow-none placeholder:text-[#575d51] focus-visible:ring-0 focus-visible:ring-offset-0 ${
                  expanded
                    ? "min-h-[220px] md:min-h-[260px]"
                    : "min-h-[124px] sm:min-h-[108px] lg:min-h-[112px]"
                }`}
                maxLength={TEXT_PROMPT_MAX_LENGTH}
                disabled={isGenerating || isPreparingSession}
              />
              <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-white/[0.06] bg-[#141311]/95 px-2 py-2">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleRandomPrompt}
                    disabled={isGenerating || isPreparingSession}
                    className="flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-[10px] border border-white/[0.06] bg-white/[0.04] px-2.5 text-xs font-semibold text-[#c8c1b5] transition-colors hover:border-[#ff9f0a]/70 hover:text-white disabled:opacity-50 sm:h-9 sm:gap-1.5 sm:px-3 sm:text-sm"
                  >
                    <Shuffle className="size-3.5 shrink-0" />
                    <span>{t("random_btn")}</span>
                  </button>
                  <div className="hidden h-4 w-px bg-white/10 sm:block" />
                  <button
                    type="button"
                    onClick={() => setInstrumental(!instrumental)}
                    disabled={isGenerating || isPreparingSession}
                    className={`flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold transition-colors sm:px-3 sm:text-sm ${
                      instrumental
                        ? "border-[#ff9f0a] bg-[#ff9f0a] text-white"
                        : "border-white/[0.06] bg-white/[0.04] text-[#c8c1b5] hover:border-[#ff9f0a]/70 hover:text-white"
                    }`}
                  >
                    <span className={`flex items-center justify-center w-4 h-4 shrink-0 rounded border transition-colors ${
                      instrumental
                        ? "border-stone-950 bg-stone-950 text-amber-300"
                        : "border-stone-500"
                    }`}>
                      {instrumental && <Check className="size-3 stroke-[3]" />}
                    </span>
                    <span>{t("instrumental_only")}</span>
                  </button>
                  <div className="hidden h-4 w-px bg-white/10 sm:block" />
                  <button
                    type="button"
                    onClick={() => { setActiveTab("lyrics"); setInstrumental(false); }}
                    className="flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-[10px] border border-white/[0.06] bg-white/[0.04] px-2.5 text-xs font-semibold text-[#c8c1b5] transition-colors hover:border-[#ff9f0a]/70 hover:text-white sm:h-9 sm:px-3 sm:text-sm"
                  >
                    <Plus className="size-3.5 shrink-0 sm:size-4" />
                    <span>{t("lyrics_btn")}</span>
                  </button>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setExpanded(!expanded)}
                    aria-label={expanded ? "Collapse prompt editor" : "Expand prompt editor"}
                    className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-white/[0.06] bg-white/[0.04] text-[#aebb9e] transition-colors hover:border-[#ff9f0a]/70 hover:text-white sm:h-9 sm:w-9"
                  >
                    {expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
                  </button>
                </div>
              </div>
            </div>
            {!prompt.trim() && (() => {
              const rawPrompts = t.raw("random_prompts");
              const quickPrompts = Array.isArray(rawPrompts)
                ? (rawPrompts as string[]).filter((item) => typeof item === "string" && item.trim()).slice(0, 3)
                : [];
              if (quickPrompts.length === 0) return null;
              return (
                <div className="flex flex-wrap items-center gap-1.5 pt-1" data-quick-prompt-chips="">
                  {quickPrompts.map((samplePrompt, idx) => (
                    <button
                      key={`quick-prompt-${idx}`}
                      type="button"
                      disabled={isGenerating || isPreparingSession}
                      onClick={() => {
                        setPrompt(samplePrompt.slice(0, TEXT_PROMPT_MAX_LENGTH));
                        trackAnalyticsEvent("QuickPromptChipClicked", {
                          tool: "music_generator",
                          chip_index: idx,
                        });
                        promptTextareaRef.current?.focus();
                      }}
                      className="max-w-full truncate rounded-full border border-[#334128] bg-[#141a12] px-3 py-1 text-xs font-semibold text-[#c9d4bc] transition-colors hover:border-[#ff9f0a]/70 hover:bg-[#1e261b] hover:text-white disabled:opacity-50"
                      title={samplePrompt}
                    >
                      <span>{samplePrompt.length > 42 ? `${samplePrompt.slice(0, 42)}…` : samplePrompt}</span>
                    </button>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* 音乐风格（单选） */}
          <div className="space-y-2">
            <div className="pointer-events-none select-none text-lg font-black text-[#f4efe7]"><span>{t("music_style_label")}</span></div>
            <div className="flex flex-wrap gap-2">
              {MUSIC_STYLES.map((style) => (
                <button
                  key={style.value}
                  type="button"
                  onClick={() => setMusicStyles(prev => prev.includes(style.value) ? prev.filter(s => s !== style.value) : [...prev, style.value])}
                  disabled={isGenerating}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors ${
                    musicStyles.includes(style.value)
                      ? "border-[#ff9f0a] bg-[#5e3b00] text-[#ffb22d]"
                      : "border-[#334128] bg-transparent text-[#aebb9e] hover:border-[#ff9f0a]/70 hover:text-white"
                  }`}
                >
                  <span>{style.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Vocal Gender */}
          {!instrumental && (
            <div className="space-y-1.5">
              <Label className="text-base font-black text-[#f4efe7]"><span>{t("vocal_label")}</span></Label>
              <div className="flex items-center gap-2">
                {[
                  { label: t("vocal_random"), value: "random" },
                  { label: t("vocal_male"), value: "m" },
                  { label: t("vocal_female"), value: "f" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setVocalGender(opt.value)}
                    disabled={isGenerating}
                    className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors ${
                      vocalGender === opt.value
                        ? "border-[#ff9f0a] bg-[#5e3b00] text-[#ffb22d]"
                        : "border-[#334128] bg-transparent text-[#aebb9e] hover:border-[#ff9f0a]/70 hover:text-white"
                    }`}
                  >
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </TabsContent>

        <TabsContent value="lyrics" className="mt-2">
          <div className="space-y-4 pr-1">
          {/* 歌词输入 - 只在非纯音乐时显示 */}
          {!instrumental && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-lg font-black text-[#f4efe7]"><span>{t("lyrics_label")}</span></Label>
                <div className="text-sm font-medium text-[#aebb9e]">
                  <span>{lyrics.length}/5000</span>
                </div>
              </div>
              <div className="overflow-hidden rounded-[10px] border border-[#334128] bg-[#0f0e0d] shadow-inner shadow-black/30 focus-within:ring-2 focus-within:ring-[#ff9f0a]">
                <Textarea
                  placeholder={t("lyrics_placeholder")}
                  ref={restoreLyrics}
                  value={lyrics}
                  onChange={(e) => setLyrics(e.target.value)}
                  className={`resize-none border-0 bg-transparent px-3 py-3 text-sm text-[#f4efe7] shadow-none placeholder:text-[#575d51] focus-visible:ring-0 focus-visible:ring-offset-0 md:text-base ${
                    expanded
                      ? "min-h-[260px] md:min-h-[340px]"
                      : "min-h-[140px] md:min-h-[130px] lg:min-h-[150px]"
                  }`}
                  maxLength={5000}
                  disabled={isGenerating || isPreparingSession}
                />
                <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-white/[0.06] bg-[#141311]/95 px-2 py-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleRandomLyrics}
                      disabled={isGenerating || isPreparingSession}
                      className="flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-[10px] border border-white/[0.06] bg-white/[0.04] px-2.5 text-xs font-semibold text-[#c8c1b5] transition-colors hover:border-[#ff9f0a]/70 hover:text-white disabled:opacity-50 sm:h-9 sm:gap-1.5 sm:px-3 sm:text-sm"
                    >
                      <Shuffle className="size-3.5 shrink-0" />
                      <span>{t("random_btn")}</span>
                    </button>
                    <div className="hidden h-4 w-px bg-white/10 sm:block" />
                    <button
                      type="button"
                      onClick={() => setInstrumental(!instrumental)}
                      disabled={isGenerating || isPreparingSession}
                      className={`flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold transition-colors sm:px-3 sm:text-sm ${
                        instrumental
                          ? "border-[#ff9f0a] bg-[#ff9f0a] text-white"
                          : "border-white/[0.06] bg-white/[0.04] text-[#c8c1b5] hover:border-[#ff9f0a]/70 hover:text-white"
                      }`}
                    >
                      <span className={`flex items-center justify-center w-4 h-4 rounded border transition-colors ${
                        instrumental
                          ? "border-stone-950 bg-stone-950 text-amber-300"
                          : "border-stone-500"
                      }`}>
                        {instrumental && <Check className="size-3 stroke-[3]" />}
                      </span>
                      <span>{t("instrumental_only")}</span>
                    </button>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLyrics("")}
                      disabled={isGenerating || isPreparingSession || !lyrics}
                      className="flex h-8 items-center gap-1.5 rounded-[10px] border border-white/[0.06] bg-white/[0.04] px-2.5 text-xs font-semibold text-[#c8c1b5] transition-colors hover:border-[#ff9f0a]/70 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 sm:h-9 sm:px-3 sm:text-sm"
                    >
                      <Trash2 className="size-3.5" />
                      <span>{t("clear_btn")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpanded(!expanded)}
                      aria-label={expanded ? "Collapse lyrics editor" : "Expand lyrics editor"}
                      className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-white/[0.06] bg-white/[0.04] text-[#aebb9e] transition-colors hover:border-[#ff9f0a]/70 hover:text-white sm:h-9 sm:w-9"
                    >
                      {expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 歌曲标题 - 可选（留空自动生成默认标题） */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-1 text-lg font-black text-[#f4efe7]">
                <span>{t("song_title")}</span>
              </Label>
              <div className="text-sm font-medium text-[#aebb9e]">
                <span>{title.length}/{TITLE_MAX_LENGTH}</span>
              </div>
            </div>
            <Input
              placeholder={t("song_title_placeholder")}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isGenerating}
              maxLength={TITLE_MAX_LENGTH}
              className="rounded-[10px] border-[#334128] bg-[#0f0e0d] text-[#f4efe7] shadow-inner shadow-black/30 placeholder:text-[#575d51] focus-visible:ring-[#ff9f0a]"
            />
          </div>

          {/* 音乐风格（单选） */}
          <div className="space-y-2">
            <div className="pointer-events-none select-none text-lg font-black text-[#f4efe7]"><span>{t("music_style_label")}</span></div>
            <div className="flex flex-wrap gap-2">
              {MUSIC_STYLES.map((style) => (
                <button
                  key={style.value}
                  type="button"
                  onClick={() => setMusicStyles(prev => prev.includes(style.value) ? prev.filter(s => s !== style.value) : [...prev, style.value])}
                  disabled={isGenerating}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors ${
                    musicStyles.includes(style.value)
                      ? "border-[#ff9f0a] bg-[#5e3b00] text-[#ffb22d]"
                      : "border-[#334128] bg-transparent text-[#aebb9e] hover:border-[#ff9f0a]/70 hover:text-white"
                  }`}
                >
                  <span>{style.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Vocal Gender */}
          {!instrumental && (
            <div className="space-y-1.5">
              <Label className="text-base font-black text-[#f4efe7]"><span>{t("vocal_label")}</span></Label>
              <div className="flex items-center gap-2">
                {[
                  { label: t("vocal_random"), value: "random" },
                  { label: t("vocal_male"), value: "m" },
                  { label: t("vocal_female"), value: "f" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setVocalGender(opt.value)}
                    disabled={isGenerating}
                    className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors ${
                      vocalGender === opt.value
                        ? "border-[#ff9f0a] bg-[#5e3b00] text-[#ffb22d]"
                        : "border-[#334128] bg-transparent text-[#aebb9e] hover:border-[#ff9f0a]/70 hover:text-white"
                    }`}
                  >
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </TabsContent>
          </div>

          {/* 固定在底部的生成按钮区域（移动端固定吸底，突破父级 overflow 限制，一指触达） */}
          <div className="fixed inset-x-0 bottom-0 z-40 flex-shrink-0 border-t border-[#25301f] bg-[#151411]/95 px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md sm:static sm:-mx-5 sm:-mb-5 sm:px-5 sm:py-4 sm:shadow-none">
            {generationError && !isGenerating && (
              <div
                role="alert"
                className="mb-2.5 flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-950/75 px-3 py-2 text-xs text-red-100"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-snug text-red-100"><span>{generationError.message}</span></p>
                  {generationError.action && (
                    <p className="mt-0.5 text-[11px] leading-snug text-red-200/85"><span>{generationError.action}</span></p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setGenerationError(null)}
                  aria-label="Dismiss error"
                  className="rounded-md p-1 text-red-200/75 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <Button
              translate="no"
              className="notranslate h-14 w-full rounded-[12px] bg-gradient-to-r from-[#ff9f0a] via-amber-500 to-orange-500 text-base font-black text-white shadow-[0_16px_34px_rgba(255,159,10,0.28)] transition-all active:scale-[0.98] hover:-translate-y-0.5 hover:bg-[#ffad2e]"
              size="lg"
              onClick={handleGenerate}
              disabled={isGenerating || isPreparingSession}
            >
              <div className="flex items-center justify-center w-full">
                {isGenerating || isPreparingSession ? (
                  <>
                    <Loader2 className="mr-2 size-5 animate-spin" />
                    <span>{isPreparingSession ? t("generation_progress.progress_preparing") : (generationProgress || t("generating_text"))}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 size-5" />
                    <span>{t("generate_button")} ({t("credits_per_gen", { count: 10 })})</span>
                  </>
                )}
              </div>
            </Button>
            {!session?.user && !isGenerating && (
              <p className="mt-2 text-center text-[11px] font-medium text-stone-400">
                <span>Try free instantly · No sign-up required</span>
              </p>
            )}

            {/* 进度提示 - 简化版 */}
            {isGenerating && (
              <div className="mt-3 text-center">
                <p className="text-sm font-medium text-stone-400">
                  <span>{t("generation_progress.view_progress_right")}</span>
                </p>
              </div>
            )}
          </div>
      </Tabs>
    </div>
  );
}
