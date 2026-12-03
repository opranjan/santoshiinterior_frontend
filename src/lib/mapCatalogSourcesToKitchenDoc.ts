import { designAssetUrl } from "@/lib/designAssets";
import {
  catalogId,
  cloneHardware,
  createBlankElevations,
  createDefaultHardware,
  createEmptyHardware,
  createEmptyKitchenPage,
  createEmptyPriceRow,
  createSignatureSeriesDefaults,
  isKnownSignatureKitchen,
  kitchenSlugFromName,
  renumberCatalogRows,
  sanitizeElevations,
  type CatalogPageVariant,
  type CatalogPicture,
  type CatalogRow,
  type CatalogTablePage,
  type KitchenCatalogDoc,
  type SignatureHardware,
  type SignatureKitchenPage,
} from "@/lib/kitchenCatalogDefaults";
import type {
  ModularCatalog,
  ModularCatalogItem,
  ModularSeries,
  ModularSizeItem,
} from "@/services/crmApi";

export type QuotationCatalogItemLike = {
  id?: string;
  name?: string;
  code?: string;
  description?: string;
  specification?: string;
  warranty?: string;
  price?: number | string;
  qty?: number | string;
  uom?: string;
  imageUrl?: string | null;
  image?: string | null;
  sortOrder?: number;
};

export type QuotationCatalogLike = {
  id?: string;
  name?: string;
  description?: string;
  model?: string;
  areaSize?: number | string;
  /** Area unit chosen from the UOMs list (e.g. "Sq Ft", "SQ MT") */
  areaUnit?: string;
  coverImage?: string | null;
  collectionId?: string | null;
  collectionName?: string;
  /** Banner from the parent QuotationCatalogCollection (enriched client-side). */
  collectionCoverImage?: string | null;
  catalogItems?: QuotationCatalogItemLike[];
  items?: QuotationCatalogItemLike[] | number;
};

export function formatCatalogAreaSize(value: unknown, unit?: string): string {
  if (value == null) return "";
  const raw = String(value).trim();
  if (!raw) return "";
  const n = Number(raw.replace(/[^\d.]/g, ""));
  if (!Number.isFinite(n) || n <= 0) return "";
  const text = Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
  const unitText = String(unit || "").trim() || "sq.ft";
  // Preserve a unit already embedded in a legacy string value.
  if (typeof value === "string" && /\d/.test(raw)) {
    const suffix = raw
      .replace(/.*?\d[\d,]*(?:\.\d+)?/, "")
      .replace(/^[)\s]+/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (suffix) return `${text} ${suffix}`;
  }
  return `${text} ${unitText}`;
}

export type QuotationCollectionLike = {
  id?: string;
  name?: string;
  description?: string;
  coverImage?: string | null;
  sortOrder?: number;
};

/** One quotation catalog per table page (description lists its items). */
const CATALOGS_PER_PAGE = 1;
const UNASSIGNED_KEY = "__none__";
const VARIANTS: CatalogPageVariant[] = ["green", "yellow", "yellow", "blue", "blue", "blue", "blue"];

export function enrichCatalogsWithCollections(
  catalogs: QuotationCatalogLike[],
  collections: QuotationCollectionLike[] = []
): QuotationCatalogLike[] {
  const byId = new Map(
    collections
      .filter((c) => c?.id)
      .map((c) => [String(c.id), c] as const)
  );
  return catalogs.map((catalog) => {
    const collectionId = String(catalog.collectionId || "").trim() || null;
    const col = collectionId ? byId.get(collectionId) : undefined;
    return {
      ...catalog,
      collectionId,
      collectionName:
        String(catalog.collectionName || "").trim() ||
        String(col?.name || "").trim() ||
        "",
      collectionCoverImage:
        catalog.collectionCoverImage || col?.coverImage || null,
    };
  });
}

function collectionKey(catalog: QuotationCatalogLike) {
  return String(catalog.collectionId || "").trim() || UNASSIGNED_KEY;
}

function collectionLabel(catalog: QuotationCatalogLike) {
  return String(catalog.collectionName || "").trim() || "Unassigned";
}

export type CatalogCollectionGroup = {
  key: string;
  label: string;
  coverImage?: string | null;
  catalogs: QuotationCatalogLike[];
};

