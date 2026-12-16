// 通用 KIE 任务类型

export interface KieTask {
  uuid: string;
  user_uuid: string;
  tool_type: string;       // 'generate-lyrics' | 'separate-vocals' | ...
  input_params: Record<string, any>;  // 用户输入的参数
  result: Record<string, any> | null; // 生成结果
  status: 'pending' | 'processing' | 'completed' | 'failed';
  task_id: string;          // KIE 返回的 taskId
  credits_used: number;
  error_message?: string;
  cost_time?: number;
  created_at: string;
  updated_at: string;
}

export interface ToolConfig {
  endpoint: string;                    // KIE API 路径，如 /api/v1/lyrics
  credits: number;                     // 每次消耗积分
  mapParams: (body: any, baseUrl: string) => Record<string, any>;  // 前端参数 → KIE 参数
  parseResult: (data: any) => Record<string, any>;                 // KIE 响应 → 标准 result
}

export interface TaskCreateRequest {
  tool: string;        // 'generate-lyrics'
  prompt?: string;
  [key: string]: any;
}
