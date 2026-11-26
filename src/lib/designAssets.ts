/** Frontend public files — never prefix with the API host. */
function isFrontendPublicPath(path: string): boolean {
  return (
    path.startsWith("/images/") ||
    path.startsWith("/fonts/") ||
    path.startsWith("/favicon")
  );
}

/**
 * If a public asset was wrongly saved as http://api-host/images/…, unwrap to /images/…
 */
export function unwrapFrontendPublicUrl(path?: string | null): string {
  const raw = String(path || "").trim();
  if (!raw) return "";
  if (isFrontendPublicPath(raw)) return raw;
  try {
    if (raw.startsWith("http://") || raw.startsWith("https://")) {
      const u = new URL(raw);
      if (isFrontendPublicPath(u.pathname)) return u.pathname;
    }
  } catch {
    /* ignore */
  }
  const imagesAt = raw.search(/\/images\//i);
  if (imagesAt >= 0 && !raw.includes("/uploads/")) {
    return raw.slice(imagesAt);
  }
  return raw;
}

/** Resolve /uploads/… paths to full backend URL for img src */
export function designAssetUrl(path?: string | null): string {
  if (!path) return "";
  if (path.startsWith("blob:") || path.startsWith("data:")) {
    return path;
  }
  const unwrapped = unwrapFrontendPublicUrl(path);
  if (isFrontendPublicPath(unwrapped)) {
    return unwrapped;
  }
  if (unwrapped.startsWith("http://") || unwrapped.startsWith("https://")) {
    return unwrapped;
  }
  const base = (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
  ).replace(/\/api\/?$/, "");
  return `${base}${unwrapped.startsWith("/") ? unwrapped : `/${unwrapped}`}`;
}

export function triggerBrowserDownload(blob: Blob, filename: string) {
  const objectUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function parseFilename(header: string | null, fallback: string) {
  if (!header) return fallback;
  const utf8 = header.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8?.[1]) {
    try {
      return decodeURIComponent(utf8[1]);
    } catch {
      return fallback;
    }
  }
  const plain = header.match(/filename="?([^";]+)"?/i);
  return plain?.[1] || fallback;
}

/** Fetch image bytes and save to disk (works cross-origin). */
export async function downloadDesignAsset(
  url: string,
  fallbackFilename: string,
  headers?: HeadersInit
): Promise<void> {
  const response = await fetch(url, { headers });
  if (!response.ok) {
    throw new Error("Failed to download image");
  }
  const blob = await response.blob();
  const filename = parseFilename(
    response.headers.get("Content-Disposition"),
    fallbackFilename
  );
  triggerBrowserDownload(blob, filename);
}
