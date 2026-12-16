import { NextRequest, NextResponse } from "next/server";
import { verifyRunwareCallbackToken } from "@/lib/runware-callback-token";
import { waitUntilMediaWork } from "@/lib/r2-media-storage";
import { findMusicGenerationByUuid } from "@/models/music-generation";
import { normalizeRunwareResponse } from "@/services/runware-music-provider";
import { handleRunwareResult } from "@/services/runware-music-routing";

export async function POST(req: NextRequest) {
  const url = new URL(req.url);
  const generationId = url.searchParams.get("generation_id");
  const taskUUID = url.searchParams.get("task_uuid");
  const attempt = Number(url.searchParams.get("attempt") || 0);
  const verification = await verifyRunwareCallbackToken({
    generationId, taskUUID, attempt, token: url.searchParams.get("token"),
    secret: process.env.RUNWARE_WEBHOOK_SECRET,
  });
  if (!verification.valid) {
    return NextResponse.json({ success: false, error: verification.reason }, { status: verification.reason === "missing_secret" ? 503 : 401 });
  }
  let payload: unknown;
  try { payload = await req.json(); }
  catch { return NextResponse.json({ success: false, error: "invalid_json" }, { status: 400 }); }
  const record = generationId ? await findMusicGenerationByUuid(generationId) : undefined;
  if (!record) return NextResponse.json({ success: false, error: "record_not_found" }, { status: 404 });
  if (record.actual_provider !== "runware" || record.active_external_task_id !== taskUUID || record.stage_attempt !== attempt) {
    return NextResponse.json({ success: true, stale: true });
  }
  const result = normalizeRunwareResponse(payload, taskUUID!);
  await waitUntilMediaWork(handleRunwareResult(record, result).catch((error: unknown) => {
    console.error(`Runware webhook processing failed for ${generationId}`, error);
  }));
  return NextResponse.json({ success: true, accepted: true });
}
