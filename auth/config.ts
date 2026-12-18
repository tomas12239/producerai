import CredentialsProvider from "next-auth/providers/credentials";
import GitHubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import { NextAuthConfig } from "next-auth";
import { Provider } from "next-auth/providers/index";
import { User } from "@/types/user";
import { createHash } from "crypto";
import { getClientIp } from "@/lib/ip";
import { getIsoTimestr } from "@/lib/time";
import { getUuid } from "@/lib/hash";
import { saveUser } from "@/services/user";
import { canonicalizeEmailForUniqueness } from "@/lib/utils";
import { getCountryFromCloudflare } from "@/lib/cloudflare-country";
import { headers } from "next/headers";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import {
  normalizeAuthError,
  recordAuthDiagnostic,
} from "@/models/auth-diagnostic";

function recordAuthDiagnosticInBackground(
  payload: Parameters<typeof recordAuthDiagnostic>[0],
) {
  const task = recordAuthDiagnostic(payload).catch(() => {});
  void getCloudflareContext({ async: true })
    .then(({ ctx }) => {
      if (typeof ctx?.waitUntil === "function") {
        ctx.waitUntil(task);
      }
    })
    .catch(() => {});
}

let providers: Provider[] = [];

// Google One Tap Auth
if (
  process.env.NEXT_PUBLIC_AUTH_GOOGLE_ONE_TAP_ENABLED === "true" &&
  process.env.NEXT_PUBLIC_AUTH_GOOGLE_ID
) {
  providers.push(
    CredentialsProvider({
      id: "google-one-tap",
      name: "google-one-tap",

      credentials: {
        credential: { type: "text" },
      },

      async authorize(credentials, req) {
        const googleClientId = process.env.NEXT_PUBLIC_AUTH_GOOGLE_ID;
        if (!googleClientId) {
          console.log("invalid google auth config");
          return null;
        }

        const token = credentials!.credential;

        const response = await fetch(
          "https://oauth2.googleapis.com/tokeninfo?id_token=" + token
        );
        if (!response.ok) {
          console.log("Failed to verify token");
          return null;
        }

        const payload = await response.json();
        if (!payload) {
          console.log("invalid payload from token");
          return null;
        }

        const {
          email,
          sub,
          given_name,
          family_name,
          email_verified,
          picture: image,
        } = payload;
        if (!email) {
          console.log("invalid email in payload");
          return null;
        }

        const user = {
          id: sub,
          name: [given_name, family_name].join(" "),
          email,
          image,
          emailVerified: email_verified ? new Date() : null,
        };

        return user;
      },
    })
  );
}

// Google Auth
if (
  process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === "true" &&
  process.env.AUTH_GOOGLE_ID &&
  process.env.AUTH_GOOGLE_SECRET
) {
  providers.push(
    GoogleProvider({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    })
  );
}

// Github Auth
if (
  process.env.NEXT_PUBLIC_AUTH_GITHUB_ENABLED === "true" &&
  process.env.AUTH_GITHUB_ID &&
  process.env.AUTH_GITHUB_SECRET
) {
  providers.push(
    GitHubProvider({
      clientId: process.env.AUTH_GITHUB_ID,
      clientSecret: process.env.AUTH_GITHUB_SECRET,
    })
  );
}

export const providerMap = providers
  .map((provider) => {
    if (typeof provider === "function") {
      const providerData = provider();
      return { id: providerData.id, name: providerData.name };
    } else {
      return { id: provider.id, name: provider.name };
    }
  })
  .filter((provider) => provider.id !== "google-one-tap");

function hashEmail(email?: string | null) {
  if (!email) {
    return undefined;
  }

  return createHash("sha256").update(email.toLowerCase()).digest("hex");
}

async function getRequestContext() {
  try {
    const requestHeaders = await headers();
    return {
      headers: requestHeaders,
      referer: requestHeaders.get("referer") || undefined,
      user_agent: requestHeaders.get("user-agent") || undefined,
      country: requestHeaders.get("cf-ipcountry") || undefined,
      request_path: requestHeaders.get("x-invoke-path") || undefined,
    };
  } catch {
    return {};
  }
}

async function getOptionalSigninMetadata() {
  const requestContext = await getRequestContext();

  let countryInfo: Awaited<ReturnType<typeof getCountryFromCloudflare>> | undefined;
  try {
    countryInfo = await getCountryFromCloudflare();
  } catch (error) {
    await recordAuthDiagnostic({
      event_type: "metadata_failed",
      error_message: (error as any)?.message,
      ...requestContext,
      metadata: { step: "country_lookup" },
    });
  }

  let signinIp = "";
  try {
    signinIp = await getClientIp();
  } catch (error) {
    await recordAuthDiagnostic({
      event_type: "metadata_failed",
      error_message: (error as any)?.message,
      ...requestContext,
      metadata: { step: "client_ip" },
    });
  }

  return {
    countryInfo,
    signinIp,
    requestContext,
  };
}

const isProducerAiProdCookie =
  process.env.NODE_ENV === "production" &&
  /^https:\/\/([^/]+\.)?producerai\.art/i.test(
    process.env.AUTH_URL || process.env.NEXT_PUBLIC_BASE_URL || ""
  );

const sharedOAuthCookieOptions = isProducerAiProdCookie
  ? {
      httpOnly: true,
      sameSite: "lax" as const,
      path: "/",
      secure: true,
      domain: ".producerai.art",
    }
  : undefined;

