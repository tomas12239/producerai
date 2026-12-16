"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Heart, Calendar, Copy, Play, Pause } from "lucide-react";
import { Link } from "@/i18n/routing";
import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { resolveShowcaseArtwork, resolveShowcaseAudio } from "@/lib/showcase-media";
import { versionStaticAudio } from "@/lib/static-media";

interface ShowcaseItem {
  title: string;
  description: string;
  category: string;
  prompt: string;
  likes: number;
  date: string;
  image: string;
}

interface ShowcaseGalleryProps {
  showcaseData: {
    filters: Record<string, string>;
    examples: ShowcaseItem[];
    gallery: {
      try_this: string;
      prompt_label: string;
    };
    load_more: string;
  };
}

export default function ShowcaseGallery({ showcaseData }: ShowcaseGalleryProps) {
  const commonT = useTranslations("common");
  const [activeFilter, setActiveFilter] = useState('all');
  const [visibleItems, setVisibleItems] = useState(6);
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const audioRefs = useRef<{ [key: number]: HTMLAudioElement | null }>({});

  useEffect(() => {
    return () => {
      Object.values(audioRefs.current).forEach((el) => {
        if (el) {
          el.pause();
          el.currentTime = 0;
        }
      });
    };
  }, []);

  const togglePlay = (idx: number) => {
    const audio = audioRefs.current[idx];
    if (!audio) return;
    if (playingIndex !== null && playingIndex !== idx) {
      const prev = audioRefs.current[playingIndex];
      if (prev) {
        prev.pause();
        prev.currentTime = 0;
      }
    }
    if (playingIndex === idx) {
      audio.pause();
      setPlayingIndex(null);
    } else {
      setPlayingIndex(idx);
      void Promise.resolve(audio.play()).catch(() => {
        setPlayingIndex((cur) => (cur === idx ? null : cur));
      });
    }
  };

  const filters = showcaseData?.filters || {};
  const examples: ShowcaseItem[] = showcaseData?.examples || [];

  const filteredExamples = examples.filter((item) => 
    activeFilter === 'all' || item.category.toLowerCase() === activeFilter.toLowerCase()
  );

  const displayedExamples = filteredExamples.slice(0, visibleItems);

  const handleLoadMore = () => {
    setVisibleItems(prev => Math.min(prev + 6, filteredExamples.length));
  };

  const handleCopyPrompt = async (prompt: string) => {
    try {
      await navigator.clipboard.writeText(prompt);
      toast.success(<span>{commonT("success")}</span>);
    } catch (err) {
      toast.error(<span>{commonT("error")}</span>);
    }
  };

  return (
    <>
      {/* Filter Section */}
      <section className="py-8 px-4 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap justify-center gap-2 mb-8">
            {Object.entries(filters).map(([key, label]) => (
              <Button
                key={key}
                variant={activeFilter === key ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  if (playingIndex !== null) {
                    const prev = audioRefs.current[playingIndex];
                    if (prev) {
                      prev.pause();
                      prev.currentTime = 0;
                    }
                    setPlayingIndex(null);
                  }
                  setActiveFilter(key);
                }}
                className={cn(
                  "transition-all duration-200",
                  activeFilter === key 
                    ? "bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg" 
                    : "border-lime-400/30 bg-card/50 text-muted-foreground hover:bg-card hover:text-foreground hover:border-lime-400/50 backdrop-blur-sm"
                )}
              >
                <span>{label as string}</span>
              </Button>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery Section */}
      <section className="py-8 px-4 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {displayedExamples.map((item, index) => {
              const artworkSrc = resolveShowcaseArtwork(item.image, index);
              const audioSrc = versionStaticAudio(resolveShowcaseAudio(item.image, index));
              const isPlaying = playingIndex === index;
              return (
              <Card key={item.image || `${item.title}-${index}`} className="group overflow-hidden hover:shadow-xl transition-all duration-300 border border-lime-400/30 bg-card/80 backdrop-blur-sm hover:border-lime-400/50 hover:bg-card/90">
                <div className="relative">
                  <img
                    src={artworkSrc}
                    alt={`${item.title} - AI generated ${item.category.toLowerCase()} by Producer AI`}
                    className="w-full h-64 object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                  <audio
                    ref={(el) => {
                      audioRefs.current[index] = el;
                    }}
                    src={audioSrc}
                    preload="none"
                    onEnded={() => setPlayingIndex((cur) => (cur === index ? null : cur))}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                  <button
                    type="button"
                    onClick={() => togglePlay(index)}
                    aria-label={isPlaying ? `Pause ${item.title}` : `Play ${item.title}`}
                    className="absolute inset-0 z-10 flex items-center justify-center"
                  >
                    <span
                      className={`flex h-14 w-14 items-center justify-center rounded-full border shadow-xl backdrop-blur-md transition-transform group-hover:scale-105 ${
                        isPlaying
                          ? "border-amber-200 bg-[#ff9f0a] text-stone-950"
                          : "border-white/35 bg-black/60 text-white group-hover:border-[#ff9f0a] group-hover:bg-[#ff9f0a] group-hover:text-stone-950"
                      }`}
                    >
                      {isPlaying ? (
                        <Pause className="h-6 w-6" fill="currentColor" />
                      ) : (
                        <Play className="ml-0.5 h-6 w-6" fill="currentColor" />
                      )}
                    </span>
                  </button>
                  <div className="absolute bottom-3 left-3 right-3 z-20">
                    <Button 
                      size="sm" 
                      className="w-full bg-primary/90 text-primary-foreground hover:bg-primary shadow-lg"
                      onClick={() => handleCopyPrompt(item.prompt)}
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      <span>{showcaseData?.gallery?.try_this || "Try This"}</span>
                    </Button>
                  </div>
                </div>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="secondary" className="bg-lime-100/10 border-lime-400/30 text-lime-300">
                      {item.category}
                    </Badge>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Heart className="w-4 h-4" />
                        {item.likes}
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {item.date}
                      </div>
                    </div>
                  </div>
                  <h2 className="text-lg font-semibold mb-2 text-foreground group-hover:text-lime-300 transition-colors">
                    {item.title}
                  </h2>
                  <p className="text-muted-foreground text-sm mb-3">
                    {item.description}
                  </p>
                  <div className="bg-muted/30 border border-lime-400/20 rounded-lg p-3">
                    <p className="text-xs text-muted-foreground mb-1">
                      {showcaseData?.gallery?.prompt_label || "Prompt:"}
                    </p>
                    <p className="text-sm text-foreground font-medium">
                      "{item.prompt}"
                    </p>
                  </div>
                </CardContent>
              </Card>
              );
            })}
          </div>

          {/* Load More Button */}
          {visibleItems < filteredExamples.length && (
            <div className="text-center">
              <Button 
                onClick={handleLoadMore}
                variant="outline"
                size="lg"
                className="border-lime-400/30 bg-card/50 text-muted-foreground hover:bg-card hover:text-foreground hover:border-lime-400/50 backdrop-blur-sm shadow-lg transition-all duration-300"
              >
                <span>{showcaseData?.load_more || "Load More"}</span>
              </Button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
