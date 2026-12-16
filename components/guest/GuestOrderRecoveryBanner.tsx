"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

export function GuestRecoveryHandoff({
  recoveryToken,
  orderNo,
}: {
  recoveryToken: string;
  orderNo?: string;
}) {
  const [status, setStatus] = useState<"loading" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/guest/recover", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: recoveryToken }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          code?: number;
          message?: string;
        };
        if (!active) return;
        if (res.ok && json.code === 0) {
          const cleanUrl = new URL(window.location.href);
          cleanUrl.searchParams.delete("rt");
          window.location.replace(cleanUrl.toString());
          return;
        }
        setErrorMsg(json.message || "Unable to restore guest order session.");
        setStatus("error");
      } catch {
        if (!active) return;
        setErrorMsg("Network error while restoring your guest session.");
        setStatus("error");
      }
    })();
    return () => {
      active = false;
    };
  }, [recoveryToken]);

  if (status === "loading") {
    return (
      <div className="mx-auto my-12 max-w-lg rounded-2xl border border-amber-300/60 bg-card p-6 text-center shadow-sm">
        <Loader2 className="mx-auto mb-3 h-8 w-8 animate-spin text-amber-500" />
        <h2 className="text-lg font-bold text-foreground">Restoring your purchase &amp; credits...</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {orderNo ? `Order #${orderNo}` : "Securing your guest access on this device."}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto my-12 max-w-lg rounded-2xl border border-amber-300 bg-card p-6 text-center shadow-sm">
      <h2 className="text-lg font-bold text-foreground">Could not auto-restore guest session</h2>
      <p className="mt-2 text-sm text-muted-foreground">{errorMsg}</p>
      <p className="mt-2 text-xs text-muted-foreground">
        Please open this page from the browser you paid with or contact support{orderNo ? ` with Order #${orderNo}` : ""}.
      </p>
    </div>
  );
}
