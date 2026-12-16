import { ToolConfig } from "@/types/task";

const WEBHOOK_PATH = "/api/task/webhook";

// 所有 KIE 工具的定义中心
export const KIE_TOOLS: Record<string, ToolConfig> = {
  "generate-lyrics": {
    endpoint: "/api/v1/lyrics",
    credits: 3,
    mapParams: (body, baseUrl) => ({
      prompt: body.prompt,
      model: "V5",
      callBackUrl: `${baseUrl}${WEBHOOK_PATH}?tool=generate-lyrics`,
    }),
    parseResult: (data: any) => ({
      title: data.title || "",
      text: data.text || "",
    }),
  },
};

export function getToolConfig(tool: string): ToolConfig | undefined {
  return KIE_TOOLS[tool];
}

export function getToolList(): string[] {
  return Object.keys(KIE_TOOLS);
}