/** Group catalogs under their collection (Unassigned last). */
export function groupCatalogsByCollection(
  catalogs: QuotationCatalogLike[]
): CatalogCollectionGroup[] {
  const groups = new Map<string, QuotationCatalogLike[]>();
  const order: string[] = [];
  for (const catalog of catalogs) {
    const key = collectionKey(catalog);
    if (!groups.has(key)) {
      groups.set(key, []);
      order.push(key);
    }
    groups.get(key)!.push(catalog);
  }
  order.sort((a, b) => {
    if (a === UNASSIGNED_KEY) return 1;
    if (b === UNASSIGNED_KEY) return -1;
    return collectionLabel(groups.get(a)![0]).localeCompare(
      collectionLabel(groups.get(b)![0])
    );
  });
  return order.map((key) => {
    const list = groups.get(key) || [];
    const first = list[0];
    return {
      key,
      label: key === UNASSIGNED_KEY ? "Unassigned" : collectionLabel(first),
      coverImage: first?.collectionCoverImage || null,
      catalogs: list,
    };
  });
}

/** Flat list sorted collection-wise (for Load all / default import). */
export function sortCatalogsByCollection(catalogs: QuotationCatalogLike[]) {
  return groupCatalogsByCollection(catalogs).flatMap((g) => g.catalogs);
}

function formatRate(price: number | string | undefined, uom?: string) {
  const n = typeof price === "number" ? price : Number(price);
  const amount = Number.isFinite(n) ? String(Math.round(n)) : String(price || "").trim();
  const unit = String(uom || "").trim().toUpperCase();
  if (!amount && !unit) return "";
  if (!unit) return amount;
  if (!amount) return unit;
  return `${amount} ${unit}`;
}

function formatMoney(price: number | string | undefined) {
  const n = typeof price === "number" ? price : Number(price);
  if (!Number.isFinite(n) || n === 0) return "";
  return String(Math.round(n));
}

function itemDescriptionText(item: QuotationCatalogItemLike) {
  const description = String(item.description || "").trim();
  const specification = String(item.specification || "").trim();
  return [description, specification].filter(Boolean).join("\n");
}

function rowDescription(item: QuotationCatalogItemLike) {
  const name = String(item.name || "").trim();
  const body = itemDescriptionText(item);
  if (body) return body;
  return name;
}

function picturesFromUrl(url?: string | null): CatalogPicture[] {
  const resolved = designAssetUrl(url);
  if (!resolved) return [];
  return [{ id: catalogId(), url: resolved }];
}

function itemImageUrl(item: QuotationCatalogItemLike) {
  return designAssetUrl(item.imageUrl || item.image || "") || "";
}

function catalogToRow(
  catalog: QuotationCatalogLike,
  pageId: string,
  sr: number
): CatalogRow {
  const items = extractQuotationItems(catalog);
  const catalogIdStr = catalog.id ? String(catalog.id) : "";
  const total = items.reduce((sum, item) => {
    const n = typeof item.price === "number" ? item.price : Number(item.price);
    return sum + (Number.isFinite(n) ? n : 0);
  }, 0);
  const model =
    String(catalog.model || "").trim() ||
    String(catalog.name || "").trim() ||
    `Catalog ${sr}`;
  const areaLabel = formatCatalogAreaSize(
    catalog.areaSize ??
      (catalog as { area?: unknown }).area ??
      (catalog as { areaSqFt?: unknown }).areaSqFt,
    catalog.areaUnit
  );
  const lineItems = items.map((item, idx) => {
    const body = itemDescriptionText(item) || String(item.name || "").trim();
    const numbered = body ? `${idx + 1}) ${body}` : `${idx + 1})`;
    return {
      id: catalogId(),
      sourceItemId: item.id ? String(item.id) : undefined,
      text: numbered,
      name: String(item.name || "").trim() || undefined,
      warranty: String(item.warranty || "").trim() || undefined,
      area: areaLabel || undefined,
      qty: (() => {
        const q = Number(item.qty) || 0;
        if (!q) return undefined;
        const unit = String(item.uom || "").trim() || "NOS";
        const text = Number.isInteger(q) ? String(q) : String(Math.round(q * 100) / 100);
        return `${text} ${unit}`;
      })(),
      price: formatMoney(item.price) || undefined,
      imageUrl: itemImageUrl(item) || undefined,
    };
  });
  const descriptionFallback = lineItems
    .map((row) => [row.text, row.name].filter(Boolean).join("\n"))
    .join("\n\n");

  return {
    id: catalogId(),
    pageId,
    sr,
    model,
    area: formatCatalogAreaSize(
      catalog.areaSize ??
        (catalog as { area?: unknown; areaSqFt?: unknown }).area ??
        (catalog as { areaSqFt?: unknown }).areaSqFt,
      catalog.areaUnit
    ),
    rate: total > 0 ? `total ${Math.round(total)}` : "",
    description: descriptionFallback,
    pictures: picturesFromUrl(catalog.coverImage),
    lineItems,
    sourceCatalogId: catalogIdStr || undefined,
  };
}

