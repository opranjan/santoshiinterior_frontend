export type CatalogDescriptionItem = {
  id: string;
  name: string;
  description: string;
  imageUrl?: string;
  price: number;
  warranty?: string;
  /** Quantity from the catalog item (0/undefined = not set) */
  qty?: number;
  /** Unit (UOM) for the quantity */
  uom?: string;
};

export type CatalogPriceType = "FIXED" | "PER_SQ_FT" | "PER_QTY" | "TOTAL";
export type CatalogStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";

export type CatalogItemImage = {
  id?: string;
  imageUrl: string;
  isPrimary?: boolean;
  sortOrder?: number;
};

export type CatalogItem = {
  id: string;
  catalogId?: string;
  name: string;
  code: string;
  /** SKU; falls back to code when empty */
  sku?: string;
  category: string;
  subCategory?: string;
  description: string;
  specification?: string;
  /** Model / series label shown in collection catalogs */
  model?: string;
  warranty?: string;
  price: number;
  priceType?: CatalogPriceType;
  /** Quantity (0 = not set) */
  qty?: number;
  uom: string;
  unit?: string;
  imageUrl?: string;
  image?: string;
  images?: CatalogItemImage[];
  margin?: number;
  marginUnit?: "%" | "INR";
  discount?: number;
  discountUnit?: "%" | "INR";
  tax?: string;
  hsnCode?: string;
  bom?: CatalogItemBom;
  /** Nested components shown inside the Description column */
  descriptionItems?: CatalogDescriptionItem[];
  /** Linked supplier from Vendors */
  vendorId?: string | null;
  vendorName?: string;
};

export type BomLine = {
  id: string;
  name: string;
  remarks: string;
  qty: number;
  uom: string;
  lpc: number;
};

export type CatalogItemBom = {
  outputQty: number;
  materials: BomLine[];
  labour: BomLine[];
  machines: BomLine[];
};

