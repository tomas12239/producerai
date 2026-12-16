"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SiGithub, SiGoogle } from "react-icons/si";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { signIn } from "next-auth/react";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { startGoogleOAuthSignIn } from "@/lib/google-oauth-signin";

export default function SignForm({
  className,
  callbackUrl,
  ...props
}: React.ComponentPropsWithoutRef<"div"> & { callbackUrl?: string }) {
  const t = useTranslations();
  const [signingProvider, setSigningProvider] = useState<string | null>(null);

  useEffect(() => {
    const reset = () => setSigningProvider(null);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  useEffect(() => {
    if (!signingProvider) return;
    const timer = window.setTimeout(() => setSigningProvider(null), 15_000);
    return () => window.clearTimeout(timer);
  }, [signingProvider]);

  const handleSignIn = (provider: string) => {
    if (signingProvider) {
      return;
    }

    const signInAttempt =
      provider === "google"
        ? startGoogleOAuthSignIn(callbackUrl)
        : signIn(provider, callbackUrl ? { callbackUrl } : undefined);
    if (!signInAttempt) return;

    setSigningProvider(provider);
    void signInAttempt.catch(() => {
      setSigningProvider(null);
    });
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">
            {t("sign_modal.sign_in_title")}
          </CardTitle>
          <CardDescription>
            {t("sign_modal.sign_in_description")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6">
            <div className="flex flex-col gap-4">
              {process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === "true" && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => handleSignIn("google")}
                  disabled={Boolean(signingProvider)}
                >
                  <SiGoogle className="w-4 h-4" />
                  <span>
                    {signingProvider === "google"
                      ? t("sign_modal.signing_in")
                      : t("sign_modal.google_sign_in")}
                  </span>
                </Button>
              )}
              {process.env.NEXT_PUBLIC_AUTH_GITHUB_ENABLED === "true" && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => handleSignIn("github")}
                  disabled={Boolean(signingProvider)}
                >
                  <SiGithub className="w-4 h-4" />
                  <span>
                    {signingProvider === "github"
                      ? t("sign_modal.signing_in")
                      : t("sign_modal.github_sign_in")}
                  </span>
                </Button>
              )}
            </div>

          </div>
        </CardContent>
      </Card>
      <div className="text-balance text-center text-xs text-muted-foreground [&_a]:underline [&_a]:underline-offset-4 [&_a]:hover:text-primary  ">
        {t("sign_modal.terms_prefix")}{" "}
        <a href="/terms-of-service" target="_blank">
          {t("footer.terms_of_service")}
        </a>{" "}
        {t("sign_modal.terms_and")}{" "}
        <a href="/privacy-policy" target="_blank">
          {t("footer.privacy_policy")}
        </a>
        .
      </div>
    </div>
  );
}
