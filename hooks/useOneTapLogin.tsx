"use client";

import googleOneTap from "google-one-tap";
import { signIn, useSession } from "next-auth/react";
import { useEffect, useRef } from "react";

const SUPPRESSED_PREFIXES = ["/pricing", "/my-orders", "/pay-success", "/checkout"];

function isSuppressedPath() {
  if (typeof window === "undefined") return false;
  const p = window.location.pathname || "";
  return SUPPRESSED_PREFIXES.some((seg) => p.includes(seg));
}

export default function () {
  const { status } = useSession();
  const triggeredRef = useRef(false);

  const setDismissCookie = () => {
    const expires = new Date(Date.now() + 24 * 3600 * 1000).toUTCString();
    document.cookie = `onetap_dismissed=1; Path=/; SameSite=Lax; Expires=${expires}`;
  };
  const isDismissed = () =>
    typeof document !== "undefined" && document.cookie.includes("onetap_dismissed=1");

  useEffect(() => {
    if (status === "authenticated" || isSuppressedPath()) {
      try {
        (globalThis as any).google?.accounts?.id?.cancel?.();
      } catch {}
      if (status === "authenticated") {
        setDismissCookie();
      }
      return;
    }

    if (triggeredRef.current || status !== "unauthenticated" || isDismissed()) {
      return;
    }

    const clientId = process.env.NEXT_PUBLIC_AUTH_GOOGLE_ID;
    if (!clientId) return;

    triggeredRef.current = true;
    try {
      googleOneTap(
        {
          client_id: clientId,
          auto_select: false,
          cancel_on_tap_outside: true,
          context: "signin",
        },
        (response: any) => {
          if (!response?.credential) return;
          void signIn("google-one-tap", {
            credential: response.credential,
            redirect: false,
          }).then(() => {
            try {
              (globalThis as any).google?.accounts?.id?.cancel?.();
              (globalThis as any).google?.accounts?.id?.disableAutoSelect?.();
            } catch {}
            setDismissCookie();
          });
        }
      );
    } catch (error) {
      console.warn("[OneTap] prompt initialization skipped:", error);
    }
  }, [status]);

  return <></>;
}
