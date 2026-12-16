function encode(bytes: Uint8Array) {
  let value = "";
  for (const byte of bytes) value += String.fromCharCode(byte);
  return btoa(value).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function safeEqual(left: string, right: string) {
  const length = Math.max(left.length, right.length);
  let difference = left.length ^ right.length;
  for (let index = 0; index < length; index += 1) {
    difference |= (left.charCodeAt(index) || 0) ^ (right.charCodeAt(index) || 0);
  }
  return difference === 0;
}

async function sign(generationId: string, taskUUID: string, attempt: number, secret: string) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC", key, new TextEncoder().encode(`runware-music:${generationId}:${taskUUID}:${attempt}`),
  );
  return encode(new Uint8Array(signature));
}

export async function createRunwareCallbackToken(input: {
  generationId: string;
  taskUUID: string;
  attempt: number;
  secret: string;
}) {
  if (!input.generationId || !input.taskUUID || !input.secret) throw new Error("callback signing inputs are required");
  return sign(input.generationId, input.taskUUID, input.attempt, input.secret);
}

export async function verifyRunwareCallbackToken(input: {
  generationId: string | null;
  taskUUID: string | null;
  attempt: number;
  token: string | null;
  secret?: string;
}) {
  if (!input.secret) return { valid: false as const, reason: "missing_secret" };
  if (!input.generationId || !input.taskUUID || !input.token) return { valid: false as const, reason: "missing_token" };
  const expected = await sign(input.generationId, input.taskUUID, input.attempt, input.secret);
  return safeEqual(expected, input.token)
    ? { valid: true as const }
    : { valid: false as const, reason: "invalid_token" };
}
