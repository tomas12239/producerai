import { getSupabaseAdminClient } from "@/models/db-admin";
import { getTableName } from "@/models/db";

export type MusicReservationResult = {
  result: "reserved" | "duplicate" | "insufficient_credits" | "concurrency_limited";
  generation_id?: string;
  status?: string;
  task_id?: string | null;
};

export type MusicRefundResult = {
  result: "refunded" | "duplicate" | "not_found" | "not_refundable";
  status?: string;
};

function rpcObject<T>(data: unknown, operation: string): T {
  const value = Array.isArray(data) ? data[0] : data;
  if (!value || typeof value !== "object") {
    throw new Error(`${operation} returned no result`);
  }
  return value as T;
}

export async function reserveMusicGenerationCredits(input: {
  userUuid: string;
  clientRequestId: string;
  generationUuid: string;
  requiredCredits: number;
  maxConcurrent: number;
  prompt: string;
  tags: string;
  title: string;
  model: string;
  instrumental: boolean;
}): Promise<MusicReservationResult> {
  const { data, error } = await getSupabaseAdminClient().rpc(
    getTableName("reserve_music_generation"),
    {
      p_user_uuid: input.userUuid,
      p_client_request_id: input.clientRequestId,
      p_generation_uuid: input.generationUuid,
      p_required_credits: input.requiredCredits,
      p_max_concurrent: input.maxConcurrent,
      p_prompt: input.prompt,
      p_tags: input.tags,
      p_title: input.title,
      p_model: input.model,
      p_instrumental: input.instrumental,
    },
  );
  if (error) throw error;
  return rpcObject<MusicReservationResult>(data, "music credit reservation");
}

export async function refundMusicGenerationCreditsOnce(input: {
  generationUuid: string;
  userUuid: string;
  errorMessage: string;
}): Promise<MusicRefundResult> {
  const { data, error } = await getSupabaseAdminClient().rpc(
    getTableName("refund_music_generation"),
    {
      p_generation_uuid: input.generationUuid,
      p_user_uuid: input.userUuid,
      p_error_message: input.errorMessage,
    },
  );
  if (error) throw error;
  return rpcObject<MusicRefundResult>(data, "music credit refund");
}
