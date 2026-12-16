import { NextRequest, NextResponse } from "next/server";
import { createTask } from "@/services/task";
import { getUserUuid } from "@/services/user";
import { getUserCredits } from "@/services/credit";
import { rejectVpnProxyRequest } from "@/lib/vpn-proxy-guard";

export async function POST(req: NextRequest) {
  const requestId = `task-${Date.now()}`;
  try {
    const userUuid = await getUserUuid();
    const userCredits = userUuid ? await getUserCredits(userUuid) : null;
    const vpnProxyRejection = await rejectVpnProxyRequest(req, {
      isPaidUser: Boolean(userCredits?.is_recharged),
    });
    if (vpnProxyRejection) return vpnProxyRejection;

    const body = await req.json();
    const { tool, ...params } = body;

    console.log(`📋 [${requestId}] Task create request: tool=${tool}, params=`, JSON.stringify(params));

    if (!tool) {
      console.error(`❌ [${requestId}] Missing tool field`);
      return NextResponse.json(
        { success: false, error: "tool_required" },
        { status: 400 }
      );
    }

    const result = await createTask({ tool, ...params });
    console.log(`✅ [${requestId}] Task created: ${result.generation_id}`);

    return NextResponse.json({
      success: true,
      generation_id: result.generation_id,
      task_id: result.task_id,
    });
  } catch (error: any) {
    const msg = error?.message || "unknown_error";
    console.error(`❌ [${requestId}] Task creation failed:`, msg);

    if (msg === "insufficient_credits") {
      return NextResponse.json(
        { success: false, error: "insufficient_credits" },
        { status: 402 }
      );
    }

    if (msg.startsWith("unknown_tool")) {
      return NextResponse.json(
        { success: false, error: "unknown_tool" },
        { status: 400 }
      );
    }

    if (msg === "prompt_required" || msg === "prompt_too_long") {
      return NextResponse.json(
        { success: false, error: msg },
        { status: 400 }
      );
    }

    console.error("Task creation failed:", error);
    return NextResponse.json(
      { success: false, error: "task_creation_failed", details: msg },
      { status: 500 }
    );
  }
}
