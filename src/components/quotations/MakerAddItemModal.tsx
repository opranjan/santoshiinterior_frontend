"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Label from "@/components/form/Label";
import { quotationCatalogsApi } from "@/services/crmApi";
import { designAssetUrl } from "@/lib/designAssets";
import {
  normalizeCatalogSettings,
  type CatalogCollectionRecord,
  type CatalogItem,
  type CatalogRecord,
  type CategoryRecord,
  type QuotationCatalogSettings,
  type UomRecord,
} from "@/lib/quotationCatalogDefaults";

const accent = {
  bg: "bg-[#2c241c]",
  bgHover: "hover:bg-[#3d3328]",
  text: "text-[#2c241c]",
  soft: "bg-[#f7f3ec]",
  border: "border-[#e7ddd0]",
  ring: "focus:border-[#b89a6a] focus:ring-[#b89a6a]/20",
};

const fieldClass = `h-11 w-full rounded-xl border border-[#e7ddd0] bg-white px-4 text-sm text-[#2c241c] placeholder:text-[#9a8f80] focus:outline-hidden focus:ring-3 ${accent.ring}`;
const requiredEmptyClass =
  "h-11 w-full rounded-xl border border-[#c9b79a] bg-[#fcfaf7] px-4 text-sm text-[#2c241c] placeholder:text-[#9a8f80] focus:outline-hidden focus:ring-3 focus:border-[#b89a6a] focus:ring-[#b89a6a]/20";
const unitSelectClass =
  "h-11 w-[72px] shrink-0 rounded-r-xl border border-l-0 border-[#e7ddd0] bg-[#f7f3ec] px-2 text-sm text-[#4a4036] focus:outline-hidden";
const reqMark = <span className="text-[#b89a6a]">*</span>;

/** Strip accidental JSON blobs saved into description/specification. */
function cleanCatalogText(raw?: string | null): string {
  const text = String(raw || "").trim();
  if (!text) return "";
  // Drop trailing / embedded JSON objects
  const withoutJson = text
    .replace(/\{[\s\S]*("specs"|"priceNotes"|"detailedDescription"|"internalNotes"|"status")[\s\S]*\}\s*$/g, "")
    .replace(/\{[\s\S]{20,}\}/g, "")
    .trim();
  if (withoutJson) return withoutJson;
  // If whole field is JSON, try to pull a readable field
  if (text.startsWith("{")) {
    try {
      const parsed = JSON.parse(text) as Record<string, unknown>;
      const detailed = String(parsed.detailedDescription || "").trim();
      if (detailed) return detailed;
      const notes = String(parsed.priceNotes || "").trim();
      if (notes) return notes;
      if (Array.isArray(parsed.specs)) {
        return (parsed.specs as Array<{ key?: string; value?: string }>)
          .map((s) => [s.key, s.value].filter(Boolean).join(": "))
          .filter(Boolean)
          .join(" · ");
      }
    } catch {
      /* ignore */
    }
    return "";
  }
  return text;
}

const TAX_OPTIONS = ["", "GST 0%", "GST 5%", "GST 12%", "GST 18%", "GST 28%"];

const DEFAULT_AREAS = [
  "All Area",
  "Living Room",
  "Bedroom",
  "Kitchen",
  "Bathroom",
  "Dining",
  "Balcony",
  "Pooja",
  "Office",
];

export type MakerAddItemResult = {
  area: string;
  category: string;
  subCategory: string;
  code: string;
  catalogId: string;
  catalogName: string;
  collectionId?: string;
  collectionName?: string;
  collectionCoverImage?: string;
  /** Live catalog item reference — quotations store this + a pricing/description snapshot */
  catalogItemId?: string;
  name: string;
  description: string;
  specification: string;
  model?: string;
  warranty?: string;
  sku?: string;
  priceType?: string;
  unitPrice: number;
  uom: string;
  qty: number;
  imageUrl?: string;
  descriptionItems?: CatalogItem["descriptionItems"];
  /** True when this line is a catalog package (nested items in descriptionItems). */
  isCatalogPackage?: boolean;
  margin: number;
  marginUnit: "%" | "INR";
  discount: number;
  discountUnit: "%" | "INR";
  tax: string;
  hsn: string;
  subItems: MakerAddItemResult[];
};

type Draft = {
  area: string;
  category: string;
  subCategory: string;
  code: string;
  collectionId: string;
  catalogId: string;
  catalogItemId: string;
  name: string;
  description: string;
  specification: string;
  model: string;
  warranty: string;
  sku: string;
  priceType: string;
  price: string;
  uom: string;
  qty: string;
  imageUrl: string;
  descriptionItems: CatalogItem["descriptionItems"];
  margin: string;
  marginUnit: "%" | "INR";
  discount: string;
  discountUnit: "%" | "INR";
  tax: string;
  hsn: string;
};

type SubDraft = Draft & { id: string };

type QuickAddKind = "category" | "subCategory" | "uom";

type QuickAddTarget = "main" | "sub";

function blankDraft(catalogId = "", collectionId = ""): Draft {
  return {
    area: "All Area",
    category: "",
    subCategory: "",
    code: "",
    collectionId,
    catalogId,
    catalogItemId: "",
    name: "",
    description: "",
    specification: "",
    model: "",
    warranty: "",
    sku: "",
    priceType: "FIXED",
    price: "",
    uom: "",
    qty: "1",
    imageUrl: "",
    descriptionItems: [],
    margin: "",
    marginUnit: "%",
    discount: "",
    discountUnit: "%",
    tax: "",
    hsn: "",
  };
}

function draftFromResult(
  item: MakerAddItemResult,
  catalogId = "",
  collectionId = ""
): Draft {
  return {
    area: "All Area",
    category: item.category || "",
    subCategory: item.subCategory || "",
    code: item.code || "",
    collectionId,
    catalogId: item.catalogId || catalogId,
    catalogItemId: item.catalogItemId || "",
    name: item.name || "",
    description: item.description || "",
    specification: item.specification || "",
    model: item.model || "",
    warranty: item.warranty || "",
    sku: item.sku || item.code || "",
    priceType: item.priceType || "FIXED",
    price: item.unitPrice ? String(item.unitPrice) : "",
    uom: item.uom || "",
    qty: item.qty != null ? String(item.qty) : "1",
    imageUrl: item.imageUrl || "",
    descriptionItems: item.descriptionItems || [],
    margin: item.margin ? String(item.margin) : "",
    marginUnit: item.marginUnit || "%",
    discount: item.discount ? String(item.discount) : "",
    discountUnit: item.discountUnit || "%",
    tax: item.tax || "",
    hsn: item.hsn || "",
  };
}

function catalogsInCollection(
  catalogs: CatalogRecord[],
  collectionId: string
): CatalogRecord[] {
  if (!collectionId) {
    return catalogs.filter((c) => !String(c.collectionId || "").trim());
  }
  return catalogs.filter(
    (c) => String(c.collectionId || "") === collectionId
  );
}

