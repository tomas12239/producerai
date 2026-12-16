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

type R2BucketLike = {
  get(key: string): Promise<R2ObjectBodyLike | null>;
};

const R2_LOOKUP_TIMEOUT_MS = 5_000;

async function getR2Object(bucket: R2BucketLike, key: string) {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      bucket.get(key),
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

  const normalized = decodeURIComponent(key).replace(/^\/+/, "");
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

    return normalizeR2Key(parsedUrl.pathname);
  } catch {
    return "";
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const filename = sanitizeFilename(searchParams.get("filename"));

  try {
    const { env } = await getCloudflareContext({ async: true });
    const bucket = (env as any).MEDIA_R2_BUCKET as R2BucketLike | undefined;

    if (!bucket) {
      return NextResponse.json(
        { error: "media_bucket_not_configured" },
        { status: 503 }
      );
    }

    const key =
      normalizeR2Key(searchParams.get("key")) ||
      keyFromStorageUrl(searchParams.get("url"), (env as any).STORAGE_DOMAIN);

    if (!key) {
      return NextResponse.json({ error: "invalid_media_key" }, { status: 400 });
    }

    const object = await getR2Object(bucket, key);
    if (!object?.body) {
      return NextResponse.json({ error: "media_not_found" }, { status: 404 });
    }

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
      `attachment; filename="${filename.replace(/"/g, "")}"`
    );
    headers.set("Cache-Control", "private, max-age=300");

    if (object.size) {
      headers.set("Content-Length", String(object.size));
    }

    return new Response(cancellableBody(object.body, req.signal), { headers });
  } catch (error) {
    console.error("download music failed:", error);
    const status = error instanceof Error && error.message === "r2_lookup_timeout" ? 504 : 500;
    return NextResponse.json({ error: "download_failed" }, { status });
  }
}
