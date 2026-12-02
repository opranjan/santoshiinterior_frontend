"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import Label from "@/components/form/Label";
import { ApiError } from "@/lib/api";
import { designAssetUrl } from "@/lib/designAssets";
import {
  normalizeCatalogSettings,
  type CatalogStatus,
  type QuotationCatalogSettings,
} from "@/lib/quotationCatalogDefaults";
import { quotationCatalogsApi } from "@/services/crmApi";
import { areaUnitOptionsFromUoms, DEFAULT_AREA_UNIT } from "@/lib/areaUnits";

const accent = {
  text: "text-[#171717]",
  border: "border-[#171717]",
  bg: "bg-[#171717]",
  bgHover: "hover:bg-[#0a0a0a]",
  ring: "focus:border-[#171717] focus:ring-[#171717]/15",
};

const fieldClass = `h-11 w-full rounded-lg border border-gray-300 bg-white px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 ${accent.ring}`;

type Props = {
  catalogId?: string;
};

export default function CatalogFormPage({ catalogId }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const collectionIdParam = (searchParams.get("collectionId") || "").trim();
  const editing = Boolean(catalogId);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [bundle, setBundle] = useState<QuotationCatalogSettings>({
    catalogs: [],
    categories: [],
    uoms: [],
    collections: [],
  });
  const [formCollectionId, setFormCollectionId] = useState("");

  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formCode, setFormCode] = useState("");
  const [formModel, setFormModel] = useState("");
  const [formAreaSize, setFormAreaSize] = useState("");
  const [formAreaUnit, setFormAreaUnit] = useState(DEFAULT_AREA_UNIT);
  const [formCoverImage, setFormCoverImage] = useState("");
  const [formStatus, setFormStatus] = useState<CatalogStatus>("ACTIVE");
  const [pendingCoverFile, setPendingCoverFile] = useState<File | null>(null);
  const [coverUploading, setCoverUploading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const raw = await quotationCatalogsApi.getBundle();
        if (cancelled) return;
        const normalized = normalizeCatalogSettings(raw, { useDefaults: false });
        setBundle(normalized);
        if (catalogId) {
          const row = normalized.catalogs.find((c) => c.id === catalogId);
          if (!row) {
            setError("Catalog not found");
            return;
          }
          setFormName(row.name);
          setFormDescription(row.description || "");
          setFormCode(row.code || "");
          setFormModel(row.model || "");
          setFormAreaSize(
            Number(row.areaSize) > 0 ? String(row.areaSize) : ""
          );
          setFormAreaUnit(
            String(row.areaUnit || DEFAULT_AREA_UNIT).trim() || DEFAULT_AREA_UNIT
          );
          setFormCoverImage(row.coverImage || "");
          setFormStatus(row.status || "ACTIVE");
          setFormCollectionId(row.collectionId || "");
        } else {
          const year = new Date().getFullYear();
          const seq = String(normalized.catalogs.length + 1).padStart(3, "0");
          setFormCode(`CAT-${year}-${seq}`);
          setFormModel("");
          setFormAreaSize("");
          setFormAreaUnit(DEFAULT_AREA_UNIT);
          setFormStatus("ACTIVE");
          setFormCollectionId(collectionIdParam);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [catalogId, collectionIdParam]);

  const onPickCoverImage = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file");
      return;
    }
    if (!catalogId) {
      setPendingCoverFile(file);
      setFormCoverImage(URL.createObjectURL(file));
      return;
    }
    try {
      setCoverUploading(true);
      setError("");
      const saved = await quotationCatalogsApi.uploadItemImage(catalogId, file);
      if (!saved?.url) throw new Error("Cover upload failed");
      setPendingCoverFile(null);
      setFormCoverImage(saved.url);
      setNotice("Cover image added");
      window.setTimeout(() => setNotice(""), 1800);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Cover upload failed"
      );
    } finally {
      setCoverUploading(false);
    }
  };

  const save = async () => {
    if (!formName.trim()) {
      setError("Name is required");
      return;
    }
    try {
      setSaving(true);
      setError("");
      const fields = {
        name: formName.trim(),
        code: formCode.trim(),
        description: formDescription.trim(),
        model: formModel.trim(),
        areaSize: Number(formAreaSize) || 0,
        areaUnit: formAreaUnit.trim() || DEFAULT_AREA_UNIT,
        coverImage: formCoverImage.startsWith("blob:")
          ? undefined
          : formCoverImage.trim() || undefined,
        status: formStatus,
        collectionId: formCollectionId.trim() || null,
      };
      let createdId = catalogId || null;
      if (catalogId) {
        await quotationCatalogsApi.update(catalogId, fields);
      } else {
        const created = await quotationCatalogsApi.create(fields);
        createdId = String((created as { id?: string })?.id || "");
      }
      if (!catalogId && pendingCoverFile && createdId) {
        try {
          setCoverUploading(true);
          const saved = await quotationCatalogsApi.uploadItemImage(
            createdId,
            pendingCoverFile
          );
          if (saved?.url) {
            await quotationCatalogsApi.update(createdId, {
              coverImage: saved.url,
            });
          }
        } finally {
          setCoverUploading(false);
          setPendingCoverFile(null);
        }
      }
      if (createdId) {
        router.push(`/settings/quotations/catalogs/${createdId}`);
      } else {
        router.push("/settings/quotations/catalogs");
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to save"
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white px-4 py-10 text-center text-sm text-gray-500">
        Loading…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {error ? (
        <div className="rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-600">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="rounded-lg border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-700">
          {notice}
        </div>
      ) : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs text-gray-500">
            <Link
              href="/settings/quotations/catalogs"
              className="hover:text-gray-800"
            >
              Catalog Management
            </Link>{" "}
            <span className="text-gray-400">›</span>{" "}
            {editing ? "Edit Catalog" : "Create Catalog"}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-gray-900 dark:text-white/90">
            {editing ? "Edit Catalog" : "Create New Catalog"}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Organize your interior products into a reusable catalog.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/settings/quotations/catalogs"
            className={`inline-flex h-10 items-center gap-2 rounded-lg border ${accent.border} bg-white px-4 text-sm font-medium ${accent.text} hover:bg-[#171717]/5`}
          >
            × Cancel
          </Link>
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving || !formName.trim()}
            className={`inline-flex h-10 items-center gap-2 rounded-lg ${accent.bg} px-4 text-sm font-medium text-white disabled:opacity-60 ${accent.bgHover}`}
          >
            {saving ? "Saving…" : "Save Catalog"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="mb-4 flex items-center gap-2">
            <span
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#171717]/10 ${accent.text}`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 7h16M4 12h16M4 17h10"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white/90">
              Catalog Information
            </h2>
          </div>
          <div className="space-y-4">
            <div>
              <Label>
                Catalog Name <span className="text-red-500">*</span>
              </Label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className={fieldClass}
                placeholder="e.g. Modern Kitchen Solutions"
              />
            </div>
                <div>
                  <Label>Catalog Code</Label>
                  <div className="relative">
                    <input
                      type="text"
                      value={formCode}
                      readOnly
                      className={`${fieldClass} bg-gray-50 pr-10 text-gray-600 dark:bg-gray-800`}
                    />
                    <button
                      type="button"
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                      title="Copy code"
                      onClick={() => {
                        void navigator.clipboard?.writeText(formCode);
                        setNotice("Code copied");
                        window.setTimeout(() => setNotice(""), 1200);
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                        <rect
                          x="9"
                          y="9"
                          width="10"
                          height="10"
                          rx="2"
                          stroke="currentColor"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M5 15V7a2 2 0 012-2h8"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
                <div>
                  <Label>Collection</Label>
                  <select
                    value={formCollectionId}
                    onChange={(e) => setFormCollectionId(e.target.value)}
                    className={fieldClass}
                  >
                    <option value="">No collection</option>
                    {(bundle.collections || []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Model / Series</Label>
                  <input
                    type="text"
                    value={formModel}
                    onChange={(e) => setFormModel(e.target.value)}
                    className={fieldClass}
                    placeholder='e.g. "A1 Essential Series"'
                  />
                </div>
                <div>
                  <Label>Area size</Label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formAreaSize}
                      onChange={(e) => setFormAreaSize(e.target.value)}
                      className={`${fieldClass.replace(" w-full", "")} min-w-0 flex-[3]`}
                      placeholder="e.g. 120"
                    />
                    <select
                      value={formAreaUnit}
                      onChange={(e) => setFormAreaUnit(e.target.value)}
                      aria-label="Area unit"
                      className={`${fieldClass.replace(" w-full", "")} min-w-0 flex-[2]`}
                    >
                      {areaUnitOptionsFromUoms(bundle.uoms, formAreaUnit).map(
                        (opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                  {!bundle.uoms?.length ? (
                    <p className="mt-1 text-xs text-gray-500">
                      No UOMs yet. Add them under Catalog Management → UOMs.
                    </p>
                  ) : null}
                </div>
                <div>
                  <Label>Description</Label>
              <textarea
                value={formDescription}
                onChange={(e) =>
                  setFormDescription(e.target.value.slice(0, 500))
                }
                rows={5}
                className={`w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 ${accent.ring}`}
                placeholder="Describe this catalog…"
              />
              <p className="mt-1 text-right text-xs text-gray-400">
                {formDescription.length} / 500
              </p>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-gray-200 px-3 py-3 dark:border-gray-700">
              <div>
                <p className="text-sm font-medium text-gray-800 dark:text-white/90">
                  Status
                </p>
                <p className="text-xs text-gray-500">
                  {formStatus === "ACTIVE"
                    ? "Visible for quotations"
                    : "Hidden from active use"}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={formStatus === "ACTIVE"}
                onClick={() =>
                  setFormStatus((s) => (s === "ACTIVE" ? "DRAFT" : "ACTIVE"))
                }
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition ${
                  formStatus === "ACTIVE" ? accent.bg : "bg-gray-300"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                    formStatus === "ACTIVE" ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
              <span className="ml-2 inline-flex items-center gap-1 text-sm font-medium text-gray-700">
                {formStatus === "ACTIVE" ? (
                  <>
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Active
                  </>
                ) : (
                  "Draft"
                )}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="mb-4 flex items-center gap-2">
            <span
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#171717]/10 ${accent.text}`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <rect
                  x="3"
                  y="5"
                  width="18"
                  height="14"
                  rx="2"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
                <circle cx="8.5" cy="10" r="1.5" fill="currentColor" />
                <path
                  d="M3 16l5-4 3 2 4-5 6 7"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white/90">
              Catalog Cover
            </h2>
          </div>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-10 text-center dark:border-gray-600 dark:bg-gray-900/40">
            <span
              className={`mb-2 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#171717]/10 ${accent.text}`}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 16V4M12 4l-4 4M12 4l4 4"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Drag &amp; drop your cover image here or{" "}
              <span className={`font-semibold ${accent.text}`}>
                click to browse
              </span>
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Recommended size: 1200 × 600 px
            </p>
            <input
              type="file"
              accept="image/*"
              disabled={coverUploading}
              className="hidden"
              onChange={(e) =>
                void onPickCoverImage(e.target.files?.[0] || null)
              }
            />
          </label>
          {formCoverImage ? (
            <div className="mt-4 flex items-start gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  formCoverImage.startsWith("blob:")
                    ? formCoverImage
                    : designAssetUrl(formCoverImage)
                }
                alt=""
                className="h-24 w-40 rounded-lg border border-gray-200 object-cover"
              />
              <div className="flex flex-col gap-2">
                <label className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-gray-200 px-3 text-xs font-medium text-gray-700 hover:bg-gray-50">
                  Replace
                  <input
                    type="file"
                    accept="image/*"
                    disabled={coverUploading}
                    className="hidden"
                    onChange={(e) =>
                      void onPickCoverImage(e.target.files?.[0] || null)
                    }
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setFormCoverImage("");
                    setPendingCoverFile(null);
                  }}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  Remove
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
