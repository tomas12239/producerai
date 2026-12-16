export interface DownloadRemoteMediaOptions {
  url: string;
  r2Key?: string;
  filenameBase?: string;
  fallbackExtension?: string;
}

function sanitizeFilename(value?: string) {
  const fallback = "generated-media";
  if (!value) {
    return fallback;
  }

  return value
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80) || fallback;
}

function getExtensionFromUrl(url: string, fallback = "mp3") {
  try {
    const pathname = new URL(url).pathname;
    const match = pathname.match(/\.([a-z0-9]{2,5})$/i);
    return match?.[1]?.toLowerCase() || fallback;
  } catch {
    const cleanUrl = url.split("?")[0] || "";
    const match = cleanUrl.match(/\.([a-z0-9]{2,5})$/i);
    return match?.[1]?.toLowerCase() || fallback;
  }
}

export function buildMediaDownloadFilename({
  url,
  filenameBase,
  fallbackExtension = "mp3",
}: DownloadRemoteMediaOptions) {
  const extension = getExtensionFromUrl(url, fallbackExtension);
  return `${sanitizeFilename(filenameBase)}-${Date.now()}.${extension}`;
}

function isR2GeneratedMusicUrl(url: string) {
  try {
    const parsedUrl = new URL(url);
    return (
      parsedUrl.hostname.endsWith(".r2.dev") &&
      parsedUrl.pathname.includes("/generated-music/")
    );
  } catch {
    return false;
  }
}

function triggerDownload(href: string, filename: string) {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

async function fetchWithTimeout(url: string, timeoutMs: number) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { mode: "cors", signal: controller.signal });
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function downloadRemoteMedia(options: DownloadRemoteMediaOptions) {
  if (typeof document === "undefined") {
    return;
  }

  const filename = buildMediaDownloadFilename(options);
  const downloadRoute = options.r2Key
    ? `/api/download-music?key=${encodeURIComponent(options.r2Key)}&filename=${encodeURIComponent(filename)}`
    : isR2GeneratedMusicUrl(options.url)
      ? `/api/download-music?url=${encodeURIComponent(options.url)}&filename=${encodeURIComponent(filename)}`
      : "";
  try {
    const response = await fetchWithTimeout(options.url, 60_000);
    if (!response.ok) {
      throw new Error(`direct_download_failed:${response.status}`);
    }

    const blobUrl = URL.createObjectURL(await response.blob());
    triggerDownload(blobUrl, filename);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1_000);
    return;
  } catch (error) {
    if (!downloadRoute) {
      const anchor = document.createElement("a");
      anchor.href = options.url;
      anchor.download = filename;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      return;
    }

    console.warn("Direct media download failed; using R2 route fallback", error);
  }

  triggerDownload(downloadRoute, filename);
}