export const authOptions: NextAuthConfig = {
  providers,
  pages: {
    signIn: "/auth/signin",
    error: "/auth/error",
  },
  ...(sharedOAuthCookieOptions
    ? {
        cookies: {
          pkceCodeVerifier: {
            name: "__Secure-authjs.pkce.code_verifier",
            options: { ...sharedOAuthCookieOptions, maxAge: 60 * 15 },
          },
          state: {
            name: "__Secure-authjs.state",
            options: { ...sharedOAuthCookieOptions, maxAge: 60 * 15 },
          },
          nonce: {
            name: "__Secure-authjs.nonce",
            options: sharedOAuthCookieOptions,
          },
          callbackUrl: {
            name: "__Secure-authjs.callback-url",
            options: { ...sharedOAuthCookieOptions, httpOnly: false },
          },
        },
      }
    : {}),
  logger: {
    error(error) {
      const normalized = normalizeAuthError(error);
      console.error("[AUTH_DIAG]", {
        event_type: "auth_logger_error",
        ...normalized,
      });
      recordAuthDiagnosticInBackground({
        event_type: "auth_logger_error",
        ...normalized,
      });
    },
  },
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  callbacks: {
    async signIn({ user, account, profile, email, credentials }) {
      const isAllowedToSignIn = true;
      if (isAllowedToSignIn) {
        return true;
      } else {
        // Return false to display a default error message
        return false;
        // Or you can return a URL to redirect to:
        // return '/unauthorized'
      }
    },
    async redirect({ url, baseUrl }) {
      // Allows relative callback URLs
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      // Allows callback URLs on the same origin
      else if (new URL(url).origin === baseUrl) return url;
      return baseUrl;
    },
    async session({ session, token, user }) {
      if (token && token.user && token.user) {
        session.user = token.user;
      }
      if ((token as any)?.email && !(token as any)?.user?.uuid) {
        recordAuthDiagnosticInBackground({
          event_type: "session_missing_uuid",
          email_hash: hashEmail((token as any).email),
          metadata: {
            has_token_user: Boolean((token as any)?.user),
            token_provider: (token as any)?.provider,
          },
        });
      }
      // 传递 isNewUser 标识到前端
      (session as any).isNewUser = token.isNewUser || false;
      return session;
    },
    async jwt({ token, user, account }) {
      // Persist the OAuth access_token and or the user id to the token right after signin
      if (user && user.email) {
        try {
          const providerId = account?.provider ?? "credentials";
          const providerType = account?.type ?? "credentials";
          // 规范化邮箱地址（用于存储和显示）
          const canonicalEmail = canonicalizeEmailForUniqueness(user.email);

          // 确定OpenID：优先使用providerAccountId，One Tap时用user.id兜底
          let signinOpenid =
            account?.providerAccountId ||
            user.id ||
            canonicalEmail;

          const { countryInfo, signinIp, requestContext } =
            await getOptionalSigninMetadata();

          const dbUser: User = {
            uuid: getUuid(),
            email: canonicalEmail, // 存储规范化后的邮箱
            nickname: user.name || "",
            avatar_url: user.image || "",
            signin_type: providerType,
            signin_provider: providerId,
            signin_openid: signinOpenid, // Google的唯一ID
            created_at: getIsoTimestr(),
            signin_ip: signinIp,
            // 保存国家信息：确保是 undefined 而不是 null
            country_code: countryInfo?.country_code,
            country_name: countryInfo?.country_name,
          };

          try {
            const { user: savedUser, isNewUser } = await saveUser(dbUser);

            token.user = {
              uuid: savedUser.uuid,
              email: savedUser.email, // 返回规范化后的邮箱
              nickname: savedUser.nickname,
              avatar_url: savedUser.avatar_url,
              created_at: savedUser.created_at,
            };

            // 传递 isNewUser 标识到 token
            token.isNewUser = isNewUser;

            // 记录原始邮箱和规范化邮箱的映射（用于调试）
            if (user.email !== canonicalEmail) {
              console.log("Gmail别名处理", {
                emailHash: hashEmail(user.email),
                canonicalEmailHash: hashEmail(canonicalEmail),
              });
            }
          } catch (e) {
            const normalized = normalizeAuthError(e);
            await recordAuthDiagnostic({
              event_type: "save_user_failed",
              provider: providerId,
              email_hash: hashEmail(canonicalEmail),
              ...normalized,
              ...requestContext,
              metadata: {
                account_type: providerType,
                has_openid: Boolean(signinOpenid),
              },
            });
            console.error("[AUTH_DIAG]", {
              event_type: "save_user_failed",
              provider: providerId,
              ...normalized,
            });
            throw e;
          }
        } catch (e) {
          const providerId = account?.provider ?? "credentials";
          const providerType = account?.type ?? "credentials";
          const normalized = normalizeAuthError(e);
          await recordAuthDiagnostic({
            event_type: "auth_callback_error",
            provider: providerId,
            email_hash: hashEmail(user.email),
            ...normalized,
            metadata: {
              account_type: providerType,
              has_provider_account_id: Boolean(account?.providerAccountId),
            },
          });
          console.error("[AUTH_DIAG]", {
            event_type: "auth_callback_error",
            provider: providerId,
            ...normalized,
          });
          throw e;
        }
      }
      return token;
    },
  },
};
