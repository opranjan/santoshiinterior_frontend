"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";
import DatePickerField from "@/components/form/DatePickerField";
import { toastError, toastSuccess, toastWarning } from "@/components/ui/toast/ToastHost";
import {
  normalizeCatalogSettings,
  type CatalogItem,
  type CatalogRecord,
} from "@/lib/quotationCatalogDefaults";
import { modularCatalogsApi, quotationCatalogsApi } from "@/services/crmApi";
import {
  catalogListPriceFromOrder,
  catalogOrderMoney,
  catalogOrderPrice,
} from "@/lib/catalogOrderPricing";

const fieldClass =
  "h-11 w-full rounded-xl border border-[#eadfcf] bg-[#fdfbf7] px-3.5 text-sm text-[#1c1610] outline-none placeholder:text-[#b3a594] focus:border-[#c4a574] focus:ring-4 focus:ring-[#c4a574]/15 dark:border-[#3a342c] dark:bg-[#1a1714] dark:text-[#f3ece2]";
const labelClass =
  "mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8a7b68]";

type Line = {
  id: string;
  name: string;
  code: string;
  uom: string;
  vendorId?: string | null;
  vendorName?: string;
  selected: boolean;
  qtyStr: string;
  amountStr: string;
};

function toLine(item: CatalogItem): Line {
  return {
    id: item.id,
    name: item.name || "Untitled",
    code: item.sku || item.code || "",
    uom: item.uom || item.unit || "NOS",
    vendorId: item.vendorId || null,
    vendorName: item.vendorName || "",
    selected: true,
    qtyStr: "1",
    // Show 40% less than catalogue list price
    amountStr: item.price ? String(catalogOrderPrice(item.price)) : "",
  };
}