function resolveInitialSelection(
  catalogs: CatalogRecord[],
  collections: CatalogCollectionRecord[],
  preferredCatalogId = ""
) {
  const preferred = preferredCatalogId
    ? catalogs.find((c) => c.id === preferredCatalogId)
    : undefined;
  const collectionId =
    String(preferred?.collectionId || "").trim() ||
    collections[0]?.id ||
    (catalogs.some((c) => !String(c.collectionId || "").trim())
      ? ""
      : catalogs[0]?.collectionId || "") ||
    "";
  const inCollection = catalogsInCollection(catalogs, collectionId);
  const catalogId =
    preferred &&
    (collectionId
      ? String(preferred.collectionId || "") === collectionId
      : !String(preferred.collectionId || "").trim())
      ? preferred.id
      : inCollection[0]?.id || catalogs[0]?.id || "";
  return { collectionId, catalogId };
}

function PlusMini({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#e7ddd0] bg-[#f7f3ec] text-[#6b5f52] transition hover:border-[#c9b79a] hover:bg-white hover:text-[#2c241c]"
    >
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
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

function CatalogItemCard({
  item,
  checked,
  onToggle,
}: {
  item: CatalogItem;
  checked?: boolean;
  onToggle?: () => void;
}) {
  const thumb =
    designAssetUrl(item.imageUrl || item.image || "") ||
    "/images/catalogue/placeholder.jpg";
  const desc =
    cleanCatalogText(item.description) ||
    cleanCatalogText(item.specification);
  const hasImage = Boolean(item.imageUrl || item.image);
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onToggle}
      className={`group flex w-full items-start gap-3 rounded-xl border px-3 py-3 text-left transition ${
        checked
          ? "border-[#c9b79a] bg-white shadow-sm ring-1 ring-[#b89a6a]/30"
          : "border-transparent bg-white/70 hover:border-[#eadfcf] hover:bg-white"
      }`}
    >
      {onToggle ? (
        <span
          className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border ${
            checked
              ? "border-[#2c241c] bg-[#2c241c] text-white"
              : "border-[#d4cbc0] bg-white text-transparent group-hover:border-[#b89a6a]"
          }`}
        >
          {checked ? (
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
              <path
                d="M5 12.5l5 5 9-11"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : null}
        </span>
      ) : null}
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-[#eadfcf] bg-[#f3ebe0]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={thumb}
          alt=""
          className="h-full w-full object-cover"
          onError={(e) => {
            const el = e.currentTarget;
            if (!el.src.includes("/images/catalogue/placeholder.jpg")) {
              el.src = "/images/catalogue/placeholder.jpg";
            }
          }}
        />
        {!hasImage ? (
          <span className="absolute inset-x-0 bottom-0 bg-[#2c241c]/55 py-0.5 text-center text-[8px] font-semibold uppercase tracking-wide text-white">
            No image
          </span>
        ) : null}
      </div>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className="block text-[13px] font-semibold leading-snug text-[#2c241c]">
            {item.name}
          </span>
          {Number(item.price) > 0 ? (
            <span className="shrink-0 rounded-full bg-[#f7f3ec] px-2 py-0.5 text-[11px] font-bold text-[#2c241c]">
              ₹ {Number(item.price).toLocaleString("en-IN")}
            </span>
          ) : null}
        </span>
        {desc ? (
          <span className="mt-1 line-clamp-2 block text-[11px] leading-relaxed text-[#6b5f52]">
            {desc}
          </span>
        ) : (
          <span className="mt-1 block text-[11px] italic text-[#9a8f80]">
            No description
          </span>
        )}
        <span className="mt-2 flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
              item.warranty
                ? "bg-[#2c241c] text-[#f7f3ec]"
                : "bg-[#efe8dc] text-[#9a8f80]"
            }`}
          >
            {item.warranty ? `Warranty ${item.warranty}` : "No warranty"}
          </span>
          {item.uom ? (
            <span className="inline-flex rounded-md border border-[#eadfcf] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#8a7b68]">
              {item.uom}
            </span>
          ) : null}
          {item.code ? (
            <span className="inline-flex rounded-md border border-[#eadfcf] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#8a7b68]">
              {item.code}
            </span>
          ) : null}
        </span>
      </span>
    </button>
  );
}

function QuickAddDialog({
  kind,
  categoryName,
  onClose,
  onSave,
}: {
  kind: QuickAddKind;
  categoryName?: string;
  onClose: () => void;
  onSave: (value: { name: string; abbreviation?: string }) => void;
}) {
  const [name, setName] = useState("");
  const [abbr, setAbbr] = useState("");
  const titles: Record<QuickAddKind, string> = {
    category: "Add Category",
    subCategory: "Add Sub Category",
    uom: "Add UOM",
  };
  const placeholders: Record<QuickAddKind, string> = {
    category: "Category name",
    subCategory: "Sub category name",
    uom: "UOM name (e.g. Square Feet)",
  };

  return (
    <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h4 className="text-base font-semibold text-gray-800">{titles[kind]}</h4>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100"
            aria-label="Close"
          >
            ×
          </button>
        </div>
        {kind === "subCategory" && categoryName ? (
          <p className="mb-2 text-xs text-gray-500">
            Under:{" "}
            <span className="font-medium text-gray-700">{categoryName}</span>
          </p>
        ) : null}
        <Label>
          Name<span className="text-[#b89a6a]">*</span>
        </Label>
        <input
          autoFocus
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={fieldClass}
          placeholder={placeholders[kind]}
          onKeyDown={(e) => {
            if (e.key === "Enter" && name.trim()) {
              onSave({
                name: name.trim(),
                abbreviation: abbr.trim() || undefined,
              });
            }
          }}
        />
        {kind === "uom" ? (
          <div className="mt-3">
            <Label>Abbreviation</Label>
            <input
              type="text"
              value={abbr}
              onChange={(e) => setAbbr(e.target.value)}
              className={fieldClass}
              placeholder="e.g. sqft"
            />
          </div>
        ) : null}
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-lg px-3 text-sm text-gray-600 hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!name.trim()}
            onClick={() =>
              onSave({
                name: name.trim(),
                abbreviation: abbr.trim() || undefined,
              })
            }
            className={`inline-flex h-9 items-center rounded-lg px-4 text-sm font-medium text-white ${
              name.trim()
                ? `${accent.bg} ${accent.bgHover}`
                : "cursor-not-allowed bg-slate-400"
            }`}
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
}

function itemsForCatalog(catalogs: CatalogRecord[], catalogId: string): CatalogItem[] {
  const cat = catalogs.find((c) => c.id === catalogId);
  if (!cat) return [];
  if (Array.isArray(cat.catalogItems) && cat.catalogItems.length) {
    return cat.catalogItems;
  }
  return [];
}

function CatalogItemBrowser({
  items,
  catalogName,
  catalogModel,
  selectedIds,
  search,
  onSearch,
  onToggle,
  onClearSelected,
}: {
  items: CatalogItem[];
  catalogName: string;
  catalogModel?: string;
  selectedIds: string[];
  search: string;
  onSearch: (q: string) => void;
  onToggle: (item: CatalogItem) => void;
  onClearSelected: () => void;
}) {
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const query = search.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!query) return items;
    return items.filter((it) => {
      const hay = [
        it.name,
        it.code,
        it.description,
        it.specification,
        it.warranty,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(query);
    });
  }, [items, query]);
  const selectedItems = useMemo(
    () => items.filter((it) => selectedSet.has(it.id)),
    [items, selectedSet]
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-[#eadfcf] bg-[#faf7f2]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eadfcf] bg-white/80 px-3.5 py-2.5">
        <div>
          <p className="text-[13px] font-semibold text-[#2c241c]">
            {catalogName || "Catalog items"}
          </p>
          <p className="text-[11px] text-[#8a7b68]">
            {items.length} item{items.length === 1 ? "" : "s"}
            {catalogModel ? ` · model ${catalogModel}` : ""}
            {" · "}each item includes its own warranty &amp; price
          </p>
        </div>
        {selectedIds.length > 0 ? (
          <button
            type="button"
            onClick={onClearSelected}
            className="rounded-lg px-2.5 py-1 text-[11px] font-medium text-[#6b5f52] hover:bg-[#efe8dc]"
          >
            Clear selection
          </button>
        ) : null}
      </div>

      <div className="border-b border-[#eadfcf] px-3 py-2">
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9a8f80]">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.6" />
              <path d="M16 16l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#e7ddd0] bg-white pl-9 pr-3 text-sm text-[#2c241c] placeholder:text-[#9a8f80] focus:border-[#b89a6a] focus:outline-hidden focus:ring-3 focus:ring-[#b89a6a]/20"
            placeholder="Search by name, warranty, description…"
          />
        </div>
      </div>

      {selectedItems.length > 0 ? (
        <div className="border-b border-[#eadfcf] bg-[#efe8dc]/70 px-3 py-2.5">
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#8a7b68]">
            Selected · {selectedItems.length}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {selectedItems.map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => onToggle(it)}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#c9b79a] bg-white py-1 pl-1 pr-2.5 text-left shadow-sm"
                title="Click to deselect"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    designAssetUrl(it.imageUrl || it.image || "") ||
                    "/images/catalogue/placeholder.jpg"
                  }
                  alt=""
                  className="h-6 w-6 rounded-full object-cover"
                />
                <span className="truncate text-[11px] font-semibold text-[#2c241c]">
                  {it.name}
                </span>
                {it.warranty ? (
                  <span className="hidden rounded bg-[#f7f3ec] px-1.5 py-0.5 text-[9px] font-medium text-[#5c5348] sm:inline">
                    {it.warranty}
                  </span>
                ) : null}
                <span className="text-[#9a8f80]">×</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="grid max-h-[22rem] gap-2 overflow-y-auto p-2 sm:grid-cols-2">
        {filtered.length === 0 ? (
          <p className="col-span-full px-2 py-8 text-center text-sm text-[#8a7b68]">
            No matching items
          </p>
        ) : (
          filtered.map((it) => (
            <CatalogItemCard
              key={it.id}
              item={it}
              checked={selectedSet.has(it.id)}
              onToggle={() => onToggle(it)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function CatalogItemPicker({
  items,
  onClose,
  onPick,
}: {
  items: CatalogItem[];
  onClose: () => void;
  onPick: (item: CatalogItem) => void;
}) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter((it) => {
      const hay = [
        it.name,
        it.code,
        it.category,
        it.description,
        it.specification,
        it.warranty,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(s);
    });
  }, [items, q]);

  return (
    <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/40 p-4">
      <div className="flex max-h-[80vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[#eadfcf] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
          <h4 className="text-base font-semibold text-gray-800">
            Select catalog item
          </h4>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100"
          >
            ×
          </button>
        </div>
        <div className="border-b border-gray-100 px-4 py-2">
          <input
            autoFocus
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className={fieldClass}
            placeholder="Search by name, code, description…"
          />
        </div>
        <div className="overflow-y-auto bg-[#fcfaf7] p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-gray-500">
              No catalog items found. Type the name in the form instead.
            </p>
          ) : (
            filtered.map((it) => (
              <CatalogItemCard
                key={it.id}
                item={it}
                onToggle={() => onPick(it)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function lineAmount(d: Draft) {
  const qty = Number(d.qty) || 0;
  const price = Number(d.price) || 0;
  let base = qty * price;
  const margin = Number(d.margin) || 0;
  const discount = Number(d.discount) || 0;
  if (d.marginUnit === "%") base += (base * margin) / 100;
  else base += margin;
  if (d.discountUnit === "%") base -= (base * discount) / 100;
  else base -= discount;
  return Math.max(0, base);
}

function toResult(
  d: Draft,
  catalogs: CatalogRecord[],
  collections: CatalogCollectionRecord[] = [],
  subItems: MakerAddItemResult[] = []
): MakerAddItemResult {
  const cat = catalogs.find((c) => c.id === d.catalogId);
  const col =
    collections.find((c) => c.id === d.collectionId) ||
    collections.find((c) => c.id === String(cat?.collectionId || ""));
  // Catalogs no longer require category/subcategory — fall back to catalog name
  const category =
    d.category.trim() || String(cat?.name || cat?.category || "").trim();
  const collectionId =
    d.collectionId ||
    String(cat?.collectionId || "").trim() ||
    undefined;
  return {
    area: d.area === "All Area" ? "" : d.area,
    category,
    subCategory: d.subCategory.trim(),
    code: d.code.trim(),
    catalogId: d.catalogId,
    catalogName: cat?.name || "",
    collectionId,
    collectionName:
      col?.name ||
      String(cat?.collectionName || "").trim() ||
      undefined,
    collectionCoverImage: col?.coverImage || undefined,
    catalogItemId: d.catalogItemId || undefined,
    name: d.name.trim(),
    description: d.description.trim(),
    specification: d.specification.trim(),
    model: d.model.trim() || undefined,
    warranty: d.warranty.trim() || undefined,
    sku: d.sku.trim() || d.code.trim() || undefined,
    priceType: d.priceType || "FIXED",
    unitPrice: Number(d.price) || 0,
    uom: d.uom.trim() || "Nos",
    qty: Number(d.qty) || 1,
    imageUrl: d.imageUrl || cat?.coverImage || undefined,
    descriptionItems: d.descriptionItems,
    margin: Number(d.margin) || 0,
    marginUnit: d.marginUnit,
    discount: Number(d.discount) || 0,
    discountUnit: d.discountUnit,
    tax: d.tax,
    hsn: d.hsn.trim(),
    subItems,
  };
}

/** Bundle selected catalog items into one catalog package row (PDF-editor style). */
function catalogPackageFromPicks(
  draft: Draft,
  picked: CatalogItem[],
  catalogs: CatalogRecord[],
  collections: CatalogCollectionRecord[]
): MakerAddItemResult {
  const cat = catalogs.find((c) => c.id === draft.catalogId);
  const col =
    collections.find((c) => c.id === draft.collectionId) ||
    collections.find((c) => c.id === String(cat?.collectionId || ""));
  const nested = picked.map((item, idx) => {
    const body =
      cleanCatalogText(item.description) ||
      cleanCatalogText(item.specification) ||
      String(item.name || "").trim();
    return {
      id: String(item.id || `pick-${idx}`),
      name: String(item.name || "").trim() || `Item ${idx + 1}`,
      description: body || String(item.name || "").trim(),
      imageUrl: item.imageUrl || item.image || undefined,
      price: Number(item.price) || 0,
      warranty: String(item.warranty || "").trim() || undefined,
      qty: Number(item.qty) || 0,
      uom: String(item.uom || item.unit || "").trim() || undefined,
    };
  });
  const total = nested.reduce((sum, row) => sum + (Number(row.price) || 0), 0);
  const catalogName = String(cat?.name || "Catalog").trim();
  const collectionId =
    draft.collectionId || String(cat?.collectionId || "").trim() || undefined;
  return {
    area: draft.area === "All Area" ? "" : draft.area,
    category: catalogName,
    subCategory: "",
    code: String(cat?.code || "").trim(),
    catalogId: draft.catalogId,
    catalogName,
    collectionId,
    collectionName:
      col?.name || String(cat?.collectionName || "").trim() || undefined,
    collectionCoverImage: col?.coverImage || undefined,
    name: catalogName,
    description: nested
      .map((row, idx) => `${idx + 1}) ${row.name}`)
      .join("\n"),
    specification: "",
    model: String(cat?.model || draft.model || "").trim() || undefined,
    unitPrice: total,
    uom: "LOT",
    qty: 1,
    imageUrl: cat?.coverImage || col?.coverImage || undefined,
    descriptionItems: nested,
    isCatalogPackage: true,
    margin: 0,
    marginUnit: "%",
    discount: 0,
    discountUnit: "%",
    tax: "",
    hsn: "",
    subItems: [],
  };
}

function imageFromCategory(
  categories: CategoryRecord[],
  categoryName?: string,
  subCategory?: string
) {
  const cat = categories.find((c) => c.name === categoryName);
  if (!cat) return "";
  const sub = subCategory ? cat.subCategoryImages?.[subCategory] : "";
  return sub || cat.imageUrl || "";
}

function applyCatalogItem(
  item: CatalogItem,
  prev: Draft,
  categories: CategoryRecord[] = [],
  catalogModel?: string
): Draft {
  return {
    ...prev,
    catalogItemId: item.id || prev.catalogItemId,
    name: item.name || prev.name,
    code: item.code || item.sku || prev.code,
    sku: item.sku || item.code || prev.sku,
    category: item.category || prev.category,
    subCategory: item.subCategory || prev.subCategory,
    description:
      cleanCatalogText(item.description) ||
      cleanCatalogText(prev.description) ||
      prev.description,
    specification:
      cleanCatalogText(item.specification) ||
      cleanCatalogText(prev.specification) ||
      prev.specification,
    model: catalogModel || item.model || prev.model,
    warranty: item.warranty || prev.warranty,
    priceType: item.priceType || prev.priceType || "FIXED",
    price: String(item.price ?? prev.price),
    uom: item.uom || item.unit || prev.uom,
    descriptionItems: item.descriptionItems || prev.descriptionItems,
    imageUrl:
      item.imageUrl ||
      item.image ||
      prev.imageUrl ||
      imageFromCategory(
        categories,
        item.category || prev.category,
        item.subCategory || prev.subCategory
      ),
    margin: item.margin != null ? String(item.margin) : prev.margin,
    marginUnit: item.marginUnit || prev.marginUnit,
    discount: item.discount != null ? String(item.discount) : prev.discount,
    discountUnit: item.discountUnit || prev.discountUnit,
    tax: item.tax || prev.tax,
    hsn: item.hsnCode || prev.hsn,
  };
}

type FormProps = {
  title: string;
  submitLabel: string;
  draft: Draft;
  setDraft: React.Dispatch<React.SetStateAction<Draft>>;
  collections: CatalogCollectionRecord[];
  catalogs: CatalogRecord[];
  categories: CategoryRecord[];
  uoms: UomRecord[];
  areas: string[];
  showCatalogRow?: boolean;
  showSettings: boolean;
  onToggleSettings: () => void;
  subItems?: SubDraft[];
  onAddSubitem?: () => void;
  onRemoveSubitem?: (id: string) => void;
  onClose: () => void;
  onSubmit: () => void;
  notice: string;
  setNotice: (v: string) => void;
  nested?: boolean;
  onQuickAddCategory?: () => void;
  onQuickAddSubCategory?: () => void;
  onQuickAddUom: () => void;
  onPickCatalogItem: () => void;
  onCatalogChange?: (catalogId: string) => void;
  onCollectionChange?: (collectionId: string) => void;
  pickedIds: string[];
  onTogglePicked: (item: CatalogItem) => void;
  onRemovePicked: (id: string) => void;
  onClearPicked?: () => void;
};

function ItemFormBody({
  title,
  submitLabel,
  draft,
  setDraft,
  collections,
  catalogs,
  categories,
  uoms,
  areas,
  showCatalogRow = true,
  showSettings,
  onToggleSettings,
  subItems,
  onAddSubitem,
  onRemoveSubitem,
  onClose,
  onSubmit,
  notice,
  setNotice,
  nested = false,
  onQuickAddUom,
  onPickCatalogItem,
  onCatalogChange,
  onCollectionChange,
  pickedIds,
  onTogglePicked,
  onRemovePicked,
  onClearPicked,
}: FormProps) {
  const filteredCatalogs = useMemo(
    () => catalogsInCollection(catalogs, draft.collectionId),
    [catalogs, draft.collectionId]
  );
  const catalogItems = itemsForCatalog(catalogs, draft.catalogId);
  const selectedCatalog = catalogs.find((c) => c.id === draft.catalogId);
  const hasUnassigned = catalogs.some(
    (c) => !String(c.collectionId || "").trim()
  );
  const [itemSearch, setItemSearch] = useState("");

  const missingName = !draft.name.trim();
  const missingUom = !draft.uom.trim();
  const missingPrice = draft.price === "" || Number.isNaN(Number(draft.price));
  const missingQty = draft.qty === "" || Number(draft.qty) <= 0;
  const hasPicks = pickedIds.length > 0;
  const canSubmit =
    hasPicks ||
    (!missingName && !missingUom && !missingPrice && !missingQty);
  const showCustomFields = !hasPicks;

  const subTotal = (subItems || []).reduce((s, it) => s + lineAmount(it), 0);
  const pickedTotal = hasPicks
    ? pickedIds.reduce((sum, id) => {
        const it = catalogItems.find((c) => c.id === id);
        return sum + (Number(it?.price) || 0);
      }, 0)
    : 0;
  const total = hasPicks ? pickedTotal + subTotal : lineAmount(draft) + subTotal;
  const req = (missing: boolean) => (missing ? requiredEmptyClass : fieldClass);

  const onPickImage = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setDraft((d) => ({ ...d, imageUrl: String(reader.result || "") }));
    };
    reader.readAsDataURL(file);
  };

  const tip = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(""), 1800);
  };

  return (
    <div
      className={`flex max-h-[94vh] w-[96vw] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl ${
        nested ? "max-w-[1100px]" : "max-w-[1280px]"
      }`}
    >
      <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
        <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
          aria-label="Close"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M6 6l12 12M18 6L6 18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>

      {notice ? (
        <div className="border-b border-[#eadfcf] bg-[#f7f3ec] px-5 py-2 text-xs font-medium text-[#6b5f52]">
          {notice}
        </div>
      ) : null}

      <div className="overflow-y-auto px-5 py-5">
        <div className="flex flex-col gap-5 lg:flex-row">
          <div className="flex w-full shrink-0 flex-col gap-3 lg:w-[168px]">
            <label className="relative flex aspect-square w-full cursor-pointer flex-col items-center justify-center gap-1.5 overflow-hidden rounded-2xl border border-dashed border-[#d4cbc0] bg-[#f7f3ec] px-2 text-center transition hover:border-[#b89a6a] hover:bg-[#f3ebe0]">
              {draft.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={designAssetUrl(draft.imageUrl)}
                  alt="Item"
                  className="h-full w-full object-cover"
                />
              ) : (
                <>
                  <span className="text-[#8a7b68]">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                      <rect
                        x="3"
                        y="5"
                        width="18"
                        height="14"
                        rx="2"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      />
                      <circle cx="8.5" cy="10" r="1.5" fill="currentColor" />
                      <path
                        d="M21 16l-5-5-7 7"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <span className="text-[11px] font-medium text-[#6b5f52]">
                    Add image
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                className="absolute inset-0 cursor-pointer opacity-0"
                onChange={(e) => {
                  onPickImage(e.target.files?.[0] || null);
                  e.target.value = "";
                }}
              />
            </label>
            <div className="flex flex-wrap gap-1.5">
              <label className="inline-flex cursor-pointer items-center rounded-lg border border-[#e7ddd0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#4a4036] hover:border-[#c9b79a]">
                {draft.imageUrl ? "Change" : "Add image"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    onPickImage(e.target.files?.[0] || null);
                    e.target.value = "";
                  }}
                />
              </label>
              {draft.imageUrl ? (
                <button
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, imageUrl: "" }))}
                  className="inline-flex items-center rounded-lg border border-[#e7ddd0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#6b5f52] hover:bg-[#f3ebe0]"
                >
                  Remove
                </button>
              ) : null}
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-3.5">
            {showCatalogRow ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <Label>
                      Collection<span className="text-[#b89a6a]">*</span>
                    </Label>
                    <select
                      value={draft.collectionId}
                      onChange={(e) => {
                        const collectionId = e.target.value;
                        setItemSearch("");
                        const nextCatalogs = catalogsInCollection(
                          catalogs,
                          collectionId
                        );
                        const nextCatalogId = nextCatalogs[0]?.id || "";
                        setDraft((d) => ({
                          ...blankDraft(nextCatalogId, collectionId),
                          area: d.area,
                          qty: d.qty || "1",
                        }));
                        onCollectionChange?.(collectionId);
                        if (nextCatalogId) onCatalogChange?.(nextCatalogId);
                      }}
                      className={fieldClass}
                    >
                      {collections.length === 0 && !hasUnassigned ? (
                        <option value="">No collections</option>
                      ) : null}
                      {collections.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                      {hasUnassigned ? (
                        <option value="">Unassigned</option>
                      ) : null}
                    </select>
                  </div>
                  <div>
                    <Label>
                      Catalog<span className="text-[#b89a6a]">*</span>
                    </Label>
                    <select
                      value={draft.catalogId}
                      onChange={(e) => {
                        const catalogId = e.target.value;
                        setItemSearch("");
                        setDraft((d) => ({
                          ...d,
                          catalogId,
                          catalogItemId: "",
                          name: "",
                          price: "",
                          uom: "",
                          category: "",
                          subCategory: "",
                          code: "",
                          sku: "",
                          model: "",
                          warranty: "",
                          priceType: "FIXED",
                          description: "",
                          specification: "",
                          descriptionItems: [],
                        }));
                        onCatalogChange?.(catalogId);
                      }}
                      className={fieldClass}
                      disabled={!filteredCatalogs.length}
                    >
                      {!filteredCatalogs.length ? (
                        <option value="">No catalogs in collection</option>
                      ) : (
                        filteredCatalogs.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                            {c.model ? ` · ${c.model}` : ""}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <div>
                    <Label>
                      Area<span className="text-[#b89a6a]">*</span>
                    </Label>
                    <select
                      value={draft.area}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, area: e.target.value }))
                      }
                      className={fieldClass}
                    >
                      {areas.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <p className="text-[11px] text-[#8a7b68]">
                  Choose collection → catalog → pick item(s) below
                </p>
              </div>
            ) : null}

            {catalogItems.length > 0 ? (
              <CatalogItemBrowser
                items={catalogItems}
                catalogName={selectedCatalog?.name || ""}
                catalogModel={selectedCatalog?.model}
                selectedIds={pickedIds}
                search={itemSearch}
                onSearch={setItemSearch}
                onToggle={onTogglePicked}
                onClearSelected={() => {
                  if (onClearPicked) onClearPicked();
                  else pickedIds.forEach((id) => onRemovePicked(id));
                }}
              />
            ) : draft.catalogId ? (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
                No items in this catalog yet. Add them in Settings → Quotation
                Catalogs, or enter a custom item below.
              </p>
            ) : draft.collectionId || collections.length > 0 ? (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
                Select a catalog in this collection to browse items.
              </p>
            ) : null}

            {hasPicks ? (
              <div className="rounded-xl border border-[#eadfcf] bg-[#f7f3ec] px-3.5 py-3 text-[12px] leading-relaxed text-[#5c5348]">
                <p className="font-semibold text-[#2c241c]">
                  Ready to add 1 catalog package · {pickedIds.length} item
                  {pickedIds.length === 1 ? "" : "s"} nested
                </p>
                <p className="mt-0.5">
                  Items are grouped under this catalog on the estimate (like the
                  Catalog PDF Editor), with collection banner, model and total.
                </p>
              </div>
            ) : null}

            {showCustomFields ? (
              <>
                <div>
                  <div className="mb-1.5 flex items-center gap-1.5">
                    <Label className="mb-0">
                      Item Name<span className="text-[#b89a6a]">*</span>
                    </Label>
                    {catalogItems.length > 0 ? null : (
                      <PlusMini
                        label="Pick from catalog"
                        onClick={onPickCatalogItem}
                      />
                    )}
                  </div>
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, name: e.target.value }))
                    }
                    className={req(missingName)}
                    placeholder="Custom item name (or select from catalog above)"
                  />
                </div>

                <div>
                  <Label>Description</Label>
                  <textarea
                    value={draft.description}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, description: e.target.value }))
                    }
                    rows={3}
                    className="w-full rounded-xl border border-[#e7ddd0] bg-white px-4 py-2.5 text-sm text-[#2c241c] placeholder:text-[#9a8f80] focus:outline-hidden focus:ring-3 focus:border-[#b89a6a] focus:ring-[#b89a6a]/20"
                    placeholder="Item description"
                  />
                </div>

                <div>
                  <Label>Specification</Label>
                  <input
                    type="text"
                    value={draft.specification}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, specification: e.target.value }))
                    }
                    className={fieldClass}
                    placeholder="Specification"
                  />
                </div>

                <div>
                  <Label>Warranty</Label>
                  <input
                    type="text"
                    value={draft.warranty}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, warranty: e.target.value }))
                    }
                    className={fieldClass}
                    placeholder="e.g. 2 years — stored on the item"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <div className="mb-1.5 flex items-center gap-1.5">
                      <Label className="mb-0">
                        UOM<span className="text-[#b89a6a]">*</span>
                      </Label>
                      <PlusMini label="Add UOM" onClick={onQuickAddUom} />
                    </div>
                    <select
                      value={draft.uom}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, uom: e.target.value }))
                      }
                      className={req(missingUom)}
                    >
                      <option value="">Select UOM</option>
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
                      {draft.uom &&
                      !uoms.some(
                        (u) => (u.abbreviation || u.name) === draft.uom
                      ) ? (
                        <option value={draft.uom}>{draft.uom}</option>
                      ) : null}
                    </select>
                  </div>
                  <div>
                    <Label>
                      Price<span className="text-[#b89a6a]">*</span>
                    </Label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={draft.price}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, price: e.target.value }))
                      }
                      className={req(missingPrice)}
                      placeholder="Price"
                    />
                  </div>
                  <div>
                    <Label>
                      Quantity<span className="text-[#b89a6a]">*</span>
                    </Label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={draft.qty}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, qty: e.target.value }))
                      }
                      className={req(missingQty)}
                      placeholder="1"
                    />
                  </div>
                </div>
              </>
            ) : null}

            <button
              type="button"
              onClick={onToggleSettings}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              {nested ? "Settings" : "Settings & Sub Items"}
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                className={`transition ${showSettings ? "rotate-180" : ""}`}
              >
                <path
                  d="M6 9l6 6 6-6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {showSettings ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <Label>Margin</Label>
                    <div className="flex">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={draft.margin}
                        onChange={(e) =>
                          setDraft((d) => ({ ...d, margin: e.target.value }))
                        }
                        className={`h-11 min-w-0 flex-1 rounded-l-lg border border-gray-300 bg-white px-4 text-sm text-gray-800 focus:outline-hidden focus:ring-3 ${accent.ring}`}
                      />
                      <select
                        value={draft.marginUnit}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            marginUnit: e.target.value as "%" | "INR",
                          }))
                        }
                        className={unitSelectClass}
                      >
                        <option value="%">%</option>
                        <option value="INR">₹</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <Label>Discount</Label>
                    <div className="flex">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={draft.discount}
                        onChange={(e) =>
                          setDraft((d) => ({ ...d, discount: e.target.value }))
                        }
                        className={`h-11 min-w-0 flex-1 rounded-l-lg border border-gray-300 bg-white px-4 text-sm text-gray-800 focus:outline-hidden focus:ring-3 ${accent.ring}`}
                      />
                      <select
                        value={draft.discountUnit}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            discountUnit: e.target.value as "%" | "INR",
                          }))
                        }
                        className={unitSelectClass}
                      >
                        <option value="%">%</option>
                        <option value="INR">₹</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 flex items-center gap-1">
                      <Label className="mb-0">Tax</Label>
                      <span className="text-[#b89a6a]">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                          <path
                            d="M14 4h6v6M20 4l-9 9"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                          <path
                            d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                        </svg>
                      </span>
                    </div>
                    <select
                      value={draft.tax}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, tax: e.target.value }))
                      }
                      className={fieldClass}
                    >
                      <option value="">Tax</option>
                      {TAX_OPTIONS.filter(Boolean).map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>HSN/SAC</Label>
                    <input
                      type="text"
                      value={draft.hsn}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, hsn: e.target.value }))
                      }
                      className={fieldClass}
                      placeholder="HSN/SAC Code"
                    />
                  </div>
                </div>

                {!nested && onAddSubitem ? (
                  <>
                    {(subItems || []).length > 0 ? (
                      <div className="space-y-2">
                        {subItems!.map((sub, idx) => (
                          <div
                            key={sub.id}
                            className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-gray-800">
                                {idx + 1}. {sub.name || "Untitled subitem"}
                              </p>
                              <p className="text-xs text-gray-500">
                                {sub.qty || 1} {sub.uom || "Nos"} · ₹{" "}
                                {lineAmount(sub).toLocaleString("en-IN")}
                              </p>
                            </div>
                            <button
                              type="button"
                              title="Remove subitem"
                              onClick={() => onRemoveSubitem?.(sub.id)}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#b89a6a] hover:bg-[#2c241c]/10"
                            >
                              <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                              >
                                <path
                                  d="M4 7h16M9 7V5h6v2M8 7l1 12h6l1-12"
                                  stroke="currentColor"
                                  strokeWidth="1.6"
                                  strokeLinecap="round"
                                />
                              </svg>
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : null}
                    <button
                      type="button"
                      onClick={onAddSubitem}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#2c241c]/10 text-sm font-medium text-[#b89a6a] hover:bg-[#2c241c]/15"
                    >
                      <span className="text-base leading-none">+</span>
                      Add Subitem
                    </button>
                  </>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-4 border-t border-gray-100 px-5 py-4">
        <div className="mr-auto flex items-center gap-1.5 text-sm text-gray-700">
          <span>Price: ₹ {Math.round(total).toLocaleString("en-IN")}</span>
          <span className="text-[#b89a6a]" title="Includes margin, discount & subitems">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
              <path
                d="M12 10v6M12 7.5v.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </div>
        <button
          type="button"
          disabled={!canSubmit}
          onClick={onSubmit}
          className={`inline-flex h-10 min-w-[120px] items-center justify-center rounded-lg px-5 text-sm font-medium text-white transition ${
            canSubmit
              ? `${accent.bg} ${accent.bgHover}`
              : "cursor-not-allowed bg-slate-400"
          }`}
        >
          {hasPicks
            ? `Add catalog (${pickedIds.length} item${
                pickedIds.length === 1 ? "" : "s"
              })`
            : submitLabel}
        </button>
      </div>
    </div>
  );
}

type Props = {
  open: boolean;
  existingAreas?: string[];
  initialItem?: MakerAddItemResult | null;
  title?: string;
  submitLabel?: string;
  onClose: () => void;
  onAdd: (item: MakerAddItemResult | MakerAddItemResult[]) => void;
};

export default function MakerAddItemModal({
  open,
  existingAreas = [],
  initialItem = null,
  title,
  submitLabel,
  onClose,
  onAdd,
}: Props) {
  const [settings, setSettings] = useState<QuotationCatalogSettings | null>(
    null
  );
  const [collections, setCollections] = useState<CatalogCollectionRecord[]>(
    []
  );
  const [catalogs, setCatalogs] = useState<CatalogRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [uoms, setUoms] = useState<UomRecord[]>([]);
  const [draft, setDraft] = useState<Draft>(blankDraft());
  const [subItems, setSubItems] = useState<SubDraft[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [notice, setNotice] = useState("");
  const [subOpen, setSubOpen] = useState(false);
  const [subDraft, setSubDraft] = useState<Draft>(blankDraft());
  const [subShowSettings, setSubShowSettings] = useState(false);
  const [subNotice, setSubNotice] = useState("");
  const [quickAdd, setQuickAdd] = useState<{
    kind: QuickAddKind;
    target: QuickAddTarget;
  } | null>(null);
  const [pickerTarget, setPickerTarget] = useState<QuickAddTarget | null>(null);
  const [pickedIds, setPickedIds] = useState<string[]>([]);

  const mergeCatalogRecord = useCallback((row: Record<string, unknown>) => {
    const normalized = normalizeCatalogSettings(
      { catalogs: [row], categories: [], uoms: [] },
      { useDefaults: false }
    ).catalogs[0];
    if (!normalized) return;
    setCatalogs((prev) =>
      prev.some((c) => c.id === normalized.id)
        ? prev.map((c) => (c.id === normalized.id ? { ...c, ...normalized } : c))
        : [...prev, normalized]
    );
    setSettings((prev) =>
      prev
        ? {
            ...prev,
            catalogs: prev.catalogs.some((c) => c.id === normalized.id)
              ? prev.catalogs.map((c) =>
                  c.id === normalized.id ? { ...c, ...normalized } : c
                )
              : [...prev.catalogs, normalized],
          }
        : prev
    );
  }, []);

  const loadCatalogItems = useCallback(
    async (
      catalogId: string,
      known: CatalogRecord[] = [],
      opts?: { selectAll?: boolean }
    ) => {
      if (!catalogId) return;
      let items: CatalogItem[] = [];
      const local = known.find((c) => c.id === catalogId);
      if (local?.catalogItems?.length) {
        mergeCatalogRecord(local as unknown as Record<string, unknown>);
        items = local.catalogItems;
      } else {
        try {
          const row = await quotationCatalogsApi.get(catalogId);
          mergeCatalogRecord(row);
          items =
            normalizeCatalogSettings(
              { catalogs: [row], categories: [], uoms: [] },
              { useDefaults: false }
            ).catalogs[0]?.catalogItems || [];
        } catch {
          // keep empty list; user can type a custom item
        }
      }
      if (opts?.selectAll) {
        setPickedIds(items.map((it) => String(it.id || "")).filter(Boolean));
      }
    },
    [mergeCatalogRecord]
  );

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      try {
        const bundle = await quotationCatalogsApi.getBundle();
        if (cancelled) return;
        const normalized = normalizeCatalogSettings(bundle, {
          useDefaults: false,
        });
        setSettings(normalized);
        const cols = normalized.collections || [];
        setCollections(cols);
        setCatalogs(normalized.catalogs);
        setCategories(normalized.categories);
        setUoms(normalized.uoms);
        const preferredCatalogId =
          initialItem?.catalogId || normalized.catalogs[0]?.id || "";
        const { collectionId, catalogId } = resolveInitialSelection(
          normalized.catalogs,
          cols,
          preferredCatalogId
        );
        setDraft(
          initialItem
            ? draftFromResult(initialItem, catalogId, collectionId)
            : blankDraft(catalogId, collectionId)
        );
        setSubItems([]);
        setShowSettings(false);
        setNotice("");
        setSubOpen(false);
        setQuickAdd(null);
        setPickerTarget(null);
        setPickedIds([]);
        if (catalogId) {
          void loadCatalogItems(catalogId, normalized.catalogs, {
            selectAll: !initialItem,
          });
        }
      } catch {
        if (!cancelled) {
          const normalized = normalizeCatalogSettings(null);
          setSettings(normalized);
          const cols = normalized.collections || [];
          setCollections(cols);
          setCatalogs(normalized.catalogs);
          setCategories(normalized.categories);
          setUoms(normalized.uoms);
          const preferredCatalogId =
            initialItem?.catalogId || normalized.catalogs[0]?.id || "";
          const { collectionId, catalogId } = resolveInitialSelection(
            normalized.catalogs,
            cols,
            preferredCatalogId
          );
          setDraft(
            initialItem
              ? draftFromResult(initialItem, catalogId, collectionId)
              : blankDraft(catalogId, collectionId)
          );
          if (catalogId && !initialItem) {
            void loadCatalogItems(catalogId, normalized.catalogs, {
              selectAll: true,
            });
          }
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, loadCatalogItems, initialItem]);

  const areas = useMemo(() => {
    const extra = existingAreas.filter(Boolean);
    return Array.from(new Set([...DEFAULT_AREAS, ...extra]));
  }, [existingAreas]);

  const activeDraft = quickAdd?.target === "sub" ? subDraft : draft;
  const setActiveDraft =
    quickAdd?.target === "sub" ? setSubDraft : setDraft;
  const setActiveNotice =
    quickAdd?.target === "sub" ? setSubNotice : setNotice;

  const persistSettings = async (next: QuotationCatalogSettings) => {
    const catalogsWithItems = next.catalogs.map((c) => {
      if (c.catalogItems?.length) return c;
      const prev = catalogs.find((x) => x.id === c.id);
      return prev?.catalogItems?.length
        ? {
            ...c,
            catalogItems: prev.catalogItems,
            items: prev.catalogItems.length,
          }
        : c;
    });
    const payload = { ...next, catalogs: catalogsWithItems };
    setSettings(payload);
    setCatalogs(payload.catalogs);
    setCategories(payload.categories);
    setUoms(payload.uoms);
    try {
      await quotationCatalogsApi.saveBundle(payload);
    } catch {
      // keep local options even if remote save fails
    }
  };

  const handleQuickSave = async (value: {
    name: string;
    abbreviation?: string;
  }) => {
    if (!quickAdd || !settings) return;
    const base = settings;
    const target = quickAdd.target;

    if (quickAdd.kind === "category") {
      const exists = base.categories.some(
        (c) => c.name.toLowerCase() === value.name.toLowerCase()
      );
      if (exists) {
        setActiveDraft((d) => ({ ...d, category: value.name, subCategory: "" }));
        setActiveNotice("Category already exists — selected");
      } else {
        const next: QuotationCatalogSettings = {
          ...base,
          categories: [
            {
              id: `cat-${Date.now()}`,
              name: value.name,
              description: "",
              subCategories: [],
            },
            ...base.categories,
          ],
        };
        await persistSettings(next);
        setActiveDraft((d) => ({
          ...d,
          category: value.name,
          subCategory: "",
        }));
        setActiveNotice("Category added");
      }
    } else if (quickAdd.kind === "subCategory") {
      const categoryName = activeDraft.category.trim();
      if (!categoryName) {
        setActiveNotice("Select or add a category first");
        setQuickAdd(null);
        return;
      }
      let nextCategories = [...base.categories];
      let cat = nextCategories.find((c) => c.name === categoryName);
      if (!cat) {
        cat = {
          id: `cat-${Date.now()}`,
          name: categoryName,
          description: "",
          subCategories: [value.name],
        };
        nextCategories = [cat, ...nextCategories];
      } else if (
        !(cat.subCategories || []).some(
          (s) => s.toLowerCase() === value.name.toLowerCase()
        )
      ) {
        nextCategories = nextCategories.map((c) =>
          c.id === cat!.id
            ? { ...c, subCategories: [...(c.subCategories || []), value.name] }
            : c
        );
      }
      await persistSettings({ ...base, categories: nextCategories });
      setActiveDraft((d) => ({ ...d, subCategory: value.name }));
      setActiveNotice("Sub category added");
    } else if (quickAdd.kind === "uom") {
      const abbr = value.abbreviation || value.name;
      const exists = base.uoms.some(
        (u) =>
          u.name.toLowerCase() === value.name.toLowerCase() ||
          (u.abbreviation || "").toLowerCase() === abbr.toLowerCase()
      );
      if (!exists) {
        await persistSettings({
          ...base,
          uoms: [
            {
              id: `uom-${Date.now()}`,
              name: value.name,
              abbreviation: abbr,
            },
            ...base.uoms,
          ],
        });
      }
      setActiveDraft((d) => ({ ...d, uom: abbr }));
      setActiveNotice(exists ? "UOM already exists — selected" : "UOM added");
    }

    setQuickAdd(null);
    window.setTimeout(() => setActiveNotice(""), 1800);
  };

  const openQuick = (kind: QuickAddKind, target: QuickAddTarget) => {
    const current = target === "sub" ? subDraft : draft;
    if (kind === "subCategory" && !current.category.trim()) {
      const setN = target === "sub" ? setSubNotice : setNotice;
      setN("Select or add a category first");
      window.setTimeout(() => setN(""), 1800);
      return;
    }
    setQuickAdd({ kind, target });
  };

  const pickerItems = useMemo(() => {
    const id =
      pickerTarget === "sub" ? subDraft.catalogId : draft.catalogId;
    return catalogs.find((c) => c.id === id)?.catalogItems || [];
  }, [pickerTarget, subDraft.catalogId, draft.catalogId, catalogs]);

  if (!open) return null;

  const formShared = {
    collections,
    catalogs,
    categories,
    uoms,
    areas,
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/40 p-3 sm:p-4">
      <ItemFormBody
        title={title || (initialItem ? "Edit Item" : "Add Item")}
        submitLabel={submitLabel || (initialItem ? "Update Item" : "Add Item")}
        draft={draft}
        setDraft={setDraft}
        {...formShared}
        showSettings={showSettings}
        onToggleSettings={() => setShowSettings((v) => !v)}
        subItems={subItems}
        onAddSubitem={() => {
          setShowSettings(true);
          setSubDraft(blankDraft(draft.catalogId, draft.collectionId));
          setSubShowSettings(false);
          setSubNotice("");
          setSubOpen(true);
        }}
        onRemoveSubitem={(id) =>
          setSubItems((prev) => prev.filter((s) => s.id !== id))
        }
        onClose={onClose}
        notice={notice}
        setNotice={setNotice}
        onQuickAddCategory={() => openQuick("category", "main")}
        onQuickAddSubCategory={() => openQuick("subCategory", "main")}
        onQuickAddUom={() => openQuick("uom", "main")}
        onPickCatalogItem={() => setPickerTarget("main")}
        onCollectionChange={() => {
          setPickedIds([]);
        }}
        onCatalogChange={(id) => {
          setPickedIds([]);
          const cat = catalogs.find((c) => c.id === id);
          setDraft((d) => ({
            ...d,
            model: String(cat?.model || ""),
            collectionId:
              String(cat?.collectionId || "").trim() || d.collectionId,
          }));
          void loadCatalogItems(id, catalogs, { selectAll: true });
        }}
        pickedIds={pickedIds}
        onTogglePicked={(item) => {
          setPickedIds((prev) =>
            prev.includes(item.id)
              ? prev.filter((id) => id !== item.id)
              : [...prev, item.id]
          );
          const catModel = catalogs.find((c) => c.id === draft.catalogId)?.model;
          setDraft((d) =>
            applyCatalogItem(item, d, categories, catModel)
          );
        }}
        onRemovePicked={(id) =>
          setPickedIds((prev) => prev.filter((x) => x !== id))
        }
        onClearPicked={() => setPickedIds([])}
        onSubmit={() => {
          const catalogItems = itemsForCatalog(catalogs, draft.catalogId);
          const picked = initialItem
            ? []
            : pickedIds
                .map((id) => catalogItems.find((it) => it.id === id))
                .filter((it): it is CatalogItem => Boolean(it));
          if (picked.length) {
            // One catalog package row with nested items (same as Catalog PDF Editor)
            onAdd(
              catalogPackageFromPicks(
                draft,
                picked,
                catalogs,
                collections
              )
            );
          } else {
            onAdd(
              toResult(
                draft,
                catalogs,
                collections,
                subItems.map((s) => toResult(s, catalogs, collections))
              )
            );
          }
          setPickedIds([]);
          setSubItems([]);
          onClose();
        }}
      />

      {subOpen ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/30 p-3">
          <ItemFormBody
            nested
            title="Add Sub Item"
            submitLabel="Add Sub Item"
            draft={subDraft}
            setDraft={setSubDraft}
            {...formShared}
            showCatalogRow
            showSettings={subShowSettings}
            onToggleSettings={() => setSubShowSettings((v) => !v)}
            onClose={() => setSubOpen(false)}
            onSubmit={() => {
              setSubItems((prev) => [
                ...prev,
                { ...subDraft, id: `sub-${Date.now()}-${prev.length}` },
              ]);
              setSubOpen(false);
              setShowSettings(true);
            }}
            notice={subNotice}
            setNotice={setSubNotice}
            onQuickAddCategory={() => openQuick("category", "sub")}
            onQuickAddSubCategory={() => openQuick("subCategory", "sub")}
            onQuickAddUom={() => openQuick("uom", "sub")}
            onPickCatalogItem={() => setPickerTarget("sub")}
            onCollectionChange={() => undefined}
            onCatalogChange={(id) => {
              const cat = catalogs.find((c) => c.id === id);
              setSubDraft((d) => ({
                ...d,
                model: String(cat?.model || ""),
                collectionId:
                  String(cat?.collectionId || "").trim() || d.collectionId,
              }));
              void loadCatalogItems(id);
            }}
            pickedIds={[]}
            onTogglePicked={(item) => {
              const catModel = catalogs.find(
                (c) => c.id === subDraft.catalogId
              )?.model;
              setSubDraft((d) =>
                applyCatalogItem(item, d, categories, catModel)
              );
            }}
            onRemovePicked={() => undefined}
          />
        </div>
      ) : null}

      {quickAdd ? (
        <QuickAddDialog
          kind={quickAdd.kind}
          categoryName={
            quickAdd.kind === "subCategory" ? activeDraft.category : undefined
          }
          onClose={() => setQuickAdd(null)}
          onSave={(v) => void handleQuickSave(v)}
        />
      ) : null}

      {pickerTarget ? (
        <CatalogItemPicker
          items={pickerItems}
          onClose={() => setPickerTarget(null)}
          onPick={(item) => {
            if (pickerTarget === "sub") {
              const catModel = catalogs.find(
                (c) => c.id === subDraft.catalogId
              )?.model;
              setSubDraft((d) =>
                applyCatalogItem(item, d, categories, catModel)
              );
              setPickerTarget(null);
              return;
            }
            const catModel = catalogs.find((c) => c.id === draft.catalogId)
              ?.model;
            setPickedIds((prev) =>
              prev.includes(item.id) ? prev : [...prev, item.id]
            );
            setDraft((d) =>
              applyCatalogItem(item, d, categories, catModel)
            );
            setPickerTarget(null);
          }}
        />
      ) : null}
    </div>
  );
}
