import { fetchWithTimeout } from "@/lib/fetch-with-timeout";

const KIE_API_BASE = process.env.KIE_API_BASE_URL || "https://kieai.erweima.ai";
const KIE_API_KEY = process.env.KIE_API_KEY || process.env.SUNO_API_KEY || "";

export interface KieResponse {
  code: number;
  msg: string;
  data?: {
    taskId?: string;
    [key: string]: any;
  };
}

/**
 * 调用 KIE API
 */
export async function callKieApi(
  endpoint: string,
  body: Record<string, any>
): Promise<KieResponse> {
  const url = `${KIE_API_BASE}${endpoint}`;
  const requestId = `kie-${Date.now()}`;
  console.log(`🌐 [${requestId}] Calling KIE API: POST ${url}`);
  console.log(`📤 [${requestId}] Request body:`, JSON.stringify(body));
  console.log(`🔑 [${requestId}] API key configured: ${KIE_API_KEY ? "yes (" + KIE_API_KEY.substring(0, 8) + "..." : "NO"}`);

  const response = await fetchWithTimeout(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${KIE_API_KEY}`,
    },
    body: JSON.stringify(body),
    timeout: 15000,
  });

  const text = await response.text();
  console.log(`📥 [${requestId}] Response status: ${response.status}`);
  console.log(`📄 [${requestId}] Response body:`, text.substring(0, 300));

  if (!response.ok) {
    console.error(`❌ [${requestId}] KIE API error: ${response.status}`);
    throw new Error(`kie_api_error: ${response.status} - ${text.substring(0, 200)}`);
  }

  // 检查是否为 HTML 响应
  const trimmed = text.trim();
  if (trimmed.startsWith("<!DOCTYPE") || trimmed.startsWith("<html")) {
    console.error(`❌ [${requestId}] KIE returned HTML instead of JSON`);
    throw new Error("api_endpoint_returned_html");
  }

  const parsed = JSON.parse(text);
  console.log(`✅ [${requestId}] KIE API success:`, JSON.stringify(parsed).substring(0, 200));
  return parsed;
}

/**
 * 查询 KIE 任务详情（用于轮询兜底，当 webhook 没收到时直接问 KIE）
 */
export async function getKieTaskDetails(taskId: string): Promise<KieResponse & { data?: { status?: string; response?: any } }> {
  const url = `${KIE_API_BASE}/api/v1/lyrics/record-info?taskId=${taskId}`;
  const requestId = `kie-poll-${Date.now()}`;
  console.log(`🔍 [${requestId}] Polling KIE task: ${url}`);

  const response = await fetchWithTimeout(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${KIE_API_KEY}`,
    },
    timeout: 10000,
  });

  const text = await response.text();
  console.log(`📥 [${requestId}] KIE poll response:`, text.substring(0, 300));

  if (!response.ok) {
    console.error(`❌ [${requestId}] KIE poll failed: ${response.status}`);
    throw new Error(`kie_poll_error: ${response.status}`);
  }

  return JSON.parse(text);
}
