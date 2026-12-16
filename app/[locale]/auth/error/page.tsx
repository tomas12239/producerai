import Image from "next/image";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";

import AuthErrorActions from "@/components/sign/auth-error-actions";
import { recordAuthDiagnostic } from "@/models/auth-diagnostic";

export const runtime = "nodejs";

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ error }, t] = await Promise.all([
    searchParams,
    getTranslations("auth_error"),
  ]);
  const requestHeaders = await headers();
  const userAgent = requestHeaders.get("user-agent") || undefined;
  const referer = requestHeaders.get("referer") || undefined;
  const country = requestHeaders.get("cf-ipcountry") || undefined;

  await recordAuthDiagnostic({
    event_type: "auth_error_page_view",
    provider: "google",
    error_code: error,
    error_message: error ? `Auth error page viewed: ${error}` : "Auth error page viewed",
    referer,
    user_agent: userAgent,
    country,
    metadata: {
      source: "auth_error_page",
    },
  });

  return (
    <main className="flex min-h-svh items-center justify-center bg-slate-950 px-4 py-8 sm:px-6">
      <section className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl sm:p-8">
        <div className="mb-6 flex items-center justify-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-md border border-slate-700">
            <Image
              src="/logo.svg"
              alt="Producer AI logo"
              width={20}
              height={20}
              loading="lazy"
            />
          </span>
          <span className="text-sm font-medium text-slate-300">
            {process.env.NEXT_PUBLIC_PROJECT_NAME || "Producer AI"}
          </span>
        </div>

        <div className="space-y-3 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            {t("title")}
          </h1>
          <p className="text-sm leading-6 text-slate-300">
            {t("description")}
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-center text-xs text-slate-300">
            {t("error_code", { code: error })}
          </div>
        )}

        <div className="mt-6">
          <AuthErrorActions errorCode={error} />
        </div>

        <p className="mt-5 text-center text-xs leading-5 text-slate-400">
          {t("hint")}
        </p>
      </section>
    </main>
  );
}
