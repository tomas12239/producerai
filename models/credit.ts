import { Credit } from "@/types/credit";
import { getSupabaseClient, getTableName } from "@/models/db";

export async function insertCredit(credit: Credit) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from(getTableName("credits")).insert(credit);

  if (error) {
    throw error;
  }

  return data;
}

export async function insertCreditOnce(credit: Credit): Promise<boolean> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("credits"))
    .upsert(credit, {
      onConflict: "trans_no",
      ignoreDuplicates: true,
    })
    .select("trans_no");

  if (error) {
    throw error;
  }

  return Boolean(data?.length);
}

export async function findCreditByTransNo(
  trans_no: string
): Promise<Credit | undefined> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("credits"))
    .select("*")
    .eq("trans_no", trans_no)
    .limit(1)
    .maybeSingle();

  if (error) {
    return undefined;
  }

  return data || undefined;
}

export async function findCreditByOrderNo(
  order_no: string
): Promise<Credit | undefined> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("credits"))
    .select("*")
    .eq("order_no", order_no)
    .eq("trans_type", "order_pay")
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data || undefined;
}

export async function getUserValidCredits(
  user_uuid: string
): Promise<Credit[] | undefined> {
  const now = new Date().toISOString();
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("credits"))
    .select("*")
    .eq("user_uuid", user_uuid)
    .gte("expired_at", now)
    .order("expired_at", { ascending: true });

  if (error) {
    return undefined;
  }

  return data;
}

export async function getCreditsByUserUuid(
  user_uuid: string,
  page: number = 1,
  limit: number = 50
): Promise<Credit[] | undefined> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("credits"))
    .select("*")
    .eq("user_uuid", user_uuid)
    .order("created_at", { ascending: false })
    .range((page - 1) * limit, page * limit - 1);

  if (error) {
    return undefined;
  }

  return data;
}
