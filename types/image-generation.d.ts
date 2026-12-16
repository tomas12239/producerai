export interface ImageGeneration {
  uuid: string;
  user_uuid: string;
  original_image_url?: string;
  generated_image_url: string;
  theme: string;
  elements?: string;
  status: string;
  credits_used: number;
  created_at: string;
  updated_at: string;
  // kie.ai 相关字段（新增）
  kie_task_id?: string;
  kie_original_url?: string;
  r2_url?: string;
  provider?: string; // 'replicate' | 'kie'
  model?: string;
  error_message?: string;
  cost_time?: number;
}