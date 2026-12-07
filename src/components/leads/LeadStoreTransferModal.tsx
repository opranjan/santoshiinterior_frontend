"use client";

import React, { useEffect, useMemo, useState } from "react";
import Button from "@/components/ui/button/Button";
import { leadsApi } from "@/services/crmApi";
import { ApiError } from "@/lib/api";

export type StoreTransferLead = {
  id: string;
  clientName: string;
  store: string;
  storeId: string | null;
};

type StoreOption = { id: string; name: string };

type Props = {
  lead: StoreTransferLead | null;
  stores: StoreOption[];
  onClose: () => void;
  onSuccess: (result: {
    id: string;
    storeId: string | null;
    storeName: string;
  }) => void;
};

export default function LeadStoreTransferModal({
  lead,
  stores,
  onClose,
  onSuccess,
}: Props) {
  const [storeId, setStoreId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!lead) return;
    setError("");
    setBusy(false);
    const current = lead.storeId || "";
    const firstOther =
      stores.find((s) => s.id !== current)?.id || stores[0]?.id || "";
    setStoreId(current && stores.some((s) => s.id === current) ? current : firstOther);
  }, [lead, stores]);

  const options = useMemo(() => stores, [stores]);

  if (!lead) return null;

  const selected = options.find((s) => s.id === storeId) || null;
  const unchanged = Boolean(lead.storeId) && lead.storeId === storeId;

  const submit = async () => {
    if (!storeId || busy || unchanged) return;
    setBusy(true);
    setError("");
    try {
      const updated = await leadsApi.update(lead.id, { storeId });
      onSuccess({
        id: lead.id,
        storeId: updated.storeId || storeId,
        storeName: updated.store?.name || selected?.name || "",
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to transfer store"
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-900">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
          Store Transfer
        </h3>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          Move <strong>{lead.clientName}</strong> to another store.
          {lead.store ? (
            <>
              {" "}
              Current store: <strong>{lead.store}</strong>.
            </>
          ) : (
            <> No store assigned yet.</>
          )}
        </p>

        <label className="mt-5 block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-500">
            Target store
          </span>
          <select
            value={storeId}
            onChange={(e) => setStoreId(e.target.value)}
            disabled={busy || options.length === 0}
            className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3.5 text-sm text-gray-800 focus:border-[#9a7748] focus:outline-hidden focus:ring-3 focus:ring-[#9a7748]/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
          >
            {options.length === 0 ? (
              <option value="">No stores available</option>
            ) : (
              options.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                  {lead.storeId === s.id ? " (current)" : ""}
                </option>
              ))
            )}
          </select>
        </label>

        {error ? (
          <p className="mt-3 text-sm text-error-500">{error}</p>
        ) : null}

        <div className="mt-6 flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={busy || !storeId || unchanged || options.length === 0}
            onClick={() => void submit()}
          >
            {busy ? "Transferring…" : "Transfer"}
          </Button>
        </div>
      </div>
    </div>
  );
}
