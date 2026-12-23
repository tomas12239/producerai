import { NextRequest, NextResponse } from "next/server";

import { getUuid } from "@/lib/hash";
import { copyUrlToMediaStorage } from "@/lib/r2-media-storage";
import { getTaskByUuid, updateTaskResult, updateTaskStatus } from "@/models/task";
import { getUserUuid } from "@/services/user";
import {
  getVocalRemoverPrediction,
  parseVocalRemoverTracks,
  type VocalRemoverMode,
  type VocalRemoverProvider,
} from "@/services/replicate-vocal-remover";
import { refundVocalRemoverCreditsOnce } from "@/services/vocal-remover-credits";

async function persistTracks(
  userUuid: string,
  generationId: string,
  tracks: ReturnType<typeof parseVocalRemoverTracks>,
) {
  return Promise.all(tracks.map(async (track) => {
    try {
      const result = await copyUrlToMediaStorage({
        sourceUrl: track.url,
        key: `generated-music/vocal-remover/${userUuid}/${generationId}-${track.id}-${getUuid()}.mp3`,
        fallbackContentType: "audio/mpeg",
        timeout: 45_000,
      });
      return { ...track, url: result.url };
    } catch (error) {
      console.warn("AI vocal remover result copy failed; using provider URL", error);
      return track;
    }
  }));
}

export async function GET(req: NextRequest) {
  try {
    const userUuid = await getUserUuid();
    if (!userUuid) return NextResponse.json({ success: false, error: "sign_in_required" }, { status: 401 });

    const generationId = req.nextUrl.searchParams.get("generation_id")?.trim() || "";
    if (!generationId) return NextResponse.json({ success: false, error: "provider_failed" }, { status: 400 });
    const task = await getTaskByUuid(generationId);
    if (!task || task.user_uuid !== userUuid || task.tool_type !== "ai-vocal-remover") {
      return NextResponse.json({ success: false, error: "task_not_found" }, { status: 404 });
    }
    if (task.status === "completed") return NextResponse.json({ success: true, data: { status: "completed", ...task.result } });
    if (task.status === "failed") return NextResponse.json({ success: false, error: task.error_message || "provider_failed", data: { status: "failed" } }, { status: 422 });

    const provider: VocalRemoverProvider =
      task.input_params?.provider === "replicate" ? "replicate" : "kie";
    const prediction = await getVocalRemoverPrediction(task.task_id, provider);
    if (prediction.status === "starting" || prediction.status === "processing") {
      return NextResponse.json({ success: true, data: { status: "processing" } });
    }
    if (prediction.status === "failed" || prediction.status === "canceled") {
      const errorCode = "provider_failed";
      await updateTaskStatus(task.task_id, "failed", errorCode);
      await refundVocalRemoverCreditsOnce({ generationId, userUuid, credits: task.credits_used });
      return NextResponse.json({ success: false, error: errorCode, data: { status: "failed" } }, { status: 422 });
    }

    const mode = String(task.input_params?.mode || "separate_vocal") as VocalRemoverMode;
    const providerTracks = parseVocalRemoverTracks(prediction.output, mode);
    if (!providerTracks.length) {
      await updateTaskStatus(task.task_id, "failed", "provider_failed");
      await refundVocalRemoverCreditsOnce({ generationId, userUuid, credits: task.credits_used });
      return NextResponse.json({ success: false, error: "provider_failed", data: { status: "failed" } }, { status: 422 });
    }
    const tracks = await persistTracks(userUuid, generationId, providerTracks);
    await updateTaskResult(task.task_id, { tracks }, "completed");
    return NextResponse.json({ success: true, data: { status: "completed", tracks } });
  } catch (error) {
    console.error("AI vocal remover status failed:", error);
    const code = error instanceof Error ? error.message : "provider_failed";
    const safeCode = ["provider_rate_limited", "provider_timeout", "service_not_configured"].includes(code) ? code : "provider_failed";
    return NextResponse.json({ success: false, error: safeCode }, { status: 502 });
  }
}
