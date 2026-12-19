"use client";

import { useState, useRef, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Play, Pause, SkipBack, SkipForward, Repeat, Volume2, VolumeX, X } from "lucide-react";
import Image from "next/image";
import { useMusicGeneration } from "@/contexts/music-generation-context";
import { GenerationProgress } from "./generation-progress";
import { useTranslations } from "next-intl";
import { versionStaticAudio } from "@/lib/static-media";

const sampleWorks = [
  {
    id: 1,
    title: "Heartbreak Souvenirs",
    duration: "4:12",
    image: "/imgs/showworks/1.jpeg",
    audio: "/audio/showworks/1.mp3",
    status: "complete",
  },
  {
    id: 2,
    title: "K Bye",
    duration: "3:42",
    image: "/imgs/showworks/2.webp",
    audio: "/audio/showworks/2.mp3",
    status: "complete",
  },
  {
    id: 3,
    title: "Summer Dreams",
    duration: "3:28",
    image: "/imgs/showworks/3.webp",
    audio: "/audio/showworks/3.mp3",
    status: "complete",
  },
  {
    id: 4,
    title: "Neon Nights",
    duration: "4:05",
    image: "/imgs/showworks/4.webp",
    audio: "/audio/showworks/4.mp3",
    status: "complete",
  },
];

