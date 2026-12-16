import { NextRequest, NextResponse } from "next/server";

import { getUuid } from "@/lib/hash";
import { uploadStreamToMediaStorage } from "@/lib/r2-media-storage";
import { rejectVpnProxyRequest } from "@/lib/vpn-proxy-guard";
import { getUserCredits } from "@/services/credit";
import { getUserUuid } from "@/services/user";

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
const EXTENSION_PATTERN = /\.(mp3|wav|m4a|mp4)$/i;
type DetectedAudio = "mp3" | "wav" | "mp4";

function detectAudioType(bytes: Uint8Array): DetectedAudio | null {
  const text = (start: number, end: number) =>
    String.fromCharCode(...bytes.slice(start, end));
  if (
    text(0, 3) === "ID3" ||
    (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)
  ) {
    return "mp3";
  }
  if (text(0, 4) === "RIFF" && text(8, 12) === "WAVE") return "wav";
  if (text(4, 8) === "ftyp") return "mp4";
  return null;
}

function extensionMatchesType(extension: string, detected: DetectedAudio) {
  return detected === "mp4"
    ? extension === "m4a" || extension === "mp4"
    : extension === detected;
}

export async function POST(req: NextRequest) {
  try {
    const userUuid = await getUserUuid();
    if (!userUuid) {
      return NextResponse.json(
        { success: false, error: "sign_in_required" },
        { status: 401 },
      );
    }

    const userCredits = await getUserCredits(userUuid);
    const vpnProxyRejection = await rejectVpnProxyRequest(req, {
      isPaidUser: Boolean(userCredits?.is_recharged),
    });
    if (vpnProxyRejection) return vpnProxyRejection;

    const formData = await req.formData();
    const file = formData.get("audio");
    if (!(file instanceof File) || file.size <= 0) {
      return NextResponse.json(
        { success: false, error: "audio_unreadable" },
        { status: 400 },
      );
    }
    if (file.size >= MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { success: false, error: "audio_too_large", maxBytes: MAX_AUDIO_BYTES },
        { status: 400 },
      );
    }

    const extension = file.name.match(EXTENSION_PATTERN)?.[1]?.toLowerCase() || "";
    if (!extension) {
      return NextResponse.json(
        { success: false, error: "invalid_audio_format" },
        { status: 400 },
      );
    }

    const signature = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const detected = detectAudioType(signature);
    if (!detected || !extensionMatchesType(extension, detected)) {
      return NextResponse.json(
        { success: false, error: "invalid_audio_format" },
        { status: 400 },
      );
    }

    const contentType =
      detected === "mp3"
        ? "audio/mpeg"
        : detected === "wav"
          ? "audio/wav"
          : "audio/mp4";
    const key = `uploads/audio/ai-instrumental-generator/${getUuid()}.${extension}`;
    const result = await uploadStreamToMediaStorage({
      body: file.stream(),
      key,
      contentType,
      contentLength: file.size,
    });

    if (!result?.url) {
      return NextResponse.json(
        { success: false, error: "upload_failed" },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      data: { url: result.url, key },
    });
  } catch (error) {
    console.error("AI instrumental audio upload failed:", error);
    return NextResponse.json(
      { success: false, error: "upload_failed" },
      { status: 500 },
    );
  }
}
