import { createClient } from "@supabase/supabase-js";

/**
 * 获取带前缀的表名，用于多项目共用同一数据库时区分表。
 * 设置环境变量 DB_TABLE_PREFIX=项目名_ 即可，如：DB_TABLE_PREFIX=gemini_music_
 */
export function getTableName(tableName: string): string {
  const prefix = process.env.DB_TABLE_PREFIX || "";
  return prefix ? `${prefix}${tableName}` : tableName;
}

export function getSupabaseClient() {
  const supabaseUrl = process.env.SUPABASE_URL || "";

  let supabaseKey = process.env.SUPABASE_ANON_KEY || "";
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Supabase URL or key is not set");
  }

  const client = createClient(supabaseUrl, supabaseKey);

  return client;
}
