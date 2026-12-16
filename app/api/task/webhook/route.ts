import { NextRequest, NextResponse } from "next/server";
import { getTaskByTaskId, updateTaskResult, updateTaskStatus } from "@/models/task";
import { getToolConfig } from "@/config/kie-tools";

/**
 * 统一的 KIE Webhook 接收端点
 *
 * 所有 KIE 工具的回调都发到这个地址。
 * 路径格式: /api/task/webhook?tool={tool_type}
 */
export async function POST(req: NextRequest) {
  const tool = req.nextUrl.searchParams.get("tool") || "";
  const requestId = `webhook-${Date.now()}`;

  console.log(`🔔 [${requestId}] Webhook received for tool: ${tool || "unknown"}`);

  try {
    const body = await req.json();
    console.log(`📦 [${requestId}] Webhook body:`, JSON.stringify(body).substring(0, 500));

    const config = getToolConfig(tool);
    if (!config) {
      console.error(`❌ [${requestId}] Unknown tool: ${tool}`);
      return NextResponse.json({ code: 400, msg: "unknown_tool" }, { status: 400 });
    }

    // 解析回调数据
    const { code, data } = body;

    if (code === 200 && data?.data) {
      // 成功：遍历结果数组
      const results = Array.isArray(data.data) ? data.data : [data.data];
      const parsed = results
        .filter((r: any) => r.status === "complete")
        .map((r: any) => config.parseResult(r));

      if (data.task_id) {
        await updateTaskResult(data.task_id, { items: parsed }, "completed");
        console.log(`✅ [${requestId}] Task ${data.task_id} completed with ${parsed.length} results`);
      }
    } else if (code !== 200) {
      // 失败
      const errorMsg = body.msg || "Unknown error";
      if (data?.task_id) {
        await updateTaskStatus(data.task_id, "failed", errorMsg);
        console.log(`❌ [${requestId}] Task ${data.task_id} failed: ${errorMsg}`);
      }
    }

    return NextResponse.json({ code: 200, msg: "ok" });
  } catch (error) {
    console.error(`❌ [${requestId}] Webhook processing failed:`, error);
    return NextResponse.json({ code: 500, msg: "internal_error" }, { status: 500 });
  }
}