export type CatalogCollectionRecord = {
  id: string;
  name: string;
  description?: string;
  coverImage?: string;
  sortOrder?: number;
  catalogCount?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type CatalogRecord = {
  id: string;
  name: string;
  code?: string;
  category?: string;
  description: string;
  /** Catalog-level model / series */
  model?: string;
  /** Area size value (unit in `areaUnit`) */
  areaSize?: number;
  /** Area unit, chosen from the UOMs list (e.g. "Sq Ft", "SQ MT") */
  areaUnit?: string;
  coverImage?: string;
  status?: CatalogStatus;
  items: number;
  isDefault?: boolean;
  margin?: number;
  marginUnit?: "%" | "INR";
  discount?: number;
  discountUnit?: "%" | "INR";
  tax?: string;
  hsnCode?: string;
  collectionId?: string | null;
  collectionName?: string;
  catalogItems?: CatalogItem[];
  createdAt?: string;
  updatedAt?: string;
};

export type CategoryRecord = {
  id: string;
  name: string;
  description?: string;
  subCategories: string[];
  imageUrl?: string | null;
  subCategoryImages?: Record<string, string>;
};

export type UomRecord = {
  id: string;
  name: string;
  abbreviation: string;
};

export type QuotationCatalogSettings = {
  catalogs: CatalogRecord[];
  categories: CategoryRecord[];
  uoms: UomRecord[];
  collections?: CatalogCollectionRecord[];
};

export const QUOTATION_CATALOGS_KEY = "quotation-catalogs";

export const defaultKitchenItems: CatalogItem[] = [
  {
    id: "i1",
    name: "ebco pro motion drawer",
    code: "",
    category: "Kitchen collection 25 inspired living / Santoshi interior",
    description: "pmds1 -50-s3",
    price: 18232,
    uom: "NOS",
  },
  {
    id: "i2",
    name: "Kitchen cutlery tray",
    code: "",
    category: "Kitchen collection 25 inspired living / Santoshi interior",
    description: "",
    price: 728,
    uom: "NOS",
  },
  {
    id: "i3",
    name: "Kitchen drawer rack - thali",
    code: "",
    category: "Kitchen collection 25 inspired living / Santoshi interior",
    description: "",
    price: 1287,
    uom: "NOS",
  },
  {
    id: "i4",
    name: "plastic wicker basket soft close",
    code: "",
    category: "Kitchen collection 25 inspired living / Santoshi interior",
    description: "",
    price: 18300,
    uom: "NOS",
  },
  {
    id: "i5",
    name: "Bottle pullout",
    code: "",
    category: "Kitchen collection 25 inspired living / Santoshi interior",
    description: "",
    price: 8329,
    uom: "NOS",
  },
];

export const defaultQuotationCatalogSettings: QuotationCatalogSettings = {
  catalogs: [
    {
      id: "cat-1",
      name: "kitchen fittings",
      description: "Default quotation list",
      items: 5,
      isDefault: true,
      catalogItems: defaultKitchenItems,
    },
    {
      id: "cat-2",
      name: "Plywood",
      description: "Plywood catalog",
      items: 0,
      catalogItems: [],
    },
    {
      id: "cat-3",
      name: "Hardware",
      description: "Hardware catalog",
      items: 0,
      catalogItems: [],
    },
    {
      id: "cat-4",
      name: "Electrical",
      description: "",
      items: 0,
      catalogItems: [],
    },
    {
      id: "cat-5",
      name: "Laminate",
      description: "",
      items: 0,
      catalogItems: [],
    },
    {
      id: "cat-6",
      name: "Glass",
      description: "",
      items: 0,
      catalogItems: [],
    },
    {
      id: "cat-7",
      name: "Plywood Description 2026 for selling",
      description: "",
      items: 0,
      catalogItems: [],
    },
    {
      id: "cat-8",
      name: "Stone / Quartz",
      description: "",
      items: 0,
      catalogItems: [],
    },
    {
      id: "cat-9",
      name: "Paint & Finish",
      description: "",
      items: 0,
      catalogItems: [],
    },
  ],
  categories: [
    {
      id: "c1",
      name: "Asian Paints Smart Care Damp Proof Ultra",
      subCategories: [],
    },
    {
      id: "c2",
      name: "Coating with thin cement layer",
      subCategories: [],
    },
    {
      id: "c3",
      name: "Kitchen collection 25 inspired living",
      subCategories: ["Base Units", "Wall Units"],
    },
    { id: "c4", name: "LOGO", subCategories: [] },
    { id: "c5", name: "myk arment arm grout", subCategories: [] },
    { id: "c6", name: "Non retainable", subCategories: [] },
    { id: "c7", name: "Scrubbing WALL", subCategories: ["Interior Walls"] },
    {
      id: "c8",
      name: "Walls with 2 coats of acrylic emulsion paint",
      subCategories: [],
    },
  ],
  uoms: [
    { id: "u1", name: "KG", abbreviation: "KG" },
    { id: "u2", name: "NOS", abbreviation: "NOS" },
    { id: "u3", name: "SQ MT", abbreviation: "SQ MT" },
    { id: "u4", name: "Sq Ft", abbreviation: "Sq Ft" },
    { id: "u5", name: "Sq ft", abbreviation: "Sq ft" },
    { id: "u6", name: "Sq. Ft", abbreviation: "Sq. Ft" },
    { id: "u7", name: "sq ft", abbreviation: "sq ft" },
  ],
};

function normalizeUnit(unit: unknown): "%" | "INR" {
  if (unit === "%" || unit === "INR") return unit;
  // Accept legacy rupee glyph / mojibake from older saves
  if (unit === "₹" || unit === "â‚¹" || unit === "Rs" || unit === "rs") {
    return "INR";
  }
  return "%";
}

function extractCatalogItems(
  c: Partial<CatalogRecord> & { items?: unknown }
): CatalogItem[] {
  if (Array.isArray(c.catalogItems) && c.catalogItems.length) {
    return c.catalogItems;
  }
  if (
    Array.isArray(c.items) &&
    c.items.length > 0 &&
    typeof c.items[0] === "object"
  ) {
    return c.items as CatalogItem[];
  }
  return Array.isArray(c.catalogItems) ? c.catalogItems : [];
}

function normalizeCatalogRecord(c: Partial<CatalogRecord> & { id?: string }): CatalogRecord {
  const catalogItems = extractCatalogItems(c);
  const name = String(c.name || "Untitled catalog");
  const itemCount =
    catalogItems.length ||
    (typeof c.items === "number" ? c.items : Number(c.items) || 0);

  return {
    id: String(c.id || `cat-${Date.now()}`),
    name,
    code: String(c.code || ""),
    category: String(c.category || ""),
    description: String(c.description || ""),
    model: String(c.model || ""),
    areaSize: Number(c.areaSize) || 0,
    areaUnit: String((c as { areaUnit?: unknown }).areaUnit || "sq.ft").trim() || "sq.ft",
    coverImage: c.coverImage || undefined,
    status:
      c.status === "DRAFT" || c.status === "ARCHIVED" || c.status === "ACTIVE"
        ? c.status
        : "ACTIVE",
    items: itemCount,
    isDefault: Boolean(c.isDefault),
    margin: Number(c.margin) || 0,
    marginUnit: normalizeUnit(c.marginUnit),
    discount: Number(c.discount) || 0,
    discountUnit: normalizeUnit(c.discountUnit),
    tax: String(c.tax || ""),
    hsnCode: String(c.hsnCode || ""),
    collectionId: c.collectionId || null,
    collectionName: String(c.collectionName || ""),
    catalogItems,
    createdAt: c.createdAt ? String(c.createdAt) : undefined,
    updatedAt: c.updatedAt ? String(c.updatedAt) : undefined,
  };
}

function normalizeCollectionRecord(
  c: Partial<CatalogCollectionRecord> & { id?: string }
): CatalogCollectionRecord {
  return {
    id: String(c.id || `qcc-${Date.now()}`),
    name: String(c.name || "Untitled collection"),
    description: String(c.description || ""),
    coverImage: c.coverImage || undefined,
    sortOrder: Number(c.sortOrder) || 0,
    catalogCount: Number(c.catalogCount) || 0,
    createdAt: c.createdAt ? String(c.createdAt) : undefined,
    updatedAt: c.updatedAt ? String(c.updatedAt) : undefined,
  };
}

export function normalizeCatalogSettings(
  raw: unknown,
  options?: { useDefaults?: boolean }
): QuotationCatalogSettings {
  const useDefaults = options?.useDefaults !== false;
  const value =
    raw && typeof raw === "object"
      ? (raw as Partial<QuotationCatalogSettings>)
      : {};

  const hasCatalogs = Array.isArray(value.catalogs);
  const hasCategories = Array.isArray(value.categories);
  const hasUoms = Array.isArray(value.uoms);
  const fromApi = hasCatalogs || hasCategories || hasUoms;

  let catalogs: CatalogRecord[] = [];
  if (hasCatalogs) {
    catalogs = value.catalogs!.map((c) => normalizeCatalogRecord(c));
  } else if (useDefaults && !fromApi) {
    catalogs = defaultQuotationCatalogSettings.catalogs.map((c) =>
      normalizeCatalogRecord(c)
    );
  }

  // Only merge built-in fallbacks when not loading from API
  if (!fromApi && useDefaults) {
    const byId = new Set(catalogs.map((c) => c.id));
    const byName = new Set(catalogs.map((c) => c.name.toLowerCase()));
    for (const fallback of defaultQuotationCatalogSettings.catalogs) {
      if (!byId.has(fallback.id) && !byName.has(fallback.name.toLowerCase())) {
        catalogs = [...catalogs, normalizeCatalogRecord(fallback)];
        byId.add(fallback.id);
        byName.add(fallback.name.toLowerCase());
      }
    }
  }

  const categories =
    hasCategories
      ? value.categories!.map((c) => ({
          id: String(c.id || `c-${Date.now()}`),
          name: String(c.name || "Untitled"),
          description: c.description,
          subCategories: Array.isArray(c.subCategories) ? c.subCategories : [],
          imageUrl: c.imageUrl || null,
          subCategoryImages:
            c.subCategoryImages && typeof c.subCategoryImages === "object"
              ? (c.subCategoryImages as Record<string, string>)
              : {},
        }))
      : useDefaults && !fromApi
        ? defaultQuotationCatalogSettings.categories
        : [];

  const uoms =
    hasUoms
      ? value.uoms!.map((u) => ({
          id: String(u.id || `u-${Date.now()}`),
          name: String(u.name || ""),
          abbreviation: String(u.abbreviation || u.name || ""),
        }))
      : useDefaults && !fromApi
        ? defaultQuotationCatalogSettings.uoms
        : [];

  const collections = Array.isArray(value.collections)
    ? value.collections.map((c) => normalizeCollectionRecord(c))
    : [];

  return { catalogs, categories, uoms, collections };
}

function matchCatalog(
  list: CatalogRecord[],
  catalogId: string
): CatalogRecord | undefined {
  const decoded = decodeURIComponent(catalogId || "").trim();
  if (!decoded) return undefined;
  const lower = decoded.toLowerCase();
  const slug = lower.replace(/\s+/g, "-");
  return (
    list.find((c) => c.id === decoded) ||
    list.find((c) => c.id === catalogId) ||
    list.find((c) => c.name.toLowerCase() === lower) ||
    list.find((c) => c.name.toLowerCase().replace(/\s+/g, "-") === slug)
  );
}

export function findCatalog(
  settings: QuotationCatalogSettings,
  catalogId: string
): CatalogRecord | null {
  return matchCatalog(settings.catalogs, catalogId) || null;
}
