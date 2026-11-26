"use client";

import React, { useEffect } from "react";

type Props = {
  open: boolean;
  url: string | null;
  filename: string;
  loading?: boolean;
  onClose: () => void;
  onDownload: () => void;
};

export default function QuotationPdfPreviewModal({
  open,
  url,
  filename,
  loading = false,
  onClose,
  onDownload,
}: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="PDF preview"
      onClick={onClose}
    >
      <div
        className="flex h-[min(92vh,920px)] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center gap-3 border-b border-neutral-200 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-neutral-900">
              PDF preview
            </p>
            <p className="truncate text-[11px] text-neutral-500">{filename}</p>
          </div>
          <button
            type="button"
            onClick={onDownload}
            disabled={loading || !url}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-neutral-900 px-3.5 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3v12m0 0l4-4m-4 4l-4-4M4 21h16"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Download
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-50"
            aria-label="Close preview"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="relative min-h-0 flex-1 bg-neutral-100">
          {loading || !url ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-neutral-600">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-900" />
              Preparing PDF preview…
            </div>
          ) : (
            <iframe
              title="Quotation PDF preview"
              src={url}
              className="h-full w-full border-0 bg-white"
            />
          )}
        </div>
      </div>
    </div>
  );
}
