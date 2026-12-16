import { isIP } from "node:net";

function isPrivateIpv4(hostname: string): boolean {
  const parts = hostname.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return false;
  }
  const [first, second] = parts;
  return first === 10
    || first === 127
    || first === 0
    || (first === 169 && second === 254)
    || (first === 172 && second >= 16 && second <= 31)
    || (first === 192 && second === 168)
    || (first === 100 && second >= 64 && second <= 127);
}

export function assertSafeRemoteMediaUrl(sourceUrl: string): URL {
  const parsed = new URL(sourceUrl);
  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const ipVersion = isIP(hostname);

  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    throw new Error("unsafe_media_url");
  }
  if (
    hostname === "localhost"
    || hostname.endsWith(".localhost")
    || hostname.endsWith(".local")
    || hostname.endsWith(".internal")
    || (ipVersion === 4 && isPrivateIpv4(hostname))
    || (ipVersion === 6 && (
      hostname === "::1"
      || hostname === "::"
      || hostname.startsWith("fc")
      || hostname.startsWith("fd")
      || hostname.startsWith("fe8")
      || hostname.startsWith("fe9")
      || hostname.startsWith("fea")
      || hostname.startsWith("feb")
    ))
  ) {
    throw new Error("unsafe_media_url");
  }
  return parsed;
}
