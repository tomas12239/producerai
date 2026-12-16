// 单个音乐结果
export interface MusicTrack {
  id: string;
  title?: string;
  audio_url: string;
  duration?: number;
  prompt?: string;
  tags?: string;
  metadata?: Record<string, any>;
}

export interface MusicGeneration {
  uuid: string;
  user_uuid: string;

  // 输入参数
  prompt?: string;
  tags?: string;
  title?: string;
  mv?: string;
  make_instrumental?: boolean;

  // 生成结果 - 支持多个音乐结果
  generated_music_url: string; // 保持向后兼容，指向第一个结果
  original_music_url?: string;   // 保持向后兼容
  duration?: number;             // 保持向后兼容，指向第一个结果
  music_tracks?: MusicTrack[];   // 新增：所有音乐结果

  // 任务状态
  status: string; // 'pending' | 'processing' | 'completed' | 'failed'
  suno_task_id?: string;
  client_request_id?: string;
  error_message?: string;
  cost_time?: number;

  // 积分
  credits_used: number;

  // 时间戳
  created_at: string;
  updated_at: string;

  // 元数据
  provider?: string;
  model?: string;
  metadata?: Record<string, any>;

  // Provider routing. `provider` remains the legacy music-record discriminator
  // (`suno`) for compatibility with existing queries and credit RPCs.
  requested_provider?: string;
  requested_model?: string;
  requested_api_family?: string;
  actual_provider?: string;
  actual_model?: string;
  actual_api_family?: string;
  active_external_task_id?: string;
  runware_task_uuid?: string;
  route_stage?: number;
  stage_attempt?: number;
  fallback_status?: string;
  fallback_reason?: string;
  provider_attempt_history?: Array<Record<string, any>>;
  provider_request_payload?: Record<string, any>;
  provider_cost_usd?: number;
  provider_error_code?: string;
}
