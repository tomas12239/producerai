/**
 * 通用 KIE 任务服务
 *
 * 处理所有 KIE 工具的通用逻辑：
 *   1. 鉴权（获取用户 UUID）
 *   2. 积分检查 + 扣分
 *   3. 查工具配置 → 调 KIE API
 *   4. 存 DB
 *   5. 失败时退款
 */

import { getUserUuid } from "@/services/user";
import {
  getUserCredits,
  decreaseCredits,
  increaseCredits,
  CreditsTransType,
  CreditsAmount,
} from "@/services/credit";
import { getUuid } from "@/lib/hash";
import { getOneYearLaterTimestr } from "@/lib/time";
import { callKieApi, getKieTaskDetails } from "@/services/kie";
import { getToolConfig } from "@/config/kie-tools";
import {
  insertTask,
  updateTaskStatus,
  updateTaskResult,
  getTaskByUuid,
} from "@/models/task";
import { TaskCreateRequest } from "@/types/task";

const CREDITS_MAP: Record<string, number> = {
  "generate-lyrics": 1,
};

function getCreditsCost(tool: string): number {
  return CREDITS_MAP[tool] || CreditsAmount.MusicGenerateCost || 10;
}

function validateTaskRequest(request: TaskCreateRequest) {
  if (request.tool !== "generate-lyrics") {
    return;
  }

  const prompt = typeof request.prompt === "string" ? request.prompt.trim() : "";
  if (!prompt) {
    throw new Error("prompt_required");
  }
  if (prompt.length > 200) {
    throw new Error("prompt_too_long");
  }
}

/**
 * 创建并执行一个 KIE 任务
 */
export async function createTask(request: TaskCreateRequest) {
  const requestId = `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  console.log(`📋 [${requestId}] Task creation started: ${request.tool}`);

  // Validate provider limits before authentication or credit deduction.
  validateTaskRequest(request);

  // 1. 鉴权
  const userUuid = await getUserUuid();
  console.log(`👤 [${requestId}] User: ${userUuid || "anonymous"}`);

  // 2. 获取工具配置
  const config = getToolConfig(request.tool);
  if (!config) {
    throw new Error(`unknown_tool: ${request.tool}`);
  }

  const creditsCost = getCreditsCost(request.tool);

  // 3. 积分检查
  if (userUuid) {
    const userCredits = await getUserCredits(userUuid);
    if (userCredits.left_credits < creditsCost) {
      throw new Error("insufficient_credits");
    }
    await decreaseCredits({
      user_uuid: userUuid,
      trans_type: CreditsTransType.GenerateMusic,
      credits: creditsCost,
    });
  }

  // 4. 调 KIE API
  const baseUrl =
    process.env.KIE_TASK_WEBHOOK_BASE_URL ||
    process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art";
  const kieBody = config.mapParams(request, baseUrl);
  console.log(`🚀 [${requestId}] Step 4: Calling KIE API at ${config.endpoint}`);
  console.log(`📦 [${requestId}] KIE request body:`, JSON.stringify(kieBody));
  const kieResponse = await callKieApi(config.endpoint, kieBody);

  if (kieResponse.code !== 200 || !kieResponse.data?.taskId) {
    // 退款
    if (userUuid) {
      await increaseCredits({
        user_uuid: userUuid,
        trans_type: CreditsTransType.Refund,
        credits: creditsCost,
        expired_at: getOneYearLaterTimestr(),
      });
    }
    throw new Error(kieResponse.msg || "kie_api_error");
  }

  const taskId = kieResponse.data.taskId;
  const generationId = getUuid();

  // 5. 存 DB（始终保存，匿名用户用固定 uuid）
  await insertTask({
    uuid: generationId,
    user_uuid: userUuid || "anonymous",
    tool_type: request.tool,
    input_params: request,
    result: null,
    status: "processing",
    task_id: taskId,
    credits_used: creditsCost,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });

  console.log(`✅ [${requestId}] Task created: ${generationId} (KIE task: ${taskId})`);

  return { generation_id: generationId, task_id: taskId };
}

/**
 * 查询任务状态（含 KIE 侧兜底轮询）
 */
export async function getTaskStatus(generationId: string) {
  const task = await getTaskByUuid(generationId);
  if (!task) return null;

  // 如果本地状态还是 processing 且有 KIE taskId，则从 KIE 查询最新状态
  if (task.status === "processing" && task.task_id) {
    console.log(`🔄 KIE fallback poll for task: ${task.task_id}`);
    try {
      const kieDetail = await getKieTaskDetails(task.task_id);
      const kieStatus = kieDetail.data?.status;
      const kieData = kieDetail.data?.response?.data;

      console.log(`📦 KIE raw response:`, kieDetail.data?.response ? JSON.stringify(kieDetail.data.response).substring(0, 300) : "null (still PENDING)");

      if (kieStatus === "SUCCESS" && kieData && kieData.length > 0) {
        console.log(`📦 KIE result count: ${kieData.length}`);
        const config = getToolConfig(task.tool_type);
        const parsed = kieData
          .filter((r: any) => r.status === "complete")
          .map((r: any) => config ? config.parseResult(r) : r);
        await updateTaskResult(task.task_id, { items: parsed }, "completed");
        console.log(`✅ KIE fallback: task ${task.task_id} completed`);
        return { uuid: task.uuid, status: "completed", result: { items: parsed }, error_message: null, tool_type: task.tool_type };
      }

      if (kieStatus === "GENERATE_LYRICS_FAILED" || kieStatus === "CREATE_TASK_FAILED") {
        const errMsg = kieDetail.data?.errorMessage || "KIE generation failed";
        await updateTaskStatus(task.task_id, "failed", errMsg);
        console.log(`❌ KIE fallback: task ${task.task_id} failed: ${errMsg}`);
        return { uuid: task.uuid, status: "failed", result: null, error_message: errMsg, tool_type: task.tool_type };
      }
    } catch (err) {
      // KIE 查询失败不阻塞，继续返回本地状态
      console.warn(`⚠️ KIE fallback poll failed (task still processing):`, err);
    }
  }

  return {
    uuid: task.uuid,
    status: task.status,
    result: task.result,
    error_message: task.error_message,
    tool_type: task.tool_type,
  };
}

/**
 * 处理 KIE Webhook 回调
 */
export async function handleWebhook(
  toolType: string,
  taskId: string,
  callData: any
) {
  const config = getToolConfig(toolType);
  if (!config) {
    console.error(`Unknown tool type in webhook: ${toolType}`);
    return;
  }

  const { status, data } = callData;

  if (status === "completed" && data?.data) {
    const result = config.parseResult(data.data);
    await updateTaskResult(taskId, result, "completed");
  } else if (status === "failed") {
    await updateTaskStatus(taskId, "failed", data?.error_message || "Unknown error");
  } else {
    await updateTaskStatus(taskId, status || "failed", data?.error_message);
  }
}
