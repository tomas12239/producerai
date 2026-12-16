const INSUFFICIENT_CREDITS_FAKE_LOADING_MS = 0;

const FAKE_LOADING_MESSAGES = [
  "Preparing your request...",
  "Initializing generation...",
  "Checking generation capacity...",
  "Preparing checkout options...",
];

type FakeLoadingOptions = {
  setProgressPercent?: (value: number) => void;
  setGenerationProgress?: (value: string) => void;
  messages?: string[];
  onComplete: () => void;
  durationMs?: number;
};

export function hasInsufficientCredits(user: any, requiredCredits: number): boolean {
  const credits = user?.credits?.left_credits;
  return typeof credits === "number" && credits < requiredCredits;
}

export function getInsufficientCreditsDelayMsForUser(user: any): number | undefined {
  const countryCode = user?.country_code?.toUpperCase?.();
  return ["BD", "ID", "IN", "KE", "KH", "MM", "PH", "PK", "SO", "VN"].includes(countryCode)
    ? 0
    : undefined;
}

export function runInsufficientCreditsFakeLoading({
  setProgressPercent,
  setGenerationProgress,
  messages,
  onComplete,
  durationMs = INSUFFICIENT_CREDITS_FAKE_LOADING_MS,
}: FakeLoadingOptions) {
  if (durationMs <= 0) {
    setProgressPercent?.(0);
    setGenerationProgress?.("");
    onComplete();
    return () => {};
  }

  const startedAt = Date.now();
  let messageIndex = 0;
  const loadingMessages = messages?.length ? messages : FAKE_LOADING_MESSAGES;

  setProgressPercent?.(5);
  setGenerationProgress?.(loadingMessages[0]);

  const timer = window.setInterval(() => {
    const elapsed = Date.now() - startedAt;
    const ratio = Math.min(elapsed / durationMs, 1);
    const progress = Math.min(95, 5 + Math.round(ratio * 90));

    setProgressPercent?.(progress);

    const nextMessageIndex = Math.min(
      loadingMessages.length - 1,
      Math.floor(ratio * loadingMessages.length)
    );
    if (nextMessageIndex !== messageIndex) {
      messageIndex = nextMessageIndex;
      setGenerationProgress?.(loadingMessages[messageIndex]);
    }

    if (elapsed >= durationMs) {
      window.clearInterval(timer);
      setProgressPercent?.(0);
      setGenerationProgress?.("");
      onComplete();
    }
  }, 1000);

  return () => window.clearInterval(timer);
}
