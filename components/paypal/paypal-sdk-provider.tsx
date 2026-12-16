"use client";

import { getPayPalLocale } from "@/lib/paypal-locale";
import { getPayPalErrorSummary, logPayPal } from "@/lib/payment/paypal-logger";
import { PayPalScriptProvider } from "@paypal/react-paypal-js";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const paypalConfigRequests = new Map<string, Promise<string>>();

function loadPayPalClientId(configEndpoint = "/api/paypal/config") {
  const existing = paypalConfigRequests.get(configEndpoint);
  if (existing) return existing;

  const request = fetch(configEndpoint)
    .then(async (response) => {
      const payload = await response.json();
      if (!response.ok || payload.code !== 0 || !payload.data?.client_id) {
        throw new Error(payload.message || "PayPal is not configured");
      }
      return payload.data.client_id as string;
    })
    .catch((error) => {
      paypalConfigRequests.delete(configEndpoint);
      throw error;
    });

  paypalConfigRequests.set(configEndpoint, request);
  return request;
}

export function preloadPayPalCardFields(configEndpoint = "/api/paypal/config") {
  if (typeof document !== "undefined") {
    for (const href of ["https://www.paypal.com", "https://www.paypalobjects.com"]) {
      if (!document.head.querySelector(`link[rel="preconnect"][href="${href}"]`)) {
        const link = document.createElement("link");
        link.rel = "preconnect";
        link.href = href;
        document.head.appendChild(link);
      }
    }
  }

  return loadPayPalClientId(configEndpoint);
}

export type PayPalCheckoutMode = "order" | "subscription";

interface PayPalSdkState {
  ready: boolean;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

const PayPalSdkContext = createContext<PayPalSdkState>({
  ready: false,
  loading: true,
  error: null,
  retry: () => undefined,
});

export function usePayPalSdkState() {
  return useContext(PayPalSdkContext);
}

export function PayPalSdkProvider({
  children,
  locale,
  mode,
}: {
  children: ReactNode;
  locale: string;
  mode: PayPalCheckoutMode;
}) {
  const [clientId, setClientId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadToken, setReloadToken] = useState(0);

  const retry = useCallback(() => {
    setReloadToken((value) => value + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const startedAt = Date.now();
    setLoading(true);
    setError(null);
    logPayPal("SDK", "config_load_started", { mode, locale });

    preloadPayPalCardFields()
      .then((nextClientId) => {
        if (!cancelled) {
          setClientId(nextClientId);
          logPayPal("SDK", "config_load_succeeded", {
            mode,
            locale,
            durationMs: Date.now() - startedAt,
          });
        }
      })
      .catch((reason) => {
        if (!cancelled) {
          setClientId("");
          setError(reason instanceof Error ? reason.message : "PayPal SDK failed to load");
          logPayPal(
            "SDK",
            "config_load_failed",
            {
              mode,
              locale,
              durationMs: Date.now() - startedAt,
              ...getPayPalErrorSummary(reason),
            },
            "error",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [locale, mode, reloadToken]);

  const contextValue = useMemo(
    () => ({ ready: Boolean(clientId), loading, error, retry }),
    [clientId, error, loading, retry],
  );

  if (!clientId) {
    return (
      <PayPalSdkContext.Provider value={contextValue}>
        {children}
      </PayPalSdkContext.Provider>
    );
  }

  return (
    <PayPalSdkContext.Provider value={contextValue}>
      <PayPalScriptProvider
        key={`${mode}:${clientId}:${locale}`}
        options={{
          clientId,
          components: mode === "order" ? "buttons,card-fields" : "buttons",
          currency: "USD",
          intent: mode === "subscription" ? "subscription" : "capture",
          locale: getPayPalLocale(locale),
          vault: mode === "subscription",
        }}
      >
        {children}
      </PayPalScriptProvider>
    </PayPalSdkContext.Provider>
  );
}
