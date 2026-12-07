"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Label from "@/components/form/Label";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError } from "@/lib/api";
import { quotationCatalogsApi } from "@/services/crmApi";
import { designAssetUrl } from "@/lib/designAssets";
import {
  normalizeCatalogSettings,
  type CatalogStatus,
  type QuotationCatalogSettings,
} from "@/lib/quotationCatalogDefaults";

type TabId = "collection" | "catalogs" | "uoms" | "pending";
type CollectionRow = NonNullable<
  QuotationCatalogSettings["collections"]
>[number];

type Catalog = QuotationCatalogSettings["catalogs"][number];
type Category = QuotationCatalogSettings["categories"][number];
type Uom = QuotationCatalogSettings["uoms"][number];
type CatalogSettings = QuotationCatalogSettings;

const accent = {
  text: "text-[#171717]",
  border: "border-[#171717]",
  bg: "bg-[#171717]",
  bgHover: "hover:bg-[#0a0a0a]",
  underline: "bg-[#171717]",
  ring: "focus:border-[#171717] focus:ring-[#171717]/15",
};

const TAX_OPTIONS = [
  "",
  "GST 0%",
  "GST 5%",
  "GST 12%",
  "GST 18%",
  "GST 28%",
];

const fieldClass = `h-11 w-full rounded-lg border border-gray-300 bg-white px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 ${accent.ring}`;
const unitSelectClass =
  "h-11 w-[72px] shrink-0 rounded-r-lg border border-l-0 border-gray-300 bg-gray-50 px-2 text-sm text-gray-700 focus:outline-hidden dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300";

const tabs: Array<{ id: TabId; label: string }> = [
  { id: "collection", label: "Collection" },
  { id: "catalogs", label: "Catalogs" },
  { id: "uoms", label: "UOMs" },
  { id: "pending", label: "Pending Approvals" },
];

type ConfirmState = {
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void | Promise<void>;
} | null;

function ConfirmDialog({
  state,
  busy,
  onCancel,
}: {
  state: ConfirmState;
  busy?: boolean;
  onCancel: () => void;
}) {
  if (!state) return null;
  return (
    <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl dark:border-gray-700 dark:bg-gray-900">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white/90">
          {state.title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">
          {state.message}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50 dark:text-gray-300 dark:hover:bg-white/[0.06]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void state.onConfirm()}
            className="inline-flex h-10 items-center rounded-lg bg-[#171717] px-4 text-sm font-medium text-white hover:bg-[#0a0a0a] disabled:opacity-50"
          >
            {busy ? "Deleting…" : state.confirmLabel || "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ImageActions({
  url,
  busy,
  onReplace,
  onDelete,
}: {
  url?: string | null;
  busy?: boolean;
  onReplace: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={designAssetUrl(url)}
          alt=""
          className="h-10 w-10 rounded-md border border-gray-200 object-cover"
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/images/catalogue/placeholder.jpg"
          alt=""
          className="h-10 w-10 rounded-md border border-gray-200 object-cover"
        />
      )}
      <button
        type="button"
        disabled={busy}
        onClick={onReplace}
        className="text-xs font-medium text-[#171717] hover:underline disabled:opacity-50"
      >
        {url ? "Replace" : "Add"}
      </button>
      {url ? (
        <button
          type="button"
          disabled={busy}
          onClick={onDelete}
          className="text-xs font-medium text-error-500 hover:underline disabled:opacity-50"
        >
          Delete
        </button>
      ) : null}
    </div>
  );
}

