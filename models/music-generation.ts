import { MusicGeneration } from "@/types/music-generation";
import { getSupabaseClient, getTableName } from "@/models/db";
import { getSupabaseAdminClient } from "@/models/db-admin";

const ROUTING_FIELDS = [
  "requested_provider", "requested_model", "requested_api_family",
  "actual_provider", "actual_model", "actual_api_family",
  "active_external_task_id", "runware_task_uuid", "route_stage",
  "stage_attempt", "fallback_status", "fallback_reason",
  "provider_attempt_history", "provider_request_payload",
  "provider_cost_usd", "provider_error_code",
] as const;

function mapRoutingFields(data: any): Partial<MusicGeneration> {
  return Object.fromEntries(ROUTING_FIELDS.map((field) => [field, data?.[field]]));
}

function applyRoutingUpdates(target: Record<string, unknown>, updates: Partial<MusicGeneration>) {
  for (const field of ROUTING_FIELDS) {
    if (updates[field] !== undefined) target[field] = updates[field];
  }
}

export enum MusicGenerationStatus {
  Pending = "pending",
  PendingSubmission = "pending_submission",
  SubmissionUnknown = "submission_unknown",
  Processing = "processing",
  Finalizing = "finalizing",
  Completed = "completed",
  Failed = "failed",
}

/**
 * 插入新的音乐生成记录
 * 复用 image_generations 表，字段映射：
 * - elements -> prompt (音乐歌词)
 * - generated_image_url -> generated_music_url (最终音乐URL)
 * - original_image_url -> original_music_url (原始音乐URL)
 * - kie_task_id -> suno_task_id (Suno任务ID)
 * - r2_url -> 音乐文件的R2存储URL
 * - theme -> mv (模型版本) 或 tags (风格标签，JSON格式)
 * - provider -> 'suno'
 */
export async function insertMusicGeneration(musicGeneration: MusicGeneration) {
  const supabase = getSupabaseClient();
  
  // 将 MusicGeneration 字段映射到 image_generations 表字段
  const mappedData: any = {
    uuid: musicGeneration.uuid,
    user_uuid: musicGeneration.user_uuid,
    elements: musicGeneration.prompt || "", // prompt -> elements
    generated_image_url: musicGeneration.generated_music_url || "", // generated_music_url -> generated_image_url
    original_image_url: musicGeneration.original_music_url || "", // original_music_url -> original_image_url
    kie_task_id: musicGeneration.suno_task_id || "", // suno_task_id -> kie_task_id
    client_request_id: musicGeneration.client_request_id || null,
    r2_url: "", // 将在 webhook 时更新
    theme: musicGeneration.mv || "", // mv -> theme
    status: musicGeneration.status,
    credits_used: musicGeneration.credits_used,
    provider: musicGeneration.provider || "suno",
    model: musicGeneration.model || "",
    error_message: musicGeneration.error_message || "",
    cost_time: musicGeneration.cost_time || 0,
    created_at: musicGeneration.created_at || new Date().toISOString(),
    updated_at: musicGeneration.updated_at || new Date().toISOString(),
  };
  
  // 将 tags、title 和 music_tracks 存储到 theme 字段（JSON 格式）
  const themeData: any = {
    mv: musicGeneration.mv,
    tags: musicGeneration.tags,
    title: musicGeneration.title,
    make_instrumental: musicGeneration.make_instrumental,
  };

  // 添加音乐轨道信息
  if (musicGeneration.music_tracks && musicGeneration.music_tracks.length > 0) {
    themeData.music_tracks = musicGeneration.music_tracks;
  }

  if (Object.keys(themeData).length > 0) {
    mappedData.theme = JSON.stringify(themeData);
  }
  
  const { data, error } = await supabase
    .from(getTableName("image_generations"))
    .insert(mappedData);

  if (error) {
    throw error;
  }

  return data;
}

/**
 * 根据 UUID 查询音乐生成记录
 * 从 image_generations 表查询并映射回 MusicGeneration 格式
 */
export async function findMusicGenerationByUuid(
  uuid: string
): Promise<MusicGeneration | undefined> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("image_generations"))
    .select("*")
    .eq("uuid", uuid)
    .eq("provider", "suno") // 只查询音乐生成记录
    .maybeSingle();

  if (error) {
    return undefined;
  }

  if (!data) return undefined;

  // 映射回 MusicGeneration 格式
  let themeData: any = {};
  try {
    themeData = typeof data.theme === 'string' ? JSON.parse(data.theme) : (data.theme || {});
  } catch (e) {
    // 如果不是 JSON，说明是旧的 mv 字段
    themeData = { mv: data.theme };
  }

  return {
    uuid: data.uuid,
    user_uuid: data.user_uuid,
    prompt: data.elements || "", // elements -> prompt
    generated_music_url: data.generated_image_url || "", // generated_image_url -> generated_music_url
    original_music_url: data.original_image_url || data.r2_url || "", // original_image_url/r2_url -> original_music_url
    suno_task_id: data.kie_task_id || "", // kie_task_id -> suno_task_id
    client_request_id: data.client_request_id || undefined,
    status: data.status,
    credits_used: data.credits_used,
    provider: data.provider,
    model: data.model,
    error_message: data.error_message,
    cost_time: data.cost_time,
    created_at: data.created_at,
    updated_at: data.updated_at,
    ...mapRoutingFields(data),
    mv: themeData.mv,
    tags: themeData.tags,
    title: themeData.title,
    make_instrumental: themeData.make_instrumental,
    duration: themeData.duration,
    music_tracks: themeData.music_tracks, // 添加音乐轨道信息
  };
}

