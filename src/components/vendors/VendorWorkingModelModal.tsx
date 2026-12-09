"use client";

import React, { useEffect, useState } from "react";
import Button from "@/components/ui/button/Button";
import { vendorsApi, type VendorDto } from "@/services/crmApi";
import { ApiError } from "@/lib/api";
import { VENDOR_WORKING_MODELS } from "./vendorOptions";

type Props = {
  vendor: VendorDto | null;
  onClose: () => void;
  onSuccess: (result: { id: string; workingModel: string }) => void;
};

export default function VendorWorkingModelModal({
  vendor,
  onClose,
  onSuccess,
}: Props) {
  const [workingModel, setWorkingModel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!vendor) return;
    setError("");
    setBusy(false);
    const current = vendor.workingModel || "";
    setWorkingModel(
      current && (VENDOR_WORKING_MODELS as readonly string[]).includes(current)
        ? current
        : VENDOR_WORKING_MODELS[0]
    );
  }, [vendor]);

  if (!vendor) return null;

  const unchanged =
    Boolean(vendor.workingModel) && vendor.workingModel === workingModel;

  const submit = async () => {
    if (!workingModel || busy || unchanged) return;
    setBusy(true);
    setError("");
    try {
      const updated = await vendorsApi.update(vendor.id, { workingModel });
      onSuccess({
        id: vendor.id,
        workingModel: updated.workingModel || workingModel,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to update working model"
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/40 p-4"
      onClick={busy ? undefined : onClose}
      role="presentation"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#eadfcf] bg-white p-6 shadow-2xl dark:border-[#3a342c] dark:bg-[#161411]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="vendor-working-model-title"
      >
        <h3
          id="vendor-working-model-title"
          className="font-serif text-xl text-[#1c1610] dark:text-[#f4efe6]"
        >
          Change working model
        </h3>
        <p className="mt-2 text-sm text-[#8a7b68]">
          Update working model for <strong>{vendor.name}</strong>.
          {vendor.workingModel ? (
            <>
              {" "}
              Current: <strong>{vendor.workingModel}</strong>.
            </>
          ) : (
            <> No working model set yet.</>
          )}
        </p>

        <div className="mt-5 space-y-2">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-[#8a7b68]">
            Working model
          </span>
          {VENDOR_WORKING_MODELS.map((model) => {
            const selected = workingModel === model;
            return (
              <button
                key={model}
                type="button"
                disabled={busy}
                onClick={() => setWorkingModel(model)}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left text-sm transition ${
                  selected
                    ? "border-[#c4a574] bg-[#fbf8f3] text-[#1c1610] dark:border-[#c4a574] dark:bg-[#1c1914] dark:text-[#f4efe6]"
                    : "border-[#eadfcf] bg-white text-[#6f6254] hover:border-[#c4a574]/60 dark:border-[#3a342c] dark:bg-[#161411] dark:text-[#b5aa9c]"
                }`}
              >
                <span className="font-medium">{model}</span>
                {selected ? (
                  <span className="text-xs font-semibold text-[#9a7748]">Selected</span>
                ) : vendor.workingModel === model ? (
                  <span className="text-xs text-[#8a7b68]">Current</span>
                ) : null}
              </button>
            );
          })}
        </div>

        {error ? <p className="mt-3 text-sm text-rose-600">{error}</p> : null}

        <div className="mt-6 flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={busy}
            className="h-10"
          >
            Cancel
          </Button>
          <Button
            onClick={() => void submit()}
            disabled={busy || !workingModel || unchanged}
            className="h-10"
          >
            {busy ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>
    </div>
  );
}
