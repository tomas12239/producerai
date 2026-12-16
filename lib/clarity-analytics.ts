"use client";

import Clarity from "@microsoft/clarity";

declare global {
  interface Window {
    __clarityAnalyticsAllowed?: boolean;
  }
}

export type ClarityEventName =
  | "signup_completed"
  | "generator_viewed"
  | "generation_started"
  | "generation_succeeded"
  | "generation_failed"
  | "insufficient_credits"
  | "AuthErrorViewed"
  | "AuthRetryClicked"
  | "AuthRetryFailed"
  | "AuthRetrySucceeded"
  | "AuthAutoRetryStarted"
  | "AuthAutoRetrySkipped"
  | "AuthAutoRetryFailed"
  | "AuthAutoRetrySucceeded";

type TagValue = string | number | boolean | null | undefined;
type Consent = { analytics: boolean; marketing: boolean };

const MAX_VALUE_LENGTH = 255;
const MAX_PENDING_EVENTS = 50;
let initialized = false;
let scheduled = false;
let consent: Consent = { analytics: false, marketing: false };
let pendingIdentity: (() => void) | null = null;
let pendingEvents: Array<() => void> = [];

function applyConsent() {
  Clarity.consentV2({
    ad_Storage: consent.marketing ? "granted" : "denied",
    analytics_Storage: consent.analytics ? "granted" : "denied",
  });
  if (!consent.analytics) Clarity.consent(false);
}

export function initializeClarity(projectId: string) {
  const noop = () => {};
  if (
    typeof window === "undefined" ||
    process.env.NODE_ENV !== "production" ||
    initialized ||
    scheduled ||
    !projectId
  ) return noop;

  scheduled = true;
  let cancelled = false;
  const init = () => {
    if (cancelled || initialized) return;
    Clarity.init(projectId);
    initialized = true;
    scheduled = false;
    applyConsent();
    if (consent.analytics) {
      pendingIdentity?.();
      for (const event of pendingEvents) event();
    }
    pendingIdentity = null;
    pendingEvents = [];
  };

  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(init, { timeout: 3000 });
    return () => {
      cancelled = true;
      window.cancelIdleCallback(id);
      if (!initialized) scheduled = false;
    };
  }

  const id = setTimeout(init, 2000);
  return () => {
    cancelled = true;
    clearTimeout(id);
    if (!initialized) scheduled = false;
  };
}

export function setClarityConsent(next: Consent) {
  if (typeof window === "undefined") return;
  consent = next;
  window.__clarityAnalyticsAllowed = next.analytics;
  if (!next.analytics) {
    pendingIdentity = null;
    pendingEvents = [];
  }
  if (initialized) applyConsent();
}

export function identifyClarityUser({
  userUuid,
  pageId,
  tags = {},
}: {
  userUuid: string;
  pageId: string;
  tags?: Record<string, TagValue>;
}) {
  if (
    typeof window === "undefined" ||
    process.env.NODE_ENV !== "production" ||
    window.__clarityAnalyticsAllowed !== true
  ) return;

  const uuid = userUuid.trim();
  if (!uuid || uuid.length > 128) return;
  const identify = () => {
    if (window.__clarityAnalyticsAllowed !== true) return;
    Clarity.identify(uuid, undefined, pageId.slice(0, MAX_VALUE_LENGTH));
    setTags(tags);
  };
  if (initialized) identify();
  else pendingIdentity = identify;
}

function setTags(tags: Record<string, TagValue>) {
  for (const [key, rawValue] of Object.entries(tags)) {
    if (rawValue === null || rawValue === undefined) continue;
    Clarity.setTag(
      key.slice(0, MAX_VALUE_LENGTH),
      String(rawValue).slice(0, MAX_VALUE_LENGTH),
    );
  }
}

export function trackClarityEvent(
  eventName: ClarityEventName,
  tags: Record<string, TagValue> = {},
  options: { prioritizeRecording?: boolean } = {},
) {
  if (
    typeof window === "undefined" ||
    process.env.NODE_ENV !== "production" ||
    window.__clarityAnalyticsAllowed !== true
  ) return;

  const track = () => {
    if (window.__clarityAnalyticsAllowed !== true) return;
    setTags(tags);
    if (options.prioritizeRecording) Clarity.upgrade(eventName);
    Clarity.event(eventName);
  };
  if (initialized) track();
  else if (pendingEvents.length < MAX_PENDING_EVENTS) pendingEvents.push(track);
}