function MoreMenu({
  onEdit,
  onEditInfo,
  onDuplicate,
  onDelete,
  onSetDefault,
  showDefault,
}: {
  onEdit: () => void;
  onEditInfo?: () => void;
  onDuplicate?: () => void;
  onDelete: () => void;
  onSetDefault?: () => void;
  showDefault?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <div className="relative flex justify-end" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-white/[0.06]"
        aria-label="Actions"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="5" r="1.6" />
          <circle cx="12" cy="12" r="1.6" />
          <circle cx="12" cy="19" r="1.6" />
        </svg>
      </button>
      {open && (
        <div className="absolute right-0 top-9 z-20 min-w-[150px] rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-900">
          <button
            type="button"
            className="block w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/[0.04]"
            onClick={() => {
              setOpen(false);
              onEdit();
            }}
          >
            Open items
          </button>
          {onEditInfo ? (
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/[0.04]"
              onClick={() => {
                setOpen(false);
                onEditInfo();
              }}
            >
              Edit catalog
            </button>
          ) : null}
          {showDefault && onSetDefault && (
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/[0.04]"
              onClick={() => {
                setOpen(false);
                onSetDefault();
              }}
            >
              Set as default
            </button>
          )}
          {onDuplicate ? (
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/[0.04]"
              onClick={() => {
                setOpen(false);
                onDuplicate();
              }}
            >
              Duplicate
            </button>
          ) : null}
          <button
            type="button"
            className="block w-full px-3 py-2 text-left text-sm text-error-500 hover:bg-error-50 dark:hover:bg-error-500/10"
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

export default function QuotationCatalogs() {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("collection");
  const [search, setSearch] = useState("");
  const [data, setData] = useState<CatalogSettings>({
    catalogs: [],
    categories: [],
    uoms: [],
    collections: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | CatalogStatus>("ALL");
  const [modelFilter, setModelFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "name">("newest");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [drillCollectionId, setDrillCollectionId] = useState("");
  const [showCollectionForm, setShowCollectionForm] = useState(false);
  const [collectionName, setCollectionName] = useState("");
  const [collectionDescription, setCollectionDescription] = useState("");
  const [collectionBannerPreview, setCollectionBannerPreview] = useState("");
  const [pendingCollectionBanner, setPendingCollectionBanner] =
    useState<File | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formCode, setFormCode] = useState("");
  const [formCategory, setFormCategory] = useState("");
  const [formCoverImage, setFormCoverImage] = useState("");
  const [formStatus, setFormStatus] = useState<CatalogStatus>("ACTIVE");
  const [coverUploading, setCoverUploading] = useState(false);
  const [pendingCoverFile, setPendingCoverFile] = useState<File | null>(null);
  const [formAbbr, setFormAbbr] = useState("");
  const [formMargin, setFormMargin] = useState("0");
  const [formMarginUnit, setFormMarginUnit] = useState<"%" | "INR">("%");
  const [formDiscount, setFormDiscount] = useState("0");
  const [formDiscountUnit, setFormDiscountUnit] = useState<"%" | "INR">("%");
  const [formTax, setFormTax] = useState("");
  const [formHsn, setFormHsn] = useState("");
  const [formSubCategories, setFormSubCategories] = useState<string[]>([""]);
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const [subDrafts, setSubDrafts] = useState<Record<string, string>>({});
  const [imageBusy, setImageBusy] = useState("");
  const imageTarget = useRef<{ categoryId: string; subCategory?: string } | null>(
    null
  );
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        let raw: unknown = null;
        try {
          raw = await quotationCatalogsApi.getBundle();
        } catch (err) {
          throw err instanceof Error
            ? err
            : new Error("Failed to load catalogs from server");
        }
        if (cancelled) return;
        const normalized = normalizeCatalogSettings(raw, { useDefaults: false });
        setData(normalized);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load catalogs"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persist = async (next: CatalogSettings) => {
    setData(next);
    try {
      setSaving(true);
      setError("");
      await quotationCatalogsApi.saveBundle(next);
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

  const applyCategory = (updated: Category) => {
    setData((prev) => ({
      ...prev,
      categories: prev.categories.map((row) =>
        row.id === updated.id ? { ...row, ...updated } : row
      ),
    }));
  };

  const pickCategoryImage = (categoryId: string, subCategory?: string) => {
    imageTarget.current = { categoryId, subCategory };
    imageInputRef.current?.click();
  };

  const onCategoryImageFile = async (file: File | null) => {
    const target = imageTarget.current;
    imageTarget.current = null;
    if (!file || !target) return;
    const key = `${target.categoryId}:${target.subCategory || ""}`;
    try {
      setError("");
      setImageBusy(key);
      const updated = (await quotationCatalogsApi.uploadCategoryImage(
        target.categoryId,
        file,
        target.subCategory
      )) as Category;
      applyCategory(updated);
      setNotice("Image saved");
      window.setTimeout(() => setNotice(""), 1800);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Image upload failed"
      );
    } finally {
      setImageBusy("");
      if (imageInputRef.current) imageInputRef.current.value = "";
    }
  };

  const deleteCategoryImage = async (categoryId: string, subCategory?: string) => {
    const key = `${categoryId}:${subCategory || ""}`;
    try {
      setError("");
      setImageBusy(key);
      const updated = (await quotationCatalogsApi.deleteCategoryImage(
        categoryId,
        subCategory
      )) as Category;
      applyCategory(updated);
      setNotice("Image removed");
      window.setTimeout(() => setNotice(""), 1800);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to remove image"
      );
    } finally {
      setImageBusy("");
    }
  };

  const collections = data.collections || [];
  const drillCollection =
    collections.find((c) => c.id === drillCollectionId) || null;

  const filteredCollections = useMemo(() => {
    const q = search.trim().toLowerCase();
    let rows = [...collections];
    if (q) {
      rows = rows.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.description || "").toLowerCase().includes(q)
      );
    }
    rows.sort((a, b) => a.name.localeCompare(b.name));
    return rows;
  }, [collections, search]);

  const catalogScopeRows = useMemo(() => {
    return data.catalogs.filter((c) => {
      if (tab === "collection") {
        if (!drillCollectionId) return false;
        return (c.collectionId || "") === drillCollectionId;
      }
      return true;
    });
  }, [data.catalogs, tab, drillCollectionId]);

  const modelOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of catalogScopeRows) {
      const model = String(row.model || "").trim();
      if (model) set.add(model);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [catalogScopeRows]);

  const filteredCatalogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    let rows = catalogScopeRows.filter((c) => {
      if (statusFilter === "ACTIVE" && (c.status || "ACTIVE") !== "ACTIVE") {
        return false;
      }
      if (statusFilter === "DRAFT" && c.status !== "DRAFT") return false;
      if (statusFilter === "ARCHIVED" && c.status !== "ARCHIVED") return false;
      if (modelFilter !== "ALL") {
        const model = String(c.model || "").trim();
        if (modelFilter === "__NONE__") {
          if (model) return false;
        } else if (model !== modelFilter) {
          return false;
        }
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.model || "").toLowerCase().includes(q) ||
        (c.category || "").toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q) ||
        (c.code || "").toLowerCase().includes(q) ||
        (c.status || "").toLowerCase().includes(q)
      );
    });
    rows = [...rows].sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      const aT = a.createdAt ? Date.parse(a.createdAt) : 0;
      const bT = b.createdAt ? Date.parse(b.createdAt) : 0;
      return sortBy === "oldest" ? aT - bT : bT - aT;
    });
    return rows;
  }, [catalogScopeRows, search, statusFilter, modelFilter, sortBy]);

  const showCatalogList =
    tab === "catalogs" || (tab === "collection" && Boolean(drillCollectionId));

  const totalPages = Math.max(1, Math.ceil(filteredCatalogs.length / pageSize));
  const pagedCatalogs = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredCatalogs.slice(start, start + pageSize);
  }, [filteredCatalogs, page]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, modelFilter, sortBy, tab, drillCollectionId]);

  useEffect(() => {
    if (modelFilter === "ALL" || modelFilter === "__NONE__") return;
    if (!modelOptions.includes(modelFilter)) setModelFilter("ALL");
  }, [modelFilter, modelOptions]);

  const openCreateCollection = () => {
    setCollectionName("");
    setCollectionDescription("");
    setCollectionBannerPreview("");
    setPendingCollectionBanner(null);
    setShowCollectionForm(true);
  };

  const onPickCollectionBanner = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file");
      return;
    }
    setPendingCollectionBanner(file);
    setCollectionBannerPreview(URL.createObjectURL(file));
  };

  const uploadExistingCollectionBanner = async (
    row: CollectionRow,
    file: File | null
  ) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file");
      return;
    }
    try {
      setSaving(true);
      setError("");
      const uploaded = await quotationCatalogsApi.uploadCollectionImage(
        row.id,
        file
      );
      const url = uploaded.url || "";
      setData((prev) => ({
        ...prev,
        collections: (prev.collections || []).map((c) =>
          c.id === row.id ? { ...c, coverImage: url } : c
        ),
      }));
      setNotice("Banner image updated");
      window.setTimeout(() => setNotice(""), 1800);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Banner upload failed"
      );
    } finally {
      setSaving(false);
    }
  };

  const saveCollection = async () => {
    if (!collectionName.trim()) {
      setError("Collection name is required");
      return;
    }
    try {
      setSaving(true);
      setError("");
      const created = await quotationCatalogsApi.createCollection({
        name: collectionName.trim(),
        description: collectionDescription.trim(),
      });
      let coverImage = created.coverImage || "";
      if (pendingCollectionBanner) {
        const uploaded = await quotationCatalogsApi.uploadCollectionImage(
          String(created.id),
          pendingCollectionBanner
        );
        coverImage = uploaded.url || coverImage;
      }
      const next: CollectionRow = {
        id: String(created.id),
        name: created.name,
        description: created.description || "",
        coverImage: coverImage || undefined,
        catalogCount: created.catalogCount || 0,
      };
      setData((prev) => ({
        ...prev,
        collections: [next, ...(prev.collections || [])],
      }));
      setShowCollectionForm(false);
      setCollectionBannerPreview("");
      setPendingCollectionBanner(null);
      setNotice("Collection created");
      window.setTimeout(() => setNotice(""), 1800);
      setDrillCollectionId(next.id);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to create collection"
      );
    } finally {
      setSaving(false);
    }
  };

  const reloadBundle = async () => {
    const raw = await quotationCatalogsApi.getBundle();
    setData(normalizeCatalogSettings(raw, { useDefaults: false }));
  };

  const duplicateCollection = async (row: CollectionRow) => {
    try {
      setSaving(true);
      setError("");
      await quotationCatalogsApi.duplicateCollection(row.id);
      await reloadBundle();
      setNotice(`Duplicated “${row.name}”`);
      window.setTimeout(() => setNotice(""), 1800);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to duplicate collection"
      );
    } finally {
      setSaving(false);
    }
  };

  const duplicateCatalog = async (id: string) => {
    try {
      setSaving(true);
      setError("");
      await quotationCatalogsApi.duplicate(id);
      await reloadBundle();
      setNotice("Catalog duplicated");
      window.setTimeout(() => setNotice(""), 1800);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to duplicate catalog"
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteCollection = (row: CollectionRow) => {
    setConfirm({
      title: "Delete collection?",
      message: `Delete “${row.name}”? Catalogs inside will become unassigned (not deleted).`,
      confirmLabel: "Delete collection",
      onConfirm: async () => {
        try {
          setConfirmBusy(true);
          await quotationCatalogsApi.removeCollection(row.id);
          setData((prev) => ({
            ...prev,
            collections: (prev.collections || []).filter((c) => c.id !== row.id),
            catalogs: prev.catalogs.map((c) =>
              c.collectionId === row.id
                ? { ...c, collectionId: null, collectionName: "" }
                : c
            ),
          }));
          if (drillCollectionId === row.id) setDrillCollectionId("");
          setConfirm(null);
          setNotice("Collection deleted");
          window.setTimeout(() => setNotice(""), 1800);
        } catch (err) {
          setError(
            err instanceof ApiError
              ? err.message
              : err instanceof Error
                ? err.message
                : "Failed to delete collection"
          );
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  };

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const formatCreatedAt = (value?: string) => {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const heroCoverRaw =
    (drillCollection?.coverImage || "").trim() ||
    data.catalogs.find(
      (c) =>
        (!drillCollectionId || c.collectionId === drillCollectionId) &&
        c.coverImage
    )?.coverImage ||
    "";
  const heroCover = heroCoverRaw
    ? designAssetUrl(heroCoverRaw)
    : "/images/catalogue/placeholder.jpg";

  const filteredUoms = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.uoms;
    return data.uoms.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.abbreviation.toLowerCase().includes(q)
    );
  }, [data.uoms, search]);

  const resetCatalogForm = () => {
    setFormName("");
    setFormDescription("");
    setFormCode("");
    setFormCategory("");
    setFormCoverImage("");
    setPendingCoverFile(null);
    setFormStatus("ACTIVE");
    setFormAbbr("");
    setFormMargin("0");
    setFormMarginUnit("%");
    setFormDiscount("0");
    setFormDiscountUnit("%");
    setFormTax("");
    setFormHsn("");
    setFormSubCategories([""]);
  };

  const openCreate = () => {
    if (tab === "catalogs") {
      router.push("/settings/quotations/catalogs/new");
      return;
    }
    if (tab === "collection" && drillCollectionId) {
      router.push(
        `/settings/quotations/catalogs/new?collectionId=${encodeURIComponent(drillCollectionId)}`
      );
      return;
    }
    if (tab === "collection") {
      openCreateCollection();
      return;
    }
    setEditingId(null);
    resetCatalogForm();
    setShowForm(true);
  };

  const openEditCatalog = (row: Catalog) => {
    router.push(`/settings/quotations/catalogs/${row.id}`);
  };

  const openEditCatalogInfo = (row: Catalog) => {
    router.push(`/settings/quotations/catalogs/${row.id}/edit`);
  };

  const onPickCoverImage = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file");
      return;
    }
    if (!editingId) {
      setPendingCoverFile(file);
      setFormCoverImage(URL.createObjectURL(file));
      return;
    }
    try {
      setCoverUploading(true);
      setError("");
      const saved = await quotationCatalogsApi.uploadItemImage(editingId, file);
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

  const openEditCategory = (row: Category) => {
    setEditingId(row.id);
    setFormName(row.name);
    setFormDescription(row.description || "");
    setFormAbbr("");
    setFormSubCategories(
      row.subCategories?.length ? [...row.subCategories] : [""]
    );
    setShowForm(true);
  };

  const toggleCategory = (id: string) => {
    setExpandedCategories((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const addSubCategory = async (categoryId: string) => {
    const value = (subDrafts[categoryId] || "").trim();
    if (!value) return;
    const nextCategories = data.categories.map((c) =>
      c.id === categoryId && !(c.subCategories || []).includes(value)
        ? { ...c, subCategories: [...(c.subCategories || []), value] }
        : c
    );
    setSubDrafts((prev) => ({ ...prev, [categoryId]: "" }));
    await persist({ ...data, categories: nextCategories });
  };

  const removeSubCategory = (categoryId: string, sub: string) => {
    const cat = data.categories.find((c) => c.id === categoryId);
    setConfirm({
      title: "Delete sub category?",
      message: `Remove “${sub}” from “${cat?.name || "category"}”?`,
      confirmLabel: "Remove",
      onConfirm: async () => {
        try {
          setConfirmBusy(true);
          const nextCategories = data.categories.map((c) =>
            c.id === categoryId
              ? {
                  ...c,
                  subCategories: (c.subCategories || []).filter((s) => s !== sub),
                  subCategoryImages: Object.fromEntries(
                    Object.entries(c.subCategoryImages || {}).filter(
                      ([key]) => key !== sub
                    )
                  ),
                }
              : c
          );
          await quotationCatalogsApi.updateCategory(categoryId, {
            subCategories:
              nextCategories.find((c) => c.id === categoryId)?.subCategories ||
              [],
            subCategoryImages: Object.fromEntries(
              Object.entries(cat?.subCategoryImages || {}).filter(
                ([key]) => key !== sub
              )
            ),
          });
          setData((prev) => ({ ...prev, categories: nextCategories }));
          setNotice("Sub category removed");
          window.setTimeout(() => setNotice(""), 1800);
          setConfirm(null);
        } catch (err) {
          setError(
            err instanceof ApiError
              ? err.message
              : err instanceof Error
                ? err.message
                : "Failed to remove sub category"
          );
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  };

  const openEditUom = (row: Uom) => {
    setEditingId(row.id);
    setFormName(row.name);
    setFormDescription("");
    setFormAbbr(row.abbreviation);
    setShowForm(true);
  };

  const saveForm = async () => {
    if (!formName.trim()) {
      setError("Name is required");
      return;
    }

    if (tab === "catalogs") {
      const catalogFields = {
        name: formName.trim(),
        code: formCode.trim(),
        category: formCategory.trim(),
        description: formDescription.trim(),
        coverImage: formCoverImage.trim() || undefined,
        status: formStatus,
        margin: Number(formMargin) || 0,
        marginUnit: formMarginUnit,
        discount: Number(formDiscount) || 0,
        discountUnit: formDiscountUnit,
        tax: formTax,
        hsnCode: formHsn.trim(),
      };
      let nextCatalogs = editingId
        ? data.catalogs.map((c) =>
            c.id === editingId ? { ...c, ...catalogFields } : c
          )
        : [
            {
              id: `cat-${Date.now()}`,
              items: 0,
              catalogItems: [],
              ...catalogFields,
              coverImage: pendingCoverFile ? undefined : catalogFields.coverImage,
            },
            ...data.catalogs,
          ];
      await persist({ ...data, catalogs: nextCatalogs });
      if (!editingId && pendingCoverFile) {
        const createdId = nextCatalogs[0]?.id;
        if (createdId) {
          try {
            setCoverUploading(true);
            const saved = await quotationCatalogsApi.uploadItemImage(
              createdId,
              pendingCoverFile
            );
            if (saved?.url) {
              nextCatalogs = nextCatalogs.map((c) =>
                c.id === createdId ? { ...c, coverImage: saved.url } : c
              );
              await persist({ ...data, catalogs: nextCatalogs });
            }
          } finally {
            setCoverUploading(false);
            setPendingCoverFile(null);
          }
        }
      }
    } else if (tab === "uoms") {
      const name = formName.trim();
      const nextUoms = editingId
        ? data.uoms.map((u) =>
            u.id === editingId
              ? {
                  ...u,
                  name,
                  abbreviation: name,
                }
              : u
          )
        : [
            {
              id: `u-${Date.now()}`,
              name,
              abbreviation: name,
            },
            ...data.uoms,
          ];
      await persist({ ...data, uoms: nextUoms });
    }

    setShowForm(false);
    setNotice(editingId ? "Updated successfully" : "Created successfully");
    window.setTimeout(() => setNotice(""), 1800);
};

  const deleteCatalog = (id: string) => {
    const row = data.catalogs.find((c) => c.id === id);
    const itemCount = row?.catalogItems?.length || row?.items || 0;
    setConfirm({
      title: "Delete catalog?",
      message: `Delete “${row?.name || "this catalog"}”? This will permanently remove the catalog and ${itemCount} related item${itemCount === 1 ? "" : "s"}. This cannot be undone.`,
      confirmLabel: "Delete catalog",
      onConfirm: async () => {
        try {
          setConfirmBusy(true);
          setError("");
          const result = await quotationCatalogsApi.remove(id);
          setData((prev) => ({
            ...prev,
            catalogs: prev.catalogs.filter((c) => c.id !== id),
          }));
          const deletedItems =
            typeof result?.deletedItems === "number"
              ? result.deletedItems
              : itemCount;
          setNotice(
            `Catalog deleted${deletedItems ? ` (${deletedItems} item${deletedItems === 1 ? "" : "s"} removed)` : ""}`
          );
          window.setTimeout(() => setNotice(""), 2200);
          setConfirm(null);
        } catch (err) {
          setError(
            err instanceof ApiError
              ? err.message
              : err instanceof Error
                ? err.message
                : "Failed to delete catalog"
          );
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  };

  const deleteCategory = (id: string) => {
    const row = data.categories.find((c) => c.id === id);
    const subCount = row?.subCategories?.length || 0;
    setConfirm({
      title: "Delete category?",
      message: `Delete “${row?.name || "this category"}”?${
        subCount
          ? ` Its ${subCount} sub-categor${subCount === 1 ? "y" : "ies"} will also be removed.`
          : ""
      }`,
      confirmLabel: "Delete category",
      onConfirm: async () => {
        try {
          setConfirmBusy(true);
          await quotationCatalogsApi.removeCategory(id);
          setData((prev) => ({
            ...prev,
            categories: prev.categories.filter((c) => c.id !== id),
          }));
          setNotice("Category deleted");
          window.setTimeout(() => setNotice(""), 1800);
          setConfirm(null);
        } catch (err) {
          setError(
            err instanceof ApiError
              ? err.message
              : err instanceof Error
                ? err.message
                : "Failed to delete category"
          );
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  };

  const deleteUom = (id: string) => {
    const row = data.uoms.find((u) => u.id === id);
    setConfirm({
      title: "Delete UOM?",
      message: `Delete unit “${row?.name || "this UOM"}” (${row?.abbreviation || ""})? Items using this UOM will keep the old text value.`,
      confirmLabel: "Delete UOM",
      onConfirm: async () => {
        try {
          setConfirmBusy(true);
          await quotationCatalogsApi.removeUom(id);
          setData((prev) => ({
            ...prev,
            uoms: prev.uoms.filter((u) => u.id !== id),
          }));
          setNotice("UOM deleted");
          window.setTimeout(() => setNotice(""), 1800);
          setConfirm(null);
        } catch (err) {
          setError(
            err instanceof ApiError
              ? err.message
              : err instanceof Error
                ? err.message
                : "Failed to delete UOM"
          );
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  };

  const setDefaultCatalog = async (id: string) => {
    await persist({
      ...data,
      catalogs: data.catalogs.map((c) => ({
        ...c,
        isDefault: c.id === id,
      })),
    });
  };

  const handleImport = () => {
    setNotice("Import is ready — connect a CSV/Excel file next.");
    window.setTimeout(() => setNotice(""), 2500);
  };

  return (
    <div className="space-y-5">
      <ConfirmDialog
        state={confirm}
        busy={confirmBusy}
        onCancel={() => {
          if (!confirmBusy) setConfirm(null);
        }}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void onCategoryImageFile(e.target.files?.[0] || null)}
      />
      {error && (
        <div className="rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-600">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-700">
          {notice}
          {saving ? " Saving..." : ""}
        </div>
      )}

      <div className="space-y-5">
        <div className="rounded-2xl border border-[#171717]/15 bg-gradient-to-br from-[#171717]/[0.08] via-white to-white p-4 shadow-sm dark:from-[#171717]/10 dark:via-gray-950 dark:to-gray-950 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-3">
              <Link
                href="/settings"
                className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#171717]/25 bg-white text-[#171717] shadow-sm hover:bg-[#171717]/5"
                aria-label="Back to settings"
                title="Back to settings"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M15 18l-6-6 6-6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Link>
              <div>
                <p className="text-xs font-medium text-[#171717]">
                  Settings <span className="text-[#171717]/50">›</span> Catalog
                  Management <span className="text-[#171717]/50">›</span>{" "}
                  {tab === "collection"
                    ? drillCollection
                      ? drillCollection.name
                      : "Collection"
                    : tab === "catalogs"
                      ? "Catalogs"
                      : tab === "uoms"
                        ? "UOMs"
                        : "Pending Approvals"}
                </p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight text-gray-900 dark:text-white/90 sm:text-3xl">
                  Catalog Management
                </h1>
                <p className="mt-1 max-w-xl text-sm text-gray-600 dark:text-gray-400">
                  {tab === "uoms"
                    ? "Manage units of measure used across catalog items and quotations."
                    : tab === "pending"
                      ? "Review catalog or item changes waiting for approval."
                      : tab === "collection" && !drillCollectionId
                        ? "Create a collection, then add catalogs and catalog items inside it."
                        : tab === "collection" && drillCollectionId
                          ? `Catalogs in “${drillCollection?.name || "collection"}”. Open a catalog to manage items.`
                          : "Explore and manage your product catalogs, units, and approvals."}
                </p>
              </div>
            </div>
            {showCatalogList ? (
              <button
                type="button"
                onClick={openCreate}
                className={`inline-flex h-11 items-center gap-2 rounded-xl ${accent.bg} px-4 text-sm font-semibold text-white shadow-md shadow-[#171717]/25 ${accent.bgHover}`}
              >
                <span className="text-lg leading-none">+</span> Create Catalog
              </button>
            ) : tab === "collection" ? (
              <button
                type="button"
                onClick={openCreateCollection}
                className={`inline-flex h-11 items-center gap-2 rounded-xl ${accent.bg} px-4 text-sm font-semibold text-white shadow-md shadow-[#171717]/25 ${accent.bgHover}`}
              >
                <span className="text-lg leading-none">+</span> Create Collection
              </button>
            ) : tab === "uoms" ? (
              <button
                type="button"
                onClick={openCreate}
                className={`inline-flex h-11 items-center gap-2 rounded-xl ${accent.bg} px-4 text-sm font-semibold text-white shadow-md shadow-[#171717]/25 ${accent.bgHover}`}
              >
                <span className="text-lg leading-none">+</span> Add UOM
              </button>
            ) : null}
          </div>

          <div className="mt-4 inline-flex flex-wrap gap-1 rounded-xl border border-[#171717]/15 bg-white/80 p-1 shadow-sm dark:bg-gray-900/60">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setSearch("");
                  setModelFilter("ALL");
                  if (t.id !== "collection") setDrillCollectionId("");
                }}
                className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                  tab === t.id
                    ? `${accent.bg} text-white shadow-sm`
                    : "text-gray-600 hover:bg-[#171717]/10 hover:text-[#171717] dark:text-gray-300"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {showCatalogList ? (
          <>
            {tab === "collection" && drillCollection ? (
              <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-gray-600">
                <button
                  type="button"
                  onClick={() => {
                    setDrillCollectionId("");
                    setModelFilter("ALL");
                  }}
                  className="font-medium text-[#171717] hover:underline"
                >
                  ← Collections
                </button>
                <span className="text-gray-300">/</span>
                <span className="font-semibold text-gray-900">
                  {drillCollection.name}
                </span>
              </div>
            ) : null}
            <div className="relative overflow-hidden rounded-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={heroCover}
                alt=""
                className="h-44 w-full object-cover sm:h-52"
                onError={(e) => {
                  const el = e.currentTarget;
                  if (el.src.includes("/images/catalogue/placeholder.jpg")) {
                    return;
                  }
                  el.src = "/images/catalogue/placeholder.jpg";
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/45 to-black/20" />
              <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-8">
                <h2 className="text-2xl font-semibold text-white sm:text-3xl">
                  {drillCollection
                    ? drillCollection.name
                    : "Premium Interior Catalogs"}
                </h2>
                <p className="mt-2 max-w-lg text-sm text-white/85">
                  {drillCollection
                    ? "Create catalogs here, then open a catalog to add items."
                    : "Discover our curated collection of premium interior products."}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-[#171717]/15 bg-white p-3 shadow-sm dark:border-[#171717]/20 dark:bg-white/[0.03] sm:flex-row sm:items-center">
              <div className="relative min-w-0 flex-1">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#171717]/70">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search catalog..."
                  className={`h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-3 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 ${accent.ring}`}
                />
              </div>
              <select
                value={modelFilter}
                onChange={(e) => setModelFilter(e.target.value)}
                className={`h-11 min-w-[180px] rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 ${accent.ring}`}
                title="Filter by model"
              >
                <option value="ALL">All Models</option>
                <option value="__NONE__">No model</option>
                {modelOptions.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "ALL" | CatalogStatus)
                }
                className={`h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 ${accent.ring}`}
              >
                <option value="ALL">All Status</option>
                <option value="ACTIVE">Active</option>
                <option value="DRAFT">Draft</option>
                <option value="ARCHIVED">Inactive</option>
              </select>
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "newest" | "oldest" | "name")
                }
                className={`h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 ${accent.ring}`}
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="name">Name A–Z</option>
              </select>
            </div>
          </>
        ) : null}
      </div>

      {loading ? (
        <div className="rounded-xl border border-gray-200 bg-white px-4 py-10 text-center text-sm text-gray-500 dark:border-gray-800">
          Loading catalogs…
        </div>
      ) : tab === "collection" && !drillCollectionId ? (
        <div className="space-y-3">
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#171717]/70">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path
                  d="M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search collections..."
              className={`h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-28 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 ${accent.ring}`}
            />
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-400">
              {filteredCollections.length} collection
              {filteredCollections.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800">
            <div className="max-w-full overflow-x-auto">
              <table className="min-w-[960px] w-full border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 bg-[#fafafa] dark:bg-white/[0.03]">
                    {[
                      { label: "#", className: "w-14" },
                      { label: "Banner", className: "w-36" },
                      { label: "Collection", className: "min-w-[200px]" },
                      { label: "Catalogs", className: "w-28" },
                      { label: "Description", className: "min-w-[220px]" },
                      { label: "Actions", className: "w-80 whitespace-nowrap" },
                    ].map((col) => (
                      <th
                        key={col.label}
                        className={`${col.className} px-4 py-3 text-left text-xs font-semibold text-gray-500`}
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredCollections.map((row, index) => {
                    const count =
                      row.catalogCount ??
                      data.catalogs.filter((c) => c.collectionId === row.id)
                        .length;
                    const banner = (row.coverImage || "").trim();
                    const description = (row.description || "").trim();
                    return (
                      <tr
                        key={row.id}
                        className="border-b border-gray-100 align-middle transition-colors hover:bg-gray-50/80 dark:border-white/[0.05] dark:hover:bg-white/[0.02]"
                      >
                        <td className="px-4 py-3.5 text-sm text-gray-500">
                          {index + 1}
                        </td>
                        <td className="px-4 py-3.5">
                          <label
                            className={`group relative inline-block h-14 w-24 cursor-pointer overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-700 ${
                              saving ? "pointer-events-none opacity-60" : ""
                            }`}
                            title={banner ? "Replace banner" : "Add banner"}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={
                                banner
                                  ? designAssetUrl(banner)
                                  : "/images/catalogue/placeholder.jpg"
                              }
                              alt=""
                              className={`h-full w-full object-cover ${
                                banner ? "" : "opacity-60"
                              }`}
                              onError={(e) => {
                                const el = e.currentTarget;
                                if (
                                  el.src.includes(
                                    "/images/catalogue/placeholder.jpg"
                                  )
                                ) {
                                  return;
                                }
                                el.src = "/images/catalogue/placeholder.jpg";
                              }}
                            />
                            <span className="absolute inset-x-0 bottom-0 bg-black/55 py-1 text-center text-[10px] font-semibold tracking-wide text-white opacity-0 transition group-hover:opacity-100">
                              {banner ? "Replace" : "Add"}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              disabled={saving}
                              onChange={(e) =>
                                void uploadExistingCollectionBanner(
                                  row,
                                  e.target.files?.[0] || null
                                )
                              }
                            />
                          </label>
                        </td>
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => {
                              setDrillCollectionId(row.id);
                              setModelFilter("ALL");
                            }}
                            className="group min-w-0 text-left"
                          >
                            <p className="text-sm font-semibold text-gray-900 group-hover:underline dark:text-white/90">
                              {row.name}
                            </p>
                            <p className="mt-0.5 text-xs text-gray-500">
                              Open to manage catalogs
                            </p>
                          </button>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center whitespace-nowrap rounded-md bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                            {count} {count === 1 ? "Catalog" : "Catalogs"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="line-clamp-2 max-w-sm text-sm text-gray-600 dark:text-gray-300">
                            {description || "No description"}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-nowrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setDrillCollectionId(row.id);
                                setModelFilter("ALL");
                              }}
                              className={`inline-flex h-8 shrink-0 items-center rounded-lg ${accent.bg} px-3 text-xs font-semibold text-white ${accent.bgHover}`}
                            >
                              Open
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                router.push(
                                  `/settings/quotations/catalogs/new?collectionId=${encodeURIComponent(row.id)}`
                                )
                              }
                              className="inline-flex h-8 shrink-0 items-center rounded-lg border border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 hover:bg-gray-50"
                            >
                              + Catalog
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void duplicateCollection(row)}
                              className="inline-flex h-8 shrink-0 items-center rounded-lg border border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                            >
                              Duplicate
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteCollection(row)}
                              className="inline-flex h-8 shrink-0 items-center rounded-lg border border-red-200 bg-white px-3 text-xs font-medium text-red-600 hover:bg-red-50"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredCollections.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-14 text-center"
                      >
                        <p className="text-sm font-medium text-gray-800 dark:text-white/90">
                          {search.trim()
                            ? "No collections match your search"
                            : "No collections yet"}
                        </p>
                        <p className="mt-1 text-sm text-gray-500">
                          {search.trim()
                            ? "Try a different name or clear the search."
                            : "Create a collection (e.g. Kitchen Collection), then add catalogs inside it."}
                        </p>
                        {!search.trim() ? (
                          <button
                            type="button"
                            onClick={openCreateCollection}
                            className={`mt-4 inline-flex h-10 items-center gap-1.5 rounded-xl ${accent.bg} px-4 text-sm font-semibold text-white ${accent.bgHover}`}
                          >
                            <span className="text-base leading-none">+</span>
                            Create Collection
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : showCatalogList ? (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800">
          <div className="max-w-full overflow-x-auto">
            <table className="min-w-[1280px] w-full border-collapse">
              <thead>
                <tr className="border-b border-gray-100 bg-[#fafafa] dark:bg-white/[0.03]">
                  {[
                    { label: "#", className: "w-14" },
                    { label: "Catalog", className: "min-w-[200px]" },
                    { label: "Cover Image", className: "w-32" },
                    { label: "Items", className: "w-28" },
                    { label: "Model", className: "w-36" },
                    { label: "Area", className: "w-28" },
                    {
                      label: "PER SQ FT/QTY/PRICE",
                      className: "w-40",
                    },
                    { label: "Description", className: "min-w-[200px]" },
                    { label: "Status", className: "w-28" },
                    { label: "Created At", className: "w-40" },
                    { label: "Actions", className: "w-36" },
                  ].map((col) => (
                    <th
                      key={col.label}
                      className={`${col.className} px-4 py-3 text-left text-xs font-semibold text-gray-500`}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pagedCatalogs.map((row, index) => {
                  const catalogItems = row.catalogItems || [];
                  const itemCount = catalogItems.length || row.items || 0;
                  const cover = row.coverImage || "";
                  const modelLabel = (row.model || "").trim() || "—";
                  const totalPrice = catalogItems.reduce((sum, item) => {
                    const nested = Array.isArray(item.descriptionItems)
                      ? item.descriptionItems
                      : [];
                    const nestedTotal = nested.reduce(
                      (s, r) => s + (Number(r.price) || 0),
                      0
                    );
                    const itemPrice = Number(item.price) || 0;
                    return (
                      sum +
                      (itemPrice > 0
                        ? itemPrice
                        : nestedTotal > 0
                          ? nestedTotal
                          : 0)
                    );
                  }, 0);
                  const active = (row.status || "ACTIVE") === "ACTIVE";
                  const inactive =
                    row.status === "ARCHIVED" || row.status === "DRAFT";
                  return (
                    <tr
                      key={row.id}
                      className="border-b border-gray-100 align-middle dark:border-white/[0.05]"
                    >
                      <td className="px-4 py-4 text-sm text-gray-500">
                        {(page - 1) * pageSize + index + 1}
                      </td>
                      <td className="px-4 py-4">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-900 dark:text-white/90">
                            {row.name}
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-xs text-gray-500">
                            {row.code
                              ? `${row.code}${row.isDefault ? " · Default" : ""}`
                              : row.isDefault
                                ? "Default catalog"
                                : "Interior catalog"}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="h-14 w-20 overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-700">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={
                              cover
                                ? designAssetUrl(cover)
                                : "/images/catalogue/placeholder.jpg"
                            }
                            alt=""
                            className={`h-full w-full object-cover ${
                              cover ? "" : "opacity-60"
                            }`}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center whitespace-nowrap rounded-md bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                          {itemCount} {itemCount === 1 ? "Item" : "Items"}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm font-medium text-gray-800 dark:text-gray-200">
                        {modelLabel}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-700 dark:text-gray-300">
                        {Number(row.areaSize) > 0
                          ? `${Number(row.areaSize).toLocaleString("en-IN")} ${String(
                              row.areaUnit || "sq.ft"
                            ).trim()}`
                          : "—"}
                      </td>
                      <td className="px-4 py-4 text-sm font-semibold text-gray-900 dark:text-white/90">
                        {itemCount === 0
                          ? "—"
                          : `total ${totalPrice.toLocaleString("en-IN")}`}
                      </td>
                      <td className="px-4 py-4">
                        <p className="line-clamp-2 max-w-xs text-sm text-gray-600 dark:text-gray-300">
                          {row.description || "No description"}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                            active
                              ? "bg-emerald-50 text-emerald-700"
                              : inactive
                                ? "bg-red-50 text-red-600"
                                : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              active ? "bg-emerald-500" : "bg-red-500"
                            }`}
                          />
                          {active
                            ? "Active"
                            : row.status === "DRAFT"
                              ? "Draft"
                              : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-300">
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            className="text-gray-400"
                          >
                            <rect
                              x="3"
                              y="5"
                              width="18"
                              height="16"
                              rx="2"
                              stroke="currentColor"
                              strokeWidth="1.8"
                            />
                            <path
                              d="M3 10h18M8 3v4M16 3v4"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                            />
                          </svg>
                          {formatCreatedAt(row.createdAt)}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            title="View"
                            onClick={() => openEditCatalog(row)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
                          >
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                            >
                              <path
                                d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"
                                stroke="currentColor"
                                strokeWidth="1.8"
                              />
                              <circle
                                cx="12"
                                cy="12"
                                r="3"
                                stroke="currentColor"
                                strokeWidth="1.8"
                              />
                            </svg>
                          </button>
                          <button
                            type="button"
                            title="Edit"
                            onClick={() => openEditCatalogInfo(row)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
                          >
                            <svg
                              width="15"
                              height="15"
                              viewBox="0 0 24 24"
                              fill="none"
                            >
                              <path
                                d="M4 20h4l10.5-10.5a2.1 2.1 0 00-3-3L5 17v3z"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinejoin="round"
                              />
                              <path
                                d="M13.5 6.5l3 3"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                              />
                            </svg>
                          </button>
                          <button
                            type="button"
                            title="Duplicate"
                            disabled={saving}
                            onClick={() => void duplicateCatalog(row.id)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                          >
                            <svg
                              width="15"
                              height="15"
                              viewBox="0 0 24 24"
                              fill="none"
                            >
                              <rect
                                x="8"
                                y="8"
                                width="11"
                                height="11"
                                rx="1.5"
                                stroke="currentColor"
                                strokeWidth="1.8"
                              />
                              <path
                                d="M5 15V6.5A1.5 1.5 0 016.5 5H15"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                              />
                            </svg>
                          </button>
                          <button
                            type="button"
                            title="Delete"
                            onClick={() => deleteCatalog(row.id)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 bg-red-50 text-red-500 hover:bg-red-100"
                          >
                            <svg
                              width="15"
                              height="15"
                              viewBox="0 0 24 24"
                              fill="none"
                            >
                              <path
                                d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                              />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {pagedCatalogs.length === 0 && (
                  <tr>
                    <td
                      colSpan={10}
                      className="px-4 py-14 text-center text-sm text-gray-500"
                    >
                      No catalogs found. Create your first catalog to get
                      started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.06]">
            <p className="text-sm text-gray-500">
              Showing{" "}
              {filteredCatalogs.length === 0
                ? "0"
                : `${(page - 1) * pageSize + 1}–${Math.min(
                    page * pageSize,
                    filteredCatalogs.length
                  )}`}{" "}
              of {filteredCatalogs.length} catalogs.
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 disabled:opacity-40"
              >
                ‹
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .slice(0, 5)
                .map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPage(n)}
                    className={`inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm font-medium ${
                      page === n
                        ? `${accent.bg} text-white`
                        : "border border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 disabled:opacity-40"
              >
                ›
              </button>
            </div>
          </div>
        </div>

      ) : tab === "uoms" ? (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="max-w-full overflow-x-auto">
            <Table>
              <TableHeader className="border-b border-gray-100 bg-gray-50 dark:border-white/[0.05] dark:bg-white/[0.02]">
                <TableRow>
                  <TableCell
                    isHeader
                    className="px-4 py-3 text-start text-theme-xs font-medium text-gray-500"
                  >
                    S.no.
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3 text-start text-theme-xs font-medium text-gray-500"
                  >
                    Name
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-4 py-3 text-end text-theme-xs font-medium text-gray-500"
                  >
                    Action
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUoms.map((row, index) => (
                  <TableRow
                    key={row.id}
                    className="border-b border-gray-100 dark:border-white/[0.04]"
                  >
                    <TableCell className="px-4 py-3.5 text-sm text-gray-600 dark:text-gray-400">
                      {index + 1}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-sm font-medium text-gray-800 dark:text-white/90">
                      {row.name}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-end">
                      <button
                        type="button"
                        onClick={() => deleteUom(row.id)}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${accent.text} hover:bg-[#171717]/10`}
                        aria-label={`Delete ${row.name}`}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                        >
                          <path
                            d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredUoms.length === 0 && (
                  <TableRow>
                    <TableCell className="px-4 py-12 text-center text-sm text-gray-500">
                      No UOMs yet. Click + UOM to add one.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-gray-200 bg-white px-6 py-16 text-center dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#171717]/10 text-[#171717]">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path
                d="M9 11l3 3L22 4"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            No pending approvals
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
            Catalog or item changes that need manager approval will appear here.
          </p>
        </div>
      )}

      

      {showCollectionForm ? (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-900">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
                Create Collection
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowCollectionForm(false);
                  setCollectionBannerPreview("");
                  setPendingCollectionBanner(null);
                }}
                className="text-gray-400 hover:text-gray-600"
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <div>
              <Label>
                Name<span className={accent.text}>*</span>
              </Label>
              <input
                type="text"
                value={collectionName}
                onChange={(e) => setCollectionName(e.target.value)}
                className={fieldClass}
                placeholder="e.g. Kitchen Collection"
              />
            </div>
            <div className="mt-4">
              <Label>Description</Label>
              <textarea
                value={collectionDescription}
                onChange={(e) => setCollectionDescription(e.target.value)}
                rows={3}
                className={`w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm ${accent.ring}`}
                placeholder="Optional"
              />
            </div>
            <div className="mt-4">
              <Label>Banner image</Label>
              <div className="mt-2 flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    collectionBannerPreview ||
                    "/images/catalogue/placeholder.jpg"
                  }
                  alt=""
                  className="h-16 w-28 rounded-md border border-gray-200 object-cover"
                />
                <div className="flex flex-col gap-1">
                  <label className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-gray-200 px-3 text-xs font-medium text-gray-700 hover:bg-gray-50">
                    {collectionBannerPreview ? "Replace" : "Upload"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        onPickCollectionBanner(e.target.files?.[0] || null)
                      }
                    />
                  </label>
                  {collectionBannerPreview ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPendingCollectionBanner(null);
                        setCollectionBannerPreview("");
                      }}
                      className="text-left text-xs font-medium text-error-500 hover:underline"
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowCollectionForm(false);
                  setCollectionBannerPreview("");
                  setPendingCollectionBanner(null);
                }}
                className={`inline-flex h-10 items-center justify-center rounded-lg border ${accent.border} bg-white px-4 text-sm font-medium ${accent.text} hover:bg-[#171717]/5`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void saveCollection()}
                disabled={saving || !collectionName.trim()}
                className={`inline-flex h-10 items-center justify-center rounded-lg ${accent.bg} px-4 text-sm font-medium text-white disabled:opacity-60 ${accent.bgHover}`}
              >
                {saving ? "Saving..." : "Create"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {showForm && tab === "uoms" ? (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-900">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
                {editingId ? "Edit" : "Create"} UOM
              </h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-gray-400 hover:text-gray-600"
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <div>
              <Label>
                Name<span className={accent.text}>*</span>
              </Label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className={fieldClass}
                placeholder="Enter UOM name"
              />
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className={`inline-flex h-10 items-center justify-center rounded-lg border ${accent.border} bg-white px-4 text-sm font-medium ${accent.text} hover:bg-[#171717]/5`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void saveForm()}
                disabled={saving || !formName.trim()}
                className={`inline-flex h-10 items-center justify-center rounded-lg ${accent.bg} px-4 text-sm font-medium text-white disabled:opacity-60 ${accent.bgHover}`}
              >
                {saving ? "Saving..." : editingId ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </div>
      ) : null}    </div>
  );
}
