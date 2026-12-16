import { getCloudflareContext } from "@opennextjs/cloudflare";
import { newStorage } from "@/lib/storage";
import { assertSafeRemoteMediaUrl } from "@/lib/safe-remote-media-url";

type MediaUploadResult = {
  url: string;
  key: string;
  contentType: string;
  contentLength?: number;
  uploadedToR2Binding: boolean;
};

type MediaR2Bucket = {
  put(
    key: string,
    value: ReadableStream,
    options?: {
      httpMetadata?: {
        contentType?: string;
        contentDisposition?: string;
      };
    }
  ): Promise<unknown>;
};

type MediaStorageEnv = CloudflareEnv & {
  MEDIA_R2_BUCKET?: MediaR2Bucket;
  STORAGE_BUCKET?: string;
  STORAGE_DOMAIN?: string;
};

async function getCloudflareEnv(): Promise<MediaStorageEnv | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    return env as MediaStorageEnv;
  } catch {
    return null;
  }
}

function publicUrlForKey(key: string, env: MediaStorageEnv | null) {
  const storageDomain = env?.STORAGE_DOMAIN || process.env.STORAGE_DOMAIN;
  return storageDomain ? `${storageDomain.replace(/\/$/, "")}/${key}` : "";
}

function getContentType(response: Response, fallback: string) {
  return response.headers.get("content-type") || fallback;
}

function getContentLength(response: Response) {
  const value = response.headers.get("content-length");
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

const RETRYABLE_MEDIA_STATUSES = new Set([404, 408, 429, 500, 502, 503, 504]);
const MEDIA_FETCH_RETRY_DELAYS_MS = [1500, 3000, 5000];

function waitWithSignal(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason ?? new Error("aborted"));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason ?? new Error("aborted"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

async function fetchSafeRemoteMediaOnce(sourceUrl: string, signal: AbortSignal): Promise<Response> {
  let currentUrl = assertSafeRemoteMediaUrl(sourceUrl);
  for (let redirectCount = 0; redirectCount <= 3; redirectCount += 1) {
    const response = await fetch(currentUrl, { signal, redirect: "manual" });
    if (response.status < 300 || response.status >= 400) return response;
    const location = response.headers.get("location");
    if (!location) return response;
    await response.body?.cancel().catch(() => {});
    currentUrl = assertSafeRemoteMediaUrl(new URL(location, currentUrl).toString());
  }
  throw new Error("too_many_media_redirects");
}

async function fetchSafeRemoteMedia(sourceUrl: string, signal: AbortSignal): Promise<Response> {
  for (let attempt = 0; attempt <= MEDIA_FETCH_RETRY_DELAYS_MS.length; attempt += 1) {
    const response = await fetchSafeRemoteMediaOnce(sourceUrl, signal);
    if (response.ok || !RETRYABLE_MEDIA_STATUSES.has(response.status) || attempt === MEDIA_FETCH_RETRY_DELAYS_MS.length) {
      return response;
    }
    await response.body?.cancel().catch(() => {});
    await waitWithSignal(MEDIA_FETCH_RETRY_DELAYS_MS[attempt], signal);
  }
  throw new Error("source_fetch_failed");
}

export async function copyUrlToMediaStorage({
  sourceUrl,
  key,
  fallbackContentType,
  timeout = 30000,
}: {
  sourceUrl: string;
  key: string;
  fallbackContentType: string;
  timeout?: number;
}): Promise<MediaUploadResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetchSafeRemoteMedia(sourceUrl, controller.signal);
    if (!response.ok) {
      throw new Error(`source_fetch_failed:${response.status}`);
    }

    const contentType = getContentType(response, fallbackContentType);
    const contentLength = getContentLength(response);
    const env = await getCloudflareEnv();
    const bucket = env?.MEDIA_R2_BUCKET;

    if (bucket && response.body) {
      await bucket.put(key, response.body, {
        httpMetadata: {
          contentType,
          contentDisposition: "inline",
        },
      });

      const url = publicUrlForKey(key, env);
      if (!url) {
        throw new Error("STORAGE_DOMAIN is required for MEDIA_R2_BUCKET public URLs");
      }

      return {
        url,
        key,
        contentType,
        contentLength,
        uploadedToR2Binding: true,
      };
    }

    const body = await response.arrayBuffer();
    const uploadResult = await newStorage().uploadFile({
      body,
      key,
      contentType,
      disposition: "inline",
    });

    if (!uploadResult?.url) {
      throw new Error("fallback_upload_failed");
    }

    return {
      url: uploadResult.url,
      key,
      contentType,
      contentLength: body.byteLength,
      uploadedToR2Binding: false,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function uploadStreamToMediaStorage({
  body,
  key,
  contentType,
  contentLength,
}: {
  body: ReadableStream;
  key: string;
  contentType: string;
  contentLength?: number;
}): Promise<MediaUploadResult> {
  const env = await getCloudflareEnv();
  const bucket = env?.MEDIA_R2_BUCKET;

  if (bucket) {
    await bucket.put(key, body, {
      httpMetadata: {
        contentType,
        contentDisposition: "inline",
      },
    });

    const url = publicUrlForKey(key, env);
    if (!url) {
      throw new Error("STORAGE_DOMAIN is required for MEDIA_R2_BUCKET public URLs");
    }

    return {
      url,
      key,
      contentType,
      contentLength,
      uploadedToR2Binding: true,
    };
  }

  const response = new Response(body);
  const buffer = await response.arrayBuffer();
  const uploadResult = await newStorage().uploadFile({
    body: buffer,
    key,
    contentType,
    disposition: "inline",
  });

  if (!uploadResult?.url) {
    throw new Error("fallback_upload_failed");
  }

  return {
    url: uploadResult.url,
    key,
    contentType,
    contentLength: buffer.byteLength,
    uploadedToR2Binding: false,
  };
}

export async function waitUntilMediaWork(promise: Promise<unknown>) {
  try {
    const { ctx } = await getCloudflareContext({ async: true });
    ctx.waitUntil(promise);
  } catch {
    promise.catch((error) => {
      console.error("background media work failed:", error);
    });
  }
}
