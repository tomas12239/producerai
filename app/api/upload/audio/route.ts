import { NextRequest, NextResponse } from "next/server";
import { getUuid } from "@/lib/hash";
import { uploadStreamToMediaStorage } from "@/lib/r2-media-storage";
import { getUserUuid } from "@/services/user";
import { getUserCredits } from "@/services/credit";
import { rejectVpnProxyRequest } from "@/lib/vpn-proxy-guard";

/**
 * 上传音频文件（用户上传自己的音频用于扩展）
 * POST /api/upload/audio
 * Body: FormData with "audio" field
 */
export async function POST(req: NextRequest) {
  const requestId = `upload-${Date.now()}`;
  console.log(`📤 [${requestId}] Audio upload started`);

  try {
    const userUuid = await getUserUuid();
    if (!userUuid) {
      return NextResponse.json({ success: false, error: "sign_in_required" }, { status: 401 });
    }
    const userCredits = await getUserCredits(userUuid);
    const vpnProxyRejection = await rejectVpnProxyRequest(req, {
      isPaidUser: Boolean(userCredits?.is_recharged),
    });
    if (vpnProxyRejection) return vpnProxyRejection;

    const formData = await req.formData();
    const file = formData.get("audio") as File | null;

    if (!file) {
      return NextResponse.json({ success: false, error: "no file" }, { status: 400 });
    }

    console.log(`📤 [${requestId}] File: ${file.name}, size: ${file.size}, type: ${file.type}`);

    // Validate file type
    const validTypes = ["audio/mpeg", "audio/wav", "audio/mp4", "audio/x-m4a", "audio/wave", "audio/x-wav"];
    if (!validTypes.includes(file.type) && !file.name.match(/\.(mp3|wav|m4a|mp4)$/i)) {
      return NextResponse.json({ success: false, error: "unsupported format" }, { status: 400 });
    }

    // Validate size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ success: false, error: "file too large" }, { status: 400 });
    }

    // Upload to R2. On Cloudflare this streams directly to the bucket.
    const ext = file.name.split('.').pop() || 'mp3';
    const uuid = getUuid();
    const key = `uploads/audio/${uuid}.${ext}`;

    const result = await uploadStreamToMediaStorage({
      body: file.stream(),
      key,
      contentType: file.type || "audio/mpeg",
      contentLength: file.size,
    });

    if (!result?.url) {
      console.error(`❌ [${requestId}] R2 upload failed`);
      return NextResponse.json({ success: false, error: "upload failed" }, { status: 500 });
    }

    console.log(`✅ [${requestId}] Uploaded: ${result.url}`);
    return NextResponse.json({
      success: true,
      data: {
        url: result.url,
        key,
      },
    });
  } catch (e: any) {
    console.error(`❌ [${requestId}] Upload error:`, e);
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}