/**
 * 根据 Suno Task ID 查询音乐生成记录
 * 从 image_generations 表查询（kie_task_id = suno_task_id）
 */
export async function findMusicGenerationBySunoTaskId(
  suno_task_id: string
): Promise<MusicGeneration | undefined> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("image_generations"))
    .select("*")
    .eq("kie_task_id", suno_task_id) // kie_task_id -> suno_task_id
    .eq("provider", "suno")
    .maybeSingle();

  if (error) {
    return undefined;
  }

  if (!data) return undefined;

  // 映射回 MusicGeneration 格式
  let themeData: any = {};
  try {
    themeData = typeof data.theme === 'string' ? JSON.parse(data.theme) : (data.theme || {});
  } catch (e) {
    themeData = { mv: data.theme };
  }

  return {
    uuid: data.uuid,
    user_uuid: data.user_uuid,
    prompt: data.elements || "",
    generated_music_url: data.generated_image_url || data.r2_url || "",
    original_music_url: data.original_image_url || data.r2_url || "",
    suno_task_id: data.kie_task_id || "",
    client_request_id: data.client_request_id || undefined,
    status: data.status,
    credits_used: data.credits_used,
    provider: data.provider,
    model: data.model,
    error_message: data.error_message,
    cost_time: data.cost_time,
    created_at: data.created_at,
    updated_at: data.updated_at,
    ...mapRoutingFields(data),
    mv: themeData.mv,
    tags: themeData.tags,
    title: themeData.title,
    make_instrumental: themeData.make_instrumental,
    duration: themeData.duration,
    music_tracks: themeData.music_tracks, // 添加音乐轨道信息
  };
}

/**
 * 更新音乐生成记录
 * 将 MusicGeneration 字段映射到 image_generations 表字段
 */
export async function updateMusicGeneration(
  uuid: string,
  updates: Partial<MusicGeneration>
) {
  const supabase = getSupabaseClient();
  
  // 映射字段
  const mappedUpdates: any = {
    updated_at: new Date().toISOString(),
  };
  
  if (updates.prompt !== undefined) mappedUpdates.elements = updates.prompt;
  if (updates.generated_music_url !== undefined) mappedUpdates.generated_image_url = updates.generated_music_url;
  if (updates.original_music_url !== undefined) mappedUpdates.original_image_url = updates.original_music_url;
  if (updates.suno_task_id !== undefined) mappedUpdates.kie_task_id = updates.suno_task_id;
  if (updates.client_request_id !== undefined) mappedUpdates.client_request_id = updates.client_request_id;
  if (updates.status !== undefined) mappedUpdates.status = updates.status;
  if (updates.error_message !== undefined) mappedUpdates.error_message = updates.error_message;
  if (updates.cost_time !== undefined) mappedUpdates.cost_time = updates.cost_time;
  if (updates.model !== undefined) mappedUpdates.model = updates.model;
  applyRoutingUpdates(mappedUpdates, updates);
  
  // 如果更新了 mv/tags/title/music_tracks，需要更新 theme 字段
  if (updates.mv !== undefined || updates.tags !== undefined || updates.title !== undefined || updates.make_instrumental !== undefined || updates.duration !== undefined || updates.music_tracks !== undefined) {
    // 先获取现有记录
    const existing = await supabase
      .from(getTableName("image_generations"))
      .select("theme")
      .eq("uuid", uuid)
      .single();

    let themeData: any = {};
    if (existing.data?.theme) {
      try {
        themeData = typeof existing.data.theme === 'string' ? JSON.parse(existing.data.theme) : existing.data.theme;
      } catch (e) {
        themeData = { mv: existing.data.theme };
      }
    }

    if (updates.mv !== undefined) themeData.mv = updates.mv;
    if (updates.tags !== undefined) themeData.tags = updates.tags;
    if (updates.title !== undefined) themeData.title = updates.title;
    if (updates.make_instrumental !== undefined) themeData.make_instrumental = updates.make_instrumental;
    if (updates.duration !== undefined) themeData.duration = updates.duration;
    if (updates.music_tracks !== undefined) themeData.music_tracks = updates.music_tracks;

    mappedUpdates.theme = JSON.stringify(themeData);
  }
  
  // 如果更新了 generated_music_url，同时更新 r2_url
  if (updates.generated_music_url !== undefined) {
    mappedUpdates.r2_url = updates.generated_music_url;
  }
  
  const { data, error } = await supabase
    .from(getTableName("image_generations"))
    .update(mappedUpdates)
    .eq("uuid", uuid);

  if (error) throw error;
  return data;
}

