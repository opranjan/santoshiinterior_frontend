"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";
import Label from "@/components/form/Label";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError } from "@/lib/api";
import { quotationCatalogsApi, vendorsApi, type VendorDto } from "@/services/crmApi";
import {
  findCatalog,
  normalizeCatalogSettings,
  type CatalogDescriptionItem,
  type CatalogItem,
  type CatalogItemBom,
  type CatalogPriceType,
  type CatalogRecord,
  type QuotationCatalogSettings,
} from "@/lib/quotationCatalogDefaults";
import BomModal from "@/components/settings/BomModal";
import { designAssetUrl } from "@/lib/designAssets";

function emptyDescriptionItem(): CatalogDescriptionItem {
  return {
    id: `desc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: "",
    description: "",
    price: 0,
    warranty: "",
  };
}

type SpecRow = { id: string; key: string; value: string };

type SpecExtra = {
  specs: SpecRow[];
  priceNotes: string;
  detailedDescription: string;
  internalNotes: string;
  status: "ACTIVE" | "DRAFT";
};

function emptySpecRow(): SpecRow {
  return {
    id: `spec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    key: "",
    value: "",
  };
}

function parseSpecExtra(raw?: string): SpecExtra {
  const fallback: SpecExtra = {
    specs: [],
    priceNotes: "",
    detailedDescription: "",
    internalNotes: "",
    status: "ACTIVE",
  };
  if (!raw?.trim()) return fallback;
  try {
    const parsed = JSON.parse(raw) as Partial<SpecExtra> & {
      legacy?: string;
    };
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return {
        specs: Array.isArray(parsed.specs)
          ? parsed.specs.map((s) => ({
              id: s.id || emptySpecRow().id,
              key: s.key || "",
              value: s.value || "",
            }))
          : [],
        priceNotes: String(parsed.priceNotes || ""),
        detailedDescription: String(
          parsed.detailedDescription || parsed.legacy || ""
        ),
        internalNotes: String(parsed.internalNotes || ""),
        status: parsed.status === "DRAFT" ? "DRAFT" : "ACTIVE",
      };
    }
  } catch {
    /* plain text legacy */
  }
  return { ...fallback, detailedDescription: raw };
}

function encodeSpecExtra(extra: SpecExtra): string {
  const specs = extra.specs.filter((s) => s.key.trim() || s.value.trim());
  if (
    !specs.length &&
    !extra.priceNotes.trim() &&
    !extra.detailedDescription.trim() &&
    !extra.internalNotes.trim() &&
    extra.status === "ACTIVE"
  ) {
    return "";
  }
  return JSON.stringify({
    specs,
    priceNotes: extra.priceNotes.trim(),
    detailedDescription: extra.detailedDescription.trim(),
    internalNotes: extra.internalNotes.trim(),
    status: extra.status,
  });
}

function parseWarranty(raw?: string): { duration: string; unit: string } {
  const m = String(raw || "")
    .trim()
    .match(/^(\d+)\s*(.*)$/);
  if (!m) return { duration: "", unit: "Years" };
  const unit = (m[2] || "Years").trim() || "Years";
  return { duration: m[1], unit };
}

const accent = {
  text: "text-[#171717]",
  border: "border-[#171717]",
  bg: "bg-[#171717]",
  bgHover: "hover:bg-[#0a0a0a]",
  underline: "bg-[#171717]",
  ring: "focus:border-[#171717] focus:ring-[#171717]/15",
};

const fieldClass = `h-11 w-full rounded-lg border border-gray-300 bg-white px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 ${accent.ring}`;
const requiredEmptyClass =
  "h-11 w-full rounded-lg border border-red-400 bg-white px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-hidden focus:ring-3 focus:border-red-400 focus:ring-red-400/15 dark:bg-gray-900 dark:text-white/90";
const unitSelectClass =
  "h-11 w-[72px] shrink-0 rounded-r-lg border border-l-0 border-gray-300 bg-gray-50 px-2 text-sm text-gray-700 focus:outline-hidden dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300";

const TAX_OPTIONS = [
  "",
  "GST 0%",
  "GST 5%",
  "GST 12%",
  "GST 18%",
  "GST 28%",
];

type Props = {
  catalogId: string;
  /**
   * When set, render Add/Edit Item as a full page (not a dialog).
   * Use `"new"` to create, or an item id to edit.
   */
  itemFormId?: string;
};

