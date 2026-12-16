import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextRequest, NextResponse } from "next/server";

type R2ObjectBodyLike = {
  body: ReadableStream;
  size?: number;
  httpMetadata?: {
    contentType?: string;
  };
  writeHttpMetadata?: (headers: Headers) => void;
};

type R2GetRange = {
  offset?: number;
  length?: number;
  suffix?: number;
};

type R2HeadLike = {
  size?: number;
};

type R2BucketLike = {
  head?(key: string): Promise<R2HeadLike | null>;
  get(key: string, options?: { range?: R2GetRange }): Promise<R2ObjectBodyLike | null>;
};

const R2_LOOKUP_TIMEOUT_MS = 5_000;

async function withR2Timeout<T>(promise: Promise<T>): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error("r2_lookup_timeout")),
          R2_LOOKUP_TIMEOUT_MS
        );
      }),
    ]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

async function headR2Object(bucket: R2BucketLike, key: string) {
  if (typeof bucket.head !== "function") return null;
  return withR2Timeout(bucket.head(key));
}

async function getR2Object(
  bucket: R2BucketLike,
  key: string,
  options?: { range?: R2GetRange },
) {
  return withR2Timeout(options?.range ? bucket.get(key, options) : bucket.get(key));
}

function parseSingleByteRange(
  rangeHeader: string | null,
): { start: number; end?: number } | null {
  if (!rangeHeader) return null;
  const match = /^bytes=(\d+)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match) return null;
  const start = Number(match[1]);
  const end = match[2] ? Number(match[2]) : undefined;
  if (!Number.isSafeInteger(start) || start < 0) return null;
  if (end !== undefined && (!Number.isSafeInteger(end) || end < start)) return null;
  return { start, end };
}

function cancellableBody(body: ReadableStream, signal: AbortSignal) {
  const reader = body.getReader();
  return new ReadableStream({
    async pull(controller) {
      if (signal.aborted) {
        await reader.cancel("client_disconnected");
        controller.close();
        return;
      }

      const { done, value } = await reader.read();
      if (done) {
        controller.close();
      } else {
        controller.enqueue(value);
      }
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });
}

function sanitizeFilename(value?: string | null) {
  const fallback = "generated-music.mp3";
  if (!value) {
    return fallback;
  }

  return (
    value
      .replace(/[\\/:*?"<>|]+/g, "-")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 120) || fallback
  );
}

function normalizeR2Key(key?: string | null) {
  if (!key) {
    return "";
  }

  const normalized = key.replace(/^\/+/, "");
  if (
    !normalized.startsWith("generated-music/") ||
    normalized.includes("..") ||
    normalized.includes("\\")
  ) {
    return "";
  }

  return normalized;
}

function keyFromStorageUrl(url?: string | null, storageDomain?: string) {
  if (!url || !storageDomain) {
    return "";
  }

  try {
    const parsedUrl = new URL(url);
    const parsedDomain = new URL(storageDomain);
    if (parsedUrl.origin !== parsedDomain.origin) {
      return "";
    }

    return normalizeR2Key(decodeURIComponent(parsedUrl.pathname));
  } catch {
    return "";
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const filename = sanitizeFilename(searchParams.get("filename"));
  const inlineParam = (searchParams.get("inline") || "").trim().toLowerCase();
  const isInline = inlineParam === "1" || inlineParam === "true";

  try {
    const { env } = await getCloudflareContext({ async: true });
    const bucket = (env as any).MEDIA_R2_BUCKET as R2BucketLike | undefined;

    if (!bucket) {
      return NextResponse.json(
        { error: "media_bucket_not_configured" },
        { status: 503 }
      );
    }

    const storageDomain = (env as any).STORAGE_DOMAIN || process.env.STORAGE_DOMAIN;
    const key =
      normalizeR2Key(searchParams.get("key")) ||
      keyFromStorageUrl(searchParams.get("url"), storageDomain);

    if (!key) {
      return NextResponse.json({ error: "invalid_media_key" }, { status: 400 });
    }

    const parsedRange = isInline ? parseSingleByteRange(req.headers.get("range")) : null;
    let rangeOption: R2GetRange | undefined;
    let resolvedRangeBounds: { start: number; end: number; totalSize: number } | null = null;

    if (parsedRange) {
      const headObj = await headR2Object(bucket, key);
      if (headObj === null && typeof bucket.head === "function") {
        return NextResponse.json({ error: "media_not_found" }, { status: 404 });
      }
      if (headObj && typeof headObj.size === "number" && headObj.size >= 0) {
        const totalSize = headObj.size;
        if (totalSize === 0 || parsedRange.start >= totalSize) {
          return new Response(null, {
            status: 416,
            headers: { "Content-Range": `bytes */${totalSize}` },
          });
        }
        const clampedEnd = Math.min(
          parsedRange.end !== undefined ? parsedRange.end : totalSize - 1,
          totalSize - 1,
        );
        const chunkLength = clampedEnd - parsedRange.start + 1;
        rangeOption = { offset: parsedRange.start, length: chunkLength };
        resolvedRangeBounds = { start: parsedRange.start, end: clampedEnd, totalSize };
      }
    }

    const object = await getR2Object(
      bucket,
      key,
      rangeOption ? { range: rangeOption } : undefined,
    );
    if (!object?.body) {
      return NextResponse.json({ error: "media_not_found" }, { status: 404 });
    }

    const totalSize =
      resolvedRangeBounds?.totalSize ??
      (typeof object.size === "number" && object.size >= 0 ? object.size : undefined);

    const headers = new Headers();
    object.writeHttpMetadata?.(headers);
    headers.set(
      "Content-Type",
      headers.get("Content-Type") ||
        object.httpMetadata?.contentType ||
        "audio/mpeg"
    );
    headers.set(
      "Content-Disposition",
      isInline
        ? `inline; filename="${filename.replace(/"/g, "")}"`
        : `attachment; filename="${filename.replace(/"/g, "")}"`
    );
    headers.set("Accept-Ranges", "bytes");
    headers.set("Cache-Control", "private, max-age=300");

    if (resolvedRangeBounds) {
      const chunkLength = resolvedRangeBounds.end - resolvedRangeBounds.start + 1;
      headers.set(
        "Content-Range",
        `bytes ${resolvedRangeBounds.start}-${resolvedRangeBounds.end}/${resolvedRangeBounds.totalSize}`,
      );
      headers.set("Content-Length", String(chunkLength));
      return new Response(cancellableBody(object.body, req.signal), {
        status: 206,
        headers,
      });
    }

    if (totalSize !== undefined) {
      headers.set("Content-Length", String(totalSize));
    }

    return new Response(cancellableBody(object.body, req.signal), { headers });
  } catch (error) {
    console.error("download music failed:", error);
    const status = error instanceof Error && error.message === "r2_lookup_timeout" ? 504 : 500;
    return NextResponse.json({ error: "download_failed" }, { status });
  }
}
