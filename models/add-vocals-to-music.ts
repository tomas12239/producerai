import { getSupabaseAdminClient } from "@/models/db-admin";
import { getTableName } from "@/models/db";

export const ADD_VOCALS_GENERATION_TYPE = "add_vocals_to_music";

export type AddVocalsTrack = {
  id: string;
  title?: string;
  audio_url: string;
  duration?: number;
  prompt?: string;
  tags?: string;
  metadata?: Record<string, unknown>;
};

export type AddVocalsRecord = {
  uuid: string;
  user_uuid: string;
  status: string;
  prompt: string;
  task_id: string;
  source_audio_url: string;
  singing_style: string;
  song_title: string;
  generated_music_url: string;
  error_message: string;
  created_at: string;
  updated_at: string;
  music_tracks: AddVocalsTrack[];
};

function parseTheme(theme: unknown): Record<string, any> {
  if (!theme) return {};
  if (typeof theme === "object") return theme as Record<string, any>;
  try { return JSON.parse(String(theme)); } catch { return {}; }
}

function mapRow(row: any): AddVocalsRecord | undefined {
  if (!row) return undefined;
  const theme = parseTheme(row.theme);
  if (theme.generation_type !== ADD_VOCALS_GENERATION_TYPE) return undefined;
  return {
    uuid: row.uuid,
    user_uuid: row.user_uuid,
    status: row.status,
    prompt: row.elements || "",
    task_id: row.kie_task_id || "",
    source_audio_url: typeof theme.source_audio_url === "string" ? theme.source_audio_url : "",
    singing_style: typeof theme.singing_style === "string" ? theme.singing_style : "",
    song_title: typeof theme.song_title === "string" ? theme.song_title : (typeof theme.title === "string" ? theme.title : "Add Vocals to Music"),
    generated_music_url: row.generated_image_url || row.r2_url || "",
    error_message: row.error_message || "",
    created_at: row.created_at,
    updated_at: row.updated_at,
    music_tracks: Array.isArray(theme.music_tracks) ? theme.music_tracks : [],
  };
}

async function getRowByUuid(uuid: string) {
  const { data, error } = await getSupabaseAdminClient()
    .from(getTableName("image_generations"))
    .select("*")
    .eq("uuid", uuid)
    .eq("provider", "suno")
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function attachAddVocalsInput(input: {
  uuid: string;
  sourceAudioUrl: string;
  sourceDuration: number;
  title: string;
  style: string;
  styleTags: string[];
}) {
  const row = await getRowByUuid(input.uuid);
  if (!row) throw new Error("add_vocals_record_not_found");
  const theme = {
    ...parseTheme(row.theme),
    generation_type: ADD_VOCALS_GENERATION_TYPE,
    source_audio_url: input.sourceAudioUrl,
    source_audio_duration: input.sourceDuration,
    song_title: input.title,
    singing_style: input.style,
    style_tags: input.styleTags,
    title: input.title,
    tags: ADD_VOCALS_GENERATION_TYPE,
  };
  const { error } = await getSupabaseAdminClient()
    .from(getTableName("image_generations"))
    .update({ theme: JSON.stringify(theme), updated_at: new Date().toISOString() })
    .eq("uuid", input.uuid)
    .eq("provider", "suno");
  if (error) throw error;
}

export async function findAddVocalsByUuid(uuid: string) {
  return mapRow(await getRowByUuid(uuid));
}

export async function findAddVocalsByTaskId(taskId: string) {
  const { data, error } = await getSupabaseAdminClient()
    .from(getTableName("image_generations"))
    .select("*")
    .eq("kie_task_id", taskId)
    .eq("provider", "suno")
    .maybeSingle();
  if (error) throw error;
  return mapRow(data);
}

export async function transitionAddVocals(input: {
  uuid: string;
  from: string[];
  to: string;
  taskId?: string;
  expectedTaskId?: string;
  errorMessage?: string;
}) {
  const updates: Record<string, unknown> = { status: input.to, updated_at: new Date().toISOString() };
  if (input.taskId !== undefined) {
    updates.kie_task_id = input.taskId;
    updates.active_external_task_id = input.taskId;
  }
  if (input.errorMessage !== undefined) updates.error_message = input.errorMessage;
  let query = getSupabaseAdminClient()
    .from(getTableName("image_generations"))
    .update(updates)
    .eq("uuid", input.uuid)
    .eq("provider", "suno")
    .in("status", input.from);
  if (input.expectedTaskId !== undefined) {
    query = query.eq("kie_task_id", input.expectedTaskId);
  }
  const { data, error } = await query.select("uuid");
  if (error) throw error;
  return Boolean(data?.length);
}

export async function completeAddVocals(input: {
  uuid: string;
  primaryUrl: string;
  duration?: number;
  tracks: AddVocalsTrack[];
}) {
  const row = await getRowByUuid(input.uuid);
  if (!row) throw new Error("add_vocals_record_not_found");
  const theme = { ...parseTheme(row.theme), duration: input.duration, music_tracks: input.tracks };
  const { data, error } = await getSupabaseAdminClient()
    .from(getTableName("image_generations"))
    .update({
      status: "completed",
      generated_image_url: input.primaryUrl,
      original_image_url: input.primaryUrl,
      r2_url: input.primaryUrl,
      theme: JSON.stringify(theme),
      error_message: "",
      updated_at: new Date().toISOString(),
    })
    .eq("uuid", input.uuid)
    .eq("provider", "suno")
    .eq("status", "finalizing")
    .select("uuid");
  if (error) throw error;
  return Boolean(data?.length);
}