function PlusMiniButton({
  onClick,
  label,
}: {
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="inline-flex h-5 w-5 items-center justify-center rounded text-[#171717] hover:bg-[#171717]/10"
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 5v14M5 12h14"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}

export default function CatalogDetail({ catalogId, itemFormId }: Props) {
  const router = useRouter();
  const formPage = itemFormId !== undefined;
  const [catalog, setCatalog] = useState<CatalogRecord | null>(null);
  const [settings, setSettings] = useState<QuotationCatalogSettings | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [itemStatusFilter, setItemStatusFilter] = useState<
    "ALL" | "ACTIVE" | "DRAFT"
  >("ALL");
  const [itemPage, setItemPage] = useState(1);
  const itemPageSize = 10;
  const [showForm, setShowForm] = useState(formPage);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [triedSubmit, setTriedSubmit] = useState(false);
  const [bomTarget, setBomTarget] = useState<CatalogItem | null>(null);
  const [bomDraft, setBomDraft] = useState<CatalogItemBom | undefined>(
    undefined
  );

  const [formName, setFormName] = useState("");
  const [formCode, setFormCode] = useState("");
  const [formCategory, setFormCategory] = useState("");
  const [formSubCategory, setFormSubCategory] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formSpecification, setFormSpecification] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formQty, setFormQty] = useState("");
  const [formUom, setFormUom] = useState("");
  const [formImageUrl, setFormImageUrl] = useState("");
  const [imageUploading, setImageUploading] = useState(false);
  const [formMargin, setFormMargin] = useState("0");
  const [formMarginUnit, setFormMarginUnit] = useState<"%" | "INR">("%");
  const [formDiscount, setFormDiscount] = useState("0");
  const [formDiscountUnit, setFormDiscountUnit] = useState<"%" | "INR">("%");
  const [formTax, setFormTax] = useState("");
  const [formHsn, setFormHsn] = useState("");
  const [formBom, setFormBom] = useState<CatalogItemBom | undefined>(
    undefined
  );
  const [formModel, setFormModel] = useState("");
  const [formWarranty, setFormWarranty] = useState("");
  const [formWarrantyDuration, setFormWarrantyDuration] = useState("");
  const [formWarrantyUnit, setFormWarrantyUnit] = useState("Years");
  const [formSku, setFormSku] = useState("");
  const [formPriceType, setFormPriceType] =
    useState<CatalogPriceType>("FIXED");
  const [formPriceNotes, setFormPriceNotes] = useState("");
  const [formDetailedDescription, setFormDetailedDescription] = useState("");
  const [formInternalNotes, setFormInternalNotes] = useState("");
  const [formItemStatus, setFormItemStatus] = useState<"ACTIVE" | "DRAFT">(
    "ACTIVE"
  );
  const [formSpecs, setFormSpecs] = useState<SpecRow[]>([]);
  const [formImages, setFormImages] = useState<
    Array<{ imageUrl: string; isPrimary?: boolean }>
  >([]);
  const [formDescriptionItems, setFormDescriptionItems] = useState<
    CatalogDescriptionItem[]
  >([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [quickAdd, setQuickAdd] = useState<
    null | "category" | "subCategory" | "uom"
  >(null);
  const [quickName, setQuickName] = useState("");
  const [quickAbbr, setQuickAbbr] = useState("");
  const [quickBusy, setQuickBusy] = useState(false);
  const [vendors, setVendors] = useState<VendorDto[]>([]);
  const [formVendorId, setFormVendorId] = useState("");

  const items = catalog?.catalogItems || [];
  const categories = settings?.categories || [];
  const uoms = settings?.uoms || [];
  const subCategoryOptions = useMemo(() => {
    const match = categories.find(
      (c) => c.name.toLowerCase() === formCategory.trim().toLowerCase()
    );
    return match?.subCategories || [];
  }, [categories, formCategory]);

  const descriptionItemsTotal = formDescriptionItems.reduce(
    (sum, row) => sum + (Number(row.price) || 0),
    0
  );
  const missingName = !formName.trim();
  const missingUom = !formUom.trim();
  const missingPrice =
    formPrice.trim() === "" && !(descriptionItemsTotal > 0);
  const canSubmit = !missingName && !missingUom && !missingPrice;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError("");
        let raw: unknown = null;
        try {
          const [bundle, vendorData] = await Promise.all([
            quotationCatalogsApi.getBundle(),
            vendorsApi.list({ limit: 200 }).catch(() => ({ items: [] as VendorDto[] })),
          ]);
          raw = bundle;
          if (!cancelled) setVendors(vendorData.items || []);
        } catch (err) {
          throw err instanceof Error
            ? err
            : new Error("Failed to load catalog");
        }
        if (cancelled) return;

        const normalized = normalizeCatalogSettings(raw, { useDefaults: false });
        const found = findCatalog(normalized, catalogId);

        setSettings(normalized);
        setCatalog(found);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load catalog"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [catalogId]);

  useEffect(() => {
    if (!formPage || !catalog || loading) return;
    if (itemFormId === "new") {
      setEditingId(null);
      setFormName("");
      setFormCode("");
      setFormCategory("");
      setFormSubCategory("");
      setFormDescription("");
      setFormSpecification("");
      setFormModel("");
      setFormWarranty("");
      setFormWarrantyDuration("");
      setFormWarrantyUnit("Years");
      setFormSku("");
      setFormPriceType("FIXED");
      setFormPriceNotes("");
      setFormDetailedDescription("");
      setFormInternalNotes("");
      setFormItemStatus("ACTIVE");
      setFormSpecs([
        emptySpecRow(),
        emptySpecRow(),
        emptySpecRow(),
        emptySpecRow(),
      ]);
      setFormImages([]);
      setFormDescriptionItems([]);
      setFormPrice("");
      setFormUom(
        (settings?.uoms?.[0]?.abbreviation ||
          settings?.uoms?.[0]?.name ||
          "Unit") as string
      );
      setFormImageUrl("");
      setFormMargin("0");
      setFormMarginUnit("%");
      setFormDiscount("0");
      setFormDiscountUnit("%");
      setFormTax("");
      setFormHsn("");
      setFormBom(undefined);
      setFormVendorId("");
      setTriedSubmit(false);
      setShowForm(true);
      return;
    }
    const item = (catalog.catalogItems || []).find((i) => i.id === itemFormId);
    if (!item) {
      setError("Item not found");
      return;
    }
    const extra = parseSpecExtra(item.specification);
    const warranty = parseWarranty(item.warranty);
    setEditingId(item.id);
    setFormName(item.name);
    setFormCode(item.code);
    setFormCategory(item.category);
    setFormSubCategory(item.subCategory || "");
    setFormDescription(item.description);
    setFormSpecification(item.specification || "");
    setFormModel(item.model || "");
    setFormWarranty(item.warranty || "");
    setFormWarrantyDuration(warranty.duration);
    setFormWarrantyUnit(warranty.unit || "Years");
    setFormSku(item.sku || item.code || "");
    setFormPriceType(item.priceType || "FIXED");
    setFormVendorId(item.vendorId || "");
    setFormPriceNotes(extra.priceNotes);
    setFormDetailedDescription(extra.detailedDescription);
    setFormInternalNotes(extra.internalNotes);
    setFormItemStatus(extra.status);
    setFormSpecs(
      extra.specs.length
        ? extra.specs
        : [emptySpecRow(), emptySpecRow(), emptySpecRow(), emptySpecRow()]
    );
    const imgs = item.images?.length
      ? item.images.map((img, i) => ({
          imageUrl: img.imageUrl,
          isPrimary: Boolean(img.isPrimary) || i === 0,
        }))
      : item.imageUrl
        ? [{ imageUrl: item.imageUrl, isPrimary: true }]
        : [];
    setFormImages(imgs);
    setFormDescriptionItems(
      Array.isArray(item.descriptionItems)
        ? item.descriptionItems.map((row) => ({
            id: row.id || emptyDescriptionItem().id,
            name: row.name || "",
            description: row.description || "",
            imageUrl: row.imageUrl,
            price: Number(row.price) || 0,
            warranty: row.warranty || "",
          }))
        : []
    );
    setFormPrice(String(item.price));
    setFormQty(Number(item.qty) > 0 ? String(item.qty) : "");
    setFormUom(item.uom || item.unit || "");
    setFormImageUrl(item.imageUrl || imgs[0]?.imageUrl || "");
    setFormMargin(String(item.margin ?? 0));
    setFormMarginUnit(item.marginUnit || "%");
    setFormDiscount(String(item.discount ?? 0));
    setFormDiscountUnit(item.discountUnit || "%");
    setFormTax(item.tax || "");
    setFormHsn(item.hsnCode || "");
    setFormBom(item.bom);
    setTriedSubmit(false);
    setShowForm(true);
  }, [formPage, catalog, itemFormId, loading, settings?.uoms]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      const extra = parseSpecExtra(i.specification);
      if (itemStatusFilter !== "ALL" && extra.status !== itemStatusFilter) {
        return false;
      }
      if (!q) return true;
      const nestedHit = Array.isArray(i.descriptionItems)
        ? i.descriptionItems.some(
            (row) =>
              (row.name || "").toLowerCase().includes(q) ||
              (row.description || "").toLowerCase().includes(q)
          )
        : false;
      return (
        i.name.toLowerCase().includes(q) ||
        i.code.toLowerCase().includes(q) ||
        (i.sku || "").toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        (i.model || "").toLowerCase().includes(q) ||
        (i.vendorName || "").toLowerCase().includes(q) ||
        i.uom.toLowerCase().includes(q) ||
        nestedHit
      );
    });
  }, [items, search, itemStatusFilter]);

  const itemTotalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / itemPageSize)
  );
  const pagedItems = useMemo(() => {
    const start = (itemPage - 1) * itemPageSize;
    return filteredItems.slice(start, start + itemPageSize);
  }, [filteredItems, itemPage]);

  useEffect(() => {
    setItemPage(1);
  }, [search, itemStatusFilter]);

  useEffect(() => {
    if (itemPage > itemTotalPages) setItemPage(itemTotalPages);
  }, [itemPage, itemTotalPages]);

  const priceTypeMeta = (type?: CatalogPriceType) => {
    switch (type) {
      case "PER_SQ_FT":
        return { label: "Per SQ FT", className: "bg-sky-50 text-sky-700" };
      case "PER_QTY":
        return { label: "Per Unit", className: "bg-violet-50 text-violet-700" };
      case "TOTAL":
        return { label: "Total", className: "bg-amber-50 text-amber-700" };
      default:
        return { label: "Fixed", className: "bg-emerald-50 text-emerald-700" };
    }
  };

  const persistCatalog = async (nextCatalog: CatalogRecord) => {
    const base = settings || normalizeCatalogSettings(null);
    const exists = base.catalogs.some((c) => c.id === nextCatalog.id);
    const nextSettings: QuotationCatalogSettings = {
      ...base,
      catalogs: exists
        ? base.catalogs.map((c) =>
            c.id === nextCatalog.id ? nextCatalog : c
          )
        : [nextCatalog, ...base.catalogs],
    };
    setSettings(nextSettings);
    setCatalog(nextCatalog);
    try {
      setSaving(true);
      setError("");
      await quotationCatalogsApi.saveBundle(nextSettings);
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

  const resetForm = () => {
    setFormName("");
    setFormCode("");
    setFormCategory("");
    setFormSubCategory("");
    setFormDescription("");
    setFormSpecification("");
    setFormModel("");
    setFormWarranty("");
    setFormWarrantyDuration("");
    setFormWarrantyUnit("Years");
    setFormSku("");
    setFormPriceType("FIXED");
    setFormPriceNotes("");
    setFormDetailedDescription("");
    setFormInternalNotes("");
    setFormItemStatus("ACTIVE");
    setFormSpecs([
      emptySpecRow(),
      emptySpecRow(),
      emptySpecRow(),
      emptySpecRow(),
    ]);
    setFormImages([]);
    setFormDescriptionItems([]);
    setFormPrice("");
    setFormQty("");
    setFormUom(uoms[0]?.abbreviation || uoms[0]?.name || "Unit");
    setFormImageUrl("");
    setFormMargin("0");
    setFormMarginUnit("%");
    setFormDiscount("0");
    setFormDiscountUnit("%");
    setFormTax("");
    setFormHsn("");
    setFormBom(undefined);
    setFormVendorId("");
    setShowAdvanced(false);
    setTriedSubmit(false);
  };

  const openCreate = () => {
    if (!formPage) {
      router.push(`/settings/quotations/catalogs/${catalogId}/items/new`);
      return;
    }
    setEditingId(null);
    resetForm();
    setFormDescriptionItems([]);
    setShowForm(true);
  };

  const addDescriptionItemFromCatalog = (source: CatalogItem) => {
    setFormDescriptionItems((prev) => [
      ...prev,
      {
        id: emptyDescriptionItem().id,
        name: source.name || "",
        description: source.description || source.specification || "",
        imageUrl: source.imageUrl,
        price: Number(source.price) || 0,
        warranty: "",
      },
    ]);
  };

  const openEdit = (item: CatalogItem) => {
    if (!formPage) {
      router.push(
        `/settings/quotations/catalogs/${catalogId}/items/${item.id}`
      );
      return;
    }
    const extra = parseSpecExtra(item.specification);
    const warranty = parseWarranty(item.warranty);
    setEditingId(item.id);
    setFormName(item.name);
    setFormCode(item.code);
    setFormCategory(item.category);
    setFormSubCategory(item.subCategory || "");
    setFormDescription(item.description);
    setFormSpecification(item.specification || "");
    setFormModel(item.model || "");
    setFormWarranty(item.warranty || "");
    setFormWarrantyDuration(warranty.duration);
    setFormWarrantyUnit(warranty.unit || "Years");
    setFormSku(item.sku || item.code || "");
    setFormPriceType(item.priceType || "FIXED");
    setFormVendorId(item.vendorId || "");
    setFormPriceNotes(extra.priceNotes);
    setFormDetailedDescription(extra.detailedDescription);
    setFormInternalNotes(extra.internalNotes);
    setFormItemStatus(extra.status);
    setFormSpecs(
      extra.specs.length
        ? extra.specs
        : [emptySpecRow(), emptySpecRow(), emptySpecRow(), emptySpecRow()]
    );
    const imgs =
      item.images?.length
        ? item.images.map((img, i) => ({
            imageUrl: img.imageUrl,
            isPrimary: Boolean(img.isPrimary) || i === 0,
          }))
        : item.imageUrl
          ? [{ imageUrl: item.imageUrl, isPrimary: true }]
          : [];
    setFormImages(imgs);
    setFormDescriptionItems(
      Array.isArray(item.descriptionItems)
        ? item.descriptionItems.map((row) => ({
            id: row.id || emptyDescriptionItem().id,
            name: row.name || "",
            description: row.description || "",
            imageUrl: row.imageUrl,
            price: Number(row.price) || 0,
            warranty: row.warranty || "",
          }))
        : []
    );
    setFormPrice(String(item.price));
    setFormQty(Number(item.qty) > 0 ? String(item.qty) : "");
    setFormUom(item.uom || item.unit || "");
    setFormImageUrl(item.imageUrl || imgs[0]?.imageUrl || "");
    setFormMargin(String(item.margin ?? 0));
    setFormMarginUnit(item.marginUnit || "%");
    setFormDiscount(String(item.discount ?? 0));
    setFormDiscountUnit(item.discountUnit || "%");
    setFormTax(item.tax || "");
    setFormHsn(item.hsnCode || "");
    setFormBom(item.bom);
    setShowAdvanced(
      Boolean(item.margin || item.discount || item.tax || item.hsnCode)
    );
    setTriedSubmit(false);
    setShowForm(true);
  };

  const openBomForItem = (item: CatalogItem) => {
    setBomTarget(item);
    setBomDraft(item.bom);
  };

  const openBomFromForm = () => {
    const draftItem: CatalogItem = {
      id: editingId || `draft-${Date.now()}`,
      name: formName.trim() || "Untitled item",
      code: formCode.trim(),
      category: formCategory.trim(),
      description: formDescription.trim() || formSpecification.trim(),
      price: Number(formPrice) || 0,
      uom: formUom.trim() || "NOS",
      bom: formBom,
    };
    setBomTarget(draftItem);
    setBomDraft(formBom);
  };

  const saveBom = async (bom: CatalogItemBom) => {
    if (!bomTarget) return;

    if (
      showForm &&
      (bomTarget.id === editingId || bomTarget.id.startsWith("draft-"))
    ) {
      setFormBom(bom);
      setBomTarget(null);
      setNotice("BOM saved to item form");
      window.setTimeout(() => setNotice(""), 1800);
      return;
    }

    if (!catalog) return;
    const exists = items.some((i) => i.id === bomTarget.id);
    const nextItem: CatalogItem = { ...bomTarget, bom };
    try {
      setSaving(true);
      if (exists) {
        await quotationCatalogsApi.updateItem(catalog.id, bomTarget.id, nextItem);
      } else {
        await quotationCatalogsApi.saveItem(catalog.id, {
          ...nextItem,
          id: undefined,
        });
      }
      const nextItems = exists
        ? items.map((i) => (i.id === bomTarget.id ? nextItem : i))
        : [nextItem, ...items];
      setCatalog({
        ...catalog,
        catalogItems: nextItems,
        items: nextItems.length,
      });
      setBomTarget(null);
      setNotice("BOM saved");
      window.setTimeout(() => setNotice(""), 1800);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to save BOM"
      );
    } finally {
      setSaving(false);
    }
  };

  const saveItem = async () => {
    setTriedSubmit(true);
    if (!catalog || !canSubmit) {
      setError(
        "Please fill Name, UOM and Price (or add priced description items)"
      );
      return;
    }
    const descriptionItems = formDescriptionItems
      .map((row) => ({
        id: row.id || emptyDescriptionItem().id,
        name: row.name.trim(),
        description: row.description.trim(),
        imageUrl: row.imageUrl || undefined,
        price: Number(row.price) || 0,
        warranty: (row.warranty || "").trim(),
      }))
      .filter((row) => row.name || row.description || row.price || row.imageUrl);
    const nestedTotal = descriptionItems.reduce(
      (sum, row) => sum + (Number(row.price) || 0),
      0
    );
    const warrantyText = formWarrantyDuration.trim()
      ? `${formWarrantyDuration.trim()} ${formWarrantyUnit}`.trim()
      : formWarranty.trim();
    const primaryImage =
      formImages.find((i) => i.isPrimary)?.imageUrl ||
      formImages[0]?.imageUrl ||
      formImageUrl.trim() ||
      "";
    const payload: CatalogItem = {
      id: editingId || "",
      catalogId: catalog.id,
      name: formName.trim(),
      code: formCode.trim() || formSku.trim(),
      sku: formSku.trim() || formCode.trim(),
      category: formCategory.trim() || catalog.name,
      subCategory: formSubCategory.trim(),
      description: formDescription.trim(),
      specification: encodeSpecExtra({
        specs: formSpecs,
        priceNotes: formPriceNotes,
        detailedDescription: formDetailedDescription,
        internalNotes: formInternalNotes,
        status: formItemStatus,
      }),
      model: "",
      warranty: warrantyText,
      priceType: formPriceType,
      qty: Number(formQty) || 0,
      price:
        descriptionItems.length && !(Number(formPrice) > 0)
          ? nestedTotal
          : Number(formPrice) || 0,
      uom: formUom.trim() || "Unit",
      unit: formUom.trim() || "Unit",
      imageUrl: primaryImage || undefined,
      images: formImages.map((img, i) => ({
        imageUrl: img.imageUrl,
        isPrimary: Boolean(img.isPrimary) || i === 0,
        sortOrder: i,
      })),
      margin: Number(formMargin) || 0,
      marginUnit: formMarginUnit,
      discount: Number(formDiscount) || 0,
      discountUnit: formDiscountUnit,
      tax: formTax,
      hsnCode: formHsn.trim(),
      bom: formBom,
      descriptionItems,
      vendorId: formVendorId.trim() || null,
      vendorName:
        vendors.find((v) => v.id === formVendorId.trim())?.name || "",
    };
    try {
      setSaving(true);
      setError("");
      // Per-item API keeps IDs stable so quotation lines keep catalogItemId references
      const body = { ...payload, id: editingId || undefined };
      const saved = editingId
        ? await quotationCatalogsApi.updateItem(catalog.id, editingId, body)
        : await quotationCatalogsApi.saveItem(catalog.id, body);
      const savedItem = {
        ...payload,
        ...(saved as CatalogItem),
        id: String((saved as CatalogItem)?.id || editingId || ""),
      } as CatalogItem;
      const nextItems = editingId
        ? items.map((i) => (i.id === editingId ? savedItem : i))
        : [savedItem, ...items];
      setCatalog({
        ...catalog,
        catalogItems: nextItems,
        items: nextItems.length,
      });
      if (formPage) {
        router.push(`/settings/quotations/catalogs/${catalog.id}`);
        return;
      }
      setShowForm(false);
      setNotice(editingId ? "Item updated" : "Item created");
      window.setTimeout(() => setNotice(""), 1800);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to save item"
      );
    } finally {
      setSaving(false);
    }
  };

  const closeItemForm = () => {
    if (formPage) {
      router.push(`/settings/quotations/catalogs/${catalogId}`);
      return;
    }
    setShowForm(false);
  };

  const onPickImage = async (file: File | null) => {
    if (!file || !catalog) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file");
      return;
    }
    try {
      setError("");
      setImageUploading(true);
      const saved = await quotationCatalogsApi.uploadItemImage(catalog.id, file);
      if (!saved?.url) throw new Error("Image upload failed");
      setFormImages((prev) => {
        const next = [
          ...prev,
          { imageUrl: saved.url, isPrimary: prev.length === 0 },
        ];
        return next;
      });
      setFormImageUrl((prev) => prev || saved.url);
      setNotice("Image added");
      window.setTimeout(() => setNotice(""), 1800);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setImageUploading(false);
    }
  };

  const onPickDescriptionImage = async (itemId: string, file: File | null) => {
    if (!file || !catalog) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file");
      return;
    }
    try {
      setError("");
      setImageUploading(true);
      const saved = await quotationCatalogsApi.uploadItemImage(catalog.id, file);
      if (!saved?.url) throw new Error("Image upload failed");
      setFormDescriptionItems((prev) =>
        prev.map((row) => (row.id === itemId ? { ...row, imageUrl: saved.url } : row))
      );
      setNotice("Description image added");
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
      setImageUploading(false);
    }
  };

  const reqClass = (missing: boolean) =>
    missing ? requiredEmptyClass : fieldClass;

  const refreshBundle = async () => {
    const raw = await quotationCatalogsApi.getBundle();
    const normalized = normalizeCatalogSettings(raw, { useDefaults: false });
    const found = findCatalog(normalized, catalogId);
    setSettings(normalized);
    if (found) setCatalog(found);
    return normalized;
  };

  const saveQuickAdd = async () => {
    const name = quickName.trim();
    if (!name) return;
    try {
      setQuickBusy(true);
      setError("");
      if (quickAdd === "category") {
        const created = await quotationCatalogsApi.createCategory({
          name,
          description: "",
          subCategories: [],
        });
        await refreshBundle();
        setFormCategory(String(created.name || name));
        setFormSubCategory("");
        setNotice("Category added");
      } else if (quickAdd === "subCategory") {
        if (!formCategory.trim()) {
          setError("Select a category first");
          return;
        }
        const match = categories.find(
          (c) => c.name.toLowerCase() === formCategory.trim().toLowerCase()
        );
        if (!match) {
          setError("Selected category not found");
          return;
        }
        const nextSubs = Array.from(
          new Set([...(match.subCategories || []), name])
        );
        await quotationCatalogsApi.updateCategory(match.id, {
          subCategories: nextSubs,
        });
        await refreshBundle();
        setFormSubCategory(name);
        setNotice("Sub category added");
      } else if (quickAdd === "uom") {
        const abbr = quickAbbr.trim() || name;
        const created = await quotationCatalogsApi.createUom({
          name,
          abbreviation: abbr,
        });
        await refreshBundle();
        setFormUom(String(created.abbreviation || created.name || abbr));
        setNotice("UOM added");
      }
      window.setTimeout(() => setNotice(""), 1800);
      setQuickAdd(null);
      setQuickName("");
      setQuickAbbr("");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to add"
      );
    } finally {
      setQuickBusy(false);
    }
  };

  const deleteItem = (id: string) => {
    setConfirmDeleteId(id);
  };

  const duplicateItem = async (id: string) => {
    if (!catalog) return;
    const item = items.find((i) => i.id === id);
    try {
      setSaving(true);
      setError("");
      const created = await quotationCatalogsApi.duplicateItem(catalog.id, id);
      const savedItem = created as unknown as CatalogItem;
      const nextItems = [savedItem, ...items];
      setCatalog({
        ...catalog,
        catalogItems: nextItems,
        items: nextItems.length,
      });
      setNotice(`Duplicated “${item?.name || "item"}”`);
      window.setTimeout(() => setNotice(""), 1800);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to duplicate item"
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteItem = async () => {
    if (!catalog || !confirmDeleteId) return;
    const item = items.find((i) => i.id === confirmDeleteId);
    try {
      setConfirmBusy(true);
      setError("");
      await quotationCatalogsApi.deleteItem(catalog.id, confirmDeleteId);
      const nextItems = items.filter((i) => i.id !== confirmDeleteId);
      setCatalog({
        ...catalog,
        catalogItems: nextItems,
        items: nextItems.length,
      });
      setNotice(`Deleted “${item?.name || "item"}”`);
      window.setTimeout(() => setNotice(""), 1800);
      setConfirmDeleteId(null);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to delete item"
      );
    } finally {
      setConfirmBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white px-4 py-10 text-center text-sm text-gray-500">
        Loading catalog…
      </div>
    );
  }

  if (!catalog) {
    return (
      <div className="space-y-4">
        <Link
          href="/settings/quotations/catalogs"
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800"
        >
          ← Back to catalogs
        </Link>
        <div className="rounded-xl border border-gray-200 bg-white px-4 py-10 text-center text-sm text-gray-500">
          Catalog not found.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {quickAdd ? (
        <div className="fixed inset-0 z-[100001] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl">
            <h3 className="text-lg font-semibold text-gray-900">
              {quickAdd === "category"
                ? "Add Category"
                : quickAdd === "subCategory"
                  ? "Add Sub Category"
                  : "Add UOM"}
            </h3>
            {quickAdd === "subCategory" ? (
              <p className="mt-1 text-xs text-gray-500">
                Under:{" "}
                <span className="font-medium text-gray-700">{formCategory}</span>
              </p>
            ) : null}
            <div className="mt-3">
              <Label>
                Name<span className="text-red-500">*</span>
              </Label>
              <input
                autoFocus
                type="text"
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                className={fieldClass}
                placeholder={
                  quickAdd === "uom" ? "e.g. Square Feet" : "Enter name"
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" && quickName.trim()) {
                    void saveQuickAdd();
                  }
                }}
              />
            </div>
            {quickAdd === "uom" ? (
              <div className="mt-3">
                <Label>Abbreviation</Label>
                <input
                  type="text"
                  value={quickAbbr}
                  onChange={(e) => setQuickAbbr(e.target.value)}
                  className={fieldClass}
                  placeholder="e.g. sqft"
                />
              </div>
            ) : null}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={quickBusy}
                onClick={() => {
                  setQuickAdd(null);
                  setQuickName("");
                  setQuickAbbr("");
                }}
                className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={quickBusy || !quickName.trim()}
                onClick={() => void saveQuickAdd()}
                className={`inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium text-white ${
                  quickName.trim()
                    ? `${accent.bg} ${accent.bgHover}`
                    : "cursor-not-allowed bg-slate-400"
                } disabled:opacity-50`}
              >
                {quickBusy ? "Saving…" : "Add"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {confirmDeleteId ? (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl">
            <h3 className="text-lg font-semibold text-gray-900">Delete item?</h3>
            <p className="mt-2 text-sm text-gray-600">
              Delete “
              {items.find((i) => i.id === confirmDeleteId)?.name || "this item"}
              ” from this catalog? Related BOM data on the item will also be
              removed. This cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmDeleteId(null)}
                className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => void confirmDeleteItem()}
                className="inline-flex h-10 items-center rounded-lg bg-[#171717] px-4 text-sm font-medium text-white hover:bg-[#0a0a0a] disabled:opacity-50"
              >
                {confirmBusy ? "Deleting…" : "Delete item"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {error && (
        <div className="rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-600">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-700">
          {notice}
          {saving ? " Saving…" : ""}
        </div>
      )}

      {!formPage ? (
        <div className="space-y-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-3">
              <Link
                href="/settings/quotations/catalogs"
                className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 shadow-sm hover:bg-gray-50 hover:text-gray-900"
                aria-label="Back to catalogs"
                title="Back to catalogs"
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
                <p className="text-xs text-gray-500">
                  <Link
                    href="/settings/quotations/catalogs"
                    className="hover:text-gray-800"
                  >
                    Catalog Management
                  </Link>{" "}
                  <span className="text-gray-400">›</span>{" "}
                  <Link
                    href="/settings/quotations/catalogs"
                    className="hover:text-gray-800"
                  >
                    Catalogs
                  </Link>
                </p>
                <h1 className="mt-1 text-2xl font-semibold text-gray-900 dark:text-white/90 sm:text-3xl">
                  Catalog Items
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  Manage your catalog items and product details
                  {catalog.name ? ` · ${catalog.name}` : ""}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/settings/quotations/catalogs"
                className={`inline-flex h-11 items-center gap-2 rounded-xl border ${accent.border} bg-white px-4 text-sm font-semibold ${accent.text} hover:bg-[#171717]/5`}
              >
                ← Back
              </Link>
              <button
                type="button"
                onClick={openCreate}
                className={`inline-flex h-11 items-center gap-2 rounded-xl ${accent.bg} px-4 text-sm font-semibold text-white shadow-sm ${accent.bgHover}`}
              >
                <span className="text-lg leading-none">+</span> Add Item
              </button>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={
                catalog.coverImage
                  ? designAssetUrl(catalog.coverImage)
                  : "/images/catalogue/placeholder.jpg"
              }
              alt=""
              className="h-40 w-full object-cover sm:h-48"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/25 to-transparent" />
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-800 dark:bg-white/[0.03] sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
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
                placeholder="Search items..."
                className={`h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-3 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 ${accent.ring}`}
              />
            </div>
            <select
              value={itemStatusFilter}
              onChange={(e) =>
                setItemStatusFilter(
                  e.target.value as "ALL" | "ACTIVE" | "DRAFT"
                )
              }
              className="h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="DRAFT">Draft</option>
            </select>
            <button
              type="button"
              onClick={openCreate}
              className={`inline-flex h-11 items-center gap-2 rounded-xl ${accent.bg} px-4 text-sm font-semibold text-white ${accent.bgHover}`}
            >
              <span className="text-lg leading-none">+</span> Add Item
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800">
              <div className="max-w-full overflow-x-auto">
                <table className="min-w-[1560px] w-full border-collapse">
                  <thead>
                    <tr className="border-b border-gray-100 bg-[#fafafa] dark:bg-white/[0.03]">
                      {[
                        { label: "#", className: "w-12" },
                        { label: "Information", className: "w-28" },
                        { label: "Image", className: "w-24" },
                        { label: "Item Name", className: "min-w-[160px]" },
                        { label: "Area", className: "w-28" },
                        { label: "Model", className: "w-28" },
                        { label: "Vendor", className: "min-w-[140px]" },
                        { label: "Description", className: "min-w-[200px]" },
                        { label: "Warranty", className: "w-28" },
                        { label: "Price", className: "w-28" },
                        { label: "Quantity", className: "w-28" },
                        { label: "Price Type", className: "w-28" },
                        { label: "Status", className: "w-28" },
                        { label: "Actions", className: "w-52" },
                      ].map((col) => (
                        <th
                          key={col.label}
                          className={`${col.className} px-3 py-3 text-left text-xs font-semibold text-gray-500`}
                        >
                          {col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pagedItems.map((item, index) => {
                      const extra = parseSpecExtra(item.specification);
                      const img =
                        item.imageUrl ||
                        item.images?.[0]?.imageUrl ||
                        "";
                      const info =
                        item.sku ||
                        item.code ||
                        `INF-${String(
                          (itemPage - 1) * itemPageSize + index + 1
                        ).padStart(3, "0")}`;
                      const typeMeta = priceTypeMeta(item.priceType);
                      const active = extra.status !== "DRAFT";
                      return (
                        <tr
                          key={item.id}
                          className={`border-b border-gray-100 align-middle dark:border-white/[0.05] ${
                            index % 2 === 1 ? "bg-gray-50/70 dark:bg-white/[0.02]" : ""
                          }`}
                        >
                          <td className="px-3 py-3.5 text-sm text-gray-500">
                            {(itemPage - 1) * itemPageSize + index + 1}
                          </td>
                          <td className="px-3 py-3.5 text-sm font-medium text-gray-800 dark:text-gray-200">
                            {info}
                          </td>
                          <td className="px-3 py-3.5">
                            <div className="h-12 w-16 overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-700">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={
                                  img
                                    ? designAssetUrl(img)
                                    : "/images/catalogue/placeholder.jpg"
                                }
                                alt=""
                                className={`h-full w-full object-cover ${
                                  img ? "" : "opacity-60"
                                }`}
                              />
                            </div>
                          </td>
                          <td className="px-3 py-3.5 text-sm font-semibold text-gray-900 dark:text-white/90">
                            {item.name || "—"}
                          </td>
                          <td className="px-3 py-3.5 text-sm text-gray-700 dark:text-gray-300">
                            {Number(catalog.areaSize) > 0
                              ? `${Number(catalog.areaSize).toLocaleString("en-IN")} ${String(
                                  catalog.areaUnit || "sq.ft"
                                ).trim()}`
                              : "—"}
                          </td>
                          <td className="px-3 py-3.5 text-sm text-gray-700 dark:text-gray-300">
                            {(catalog.model || "").trim() || "—"}
                          </td>
                          <td className="px-3 py-3.5 text-sm text-gray-700 dark:text-gray-300">
                            {(
                              item.vendorName ||
                              vendors.find((v) => v.id === item.vendorId)?.name ||
                              ""
                            ).trim() || "—"}
                          </td>
                          <td className="px-3 py-3.5">
                            <p className="line-clamp-2 max-w-[220px] text-sm text-gray-600 dark:text-gray-300">
                              {item.description ||
                                extra.detailedDescription ||
                                "—"}
                            </p>
                          </td>
                          <td className="px-3 py-3.5 text-sm text-gray-700 dark:text-gray-300">
                            {item.warranty || "—"}
                          </td>
                          <td className="px-3 py-3.5 text-sm font-semibold text-gray-900 dark:text-white/90">
                            ₹{" "}
                            {(Number(item.price) || 0).toLocaleString("en-IN")}
                          </td>
                          <td className="px-3 py-3.5 text-sm text-gray-700 dark:text-gray-300">
                            {Number(item.qty) > 0
                              ? `${Number(item.qty).toLocaleString("en-IN")} ${String(
                                  item.uom || item.unit || ""
                                ).trim()}`
                              : "—"}
                          </td>
                          <td className="px-3 py-3.5">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${typeMeta.className}`}
                            >
                              {typeMeta.label}
                            </span>
                          </td>
                          <td className="px-3 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                active
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  active ? "bg-emerald-500" : "bg-amber-500"
                                }`}
                              />
                              {active ? "Active" : "Draft"}
                            </span>
                          </td>
                          <td className="px-3 py-3.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEdit(item)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-200 px-2 text-xs font-medium text-gray-600 hover:bg-gray-50"
                              >
                                <svg
                                  width="14"
                                  height="14"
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
                                View
                              </button>
                              <button
                                type="button"
                                onClick={() => openEdit(item)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-200 px-2 text-xs font-medium text-gray-600 hover:bg-gray-50"
                              >
                                <svg
                                  width="13"
                                  height="13"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                >
                                  <path
                                    d="M4 20h4l10.5-10.5a2.1 2.1 0 00-3-3L5 17v3z"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                                Edit
                              </button>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => void duplicateItem(item.id)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-200 px-2 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                              >
                                <svg
                                  width="13"
                                  height="13"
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
                                Duplicate
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-100 bg-red-50 px-2 text-xs font-medium text-red-500 hover:bg-red-100"
                              >
                                <svg
                                  width="13"
                                  height="13"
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
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {pagedItems.length === 0 && (
                      <tr>
                        <td
                          colSpan={13}
                          className="px-4 py-14 text-center text-sm text-gray-500"
                        >
                          {search.trim()
                            ? "No matching items."
                            : "No items yet. Add your first catalog item."}
                          {!search.trim() ? (
                            <div className="mt-4">
                              <button
                                type="button"
                                onClick={openCreate}
                                className={`inline-flex h-10 items-center rounded-lg ${accent.bg} px-4 text-sm font-medium text-white ${accent.bgHover}`}
                              >
                                + Add Item
                              </button>
                            </div>
                          ) : null}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.06]">
                <p className="text-sm text-gray-500">
                  Showing{" "}
                  {filteredItems.length === 0
                    ? "0"
                    : `${(itemPage - 1) * itemPageSize + 1}–${Math.min(
                        itemPage * itemPageSize,
                        filteredItems.length
                      )}`}{" "}
                  of {filteredItems.length} items
                </p>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={itemPage <= 1}
                    onClick={() => setItemPage((p) => Math.max(1, p - 1))}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 disabled:opacity-40"
                  >
                    ‹
                  </button>
                  {Array.from({ length: itemTotalPages }, (_, i) => i + 1)
                    .slice(0, 5)
                    .map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setItemPage(n)}
                        className={`inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm font-medium ${
                          itemPage === n
                            ? `${accent.bg} text-white`
                            : "border border-gray-200 text-gray-600 hover:bg-gray-50"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  <button
                    type="button"
                    disabled={itemPage >= itemTotalPages}
                    onClick={() =>
                      setItemPage((p) => Math.min(itemTotalPages, p + 1))
                    }
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 disabled:opacity-40"
                  >
                    ›
                  </button>
                </div>
              </div>
            </div>
        </div>
      ) : null}

      {showForm && formPage && (
        <div className="min-h-full bg-[#f5f3ef]">
          <div className="mx-auto w-full max-w-6xl px-0 py-1 sm:px-0">
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs text-gray-500">
                  Catalog Management <span className="text-gray-400">›</span>{" "}
                  {catalog.name} <span className="text-gray-400">›</span>{" "}
                  {editingId ? "Edit Item" : "Add Item"}
                </p>
                <h2 className="mt-1 text-2xl font-semibold text-gray-900">
                  {editingId ? "Edit Catalog Item" : "Add Catalog Item"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Add a product with pricing, warranty and specifications.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={closeItemForm}
                  className={`inline-flex h-10 items-center gap-2 rounded-lg border ${accent.border} bg-white px-4 text-sm font-medium ${accent.text} hover:bg-[#171717]/5`}
                >
                  × Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void saveItem()}
                  disabled={saving || (triedSubmit && !canSubmit)}
                  className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium text-white ${
                    canSubmit
                      ? `${accent.bg} ${accent.bgHover}`
                      : "cursor-not-allowed bg-slate-400"
                  } disabled:opacity-70`}
                >
                  {saving
                    ? editingId
                      ? "Updating…"
                      : "Saving…"
                    : editingId
                      ? "Update Item"
                      : "Save Item"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-900">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#171717]/15 text-xs font-bold text-[#171717]">
                    1
                  </span>
                  Basic Information
                </h3>

                <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#171717]/20 bg-[#171717]/[0.04] px-3.5 py-3">
                  <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#171717] shadow-sm">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M4 7h16M4 12h16M4 17h10"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#171717]">
                      Parent catalog
                    </p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-gray-900">
                      {catalog.name}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(catalog.model || "").trim() ? (
                        <span className="inline-flex items-center rounded-full bg-white px-2.5 py-1 text-xs font-medium text-gray-700 ring-1 ring-gray-200">
                          Model · {catalog.model}
                        </span>
                      ) : null}
                      {Number(catalog.areaSize) > 0 ? (
                        <span className="inline-flex items-center rounded-full bg-white px-2.5 py-1 text-xs font-medium text-gray-700 ring-1 ring-gray-200">
                          Area · {Number(catalog.areaSize).toLocaleString("en-IN")}{" "}
                          {String(catalog.areaUnit || "sq.ft").trim()}
                        </span>
                      ) : null}
                      {(catalog.code || "").trim() ? (
                        <span className="inline-flex items-center rounded-full bg-white px-2.5 py-1 text-xs font-medium text-gray-700 ring-1 ring-gray-200">
                          Code · {catalog.code}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="space-y-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                    Item details
                  </p>
                  <div>
                    <Label>
                      Item Name <span className="text-red-500">*</span>
                    </Label>
                    <input
                      type="text"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      className={reqClass(missingName)}
                      placeholder="Item name"
                    />
                  </div>
                  <div>
                    <Label>Item Code / SKU</Label>
                    <input
                      type="text"
                      value={formSku}
                      onChange={(e) => {
                        setFormSku(e.target.value);
                        setFormCode(e.target.value);
                      }}
                      className={fieldClass}
                      placeholder="e.g. KDH-001"
                    />
                  </div>
                  <div>
                    <Label>Vendor</Label>
                    <select
                      value={formVendorId}
                      onChange={(e) => setFormVendorId(e.target.value)}
                      className={fieldClass}
                    >
                      <option value="">Select vendor</option>
                      {vendors.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                    {!vendors.length ? (
                      <p className="mt-1 text-xs text-gray-500">
                        No vendors found.{" "}
                        <Link
                          href="/operations/vendors"
                          className="font-medium text-[#171717] underline underline-offset-2"
                        >
                          Add a vendor
                        </Link>{" "}
                        first, then select it here.
                      </p>
                    ) : null}
                  </div>
                  <div>
                    <Label>Short Description</Label>
                    <textarea
                      value={formDescription}
                      onChange={(e) =>
                        setFormDescription(e.target.value.slice(0, 500))
                      }
                      rows={3}
                      className={`w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm ${accent.ring}`}
                      placeholder="Brief product summary"
                    />
                    <p className="mt-1 text-right text-xs text-gray-400">
                      {formDescription.length} / 500
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-900">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#171717]/15 text-xs font-bold text-[#171717]">
                    2
                  </span>
                  Product Images
                </h3>
                <div className="flex flex-wrap gap-3">
                  {formImages.map((img, idx) => (
                    <div key={`${img.imageUrl}-${idx}`} className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={designAssetUrl(img.imageUrl)}
                        alt=""
                        className={`rounded-xl border border-gray-200 object-cover ${
                          idx === 0 ? "h-36 w-44" : "h-20 w-20"
                        }`}
                      />
                      {img.isPrimary || idx === 0 ? (
                        <span className="absolute left-2 top-2 rounded bg-[#171717] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          Primary
                        </span>
                      ) : null}
                      <button
                        type="button"
                        className="absolute -right-1.5 -top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs text-red-500 shadow"
                        onClick={() => {
                          setFormImages((prev) => {
                            const next = prev.filter((_, i) => i !== idx);
                            if (next.length && !next.some((x) => x.isPrimary)) {
                              next[0] = { ...next[0], isPrimary: true };
                            }
                            setFormImageUrl(next[0]?.imageUrl || "");
                            return next;
                          });
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 text-gray-400 hover:border-[#171717] hover:text-[#171717]">
                    <span className="text-2xl leading-none">+</span>
                    <span className="text-[10px]">Add</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={imageUploading}
                      className="hidden"
                      onChange={(e) =>
                        void onPickImage(e.target.files?.[0] || null)
                      }
                    />
                  </label>
                </div>
              </section>

              <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-900">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#171717]/15 text-xs font-bold text-[#171717]">
                    3
                  </span>
                  Pricing &amp; Warranty
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <Label>
                      Price <span className="text-red-500">*</span>
                    </Label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      className={reqClass(missingPrice)}
                      placeholder="20000"
                    />
                  </div>
                  <div>
                    <Label>Price Type</Label>
                    <select
                      value={formPriceType}
                      onChange={(e) =>
                        setFormPriceType(e.target.value as CatalogPriceType)
                      }
                      className={fieldClass}
                    >
                      <option value="FIXED">Fixed</option>
                      <option value="PER_QTY">Per Unit</option>
                      <option value="PER_SQ_FT">Per Sq Ft</option>
                      <option value="TOTAL">Total</option>
                    </select>
                  </div>
                  <div>
                    <Label>
                      Unit <span className="text-red-500">*</span>
                    </Label>
                    <select
                      value={formUom}
                      onChange={(e) => setFormUom(e.target.value)}
                      className={reqClass(missingUom)}
                    >
                      <option value="">Select unit</option>
                      <option value="Unit">Unit</option>
                      {uoms.map((u) => {
                        const val = u.abbreviation || u.name;
                        return (
                          <option key={u.id} value={val}>
                            {u.abbreviation
                              ? `${u.name} (${u.abbreviation})`
                              : u.name}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div>
                    <Label>Quantity</Label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formQty}
                      onChange={(e) => setFormQty(e.target.value)}
                      className={fieldClass}
                      placeholder="e.g. 2"
                    />
                  </div>
                  <div>
                    <Label>Warranty Duration</Label>
                    <input
                      type="number"
                      min="0"
                      value={formWarrantyDuration}
                      onChange={(e) => setFormWarrantyDuration(e.target.value)}
                      className={fieldClass}
                      placeholder="2"
                    />
                  </div>
                  <div>
                    <Label>Warranty Unit</Label>
                    <select
                      value={formWarrantyUnit}
                      onChange={(e) => setFormWarrantyUnit(e.target.value)}
                      className={fieldClass}
                    >
                      <option value="Years">Years</option>
                      <option value="Months">Months</option>
                      <option value="Days">Days</option>
                    </select>
                  </div>
                </div>
                <div className="mt-3">
                  <Label>Additional Price Notes</Label>
                  <textarea
                    value={formPriceNotes}
                    onChange={(e) => setFormPriceNotes(e.target.value)}
                    rows={2}
                    className={`w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm ${accent.ring}`}
                    placeholder="Installation charges extra…"
                  />
                </div>
              </section>

              <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-900">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#171717]/15 text-xs font-bold text-[#171717]">
                    4
                  </span>
                  Product Specifications
                </h3>
                <div className="overflow-hidden rounded-xl border border-gray-200">
                  <div className="grid grid-cols-[1fr_1fr_40px] bg-gray-50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    <span>Specification</span>
                    <span>Value</span>
                    <span />
                  </div>
                  {formSpecs.map((row) => (
                    <div
                      key={row.id}
                      className="grid grid-cols-[1fr_1fr_40px] items-center gap-2 border-t border-gray-100 px-2 py-2"
                    >
                      <input
                        type="text"
                        value={row.key}
                        onChange={(e) =>
                          setFormSpecs((prev) =>
                            prev.map((x) =>
                              x.id === row.id
                                ? { ...x, key: e.target.value }
                                : x
                            )
                          )
                        }
                        className="h-9 rounded-lg border border-gray-200 px-2 text-sm"
                        placeholder="e.g. Material"
                      />
                      <input
                        type="text"
                        value={row.value}
                        onChange={(e) =>
                          setFormSpecs((prev) =>
                            prev.map((x) =>
                              x.id === row.id
                                ? { ...x, value: e.target.value }
                                : x
                            )
                          )
                        }
                        className="h-9 rounded-lg border border-gray-200 px-2 text-sm"
                        placeholder="e.g. Stainless Steel"
                      />
                      <button
                        type="button"
                        className="text-sm text-red-500"
                        onClick={() =>
                          setFormSpecs((prev) =>
                            prev.filter((x) => x.id !== row.id)
                          )
                        }
                        aria-label="Remove"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setFormSpecs((prev) => [...prev, emptySpecRow()])
                  }
                  className={`mt-3 text-sm font-semibold ${accent.text}`}
                >
                  + Add Specification
                </button>
              </section>
            </div>

            <section className="mt-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-900">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#171717]/15 text-xs font-bold text-[#171717]">
                  5
                </span>
                Additional Information
              </h3>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1fr_auto]">
                <div>
                  <Label>Detailed Description</Label>
                  <textarea
                    value={formDetailedDescription}
                    onChange={(e) =>
                      setFormDetailedDescription(e.target.value.slice(0, 1000))
                    }
                    rows={5}
                    className={`w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm ${accent.ring}`}
                  />
                  <p className="mt-1 text-right text-xs text-gray-400">
                    {formDetailedDescription.length} / 1000
                  </p>
                </div>
                <div>
                  <Label>Internal Notes</Label>
                  <textarea
                    value={formInternalNotes}
                    onChange={(e) =>
                      setFormInternalNotes(e.target.value.slice(0, 500))
                    }
                    rows={5}
                    className={`w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm ${accent.ring}`}
                    placeholder="Not visible to customers"
                  />
                  <p className="mt-1 text-right text-xs text-gray-400">
                    {formInternalNotes.length} / 500
                  </p>
                </div>
                <div className="flex items-start">
                  <div className="rounded-xl border border-gray-200 px-3 py-3">
                    <p className="text-sm font-medium text-gray-800">Status</p>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={formItemStatus === "ACTIVE"}
                      onClick={() =>
                        setFormItemStatus((s) =>
                          s === "ACTIVE" ? "DRAFT" : "ACTIVE"
                        )
                      }
                      className={`relative mt-2 inline-flex h-7 w-12 items-center rounded-full ${
                        formItemStatus === "ACTIVE" ? accent.bg : "bg-gray-300"
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${
                          formItemStatus === "ACTIVE"
                            ? "translate-x-6"
                            : "translate-x-1"
                        }`}
                      />
                    </button>
                    <p className="mt-2 inline-flex items-center gap-1 text-sm">
                      {formItemStatus === "ACTIVE" ? (
                        <>
                          <span className="h-2 w-2 rounded-full bg-emerald-500" />{" "}
                          Active
                        </>
                      ) : (
                        "Draft"
                      )}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-[#171717]/25 bg-[#171717]/[0.03] p-3">
                <div className="mb-2 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-gray-800">
                      Items in Description
                    </p>
                    <p className="text-xs text-gray-500">
                      Nested components shown in the catalog Description column
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setFormDescriptionItems((prev) => [
                        ...prev,
                        emptyDescriptionItem(),
                      ])
                    }
                    className={`text-xs font-semibold ${accent.text}`}
                  >
                    + Add
                  </button>
                </div>
                {formDescriptionItems.length === 0 ? (
                  <p className="py-3 text-center text-xs text-gray-500">
                    Optional — add nested description items
                  </p>
                ) : (
                  <div className="space-y-2">
                    {formDescriptionItems.map((row) => (
                      <div
                        key={row.id}
                        className="grid grid-cols-1 gap-2 rounded-lg border border-gray-200 bg-white p-2 sm:grid-cols-4"
                      >
                        <input
                          className={fieldClass}
                          placeholder="Name"
                          value={row.name}
                          onChange={(e) =>
                            setFormDescriptionItems((prev) =>
                              prev.map((x) =>
                                x.id === row.id
                                  ? { ...x, name: e.target.value }
                                  : x
                              )
                            )
                          }
                        />
                        <input
                          className={fieldClass}
                          placeholder="Description"
                          value={row.description}
                          onChange={(e) =>
                            setFormDescriptionItems((prev) =>
                              prev.map((x) =>
                                x.id === row.id
                                  ? { ...x, description: e.target.value }
                                  : x
                              )
                            )
                          }
                        />
                        <input
                          type="number"
                          className={fieldClass}
                          placeholder="Price"
                          value={row.price || ""}
                          onChange={(e) =>
                            setFormDescriptionItems((prev) =>
                              prev.map((x) =>
                                x.id === row.id
                                  ? {
                                      ...x,
                                      price: Number(e.target.value) || 0,
                                    }
                                  : x
                              )
                            )
                          }
                        />
                        <div className="flex gap-2">
                          <input
                            className={fieldClass}
                            placeholder="Warranty"
                            value={row.warranty || ""}
                            onChange={(e) =>
                              setFormDescriptionItems((prev) =>
                                prev.map((x) =>
                                  x.id === row.id
                                    ? { ...x, warranty: e.target.value }
                                    : x
                                )
                              )
                            }
                          />
                          <button
                            type="button"
                            className="text-xs text-red-500"
                            onClick={() =>
                              setFormDescriptionItems((prev) =>
                                prev.filter((x) => x.id !== row.id)
                              )
                            }
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {bomTarget && (
        <BomModal
          item={{ ...bomTarget, bom: bomDraft || bomTarget.bom }}
          saving={saving}
          onClose={() => setBomTarget(null)}
          onSave={(bom) => void saveBom(bom)}
        />
      )}
    </div>
  );
}
