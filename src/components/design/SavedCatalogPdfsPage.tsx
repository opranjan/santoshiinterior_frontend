"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { designAssetUrl } from "@/lib/designAssets";
import {
  savedCatalogPdfsApi,
  type SavedCatalogPdfDto,
} from "@/services/crmApi";
import { PageSkeleton } from "@/components/ui/loader/CrmLoader";
import { toastError, toastSuccess } from "@/components/ui/toast/ToastHost";

function formatBytes(n: number) {
  if (!n || n < 1024) return `${n || 0} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function SavedCatalogPdfsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState<SavedCatalogPdfDto[]>([]);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const rows = await savedCatalogPdfsApi.list();
      setItems(Array.isArray(rows) ? rows : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load saved PDFs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (row) =>
        row.title.toLowerCase().includes(q) ||
        String(row.sourceLabel || "")
          .toLowerCase()
          .includes(q) ||
        String(row.description || "")
          .toLowerCase()
          .includes(q)
    );
  }, [items, search]);

  const handleDelete = async (row: SavedCatalogPdfDto) => {
    if (!window.confirm(`Delete saved PDF “${row.title}”?`)) return;
    setBusyId(row.id);
    try {
      await savedCatalogPdfsApi.remove(row.id);
      setItems((prev) => prev.filter((r) => r.id !== row.id));
      toastSuccess("Removed from Saved Catalog PDF", "Deleted");
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Delete failed", "Error");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9a8f80]">
            Design
          </p>
          <h1 className="mt-1 font-serif text-3xl tracking-tight text-[#1a1410] dark:text-[#f4ebe0]">
            Saved Catalog PDF
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-[#6f6558] dark:text-[#b7aa98]">
            PDFs saved from the Catalog PDF Editor. Open, download, or delete anytime.
          </p>
        </div>
        <Link
          href="/design/catalog-pdf"
          className="inline-flex h-10 items-center justify-center rounded-lg bg-[#171717] px-4 text-sm font-medium text-white hover:bg-black"
        >
          Open Catalog PDF Editor
        </Link>
      </div>

      {error ? (
        <div className="rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-600">
          {error}
        </div>
      ) : null}

      <div className="rounded-2xl border border-[#eadfcf] bg-[#fbf8f3] p-3 dark:border-[#3a342c] dark:bg-[#161411] sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title or source…"
            className="h-10 w-full rounded-lg border border-[#eadfcf] bg-white px-3 text-sm text-[#1c1610] outline-none focus:border-[#c4a574] sm:max-w-sm dark:border-[#3a342c] dark:bg-[#1c1814] dark:text-[#f4ebe0]"
          />
          <p className="text-xs text-[#8a7b68]">
            {filtered.length} saved PDF{filtered.length === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#eadfcf] bg-white px-6 py-16 text-center dark:border-[#3a342c] dark:bg-[#161411]">
          <p className="text-sm font-medium text-[#1a1410] dark:text-[#f4ebe0]">
            No saved catalog PDFs yet
          </p>
          <p className="mt-1 text-sm text-[#8a7b68]">
            In Catalog PDF Editor, click <span className="font-medium">Save PDF</span>.
          </p>
          <Link
            href="/design/catalog-pdf"
            className="mt-4 inline-flex h-10 items-center rounded-lg border border-[#eadfcf] bg-white px-4 text-sm font-medium text-[#1a1410] hover:bg-[#f7f3ec]"
          >
            Go to Catalog PDF Editor
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((row) => {
            const url = designAssetUrl(row.fileUrl);
            return (
              <article
                key={row.id}
                className="flex flex-col rounded-2xl border border-[#eadfcf] bg-white p-4 shadow-sm dark:border-[#3a342c] dark:bg-[#161411]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold text-[#1a1410] dark:text-[#f4ebe0]">
                      {row.title}
                    </h2>
                    {row.sourceLabel ? (
                      <p className="mt-0.5 truncate text-xs text-[#8a7b68]">
                        Source · {row.sourceLabel}
                      </p>
                    ) : null}
                  </div>
                  <span className="shrink-0 rounded-full bg-[#f3eee6] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#6f6558]">
                    PDF
                  </span>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-[#6f6558]">
                  <div>
                    <dt className="text-[10px] uppercase tracking-wide text-[#9a8f80]">
                      Pages
                    </dt>
                    <dd className="mt-0.5 font-medium text-[#1a1410] dark:text-[#f4ebe0]">
                      {row.pageCount ?? "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-wide text-[#9a8f80]">
                      Size
                    </dt>
                    <dd className="mt-0.5 font-medium text-[#1a1410] dark:text-[#f4ebe0]">
                      {formatBytes(row.sizeBytes)}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[10px] uppercase tracking-wide text-[#9a8f80]">
                      Saved
                    </dt>
                    <dd className="mt-0.5 font-medium text-[#1a1410] dark:text-[#f4ebe0]">
                      {formatDate(row.createdAt)}
                      {row.createdBy?.name ? ` · ${row.createdBy.name}` : ""}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center rounded-lg bg-[#171717] px-3 text-xs font-medium text-white hover:bg-black"
                  >
                    Open
                  </a>
                  <a
                    href={url}
                    download={row.fileName || `${row.title}.pdf`}
                    className="inline-flex h-9 items-center rounded-lg border border-[#eadfcf] bg-white px-3 text-xs font-medium text-[#1a1410] hover:bg-[#f7f3ec] dark:border-[#3a342c] dark:bg-transparent dark:text-[#f4ebe0]"
                  >
                    Download
                  </a>
                  <button
                    type="button"
                    disabled={busyId === row.id}
                    onClick={() => void handleDelete(row)}
                    className="inline-flex h-9 items-center rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    {busyId === row.id ? "Deleting…" : "Delete"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
