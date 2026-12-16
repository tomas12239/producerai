import { ReactNode } from "react";
import { User } from "./user";
import type { CheckoutAnalyticsContext } from "@/lib/analytics";

export interface ContextValue {
  theme: string;
  setTheme: (theme: string) => void;
  showSignModal: boolean;
  setShowSignModal: (show: boolean) => void;
  signModalSource: string;
  setSignModalSource: (source: string) => void;
  openSignModal: (source: string) => void;
  showPricingModal: boolean;
  setShowPricingModal: (show: boolean) => void;
  openPricingModal: (
    source: string,
    context?: Omit<CheckoutAnalyticsContext, "source" | "pricing_surface">,
  ) => void;
  pricingModalReason: string | null;
  setPricingModalReason: (reason: string | null) => void;
  pricingModalContext: CheckoutAnalyticsContext | null;
  setPricingModalContext: (
    context: CheckoutAnalyticsContext | null,
  ) => void;
  showLyricsFallbackModal: boolean;
  setShowLyricsFallbackModal: (show: boolean) => void;
  user: User | null;
  setUser: (user: User | null) => void;
  isUserLoading: boolean;
  showFeedback: boolean;
  setShowFeedback: (show: boolean) => void;
  [propName: string]: any;
}