export function SampleWorks() {
  const t = useTranslations("upload");
  const commonT = useTranslations("common");
  const { isGenerating, generatedMusicUrl, generatedMusicTracks } = useMusicGeneration();
  const [playingId, setPlayingId] = useState<number | null>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRefs = useRef<{ [key: number]: HTMLAudioElement | null }>({});

  const togglePlay = (workId: number) => {
    const audio = audioRefs.current[workId];
    
    if (playingId && playingId !== workId) {
      const currentAudio = audioRefs.current[playingId];
      if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
      }
    }

    if (audio) {
      if (playingId === workId) {
        audio.pause();
        setPlayingId(null);
        setLoadingId(null);
      } else {
        setPlayingId(workId);
        setLoadingId(audio.readyState < 3 ? workId : null);
        void Promise.resolve(audio.play()).catch(() => {
          setPlayingId((current) => (current === workId ? null : current));
          setLoadingId((current) => (current === workId ? null : current));
        });
      }
    }
  };

  const playNext = () => {
    if (!playingId) return;
    const currentIndex = sampleWorks.findIndex(w => w.id === playingId);
    const nextIndex = (currentIndex + 1) % sampleWorks.length;
    togglePlay(sampleWorks[nextIndex].id);
  };

  const playPrevious = () => {
    if (!playingId) return;
    const currentIndex = sampleWorks.findIndex(w => w.id === playingId);
    const previousIndex = currentIndex === 0 ? sampleWorks.length - 1 : currentIndex - 1;
    togglePlay(sampleWorks[previousIndex].id);
  };

  const closePlayer = () => {
    if (playingId) {
      const audio = audioRefs.current[playingId];
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
      setPlayingId(null);
      setLoadingId(null);
    }
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  useEffect(() => {
    Object.values(audioRefs.current).forEach(audio => {
      if (audio) {
        audio.volume = isMuted ? 0 : volume;
      }
    });
  }, [volume, isMuted]);

  const currentWork = playingId ? sampleWorks.find(w => w.id === playingId) : null;

  // 如果正在生成或者已经生成完成，显示进度组件
  // 检查是否有生成的音乐：可以是多个轨道或单个 URL
  const hasGeneratedMusic = generatedMusicTracks.length > 0 || generatedMusicUrl;
  if (isGenerating || hasGeneratedMusic) {
    return (
      <div className="flex h-full w-full flex-col">
      <div
          className="mb-6 flex-shrink-0 font-black text-[#f4efe7]"
          style={{
            fontSize: 'clamp(1.5rem, 2.4vw, 2rem)',
          }}
        >
          {isGenerating ? t("generation_progress.title_generating") : t("generation_progress.title_result")}
        </div>
        <div className="flex-1 overflow-hidden rounded-[14px] border border-[#334128] bg-[#0f0e0d]">
          <GenerationProgress />
        </div>
      </div>
    );
  }

  return (
    <>
    <div className="flex h-full w-full flex-col">
      <div
              className="mb-4 flex-shrink-0 font-black text-[#f4efe7]"
              style={{
                fontSize: 'clamp(1.35rem, 2.1vw, 1.75rem)',
              }}
            >
              {t("sample_works")}
            </div>
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden pr-2">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {sampleWorks.map((work) => (
            <div
            key={work.id}
              className="group relative overflow-hidden rounded-[14px] border border-[#334128] bg-[#0f0e0d] transition-all hover:-translate-y-0.5 hover:border-[#ff9f0a]/70 hover:shadow-[0_18px_45px_rgba(0,0,0,0.45)]"
              style={{ width: '100%', aspectRatio: '1/1' }}
          >
                <div className="absolute inset-0">
                  {/* 图片 */}
                  <Image
                    src={work.image}
                    alt={`${work.title} - Producer AI sample track`}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    sizes="(max-width: 640px) 50vw, 40vw"
                    loading="lazy"
                  />

                  {/* Audio Element */}
                  <audio
                    ref={(el) => { audioRefs.current[work.id] = el; }}
                    src={versionStaticAudio(work.audio)}
                    preload="none"
                    onCanPlay={() => setLoadingId((cur) => (cur === work.id ? null : cur))}
                    onPlaying={() => setLoadingId((cur) => (cur === work.id ? null : cur))}
                    onWaiting={() => { if (playingId === work.id) setLoadingId(work.id); }}
                    onError={() => {
                      setLoadingId((cur) => (cur === work.id ? null : cur));
                      setPlayingId((cur) => (cur === work.id ? null : cur));
                    }}
                    onEnded={() => {
                      setPlayingId(null);
                      setLoadingId(null);
                    }}
                    onTimeUpdate={(e) => {
                      if (playingId === work.id) {
                        setCurrentTime((e.target as HTMLAudioElement).currentTime);
                      }
                    }}
                  />

                {/* 渐变遮罩 - 底部 */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/90 via-black/50 to-transparent" />

                {/* 作品信息 - 叠加在图片底部 */}
                <div className="pointer-events-none absolute bottom-0 left-0 right-0 p-4 z-10">
                  <div className="mb-1 truncate text-xl font-black text-white">
                    {work.title}
                  </div>
                  <p className="text-base font-semibold text-white/80">{work.duration}</p>
                </div>

                  {/* 常显播放按钮覆盖层（桌面/手机一眼可见可试听） */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePlay(work.id);
                  }}
                  aria-label={playingId === work.id ? `Pause ${work.title}` : `Play ${work.title}`}
                  className="absolute inset-0 z-20 flex items-center justify-center bg-black/15 transition-colors hover:bg-black/35"
                >
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-full border shadow-xl backdrop-blur-md transition-transform group-hover:scale-105 ${
                      playingId === work.id
                        ? "border-amber-200 bg-[#ff9f0a] text-stone-950"
                        : "border-white/35 bg-black/60 text-white group-hover:border-[#ff9f0a] group-hover:bg-[#ff9f0a] group-hover:text-stone-950"
                    }`}
                  >
                    {loadingId === work.id ? (
                      <Loader2 className="h-6 w-6 animate-spin" />
                    ) : playingId === work.id ? (
                      <Pause className="h-6 w-6" fill="currentColor" />
                    ) : (
                      <Play className="ml-0.5 h-6 w-6" fill="currentColor" />
                    )}
                  </span>
                </button>
                </div>
              </div>
          ))}
              </div>
      </div>
    </div>

      {/* Floating Bottom Player */}
      {currentWork && playingId && (
        <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[90%] sm:w-[95%] max-w-4xl">
          <div className="rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 shadow-2xl backdrop-blur-md sm:px-6 sm:py-4">
            <div className="flex items-center justify-between gap-4 mb-3">
              {/* Track Info */}
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
                  <Image
                    src={currentWork.image}
                    alt={`${currentWork.title} - Producer AI`}
                    fill
                    className="object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-white text-sm truncate">
                    {currentWork.title}
                  </div>
                  <p className="text-xs text-white/60">{currentWork.duration}</p>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={playPrevious}
                  className="text-white/80 hover:text-white transition-colors p-2"
                  aria-label={commonT("previous")}
                >
                  <SkipBack className="w-5 h-5" />
                </button>
                
                <button
                  onClick={() => togglePlay(playingId)}
                  className="bg-white text-gray-900 rounded-full p-3 hover:scale-105 transition-transform"
                  aria-label={playingId ? commonT("pause") : commonT("play")}
                >
                  {playingId ? (
                    <Pause className="w-5 h-5" fill="currentColor" />
                  ) : (
                    <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
                  )}
                </button>
                
                <button
                  onClick={playNext}
                  className="text-white/80 hover:text-white transition-colors p-2"
                  aria-label={commonT("next")}
                >
                  <SkipForward className="w-5 h-5" />
                </button>
              </div>

              {/* Volume Control */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <div className="relative">
                  <button
                    onClick={() => setShowVolumeSlider(!showVolumeSlider)}
                    className="text-white/80 hover:text-white transition-colors p-2"
                    aria-label={commonT("volume")}
                  >
                    {isMuted ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                  
                  {/* Volume Slider Popup */}
                  {showVolumeSlider && (
                    <div className="absolute bottom-full right-0 mb-2 bg-gray-900/95 backdrop-blur-md rounded-xl shadow-2xl p-3 w-12">
                      <div className="flex flex-col items-center gap-3">
                        {/* Vertical Volume Slider */}
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.01"
                          value={isMuted ? 0 : volume}
                          onChange={(e) => {
                            const newVolume = parseFloat(e.target.value);
                            setVolume(newVolume);
                            if (isMuted && newVolume > 0) {
                              setIsMuted(false);
                            }
                          }}
                          className="h-32 appearance-none bg-transparent cursor-pointer [writing-mode:vertical-lr] [direction:rtl] [&::-webkit-slider-runnable-track]:w-1 [&::-webkit-slider-runnable-track]:h-full [&::-webkit-slider-runnable-track]:bg-white/20 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:cursor-pointer"
                        />
                        
                        {/* Mute Button */}
                        <button
                          onClick={toggleMute}
                          className="text-white/80 hover:text-white transition-colors p-1"
                          aria-label={isMuted ? commonT("unmute") : commonT("mute")}
                        >
                          {isMuted ? (
                            <VolumeX className="w-4 h-4" />
                          ) : (
                            <Volume2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Close Button */}
                <button
                  onClick={closePlayer}
                  className="text-white/80 hover:text-white transition-colors p-2"
                  aria-label={commonT("close")}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="flex items-center gap-3">
              <span className="text-xs text-white/60 font-mono min-w-[40px]">
                {formatTime(currentTime)}
              </span>
              <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-white to-white/80 transition-all duration-100"
                  style={{
                    width: `${
                      (currentTime /
                        (audioRefs.current[playingId]?.duration || 1)) *
                      100
                    }%`,
                  }}
                />
              </div>
              <span className="text-xs text-white/60 font-mono min-w-[40px]">
                {audioRefs.current[playingId]?.duration
                  ? formatTime(audioRefs.current[playingId]!.duration)
                  : "0:00"}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
