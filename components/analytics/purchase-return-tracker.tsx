"use client";

import { useEffect } from "react";
import { trackPendingPurchaseFromReturn } from "@/lib/analytics";

export default function PurchaseReturnTracker() {
  useEffect(() => {
    trackPendingPurchaseFromReturn();
  }, []);

  return null;
}
