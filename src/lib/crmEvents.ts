/** Cross-page CRM invalidate events (same browser tab / window). */

export const LEADS_CHANGED_EVENT = "crm:leads-changed";

export type LeadsChangedDetail = {
  reason?:
    | "assign"
    | "bulk"
    | "campaign-add"
    | "create"
    | "update"
    | "delete"
    | "store-transfer"
    | "refresh"
    | string;
  leadId?: string | null;
};

export function emitLeadsChanged(detail: LeadsChangedDetail = {}) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<LeadsChangedDetail>(LEADS_CHANGED_EVENT, { detail })
  );
}

export function onLeadsChanged(
  handler: (detail: LeadsChangedDetail) => void
): () => void {
  if (typeof window === "undefined") return () => undefined;
  const listener = (event: Event) => {
    const custom = event as CustomEvent<LeadsChangedDetail>;
    handler(custom.detail || {});
  };
  window.addEventListener(LEADS_CHANGED_EVENT, listener);
  return () => window.removeEventListener(LEADS_CHANGED_EVENT, listener);
}
