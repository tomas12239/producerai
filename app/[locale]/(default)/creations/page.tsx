import { getMusicGenerationsByUserUuid } from "@/models/music-generation";
import { getCompletedAudioTasksByUserUuid } from "@/models/task";
import { getUserCredits } from "@/services/credit";
import { getUserUuid } from "@/services/user";
import { getTranslations } from "next-intl/server";
import Empty from "@/components/blocks/empty";
import { MusicGeneration } from "@/types/music-generation";
import MultiMusicCard from "@/components/music/multi-music-card";
import { Music } from "lucide-react";
import CreationsClient from "./creations-client";
import CreationsUpgradeBanner from "./creations-upgrade-banner";


export default async function CreationsPage() {
  const t = await getTranslations("creations");
  const user_uuid = await getUserUuid();

  // 未登录状态：返回客户端组件处理登录弹窗
  if (!user_uuid) {
    return <CreationsClient />;
  }

  const [rawGenerations, audioTasks, userCredits] = await Promise.all([
    getMusicGenerationsByUserUuid(user_uuid),
    getCompletedAudioTasksByUserUuid(user_uuid, 30),
    getUserCredits(user_uuid),
  ]);
  const initialHideUpgradeBanner =
    Boolean(userCredits?.is_recharged) &&
    Number(userCredits?.left_credits ?? 0) >= 50;

  const stemGenerations: MusicGeneration[] = audioTasks
    .map((task) => {
      const tracks = Array.isArray((task.result as any)?.tracks)
        ? (task.result as any).tracks
            .filter((tr: any) => Boolean(tr?.url))
            .map((tr: any, idx: number) => ({
              id: `${task.uuid}-${tr.id || idx}`,
              title: tr.title || `Stem ${idx + 1}`,
              audio_url: tr.url,
              tags: task.tool_type,
            }))
        : [];
      if (!tracks.length) return null;
      return {
        uuid: task.uuid,
        user_uuid: task.user_uuid,
        prompt: task.tool_type === "ai-stem-splitter" ? "Separated Audio Stems" : "AI Vocal & Stem Separation",
        title: (task.input_params as any)?.mode === "split_stem" ? "AI Stem Splitter Result" : "AI Vocal Remover Result",
        tags: task.tool_type,
        generated_music_url: tracks[0].audio_url,
        status: "completed" as any,
        credits_used: task.credits_used || 10,
        provider: "suno",
        model: "kie-vocal-removal",
        created_at: task.created_at,
        updated_at: task.updated_at,
        music_tracks: tracks,
      } as MusicGeneration;
    })
    .filter((item): item is MusicGeneration => Boolean(item));

  const musicGenerations = [...(rawGenerations || []), ...stemGenerations].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  console.log('🎵 Fetched music generations:', musicGenerations?.length || 0, 'items');

  // 调试：检查每个生成的音乐的 music_tracks
  musicGenerations?.forEach((gen, index) => {
    console.log(`🎵 Generation ${index + 1}:`, {
      uuid: gen.uuid,
      music_tracks_count: gen.music_tracks?.length || 0,
      music_tracks: gen.music_tracks,
      title: gen.title
    });
  });

  // 已登录但无作品
  if (!musicGenerations || musicGenerations.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-4 md:p-8 min-h-[calc(100vh-200px)]">
        <div className="flex flex-col items-center text-center space-y-6 md:space-y-8 max-w-md w-full">
          {/* Music Icon */}
          <div className="w-20 h-20 md:w-28 md:h-28 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-2xl">
            <Music className="w-10 h-10 md:w-14 md:h-14 text-white" />
          </div>

          {/* Title */}
          <h1 className="text-2xl md:text-3xl font-bold text-white">
            {t("title")}
          </h1>

          {/* Description */}
          <p className="text-sm md:text-base text-white/80">
            {t("empty_description")}
          </p>
          <Empty message={t("empty_message")} />
        </div>
      </div>
    );
  }

  // 已登录且有作品
  return (
    <div className="p-4 md:p-6 lg:p-8">
      <h1 className="text-2xl md:text-3xl font-bold mb-6 text-white">
        {t("title")}
      </h1>
      <CreationsUpgradeBanner initialHide={initialHideUpgradeBanner} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
        {musicGenerations.map((generation: MusicGeneration) => (
          <MultiMusicCard key={generation.uuid} generation={generation} />
        ))}
      </div>
    </div>
  );
}
