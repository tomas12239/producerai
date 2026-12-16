import { NextRequest, NextResponse } from "next/server";
import { getUserUuid } from "@/services/user";
import { findMusicGenerationByUuid, MusicGenerationStatus } from "@/models/music-generation";
import { queryRunwareMusic } from "@/services/runware-music-provider";
import { handleRunwarePollingResult } from "@/services/runware-music-routing";
import { waitUntilMediaWork } from "@/lib/r2-media-storage";

const pollTimes = new Map<string, number>();
const MIN_POLL_INTERVAL_MS = 5000;

export async function GET(req: NextRequest) {
  try {
    const userUuid = await getUserUuid();
    if (!userUuid) return NextResponse.json({ success: false, error: "sign_in_required" }, { status: 401 });
    const generationId = new URL(req.url).searchParams.get("generation_id");
    if (!generationId) return NextResponse.json({ success: false, error: "missing_generation_id" }, { status: 400 });
    let record = await findMusicGenerationByUuid(generationId);
    if (!record || record.user_uuid !== userUuid) return NextResponse.json({ success: false, error: "record_not_found" }, { status: 404 });

    // Once fallback is active, delegate to the existing KIE query route. The
    // browser follows this redirect while the provider-specific code stays isolated.
    if (record.actual_provider === "kie") {
      const target = new URL("/api/music-task-status", req.url);
      target.searchParams.set("generation_id", generationId);
      return NextResponse.redirect(target, 307);
    }
    if (record.actual_provider !== "runware") {
      return NextResponse.json({ success: false, error: "provider_route_mismatch" }, { status: 409 });
    }

    const taskUUID = record.active_external_task_id;
    if ((record.status === MusicGenerationStatus.Processing || record.status === MusicGenerationStatus.SubmissionUnknown) && taskUUID) {
      const last = pollTimes.get(taskUUID) || 0;
      if (Date.now() - last >= MIN_POLL_INTERVAL_MS) {
        pollTimes.set(taskUUID, Date.now());
        const result = await queryRunwareMusic(taskUUID);
        await waitUntilMediaWork(handleRunwarePollingResult(record, result).catch((error: unknown) => {
          console.error(`Runware status reconciliation failed for ${generationId}`, error);
        }));
      }
    }

    return NextResponse.json({ success: true, data: {
      generation_id: record.uuid,
      task_id: record.active_external_task_id,
      status: record.status,
      generated_music_url: record.generated_music_url,
      original_music_url: record.original_music_url,
      error_message: record.error_message,
      duration: record.duration,
      created_at: record.created_at,
      updated_at: record.updated_at,
      provider: record.actual_provider,
      model: record.actual_model,
      fallback_status: record.fallback_status,
      music_tracks: record.music_tracks || [],
    } });
  } catch (error) {
    console.error("Runware music status query failed", error);
    return NextResponse.json({ success: false, error: "query_failed" }, { status: 500 });
  }
}
