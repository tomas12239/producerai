import {
  findUserByEmail,
  findUserByUuid,
  insertUser,
  findUserBySigninProviderOpenid,
  updateUserCountry,
} from "@/models/user";

import { User } from "@/types/user";
import { auth } from "@/auth";
import { getUserUuidByApiKey } from "@/models/apikey";
import { headers } from "next/headers";
import { canonicalizeEmailForUniqueness } from "@/lib/utils";
import { getTableName } from "@/models/db";
import { recordAuthDiagnostic } from "@/models/auth-diagnostic";
import { getFreeCreditsByCountry } from "@/lib/country-strategy";
import { normalizeTrialCreditIp, isTrialCreditBlockedIp } from "@/lib/trial-credit-blocklist";
import { claimDirectGoogleTrialCredits } from "@/lib/trial-credit-policy";
import {
  getActiveGuestSession,
  hasDeviceClaimedGuestTrial,
  mergeActiveGuestIntoFormalUser,
} from "@/lib/guest-session";

function isDuplicateError(error: any) {
  return (
    error?.code === "23505" ||
    (typeof error?.message === "string" &&
      error.message.toLowerCase().includes("duplicate"))
  );
}

async function findExistingSigninUser(user: User, canonicalEmail: string) {
  if (user.signin_provider && user.signin_openid) {
    const existUserByOpenid = await findUserBySigninProviderOpenid(
      user.signin_provider,
      user.signin_openid
    );

    if (existUserByOpenid) {
      return existUserByOpenid;
    }
  }

  return findUserByEmail(canonicalEmail);
}