export default function ModularCatalogOrderCreate() {
  const router = useRouter();
  const [catalogs, setCatalogs] = useState<CatalogRecord[]>([]);
  const [catalogId, setCatalogId] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    quotationCatalogsApi
      .getBundle()
      .then((bundle) => {
        const normalized = normalizeCatalogSettings(bundle, { useDefaults: false });
        setCatalogs(normalized.catalogs || []);
      })
      .catch((err) =>
        toastError(err instanceof Error ? err.message : "Failed to load quotation catalogs")
      )
      .finally(() => setLoading(false));
  }, []);

  const catalog = useMemo(
    () => catalogs.find((c) => c.id === catalogId) || null,
    [catalogs, catalogId]
  );

  useEffect(() => {
    if (!catalog) {
      setLines([]);
      return;
    }
    const items = Array.isArray(catalog.catalogItems) ? catalog.catalogItems : [];
    setLines(items.map(toLine));
  }, [catalogId, catalog]);

  const selected = lines.filter((row) => row.selected && row.name.trim());
  const total = selected.reduce(
    (sum, row) => sum + (Number(row.qtyStr) || 0) * (Number(row.amountStr) || 0),
    0
  );

  const updateLine = (id: string, patch: Partial<Line>) => {
    setLines((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const create = async () => {
    if (!catalog) {
      toastWarning("Select a quotation catalogue.");
      return;
    }
    if (!selected.length) {
      toastWarning("Select at least one item.");
      return;
    }
    setSaving(true);
    try {
      const model = (catalog.model || "").trim();
      const created = await modularCatalogsApi.createCollection({
        title: model ? `${catalog.name} · ${model}` : catalog.name,
        seriesName: model,
        catalogName: catalog.name,
        sizeName: `${selected.length} item(s)`,
        seriesId: null,
        catalogId: catalog.id,
        sizeId: null,
        deliveryDate: deliveryDate || null,
        items: selected.map((item) => ({
          name: item.name.trim(),
          code: item.code || "",
          qty: Number(item.qtyStr) || 1,
          uom: item.uom || "NOS",
          // Persist catalogue list price; UI always shows 40% less
          amount: catalogListPriceFromOrder(item.amountStr),
          vendorId: item.vendorId || null,
        })),
      });
      toastSuccess("Order collection saved.");
      router.push(`/operations/procurement/modular-catalog/${created.id}`);
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Failed to save collection");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link
            href="/operations/procurement/modular-catalog"
            className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#c4a574] hover:underline"
          >
            ← Catalog Order
          </Link>
          <h1
            className="mt-2 font-serif text-[1.7rem] leading-tight text-[#1c1610] dark:text-[#f3ece2]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            Create order collection
          </h1>
          <p className="mt-1 text-sm text-[#8a7b68]">
            Pick items from a quotation catalogue. Project and vendor can be set on the collection.
          </p>
        </div>
        <button
          type="button"
          disabled={saving || loading}
          onClick={() => void create()}
          className="inline-flex h-11 items-center rounded-xl bg-[#1c1610] px-5 text-xs font-semibold uppercase tracking-[0.12em] text-[#e8d5b5] disabled:opacity-50 dark:bg-[#e8d5b5] dark:text-[#1c1610]"
        >
          {saving ? "Saving..." : "Save collection"}
        </button>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#eadfcf] bg-[#fdfbf7] px-4 py-10 text-center text-sm text-[#8a7b68]">
          Loading quotation catalogs…
        </div>
      ) : (
        <>
          <div className="grid gap-4 rounded-2xl border border-[#eadfcf] bg-[#fdfbf7] p-5 dark:border-[#3a342c] dark:bg-[#161411] sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2">
              <label className={labelClass}>
                Quotation catalogue <span className="text-[#c4a574]">*</span>
              </label>
              <select
                value={catalogId}
                onChange={(e) => setCatalogId(e.target.value)}
                className={fieldClass}
              >
                <option value="">Select catalogue</option>
                {catalogs.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                    {row.model ? ` · ${row.model}` : ""}
                    {` (${row.catalogItems?.length || row.items || 0} items)`}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Delivery date</label>
              <DatePickerField
                id="catalog-order-delivery"
                value={deliveryDate}
                onChange={setDeliveryDate}
                placeholder="Select date"
              />
            </div>
            <div className="flex flex-col justify-end">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8a7b68]">
                Selected total
              </p>
              <p
                className="mt-1 font-serif text-2xl text-[#1c1610] dark:text-[#f3ece2]"
                style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
              >
                {`₹ ${Math.round(total).toLocaleString("en-IN")}`}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#eadfcf] bg-[#fdfbf7] dark:border-[#3a342c] dark:bg-[#161411]">
            <div className="max-w-full overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-[#eadfcf] bg-[#fbf8f3] text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a7b68] dark:border-[#3a342c]">
                  <tr>
                    <th className="w-10 px-3 py-3" />
                    <th className="px-3 py-3">Item</th>
                    <th className="px-3 py-3">Vendor</th>
                    <th className="px-3 py-3">Qty</th>
                    <th className="px-3 py-3">UOM</th>
                    <th className="px-3 py-3">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {!catalogId ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-sm text-[#8a7b68]">
                        Select a quotation catalogue to load items.
                      </td>
                    </tr>
                  ) : lines.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-sm text-[#8a7b68]">
                        This catalogue has no items yet. Add them in Settings → Quotation Catalogs.
                      </td>
                    </tr>
                  ) : (
                    lines.map((row) => (
                      <tr
                        key={row.id}
                        className="border-b border-[#eadfcf]/70 last:border-0 dark:border-[#3a342c]"
                      >
                        <td className="px-3 py-2.5">
                          <input
                            type="checkbox"
                            checked={row.selected}
                            onChange={(e) => updateLine(row.id, { selected: e.target.checked })}
                          />
                        </td>
                        <td className="px-3 py-2.5 font-medium text-[#1c1610] dark:text-[#f3ece2]">
                          {row.name}
                          {row.code ? (
                            <span className="ml-2 text-xs font-normal text-[#8a7b68]">
                              {row.code}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-3 py-2.5 text-[#8a7b68]">
                          {(row.vendorName || "").trim() || "—"}
                        </td>
                        <td className="px-3 py-2.5">
                          <input
                            type="number"
                            min="0"
                            value={row.qtyStr}
                            onChange={(e) => updateLine(row.id, { qtyStr: e.target.value })}
                            className="h-10 w-20 rounded-lg border border-[#eadfcf] bg-white px-2 text-sm"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-[#8a7b68]">{row.uom}</td>
                        <td className="px-3 py-2.5">
                          <input
                            type="number"
                            min="0"
                            value={row.amountStr}
                            onChange={(e) => updateLine(row.id, { amountStr: e.target.value })}
                            className="h-10 w-28 rounded-lg border border-[#eadfcf] bg-white px-2 text-sm"
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
