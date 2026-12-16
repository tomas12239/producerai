import { getSupabaseClient, getTableName } from "@/models/db";
import { KieTask } from "@/types/task";

const TABLE = "kie_tasks";

export async function insertTask(task: KieTask) {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from(getTableName(TABLE))
    .insert(task);
  if (error) throw error;
}

export async function getTaskByUuid(uuid: string): Promise<KieTask | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName(TABLE))
    .select("*")
    .eq("uuid", uuid)
    .maybeSingle();
  if (error) return null;
  return data ? (data as KieTask) : null;
}

export async function getTaskByTaskId(taskId: string): Promise<KieTask | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName(TABLE))
    .select("*")
    .eq("task_id", taskId)
    .maybeSingle();
  if (error) return null;
  return data ? (data as KieTask) : null;
}

export async function updateTaskStatus(
  taskId: string,
  status: string,
  error_message?: string
) {
  const supabase = getSupabaseClient();
  const update: any = {
    status,
    error_message: error_message || "",
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase
    .from(getTableName(TABLE))
    .update(update)
    .eq("task_id", taskId);
  if (error) throw error;
}

export async function updateTaskResult(
  taskId: string,
  result: Record<string, any>,
  status: string
) {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from(getTableName(TABLE))
    .update({
      result,
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("task_id", taskId);
  if (error) throw error;
}

export async function getCompletedAudioTasksByUserUuid(
  userUuid: string,
  limit: number = 30
): Promise<KieTask[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName(TABLE))
    .select("*")
    .eq("user_uuid", userUuid)
    .in("tool_type", ["ai-vocal-remover", "ai-stem-splitter"])
    .eq("status", "completed")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return data as KieTask[];
}