/** Split "Kitchen Collection" → title KITCHEN + subtitle KITCHEN COLLECTION. */
export function collectionBannerTitles(collectionName: string) {
  const full = String(collectionName || "")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase();
  if (!full || full === "UNASSIGNED") {
    return {
      bannerTitle: "CATALOG",
      bannerSubtitle: "COLLECTION",
    };
  }
  const withoutCollection = full
    .replace(/\bCOLLECTIONS?\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const shortTitle = (withoutCollection.split(" ")[0] || full).trim() || full;
  const subtitle = /\bCOLLECTION\b/.test(full)
    ? full
    : `${withoutCollection || full} COLLECTION`;
  return {
    bannerTitle: shortTitle,
    bannerSubtitle: subtitle,
  };
}

function chunkCatalogsIntoPages(catalogs: QuotationCatalogLike[]): {
  pages: CatalogTablePage[];
  rows: CatalogRow[];
} {
  const pages: CatalogTablePage[] = [];
  const rows: CatalogRow[] = [];
  if (!catalogs.length) {
    const pageId = catalogId();
    pages.push({ id: pageId, variant: "green", showIntro: false, kind: "table" });
    return { pages, rows };
  }

  const groups = groupCatalogsByCollection(catalogs);
  let sr = 0;
  let tablePageIndex = 0;
  for (const group of groups) {
    const { bannerTitle, bannerSubtitle } = collectionBannerTitles(group.label);
    const bannerImageUrl =
      designAssetUrl(group.coverImage || "") ||
      designAssetUrl(group.catalogs[0]?.coverImage || "") ||
      "";
    // Full-bleed collection banner (same layout as document cover)
    pages.push({
      id: catalogId(),
      kind: "banner",
      variant: "green",
      showIntro: false,
      bannerTitle,
      bannerSubtitle,
      bannerImageUrl: bannerImageUrl || undefined,
      collectionId: group.key === UNASSIGNED_KEY ? null : group.key,
    });

    for (let i = 0; i < group.catalogs.length; i += CATALOGS_PER_PAGE) {
      const slice = group.catalogs.slice(i, i + CATALOGS_PER_PAGE);
      const pageId = catalogId();
      pages.push({
        id: pageId,
        kind: "table",
        variant:
          VARIANTS[Math.min(tablePageIndex, VARIANTS.length - 1)] || "yellow",
        showIntro: false,
        collectionId: group.key === UNASSIGNED_KEY ? null : group.key,
      });
      tablePageIndex += 1;
      slice.forEach((catalog) => {
        sr += 1;
        rows.push(catalogToRow(catalog, pageId, sr));
      });
    }
  }

  return { pages, rows: renumberCatalogRows(rows) };
}

/** @deprecated kept for modular append helpers that still build item rows */
function chunkIntoPages(items: QuotationCatalogItemLike[]): {
  pages: CatalogTablePage[];
  rows: CatalogRow[];
} {
  const pages: CatalogTablePage[] = [];
  const rows: CatalogRow[] = [];
  if (!items.length) {
    const pageId = catalogId();
    pages.push({ id: pageId, variant: "green", showIntro: true });
    return { pages, rows };
  }

  const ROWS_PER_PAGE = 4;
  for (let i = 0; i < items.length; i += ROWS_PER_PAGE) {
    const slice = items.slice(i, i + ROWS_PER_PAGE);
    const pageIndex = pages.length;
    const pageId = catalogId();
    pages.push({
      id: pageId,
      variant: VARIANTS[Math.min(pageIndex, VARIANTS.length - 1)] || "yellow",
      showIntro: pageIndex === 0,
    });
    slice.forEach((item, idx) => {
      const sr = i + idx + 1;
      const code = String(item.code || "").trim();
      rows.push({
        id: catalogId(),
        pageId,
        sr,
        model: code || `E${sr}`,
        rate: formatRate(item.price, item.uom),
        description: rowDescription(item),
        pictures: picturesFromUrl(item.imageUrl),
        sourceItemId: item.id ? String(item.id) : undefined,
        sourceCatalogId: undefined,
      });
    });
  }

  return { pages, rows: renumberCatalogRows(rows) };
}

export function extractQuotationItems(catalog: QuotationCatalogLike | null | undefined) {
  if (!catalog) return [] as QuotationCatalogItemLike[];
  const raw = Array.isArray(catalog.catalogItems)
    ? catalog.catalogItems
    : Array.isArray(catalog.items)
      ? catalog.items
      : [];
  return [...raw].sort((a, b) => {
    const ao = Number(a.sortOrder);
    const bo = Number(b.sortOrder);
    if (Number.isFinite(ao) && Number.isFinite(bo) && ao !== bo) return ao - bo;
    return String(a.code || a.name || "").localeCompare(String(b.code || b.name || ""));
  });
}

/**
 * Replace PDF table with quotation catalog rows.
 * Catalogs are ordered collection-wise; each collection’s first page shows a banner.
 * Each catalog = one row; Description lists that catalog’s items.
 */
export function applyQuotationCatalogsToDoc(
  doc: KitchenCatalogDoc,
  catalogs: QuotationCatalogLike[],
  collections: QuotationCollectionLike[] = []
): KitchenCatalogDoc {
  const list = sortCatalogsByCollection(
    enrichCatalogsWithCollections(catalogs.filter(Boolean), collections)
  );
  const groups = groupCatalogsByCollection(list);
  const { pages, rows } = chunkCatalogsIntoPages(list);
  const first = list[0];
  const name = String(first?.name || "").trim();
  const description = String(first?.description || "").trim();
  const firstGroup = groups[0];
  const collectionTitle = firstGroup?.label || "";
  const multiCollection = groups.length > 1;
  const multiCatalog = list.length > 1;
  const label = multiCollection
    ? `Collections · ${groups.length} · ${list.length} catalog(s)`
    : multiCatalog
      ? `${collectionTitle || "Collection"} · ${list.length} catalog(s)`
      : name || collectionTitle || "Quotation catalog";

  const { bannerTitle, bannerSubtitle } = collectionBannerTitles(
    multiCollection ? "Catalog Collections" : collectionTitle || name || "Collection"
  );

  const collectionCover =
    designAssetUrl(firstGroup?.coverImage || first?.collectionCoverImage || "") ||
    "";

  return {
    ...doc,
    layoutMode: "material",
    dataSource: {
      kind: "quotation",
      quotationCatalogId: first?.id ? String(first.id) : undefined,
      label,
    },
    // Collection banner pages already use the split cover layout — hide the
    // extra document cover so users don't see two identical banners.
    showCover: false,
    coverTitle: bannerTitle,
    coverSubtitle: bannerSubtitle,
    coverHeroUrl: collectionCover || doc.coverHeroUrl || "",
    sectionBanner: bannerSubtitle || doc.sectionBanner,
    sectionTag: multiCollection ? "COLLECTIONS" : "COLLECTION",
    closingBody: description || doc.closingBody,
    pages,
    rows,
  };
}

/** Load a single quotation catalog as one PDF row (items in Description). */
export function applyQuotationCatalogToDoc(
  doc: KitchenCatalogDoc,
  catalog: QuotationCatalogLike
): KitchenCatalogDoc {
  return applyQuotationCatalogsToDoc(doc, [catalog]);
}

/** Apply modular catalog branding (cover / section) without touching rows. */
export function applyModularBrandingToDoc(
  doc: KitchenCatalogDoc,
  catalog: ModularCatalog,
  seriesName?: string
): KitchenCatalogDoc {
  const name = String(catalog.name || "").trim();
  const inclusions = String(catalog.inclusions || "").trim();
  const description = String(catalog.description || "").trim();
  return {
    ...doc,
    coverTitle: seriesName?.trim() ? seriesName.trim().toUpperCase() : doc.coverTitle,
    coverSubtitle: name ? name.toUpperCase() : doc.coverSubtitle,
    sectionBanner: name ? name.toUpperCase() : doc.sectionBanner,
    sectionTag: "MODULAR PRODUCT",
    closingBody: [description, inclusions].filter(Boolean).join("\n\n") || doc.closingBody,
  };
}

function partToItem(part: ModularSizeItem): QuotationCatalogItemLike {
  return {
    id: part.id,
    name: part.name,
    code: part.code,
    description: part.description || part.name,
    price: part.amount,
    uom: part.uom || (part.qty ? `QTY ${part.qty}` : "NOS"),
  };
}

/** Import modular size package + BOM parts as PDF rows (append or replace). */
export function applyModularItemToDoc(
  doc: KitchenCatalogDoc,
  catalog: ModularCatalog,
  item: ModularCatalogItem,
  mode: "replace" | "append" = "replace",
  seriesName?: string
): KitchenCatalogDoc {
  const packageLine: QuotationCatalogItemLike = {
    id: item.id,
    name: item.name,
    code: item.code,
    description:
      item.description ||
      `${item.name}${item.areaSqFt ? ` — ${item.areaSqFt} sq.ft package` : ""}`,
    price: item.price,
    uom: item.uom || "SQ FT",
  };
  const parts = [...(item.parts || [])]
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
    .map(partToItem);
  const items = [packageLine, ...parts];

  if (mode === "append" && doc.pages.length && doc.rows.length) {
    const startSr = doc.rows.reduce((max, row) => Math.max(max, row.sr), 0);
    const pageId = catalogId();
    const pages = [
      ...doc.pages,
      { id: pageId, variant: "yellow" as CatalogPageVariant, showIntro: false },
    ];
    const newRows: CatalogRow[] = items.map((entry, idx) => ({
      id: catalogId(),
      pageId,
      sr: startSr + idx + 1,
      model: String(entry.code || "").trim() || `E${startSr + idx + 1}`,
      rate: formatRate(entry.price, entry.uom),
      description: rowDescription(entry),
      pictures: [],
      sourceItemId: entry.id ? String(entry.id) : undefined,
      sourceCatalogId: catalog.id,
    }));
    return {
      ...applyModularBrandingToDoc(
        {
          ...doc,
          pages,
          rows: renumberCatalogRows([...doc.rows, ...newRows]),
        },
        catalog,
        seriesName
      ),
      dataSource: {
        kind: "modular-package",
        modularCatalogId: catalog.id,
        label: `${seriesName || "Modular"} · ${catalog.name}`,
      },
    };
  }

  const { pages, rows: rawRows } = chunkIntoPages(items);
  const rows = rawRows.map((row) => ({
    ...row,
    sourceCatalogId: catalog.id,
  }));
  return {
    ...applyModularBrandingToDoc({ ...doc, pages, rows }, catalog, seriesName),
    dataSource: {
      kind: "modular-package",
      modularCatalogId: catalog.id,
      label: `${seriesName || "Modular"} · ${catalog.name}`,
    },
  };
}

function formatInr(amount: number) {
  if (!Number.isFinite(amount)) return "";
  return `₹${Math.round(amount).toLocaleString("en-IN")}/-`;
}

function kitchenImageForCatalog(_name: string, fallbackUrl?: string) {
  // Never auto-fill brochure banner crops — hero stays empty until user uploads
  const raw = String(fallbackUrl || "").trim();
  if (/\/templates\/kitchen-/i.test(raw) || /\/templates\/signature-hero/i.test(raw)) {
    return "";
  }
  return raw;
}

function matchKitchenFallback(
  catalogName: string,
  defaults: SignatureKitchenPage[]
): SignatureKitchenPage | undefined {
  const n = String(catalogName || "").toLowerCase().trim();
  if (!n || !isKnownSignatureKitchen(n)) return undefined;
  return defaults.find((kitchen) => {
    const h = kitchen.heading.toLowerCase();
    if (/signature kitchen|smart storage/i.test(n)) return /smart storage/i.test(h);
    if (/sage/i.test(n)) return /sage/i.test(h);
    if (/taupe/i.test(n)) return /taupe/i.test(h);
    if (/urban|grey|gray/i.test(n)) return /urban|grey|gray/i.test(h);
    return false;
  });
}

function catalogToKitchenPage(
  catalog: ModularCatalog,
  fallback?: SignatureKitchenPage
): SignatureKitchenPage {
  const sizes = [...(catalog.items || [])].sort(
    (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || String(a.code).localeCompare(String(b.code))
  );
  // Only real modular size packages — never invent E1–E5 for empty catalogs (e.g. TEST)
  const priceRows = sizes.map((size, index) => ({
    ...createEmptyPriceRow(index + 1),
    sr: index + 1,
    model: size.code || size.name || `E${index + 1}`,
    area: size.areaSqFt ? `${size.areaSqFt} (SQ.FT)` : size.uom || "",
    amount: formatInr(Number(size.price) || 0),
    sourceItemId: size.id ? String(size.id) : undefined,
  }));
  const heading =
    /signature kitchen/i.test(catalog.name || "")
      ? "SMART STORAGE. MODERN LIVING"
      : catalog.name || fallback?.heading || "Kitchen";
  const plain = String(catalog.description || "").trim();
  const description =
    plain && !plain.includes("<strong>")
      ? plain.replace(
          /(with\s+)(.+?)(,\s*complete as per)/i,
          "$1<strong>$2,</strong>$3"
        )
      : plain || (fallback ? fallback.description : "") || "";
  const slug = kitchenSlugFromName(catalog.name || heading);
  const known = Boolean(fallback) || isKnownSignatureKitchen(catalog.name || heading);
  const empty = createEmptyKitchenPage(heading);
  const hardwareFromParts = hardwareFromItemParts(catalog);
  const savedBanner = String(catalog.bannerImageUrl || "").trim();
  const savedLayout = catalog.pdfLayout;
  const savedElevations = Array.isArray(savedLayout?.elevations)
    ? sanitizeElevations(
        savedLayout.elevations.map((row) => ({
          id: row.id || catalogId(),
          title: String(row.title || ""),
          note: String(row.note || ""),
          imageUrl: String(row.imageUrl || "").trim(),
        }))
      )
    : null;
  const savedHardware = Array.isArray(savedLayout?.hardware)
    ? savedLayout.hardware.map((row) => ({
        id: row.id || catalogId(),
        label: String(row.label || ""),
        imageUrl: String(row.imageUrl || "").trim(),
      }))
    : null;
  return {
    ...(fallback || empty),
    id: fallback?.id || catalogId(),
    heading,
    description,
    imageUrl: kitchenImageForCatalog(
      catalog.name || heading,
      savedBanner || fallback?.imageUrl
    ),
    show: true,
    sourceCatalogId: catalog.id ? String(catalog.id) : fallback?.sourceCatalogId,
    // Prefer saved PDF layout elevations; otherwise four empty upload slots
    elevations: savedElevations || createBlankElevations(4),
    hardware: savedHardware?.length
      ? savedHardware
      : hardwareFromParts.length
        ? hardwareFromParts
        : known
          ? cloneHardware(
              fallback?.hardware?.length
                ? fallback.hardware
                : slug
                  ? createDefaultHardware(slug)
                  : []
            )
          : [],
    priceRows,
  };
}

function hardwareThumbForLabel(label: string): string {
  const n = label.toLowerCase();
  if (/tandem|tendom/.test(n)) return "/templates/hw-tandem.png";
  if (/organizer/.test(n)) return "/templates/hw-organizer.png";
  if (/thali|cup|saucer/.test(n)) return "/templates/hw-thali.png";
  if (/led/.test(n)) return "/templates/hw-led.png";
  if (/bottle/.test(n)) return "/templates/hw-bottle.png";
  if (/socket/.test(n)) return "/templates/hw-socket.png";
  return "";
}

function hardwareFromItemParts(catalog: ModularCatalog): SignatureHardware[] {
  for (const item of catalog.items || []) {
    if ((item.parts || []).length) {
      return item.parts
        .filter((part) => !/pu shutter/i.test(String(part.name || "")))
        .map((part) => {
          const label = String(part.name || "").toUpperCase();
          return {
            ...createEmptyHardware(label),
            label,
            imageUrl: hardwareThumbForLabel(label),
          };
        });
    }
  }
  return [];
}

function hardwareFromCatalogs(catalogs: ModularCatalog[]) {
  for (const catalog of catalogs) {
    const rows = hardwareFromItemParts(catalog);
    if (rows.length) return rows;
  }
  return null;
}

/** Fill Signature Series layout from one modular catalog + selected package. */
export function applyModularToSignatureDoc(
  doc: KitchenCatalogDoc,
  catalog: ModularCatalog,
  item: ModularCatalogItem,
  seriesName?: string
): KitchenCatalogDoc {
  const branded = applyModularBrandingToDoc(doc, catalog, seriesName);
  const defaults = createSignatureSeriesDefaults();
  const base = branded.signature || defaults;
  const existing = base.kitchens?.length ? base.kitchens : defaults.kitchens;
  const fallback = matchKitchenFallback(catalog.name, existing) || existing[0];
  const matchIndex = existing.findIndex((kitchen) => kitchen.id === fallback?.id);
  const nextKitchen = catalogToKitchenPage(catalog, fallback);
  const kitchens =
    matchIndex >= 0
      ? existing.map((kitchen, index) => (index === matchIndex ? nextKitchen : kitchen))
      : [...existing, nextKitchen];
  const first = kitchens[0];

  return {
    ...branded,
    layoutMode: "signature",
    showCover: branded.showCover !== false,
    showClosing: branded.showClosing !== false,
    dataSource: {
      kind: "modular-package",
      modularCatalogId: catalog.id,
      label: `${seriesName || "Modular"} · ${catalog.name}`,
    },
    signature: {
      ...base,
      seriesTitle: (seriesName || base.seriesTitle || "SIGNATURE SERIES").toUpperCase(),
      kitchens,
      kitchenName: first.heading,
      description: first.description,
      heroImageUrl: first.imageUrl,
      priceRows: first.priceRows,
      elevations: first.elevations?.length ? first.elevations : base.elevations,
      hardwareTitle: base.hardwareTitle || "HARDWARE FITTINGS USED",
      hardware: first.hardware?.length ? first.hardware : base.hardware,
      showHeroPage: true,
      showSpecsPage: true,
      showElevations: true,
      showHardware: true,
      showPriceTable: true,
    },
  };
}

/** Wire full Signature Series (all kitchens + E1–E5) into the brochure layout. */
export function applySignatureSeriesToDoc(
  doc: KitchenCatalogDoc,
  series: ModularSeries
): KitchenCatalogDoc {
  const defaults = createSignatureSeriesDefaults();
  const catalogs = [...(series.catalogs || [])].sort(
    (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)
  );
  if (!catalogs.length) {
    return {
      ...doc,
      layoutMode: "signature",
      showCover: doc.showCover !== false,
      showClosing: doc.showClosing !== false,
      signature: defaults,
    };
  }

  const kitchens = catalogs.map((catalog) => {
    const fallback = matchKitchenFallback(catalog.name, defaults.kitchens);
    return catalogToKitchenPage(catalog, fallback);
  });
  const first = kitchens[0];
  const branded = applyModularBrandingToDoc(doc, catalogs[0], series.name);

  return {
    ...branded,
    layoutMode: "signature",
    showCover: branded.showCover !== false,
    showClosing: branded.showClosing !== false,
    dataSource: {
      kind: "modular-series",
      modularSeriesId: series.id,
      label: series.name || "Signature Series",
    },
    coverTitle: "KITCHEN",
    coverSubtitle: "COLLECTION",
    sectionBanner: "SIGNATURE SERIES",
    sectionTag: "MODULAR PRODUCT",
    signature: {
      ...defaults,
      ...branded.signature,
      seriesTitle: (series.name || "SIGNATURE SERIES").toUpperCase(),
      kitchens,
      kitchenName: first.heading,
      description: first.description,
      heroImageUrl: first.imageUrl,
      priceRows: first.priceRows,
      hardwareTitle: defaults.hardwareTitle,
      hardware: first.hardware?.length
        ? first.hardware
        : hardwareFromCatalogs(catalogs) || defaults.hardware,
      elevations: first.elevations?.length
        ? first.elevations
        : defaults.elevations,
      showHeroPage: true,
      showSpecsPage: true,
      showElevations: true,
      showHardware: true,
      showPriceTable: true,
    },
  };
}

export function findSignatureSeries(seriesList: ModularSeries[]): ModularSeries | null {
  return (
    seriesList.find((row) => /signature/i.test(row.name || "")) ||
    seriesList.find((row) =>
      (row.catalogs || []).some((catalog) => /sage|taupe|urban|signature kitchen/i.test(catalog.name || ""))
    ) ||
    null
  );
}
