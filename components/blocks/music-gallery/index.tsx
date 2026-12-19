"use client";

import { useState, useRef, useEffect } from "react";
import { Heart, Loader2, Play, Pause, SkipBack, SkipForward, Repeat, Volume2, VolumeX, X } from "lucide-react";
import { useScrollAnimation } from "@/components/hooks/useScrollAnimation";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { versionStaticAudio } from "@/lib/static-media";

interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  duration: string;
  plays: number;
  likes: number;
  tags: string[];
  image: string;
  audio: string;
}

export default function MusicGallery() {
  const { ref, isVisible } = useScrollAnimation();
  const t = useTranslations('music_gallery');
  const commonT = useTranslations("common");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRefs = useRef<{ [key: string]: HTMLAudioElement | null }>({});

  // Mock music tracks data
  const tracks: MusicTrack[] = [
    { id: "1", title: "Heartbreak Souvenirs", artist: "Producer AI", duration: "4:12", plays: 32450, likes: 2180, tags: ["ballad", "emotional"], image: "/imgs/music/1.jpeg", audio: "/audio/music-gallery/1.mp3" },
    { id: "2", title: "K Bye", artist: "Producer AI", duration: "3:42", plays: 28900, likes: 1950, tags: ["indie", "casual"], image: "/imgs/music/2.jpeg", audio: "/audio/music-gallery/2.mp3" },
    { id: "3", title: "The Mystic Quest", artist: "Producer AI", duration: "4:04", plays: 24650, likes: 1670, tags: ["fantasy", "adventure"], image: "/imgs/music/3.jpeg", audio: "/audio/music-gallery/3.mp3" },
    { id: "4", title: "Electric Pulse", artist: "Producer AI", duration: "3:48", plays: 41200, likes: 2890, tags: ["electronic", "workout"], image: "/imgs/music/4.jpeg", audio: "/audio/music-gallery/4.mp3" },
    { id: "5", title: "Echoes of Yesterday", artist: "Producer AI", duration: "4:00", plays: 35780, likes: 2340, tags: ["nostalgic", "reflection"], image: "/imgs/music/5.jpeg", audio: "/audio/music-gallery/5.mp3" },
    { id: "6", title: "Dance All Night", artist: "Producer AI", duration: "3:24", plays: 48900, likes: 3450, tags: ["dance", "party"], image: "/imgs/music/6.jpeg", audio: "/audio/music-gallery/6.mp3" },
    { id: "7", title: "Neon Night", artist: "Producer AI", duration: "3:15", plays: 29800, likes: 1980, tags: ["synthwave", "night_vibes"], image: "/imgs/music/7.jpeg", audio: "/audio/music-gallery/7.mp3" },
    { id: "8", title: "Whispering Trees", artist: "Producer AI", duration: "2:26", plays: 18650, likes: 1240, tags: ["nature", "meditation"], image: "/imgs/music/8.jpeg", audio: "/audio/music-gallery/8.mp3" },
    { id: "9", title: "Summer Vibe", artist: "Producer AI", duration: "2:53", plays: 33400, likes: 2290, tags: ["chill", "summer"], image: "/imgs/music/9.jpeg", audio: "/audio/music-gallery/9.mp3" },
    { id: "10", title: "Marry Me", artist: "Producer AI", duration: "2:31", plays: 27300, likes: 2180, tags: ["romantic", "love"], image: "/imgs/music/10.jpeg", audio: "/audio/music-gallery/10.mp3" },
    { id: "11", title: "Rainy Day Reverie", artist: "Producer AI", duration: "3:08", plays: 21400, likes: 1560, tags: ["ambient", "rainy_day"], image: "/imgs/music/11.jpeg", audio: "/audio/music-gallery/11.mp3" },
    { id: "12", title: "Limitless Horizons", artist: "Producer AI", duration: "4:18", plays: 19800, likes: 1340, tags: ["inspirational", "motivation"], image: "/imgs/music/12.jpeg", audio: "/audio/music-gallery/12.mp3" },
  ];

  const toggleLike = (trackId: string) => {
    setLikedIds((prev) =>
      prev.includes(trackId)
        ? prev.filter((id) => id !== trackId)
        : [...prev, trackId]
    );
  };

  const togglePlay = (trackId: string) => {
    const audio = audioRefs.current[trackId];
    if (playingId && playingId !== trackId) {
      const currentAudio = audioRefs.current[playingId];
      if (currentAudio) { currentAudio.pause(); currentAudio.currentTime = 0; }
    }
    if (audio) {
      if (playingId === trackId) {
        audio.pause();
        setPlayingId(null);
        setLoadingId(null);
      } else {
        setPlayingId(trackId);
        setLoadingId(audio.readyState < 3 ? trackId : null);
        void Promise.resolve(audio.play()).catch(() => {
          setPlayingId((current) => (current === trackId ? null : current));
          setLoadingId((current) => (current === trackId ? null : current));
        });
      }
    }
  };

  const playNext = () => {
    if (!playingId) return;
    const currentIndex = tracks.findIndex(t => t.id === playingId);
    togglePlay(tracks[(currentIndex + 1) % tracks.length].id);
  };

  const playPrevious = () => {
    if (!playingId) return;
    const currentIndex = tracks.findIndex(t => t.id === playingId);
    togglePlay(tracks[currentIndex === 0 ? tracks.length - 1 : currentIndex - 1].id);
  };

  const closePlayer = () => {
    if (playingId) {
      const audio = audioRefs.current[playingId];
      if (audio) { audio.pause(); audio.currentTime = 0; }
      setPlayingId(null);
      setLoadingId(null);
    }
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    Object.values(audioRefs.current).forEach(audio => {
      if (audio) audio.volume = isMuted ? 0 : volume;
    });
  }, [volume, isMuted]);

  const toggleMute = () => setIsMuted(!isMuted);
  const currentTrack = playingId ? tracks.find(t => t.id === playingId) : null;

  const formatNumber = (num: number): string => num >= 1000 ? `${(num / 1000).toFixed(1)}K` : num.toString();

  return (
    <>
      <section
        ref={ref}
        className={`relative overflow-hidden bg-white py-14 transition-all duration-1000 md:py-20 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-20'
          }`}
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(20,184,166,0.10),transparent_26%)]" />

        <div className="relative z-10 mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8">
          {/* Section header */}
          <div className="mx-auto mb-10 max-w-3xl text-center md:mb-14">
            <div className="mb-3 inline-flex rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-teal-700">
              {t("badge")}
            </div>
            <h2 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl md:text-4xl lg:text-5xl">
              {t('title')}
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm font-medium leading-relaxed text-slate-600 sm:text-base">
              {t('description')}
            </p>
          </div>

          {/* Music cards grid — compact */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 sm:gap-4">
            {tracks.map((track, index) => {
              const isLiked = likedIds.includes(track.id);
              const isPlaying = playingId === track.id;
              const isBuffering = loadingId === track.id;
              return (
              <div
                key={track.id}
                className={`group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-teal-300 hover:shadow-[0_18px_45px_rgba(15,23,42,0.10)] ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
                  }`}
                style={{ transitionDelay: isVisible ? `${index * 40}ms` : '0ms' }}
              >
                {/* Image */}
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                  <Image
                    src={track.image}
                    alt={`${track.title} - ${track.artist}`}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                    loading="lazy"
                  />

                  {/* Audio */}
                  <audio
                    ref={(el) => { audioRefs.current[track.id] = el; }}
                    src={versionStaticAudio(track.audio)}
                    preload="none"
                    onCanPlay={() => setLoadingId((cur) => (cur === track.id ? null : cur))}
                    onPlaying={() => setLoadingId((cur) => (cur === track.id ? null : cur))}
                    onWaiting={() => { if (playingId === track.id) setLoadingId(track.id); }}
                    onError={() => {
                      setLoadingId((cur) => (cur === track.id ? null : cur));
                      setPlayingId((cur) => (cur === track.id ? null : cur));
                    }}
                    onEnded={() => {
                      setPlayingId(null);
                      setLoadingId(null);
                    }}
                    onTimeUpdate={(e) => {
                      if (playingId === track.id) setCurrentTime((e.target as HTMLAudioElement).currentTime);
                    }}
                  />

                  {/* Play overlay — visible on mobile & playing state so mobile users never dead-click */}
                  <button
                    type="button"
                    aria-label={isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                    onClick={(e) => { e.stopPropagation(); togglePlay(track.id); }}
                    className={`absolute inset-0 z-10 flex items-center justify-center bg-slate-950/25 transition-opacity ${
                      isPlaying || isBuffering
                        ? "opacity-100 bg-slate-950/40"
                        : "opacity-100 md:opacity-0 md:group-hover:opacity-100"
                    }`}
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/75 text-white shadow-lg backdrop-blur-sm">
                      {isBuffering ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : isPlaying ? (
                        <Pause className="h-5 w-5" />
                      ) : (
                        <Play className="ml-0.5 h-5 w-5" />
                      )}
                    </span>
                  </button>

                  {/* Duration badge */}
                  <div className="pointer-events-none absolute bottom-2 right-2 z-20 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-slate-950 shadow-sm backdrop-blur">
                    {track.duration}
                  </div>
                </div>

                {/* Info */}
                <div className="space-y-1 p-3">
                  <button
                    type="button"
                    onClick={() => togglePlay(track.id)}
                    className="block w-full text-left"
                  >
                    <h3 className="truncate text-sm font-bold leading-tight text-slate-950 hover:text-teal-700">
                      {track.title}
                    </h3>
                    <p className="truncate text-[11px] font-medium text-slate-500">
                      {track.artist}
                    </p>
                  </button>
                  <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-400">
                    <span>{formatNumber(track.plays)}</span>
                    <span>·</span>
                    <span>{formatNumber(track.likes + (isLiked ? 1 : 0))}</span>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); toggleLike(track.id); }}
                      aria-pressed={isLiked}
                      aria-label={`Like ${track.title}`}
                      className={`ml-auto rounded-full p-1 transition-colors ${isLiked ? "text-rose-500" : "hover:text-teal-600"}`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isLiked ? "fill-current" : ""}`} />
                    </button>
                  </div>
                  {/* Tags */}
                  <div className="flex flex-wrap gap-1">
                    {track.tags.map((tag, i) => (
                      <span key={i} className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                        {t(`tags.${tag}`)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Floating Bottom Player */}
      {currentTrack && playingId && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[95%] max-w-2xl">
          <div className="rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 shadow-2xl backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="relative w-10 h-10 rounded-lg overflow-hidden flex-shrink-0">
                <Image src={currentTrack.image} alt={currentTrack.title} fill className="object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-white text-xs truncate">{currentTrack.title}</h4>
                <p className="text-[11px] text-white/60 truncate">{currentTrack.artist}</p>
              </div>
              <div className="flex items-center gap-0.5">
                <button onClick={playPrevious} className="text-white/70 hover:text-white p-1" aria-label={commonT("previous")}>
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => togglePlay(playingId)} className="bg-white text-gray-900 rounded-full p-2 hover:scale-105 transition-transform mx-1" aria-label={playingId ? commonT("pause") : commonT("play")}>
                  {playingId ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                </button>
                <button onClick={playNext} className="text-white/70 hover:text-white p-1" aria-label={commonT("next")}>
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="relative">
                <button onClick={() => setShowVolumeSlider(!showVolumeSlider)} className="text-white/70 hover:text-white p-1" aria-label={commonT("volume")}>
                  {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
                {showVolumeSlider && (
                  <div className="absolute bottom-full right-0 mb-2 bg-gray-900/95 backdrop-blur-md rounded-xl shadow-2xl p-2 w-10">
                    <input
                      type="range" min="0" max="1" step="0.01"
                      value={isMuted ? 0 : volume}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setVolume(v);
                        if (isMuted && v > 0) setIsMuted(false);
                      }}
                      className="h-20 appearance-none bg-transparent cursor-pointer [writing-mode:vertical-lr] [direction:rtl] [&::-webkit-slider-runnable-track]:w-1 [&::-webkit-slider-runnable-track]:h-full [&::-webkit-slider-runnable-track]:bg-white/20 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
                    />
                  </div>
                )}
              </div>
              <button onClick={closePlayer} className="text-white/70 hover:text-white p-1" aria-label={commonT("close")}>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-[10px] text-white/50 font-mono min-w-[30px]">{formatTime(currentTime)}</span>
              <input
                type="range" min="0"
                max={audioRefs.current[playingId]?.duration || 0}
                value={currentTime}
                onChange={(e) => {
                  const audio = audioRefs.current[playingId];
                  if (audio) { audio.currentTime = parseFloat(e.target.value); setCurrentTime(parseFloat(e.target.value)); }
                }}
                className="w-full h-1 bg-white/20 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
                style={{ background: `linear-gradient(to right, white ${(currentTime / (audioRefs.current[playingId]?.duration || 1)) * 100}%, rgba(255,255,255,0.2) ${(currentTime / (audioRefs.current[playingId]?.duration || 1)) * 100}%)` }}
              />
              <span className="text-[10px] text-white/50 font-mono min-w-[30px] text-right">{currentTrack.duration}</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
