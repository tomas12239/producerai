function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function constantTimeEqual(left: string, right: string): boolean {
  const maxLength = Math.max(left.length, right.length);
  let difference = left.length ^ right.length;
  for (let index = 0; index < maxLength; index += 1) {
    difference |= (left.charCodeAt(index) || 0) ^ (right.charCodeAt(index) || 0);
  }
  return difference === 0;
}

async function signGenerationId(generationId: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`kie-callback:${generationId}`),
  );
  return bytesToBase64Url(new Uint8Array(signature));
}

export async function createKieCallbackToken(input: {
  generationId: string;
  secret: string;
}): Promise<string> {
  if (!input.generationId || !input.secret) {
    throw new Error("callback signing inputs are required");
  }
  return signGenerationId(input.generationId, input.secret);
}

export async function verifyKieCallbackToken(input: {
  generationId: string | null;
  token: string | null;
  secret: string | undefined;
}): Promise<
  | { valid: true }
  | { valid: false; reason: "missing_secret" | "missing_token" | "invalid_token" }
> {
  if (!input.secret) return { valid: false, reason: "missing_secret" };
  if (!input.generationId || !input.token) {
    return { valid: false, reason: "missing_token" };
  }
  const expected = await signGenerationId(input.generationId, input.secret);
  return constantTimeEqual(expected, input.token)
    ? { valid: true }
    : { valid: false, reason: "invalid_token" };
}