export async function saveUser(user: User): Promise<{ user: User; isNewUser: boolean }> {
  try {
    // 步骤1: 优先用OpenID认人（同一个Google账户唯一）
    if (user.signin_provider && user.signin_openid) {
      const existUserByOpenid = await findUserBySigninProviderOpenid(
        user.signin_provider,
        user.signin_openid
      );
      
      if (existUserByOpenid) {
        // 找到相同OpenID的用户，直接复用
        console.log(`Gmail防薅羊毛: 通过OpenID找到已存在用户 ${existUserByOpenid.email} -> ${user.email}`);
        user.id = existUserByOpenid.id;
        user.uuid = existUserByOpenid.uuid;
        user.created_at = existUserByOpenid.created_at;
        
        // 如果已存在用户没有国家信息，且新用户有国家信息，则更新
        if ((!existUserByOpenid.country_code || !existUserByOpenid.country_name) && 
            user.country_code && user.country_name) {
          try {
            await updateUserCountry(user.uuid!, user.country_code, user.country_name);
            console.log(`更新用户国家信息: ${user.email} -> ${user.country_code} (${user.country_name})`);
          } catch (e) {
            console.error("更新用户国家信息失败:", e);
          }
        }
        
        if (user.uuid && user.signin_type !== "guest") {
          const activeGuest = await getActiveGuestSession();
          if (activeGuest && activeGuest.userUuid !== user.uuid) {
            await mergeActiveGuestIntoFormalUser(user.uuid);
          }
        }

        return { user, isNewUser: false }; // 老用户
      }
    }

    // 步骤2: 用规范化邮箱合并Gmail别名
    const canonicalEmail = canonicalizeEmailForUniqueness(user.email);
    const existUserByEmail = await findUserByEmail(canonicalEmail);
    
    if (existUserByEmail) {
      // 找到规范化邮箱对应的用户，合并登录
      if (canonicalEmail !== user.email) {
        console.log(`Gmail防薅羊毛: 检测到Gmail别名 ${user.email} -> ${canonicalEmail}，已合并登录`);
      }
      user.id = existUserByEmail.id;
      user.uuid = existUserByEmail.uuid;
      user.created_at = existUserByEmail.created_at;
      
      // 如果已存在用户没有国家信息，且新用户有国家信息，则更新
      if ((!existUserByEmail.country_code || !existUserByEmail.country_name) && 
          user.country_code && user.country_name) {
        try {
          await updateUserCountry(user.uuid!, user.country_code, user.country_name);
          console.log(`更新用户国家信息: ${user.email} -> ${user.country_code} (${user.country_name})`);
        } catch (e) {
          console.error("更新用户国家信息失败:", e);
        }
      }
      
      if (user.uuid && user.signin_type !== "guest") {
        const activeGuest = await getActiveGuestSession();
        if (activeGuest && activeGuest.userUuid !== user.uuid) {
          await mergeActiveGuestIntoFormalUser(user.uuid);
        }
      }

      return { user, isNewUser: false }; // 老用户
    }

    // 步骤3: 都没有命中，新建用户
    // 将邮箱规范化后存储（防止后续重复）
    const userToInsert = { ...user };
    userToInsert.email = canonicalEmail;
    
    const tableName = getTableName("users");
    console.log("[saveUser] inserting into", tableName, "email:", canonicalEmail);

    try {
      await insertUser(userToInsert);

      try {
        const normalizedIp = normalizeTrialCreditIp(user.signin_ip);
        const isBlockedIp = isTrialCreditBlockedIp(normalizedIp);
        const eligibleCredits = isBlockedIp ? 0 : getFreeCreditsByCountry(user.country_code);
        const deviceAlreadyClaimed = eligibleCredits > 0 ? await hasDeviceClaimedGuestTrial() : false;

        if (deviceAlreadyClaimed || eligibleCredits <= 0) {
          console.log(`用户 ${user.email} 来自 ${user.country_code || '未知'}，分配 0 个免费积分`);
        } else {
          const decision = await claimDirectGoogleTrialCredits({
            userUuid: user.uuid || "",
            signinIp: user.signin_ip,
            credits: eligibleCredits,
          });
          console.log(`用户 ${user.email} 来自 ${user.country_code || '未知'}，分配 ${decision.credits} 个免费积分 (${decision.reason})`);
        }
      } catch (creditError) {
        await recordAuthDiagnostic({
          event_type: "metadata_failed",
          provider: user.signin_provider,
          user_uuid: user.uuid,
          error_code: (creditError as any)?.code,
          error_message: (creditError as any)?.message,
          metadata: { step: "increase_new_user_credits" },
        });
        console.error("increase new user credits failed:", creditError);
      }
    } catch (insertError) {
      const existingUser = await findExistingSigninUser(user, canonicalEmail);

      if (existingUser && isDuplicateError(insertError)) {
        await recordAuthDiagnostic({
          event_type: "duplicate_recovered",
          provider: user.signin_provider,
          user_uuid: existingUser.uuid,
          error_code: (insertError as any)?.code,
          error_message: (insertError as any)?.message,
          metadata: {
            signin_provider: user.signin_provider,
            has_openid: Boolean(user.signin_openid),
          },
        });

        user.id = existingUser.id;
        user.uuid = existingUser.uuid;
        user.created_at = existingUser.created_at;
        user.email = existingUser.email;
        if (user.uuid && user.signin_type !== "guest") {
          const activeGuest = await getActiveGuestSession();
          if (activeGuest && activeGuest.userUuid !== user.uuid) {
            await mergeActiveGuestIntoFormalUser(user.uuid);
          }
        }
        return { user, isNewUser: false };
      }

      throw insertError;
    }

    console.log(`新用户注册: ${user.email} (规范化为: ${canonicalEmail})`);
    
    // 返回规范化后的用户信息
    user.email = canonicalEmail;
    if (user.uuid && user.signin_type !== "guest") {
      await mergeActiveGuestIntoFormalUser(user.uuid);
    }
    return { user, isNewUser: true }; // 新用户
  } catch (e) {
    console.error("[saveUser] failed", e);
    throw e;
  }
}

export async function getUserUuid() {
  let user_uuid = "";

  const token = await getBearerToken();

  if (token) {
    // api key
    if (token.startsWith("sk-")) {
      const user_uuid = await getUserUuidByApiKey(token);

      return user_uuid || "";
    }
  }

  const session = await auth();
  if (session && session.user && session.user.uuid) {
    user_uuid = session.user.uuid;
    return user_uuid;
  }

  const guest = await getActiveGuestSession();
  if (guest?.userUuid) {
    return guest.userUuid;
  }

  return user_uuid;
}

export async function getBearerToken() {
  const h = await headers();
  const auth = h.get("Authorization");
  if (!auth) {
    return "";
  }

  return auth.replace("Bearer ", "");
}

export async function getUserEmail() {
  let user_email = "";

  const session = await auth();
  if (session && session.user && session.user.email) {
    user_email = session.user.email;
    return user_email;
  }

  const guest = await getActiveGuestSession();
  if (guest?.email) {
    return guest.email;
  }

  return user_email;
}

export async function getUserInfo() {
  let user_uuid = await getUserUuid();

  if (!user_uuid) {
    return;
  }

  const user = await findUserByUuid(user_uuid);

  return user;
}