export async function transitionMusicGenerationStatus(input: {
  uuid: string;
  from: MusicGenerationStatus[];
  to: MusicGenerationStatus;
  updates?: Partial<MusicGeneration>;
}): Promise<boolean> {
  const supabase = getSupabaseAdminClient();
  const mappedUpdates: Record<string, unknown> = {
    status: input.to,
    updated_at: new Date().toISOString(),
  };
  if (input.updates?.suno_task_id !== undefined) mappedUpdates.kie_task_id = input.updates.suno_task_id;
  if (input.updates?.error_message !== undefined) mappedUpdates.error_message = input.updates.error_message;
  if (input.updates) applyRoutingUpdates(mappedUpdates, input.updates);

  const { data, error } = await supabase
    .from(getTableName("image_generations"))
    .update(mappedUpdates)
    .eq("uuid", input.uuid)
    .eq("provider", "suno")
    .in("status", input.from)
    .select("uuid");

  if (error) throw error;
  return Boolean(data?.length);
}

/** Claims a provider event only when it still belongs to the active attempt. */
export async function claimMusicProviderAttempt(input: {
  uuid: string;
  externalTaskId: string;
  fromStatuses: MusicGenerationStatus[];
  updates: Partial<MusicGeneration> & { status: string };
}): Promise<boolean> {
  const supabase = getSupabaseAdminClient();
  const mappedUpdates: Record<string, unknown> = {
    status: input.updates.status,
    updated_at: new Date().toISOString(),
  };
  if (input.updates.error_message !== undefined) mappedUpdates.error_message = input.updates.error_message;
  if (input.updates.suno_task_id !== undefined) mappedUpdates.kie_task_id = input.updates.suno_task_id;
  applyRoutingUpdates(mappedUpdates, input.updates);
  const { data, error } = await supabase
    .from(getTableName("image_generations"))
    .update(mappedUpdates)
    .eq("uuid", input.uuid)
    .eq("provider", "suno")
    .eq("actual_provider", "runware")
    .eq("active_external_task_id", input.externalTaskId)
    .in("status", input.fromStatuses)
    .select("uuid");
  if (error) throw error;
  return Boolean(data?.length);
}

/**
 * 更新音乐生成状态
 */
export async function updateMusicGenerationStatus(
  uuid: string,
  status: MusicGenerationStatus
) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("image_generations"))
    .update({ status, updated_at: new Date().toISOString() })
    .eq("uuid", uuid)
    .eq("provider", "suno");

  if (error) {
    throw error;
  }

  return data;
}

/**
 * 获取用户的音乐生成记录列表
 */
export async function getMusicGenerationsByUserUuid(
  user_uuid: string,
  page: number = 1,
  limit: number = 50
): Promise<MusicGeneration[] | undefined> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("image_generations"))
    .select("*")
    .eq("user_uuid", user_uuid)
    .eq("provider", "suno")
    .order("created_at", { ascending: false })
    .range((page - 1) * limit, page * limit - 1);

  if (error) {
    return undefined;
  }

  if (!data) return [];

  // 映射回 MusicGeneration 格式
  return data.map((item: any) => {
    let themeData: any = {};
    try {
      themeData = typeof item.theme === 'string' ? JSON.parse(item.theme) : (item.theme || {});
    } catch (e) {
      themeData = { mv: item.theme };
    }

    return {
      uuid: item.uuid,
      user_uuid: item.user_uuid,
      prompt: item.elements || "",
      generated_music_url: item.generated_image_url || item.r2_url || "",
      original_music_url: item.original_image_url || item.r2_url || "",
      suno_task_id: item.kie_task_id || "",
      status: item.status,
      credits_used: item.credits_used,
      provider: item.provider,
      model: item.model,
      error_message: item.error_message,
      cost_time: item.cost_time,
      created_at: item.created_at,
      updated_at: item.updated_at,
      mv: themeData.mv,
      tags: themeData.tags,
      title: themeData.title,
      make_instrumental: themeData.make_instrumental,
      music_tracks: themeData.music_tracks, // 添加音乐轨道信息
    };
  });
}

/**
 * 删除音乐生成记录
 */
export async function deleteMusicGeneration(uuid: string) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("image_generations"))
    .delete()
    .eq("uuid", uuid)
    .eq("provider", "suno");

  if (error) {
    throw error;
  }

  return data;
}
