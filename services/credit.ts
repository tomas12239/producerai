import {
  findCreditByOrderNo,
  insertCredit,
  insertCreditOnce,
} from "@/models/credit";

import { Credit } from "@/types/credit";
import { Order } from "@/types/order";
import { UserCredits } from "@/types/user";
import { findUserByUuid } from "@/models/user";
import { getFirstPaidOrderByUserUuid } from "@/models/order";
import { getSupabaseClient } from "@/models/db";
import { getIsoTimestr } from "@/lib/time";
import { getSnowId } from "@/lib/hash";

export enum CreditsTransType {
  NewUser = "new_user", // initial credits for new user
  OrderPay = "order_pay", // user pay for credits
  SystemAdd = "system_add", // system add credits
  Ping = "ping", // cost for ping api
  Generate = "generate", // cost for image generation
  GenerateMusic = "generate_music", // cost for music generation
  Refund = "refund", // refund credits for failed operations
  PaymentRefund = "payment_refund", // reverse credits after a payment refund
}

export enum CreditsAmount {
  NewUserGet = 0, // 默认不赠送，白名单新用户实际发放以 country-strategy 为准
  PingCost = 10,
  GenerateCost = 10, // 生成图片消耗10积分
  MusicGenerateCost = 10, // 音乐生成消耗10积分
}

export async function getUserCredits(user_uuid: string): Promise<UserCredits> {
  let user_credits: UserCredits = {
    left_credits: 0,
  };

  try {
    const first_paid_order = await getFirstPaidOrderByUserUuid(user_uuid);
    if (first_paid_order) {
      user_credits.is_recharged = true;
    }

    const { data: balance, error: balanceError } = await getSupabaseClient().rpc(
      "producerai_effective_credit_balance", { p_user_uuid: user_uuid },
    );
    if (balanceError) throw balanceError;
    user_credits.left_credits = Number(balance || 0);

    if (user_credits.left_credits < 0) {
      user_credits.left_credits = 0;
    }

    if (user_credits.left_credits > 0) {
      user_credits.is_pro = true;
    }

    return user_credits;
  } catch (e) {
    console.log("get user credits failed: ", e);
    return user_credits;
  }
}

export async function decreaseCredits({
  user_uuid,
  trans_type,
  credits,
}: {
  user_uuid: string;
  trans_type: CreditsTransType;
  credits: number;
}) {
  if (!Number.isSafeInteger(credits) || credits <= 0) {
    throw new RangeError("Credits to deduct must be a positive integer");
  }
  try {
    const { data: reserved, error } = await getSupabaseClient().rpc(
      "producerai_consume_credits",
      {
        p_user_uuid: user_uuid,
        p_trans_no: String(getSnowId()),
        p_trans_type: trans_type,
        p_credits: credits,
      },
    );
    if (error) throw error;
    if (!reserved) throw new Error("insufficient_credits");
  } catch (e) {
    console.log("decrease credits failed: ", e);
    throw e;
  }
}

export async function increaseCredits({
  user_uuid,
  trans_type,
  credits,
  expired_at,
  order_no,
  trans_no,
}: {
  user_uuid: string;
  trans_type: string;
  credits: number;
  expired_at?: string;
  order_no?: string;
  trans_no?: string;
}) {
  try {
    const new_credit: Credit = {
      trans_no: trans_no || getSnowId(),
      created_at: getIsoTimestr(),
      user_uuid: user_uuid,
      trans_type: trans_type,
      credits: credits,
      order_no: order_no || "",
      expired_at: expired_at || "",
    };
    await insertCredit(new_credit);
  } catch (e) {
    console.log("increase credits failed: ", e);
    throw e;
  }
}

export async function updateCreditForOrder(order: Order) {
  try {
    const credit = await findCreditByOrderNo(order.order_no);
    if (credit) {
      return false;
    }

    // Payment redirects and webhooks can finalize the same order concurrently.
    // The existing UNIQUE constraint on credits.trans_no arbitrates the race.
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(order.order_no),
    );
    const trans_no = `order_pay:${Array.from(
      new Uint8Array(digest),
      (byte) => byte.toString(16).padStart(2, "0"),
    ).join("")}`;
    return await insertCreditOnce({
      trans_no,
      created_at: getIsoTimestr(),
      user_uuid: order.user_uuid,
      trans_type: CreditsTransType.OrderPay,
      credits: order.credits,
      expired_at: order.expired_at,
      order_no: order.order_no,
    });
  } catch (e) {
    console.log("update credit for order failed: ", e);
    throw e;
  }
}
