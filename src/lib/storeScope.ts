/** Persisted org-wide store filter for multi-store CRM views. */

export const STORE_SCOPE_STORAGE_KEY = "crm.selectedStoreId";

const STORE_SCOPED_GET =
  /^\/(dashboard|leads|quotations|projects|payments|customers|users|warranty|work-orders|purchase-orders|deals)(\/|$|\?)/i;

/** Paths that must never receive an injected storeId. */
const STORE_SCOPE_EXCLUDED =
  /^\/(auth|stores|roles|health|messages|webhooks|telephony|website-|elevation|catalog|training|settings)(\/|$|\?)/i;

let selectedStoreId: string | null = null;

function readStoredStoreId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORE_SCOPE_STORAGE_KEY);
    return raw && raw.trim() ? raw.trim() : null;
  } catch {
    return null;
  }
}

/** Hydrate module cache from localStorage (safe to call often). */
export function hydrateSelectedStoreId(): string | null {
  selectedStoreId = readStoredStoreId();
  return selectedStoreId;
}

export function getSelectedStoreId(): string | null {
  if (selectedStoreId != null) return selectedStoreId;
  return hydrateSelectedStoreId();
}

export function setSelectedStoreId(storeId: string | null | undefined) {
  const next = storeId && String(storeId).trim() ? String(storeId).trim() : null;
  selectedStoreId = next;
  if (typeof window === "undefined") return;
  try {
    if (next) window.localStorage.setItem(STORE_SCOPE_STORAGE_KEY, next);
    else window.localStorage.removeItem(STORE_SCOPE_STORAGE_KEY);
  } catch {
    /* ignore quota / private mode */
  }
}

export function shouldInjectStoreId(path: string): boolean {
  const clean = path.split("?")[0] || path;
  if (STORE_SCOPE_EXCLUDED.test(clean)) return false;
  return STORE_SCOPED_GET.test(clean);
}

/**
 * Merge selected store into GET query params when the caller did not set storeId.
 * Empty string / null / undefined from caller means "use global selection".
 * Explicit `storeId: ""` with a sentinel is not used — pass `storeId: false` via skip.
 */
export function withStoreScopeQuery(
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>
): Record<string, string | number | boolean | undefined | null> | undefined {
  const storeId = getSelectedStoreId();
  if (!storeId || !shouldInjectStoreId(path)) return query;

  const next = { ...(query || {}) };
  if (
    next.storeId === undefined ||
    next.storeId === null ||
    next.storeId === ""
  ) {
    next.storeId = storeId;
  }
  return next;
}
