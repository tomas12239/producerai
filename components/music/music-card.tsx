"use client";
import {recordTaskPlayback} from "@/lib/music-observability";

import { MusicGeneration } from "@/types/music-generation";
import { useTranslations } from "next-intl";
import moment from "moment";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Download, Lock, Play, Pause } from "lucide-react";
import { useState, useRef } from "react";
import { downloadRemoteMedia } from "@/lib/client-media-download";
import { canDownloadGeneratedMusic } from "@/lib/music-download-gate";
import { useAppContext } from "@/contexts/app";
import { trackAnalyticsEvent } from "@/lib/analytics";

interface MusicCardProps {
  generation: MusicGeneration;
}

export default function MusicCard({ generation }: MusicCardProps) {
  const t = useTranslations();
  const { user, openPricingModal } = useAppContext();
  const canDownload = canDownloadGeneratedMusic(user);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const handlePlayPause = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        setIsPlaying(true);
        void Promise.resolve(audioRef.current.play()).catch(() => {
          if (audioRef.current?.paused !== false) {
            setIsPlaying(false);
          }
        });
      }
    }
  };

  const handleDownload = async () => {
    if (!generation.generated_music_url) return;
    if (!canDownload) {
      trackAnalyticsEvent("PricingEntryClicked", {
        source: "creations_download_gate",
        tool: "creations",
        pricing_surface: "modal",
      });
      openPricingModal("creations_download_gate", {
        reason: "download_requires_paid",
        tool: "creations",
      });
      return;
    }
    
    try {
      await downloadRemoteMedia({
        url: generation.generated_music_url,
        r2Key: generation.music_tracks?.[0]?.metadata?.r2_key,
        filenameBase:
          generation.title ||
          generation.prompt?.substring(0, 30) ||
          "generated-music",
        fallbackExtension: "mp3",
      });
      toast.success(<span>Music downloaded successfully!</span>);
    } catch (error) {
      console.error("Direct music download failed:", error);
      toast.error(<span>Download failed, please try again</span>);
    }
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return "N/A";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-card rounded-lg shadow-lg overflow-hidden border" data-clarity-mask="true">
      {/* 音频播放器区域 - 缩小高度 */}
      <div className="relative h-32 bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
        {generation.generated_music_url ? (
          <>
            <button
              onClick={handlePlayPause}
              className="absolute inset-0 flex items-center justify-center bg-black/20 hover:bg-black/30 transition-colors rounded-t-lg"
            >
              {isPlaying ? (
                <Pause className="w-10 h-10 text-white" />
              ) : (
                <Play className="w-10 h-10 text-white ml-1" />
              )}
            </button>
            <audio
                    onLoadedData={() => recordTaskPlayback(generation.uuid,true)}
                    onError={() => recordTaskPlayback(generation.uuid,false)}
              ref={audioRef}
              src={generation.generated_music_url}
              onEnded={() => setIsPlaying(false)}
              className="hidden"
            />
          </>
        ) : (
          <div className="text-white/50 text-center">
            <p className="text-xs">No audio available</p>
          </div>
        )}
      </div>
      
      <div className="p-3">
        {/* 标题和状态 */}
        <div className="flex justify-between items-start mb-1.5 gap-2">
          <h3 className="font-semibold text-sm flex-1 line-clamp-2 min-w-0">
            {generation.title || generation.prompt || "Untitled"}
          </h3>
          <span className={`px-1.5 py-0.5 rounded text-xs whitespace-nowrap shrink-0 ${
            generation.status === 'completed' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
            generation.status === 'processing' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
            'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
          }`}>
            {generation.status}
          </span>
        </div>

        {/* Prompt/描述 - 显示完整内容 */}
        {generation.prompt && generation.title && (
          <p className="text-xs text-muted-foreground mb-1.5 line-clamp-2">
            {generation.prompt}
          </p>
        )}
        
        {/* Tags */}
        {generation.tags && (
          <p className="text-xs text-muted-foreground mb-1.5 truncate">
            <strong>Style:</strong> {generation.tags}
          </p>
        )}

        {/* 信息行 - 更紧凑 */}
        <div className="flex justify-between items-center text-xs text-muted-foreground mb-2">
          <span>{moment(generation.created_at).format("MM-DD HH:mm")}</span>
          <div className="flex items-center gap-2">
            {generation.duration && (
              <span className="text-xs">⏱️ {formatDuration(generation.duration)}</span>
            )}
            <span className="text-xs">💰 {generation.credits_used || 10}</span>
          </div>
        </div>

        {/* 下载按钮 - 更小 */}
        <Button
          onClick={handleDownload}
          disabled={!generation.generated_music_url || generation.status !== 'completed'}
          variant="outline"
          className="w-full"
          size="sm"
        >
          {canDownload ? <Download className="w-3 h-3 mr-1.5" /> : <Lock className="w-3 h-3 mr-1.5" />}
          <span className="text-xs">Download</span>
        </Button>
      </div>
    </div>
  );
}
