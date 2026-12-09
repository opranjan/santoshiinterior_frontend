"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { vendorsApi, type VendorDto } from "@/services/crmApi";
import VendorFilterMenu from "./VendorFilterMenu";
import VendorWorkingModelModal from "./VendorWorkingModelModal";
import { TableSkeleton } from "@/components/ui/loader/CrmLoader";
import { toastSuccess } from "@/components/ui/toast/ToastHost";
import { VENDOR_WORKING_MODELS } from "./vendorOptions";

const ROW_MENU_WIDTH = 176;
const ROW_MENU_HEIGHT = 168;

type WorkingModelTab = "all" | "unassigned" | (typeof VENDOR_WORKING_MODELS)[number];

function statusClass(status: string) {
  if (status === "Verified" || status === "Onboarded") {
    return "bg-[#1c1610] text-[#e8d5b5]";
  }
  if (status === "Blacklisted") {
    return "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-200";
  }
  if (status === "Deactivated" || status === "Inactive") {
    return "bg-[#efe8dc] text-[#8a7b68] dark:bg-white/10 dark:text-[#b5aa9c]";
  }
  return "bg-[#f6efe4] text-[#9a7748] dark:bg-[#c4a574]/15 dark:text-[#e8d5b5]";
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function VendorsTable() {
  const router = useRouter();
  const [items, setItems] = useState<VendorDto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState<string[]>([]);
  const [workingModelTab, setWorkingModelTab] = useState<WorkingModelTab>("all");
  const [created, setCreated] = useState<string[]>([]);
  const [country, setCountry] = useState<string[]>([]);
  const [state, setState] = useState<string[]>([]);
  const [city, setCity] = useState<string[]>([]);
  const [filterOptions, setFilterOptions] = useState<{
    category: string[];
    workingModel: string[];
    workingModelCounts?: {
      total: number;
      byModel: Record<string, number>;
      unassigned: number;
    };
    country: string[];
    state: string[];
    city: string[];
    created: Array<{ value: string; label: string }>;
  }>({
    category: [],
    workingModel: [],
    country: [],
    state: [],
    city: [],
    created: [],
  });
  const [menuId, setMenuId] = useState<string | null>(null);
  const [menuStyle, setMenuStyle] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });
  const [modelTarget, setModelTarget] = useState<VendorDto | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const placeRowMenu = useCallback((button: HTMLButtonElement | null) => {
    if (!button) return;
    const rect = button.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp =
      spaceBelow < ROW_MENU_HEIGHT + 8 && rect.top > ROW_MENU_HEIGHT + 8;
    const top = openUp ? rect.top - ROW_MENU_HEIGHT - 4 : rect.bottom + 4;
    const left = Math.min(
      Math.max(8, rect.right - ROW_MENU_WIDTH),
      window.innerWidth - ROW_MENU_WIDTH - 8
    );
    setMenuStyle({ top, left });
  }, []);

  const openRowMenu = (rowId: string, button: HTMLButtonElement) => {
    if (menuId === rowId) {
      setMenuId(null);
      return;
    }
    placeRowMenu(button);
    setMenuId(rowId);
  };

  const workingModelQuery = useMemo(() => {
    if (workingModelTab === "all") return undefined;
    if (workingModelTab === "unassigned") return "none";
    return workingModelTab;
  }, [workingModelTab]);

  const workingModelTabs = useMemo(() => {
    const counts = filterOptions.workingModelCounts;
    const extras = (filterOptions.workingModel || []).filter(
      (model) => !(VENDOR_WORKING_MODELS as readonly string[]).includes(model)
    );
    const models = [...VENDOR_WORKING_MODELS, ...extras];
    return [
      {
        id: "all" as const,
        label: "All",
        count: counts?.total,
      },
      ...models.map((model) => ({
        id: model as WorkingModelTab,
        label: model,
        count: counts?.byModel?.[model],
      })),
      {
        id: "unassigned" as const,
        label: "Unassigned",
        count: counts?.unassigned,
      },
    ];
  }, [filterOptions.workingModel, filterOptions.workingModelCounts]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, category, workingModelTab, created, country, state, city]);

  const load = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await vendorsApi.list({
        page,
        limit,
        search: debouncedSearch || undefined,
        category: category.length ? JSON.stringify(category) : undefined,
        workingModel: workingModelQuery,
        created: created.length ? created.join(",") : undefined,
        country: country.length ? country.join(",") : undefined,
        state: state.length ? state.join(",") : undefined,
        city: city.length ? city.join(",") : undefined,
      });
      setItems(data.items || []);
      setTotal(data.meta?.total || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load vendors");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, limit, debouncedSearch, category, workingModelQuery, created, country, state, city]);

  useEffect(() => {
    void vendorsApi.filters().then(setFilterOptions).catch(() => undefined);
  }, [total]);

  useEffect(() => {
    if (!menuId) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target)) return;
      const button = menuButtonRefs.current[menuId];
      if (button?.contains(target)) return;
      setMenuId(null);
    };
    const onReposition = () => {
      placeRowMenu(menuButtonRefs.current[menuId] || null);
    };
    document.addEventListener("mousedown", onClick);
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      document.removeEventListener("mousedown", onClick);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [menuId, placeRowMenu]);

  const menuRow = useMemo(
    () => (menuId ? items.find((row) => row.id === menuId) || null : null),
    [items, menuId]
  );

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  const activeFilterCount =
    category.length + created.length + country.length + state.length + city.length;

  const resetFilters = () => {
    setSearch("");
    setCategory([]);
    setWorkingModelTab("all");
    setCreated([]);
    setCountry([]);
    setState([]);
    setCity([]);
  };

  const openAdd = () => {
    router.push("/operations/vendors/new");
  };

  const openVendor = (row: VendorDto) => {
    router.push(`/operations/vendors/${row.id}`);
  };

  const openEdit = (row: VendorDto) => {
    router.push(`/operations/vendors/${row.id}/basic`);
  };

  const refreshFilterCounts = async () => {
    try {
      const next = await vendorsApi.filters();
      setFilterOptions(next);
    } catch {
      /* keep prior counts */
    }
  };

  const matchesActiveTab = (model: string | null | undefined) => {
    if (workingModelTab === "all") return true;
    if (workingModelTab === "unassigned") return !String(model || "").trim();
    return String(model || "").trim() === workingModelTab;
  };

  const handleWorkingModelSuccess = (result: {
    id: string;
    workingModel: string;
  }) => {
    if (!matchesActiveTab(result.workingModel)) {
      setItems((prev) => prev.filter((item) => item.id !== result.id));
      setTotal((prev) => Math.max(0, prev - 1));
    } else {
      setItems((prev) =>
        prev.map((item) =>
          item.id === result.id
            ? { ...item, workingModel: result.workingModel }
            : item
        )
      );
    }
    setMenuId(null);
    toastSuccess(`Working model set to ${result.workingModel}`);
    void refreshFilterCounts();
  };

  const remove = async (row: VendorDto) => {
    if (!window.confirm(`Delete ${row.name}?`)) return;
    try {
      await vendorsApi.remove(row.id);
      setItems((prev) => prev.filter((item) => item.id !== row.id));
      setTotal((prev) => Math.max(0, prev - 1));
      setMenuId(null);
      void refreshFilterCounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete vendor");
    }
  };

  const pageButtons = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === totalPages || Math.abs(n - page) <= 1
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Link
            href="/"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#8a7b68] hover:text-[#1c1610] dark:hover:text-[#f4efe6]"
          >
            <span aria-hidden>←</span>
            Home
          </Link>
          <h1 className="font-serif text-3xl text-[#1c1610] dark:text-[#f4efe6]">My vendors</h1>
          <p className="mt-1 text-sm text-[#8a7b68]">
            {loading ? "Loading directory…" : `${total} vendor${total === 1 ? "" : "s"} in your directory`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[240px] flex-1">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#b3a594]">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
              </svg>
            </span>
            <input
              type="search"
              placeholder="Search name, phone or city"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#eadfcf] bg-[#fdfbf7] pl-10 pr-3.5 text-sm text-[#1c1610] outline-none placeholder:text-[#b3a594] focus:border-[#c4a574] focus:bg-white focus:ring-4 focus:ring-[#c4a574]/15 dark:border-[#3a342c] dark:bg-[#1c1914] dark:text-[#f4efe6] dark:focus:bg-[#161411]"
            />
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="h-11 rounded-xl bg-[#1c1610] px-5 text-sm font-semibold text-[#e8d5b5] hover:bg-black"
          >
            + New vendor
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-[#eadfcf] bg-[#fbf8f3] p-1 dark:border-[#3a342c] dark:bg-[#161411]">
        <div className="inline-flex min-w-full gap-1">
          {workingModelTabs.map((tab) => {
            const active = workingModelTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setWorkingModelTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-[#c4a574] text-[#1c1610] shadow-sm"
                    : "text-[#8a7b68] hover:bg-white hover:text-[#1c1610] dark:hover:bg-[#1c1914] dark:hover:text-[#f4efe6]"
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === "number" ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                      active
                        ? "bg-[#1c1610]/15 text-[#1c1610]"
                        : "bg-[#eadfcf] text-[#6f6254] dark:bg-[#3a342c] dark:text-[#b5aa9c]"
                    }`}
                  >
                    {tab.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#eadfcf] bg-[#fbf8f3] px-3 py-3 dark:border-[#3a342c] dark:bg-[#161411]">
        <span className="mr-1 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#9a7748] dark:bg-[#1c1914]">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h18M6 12h12M10 20h4" />
          </svg>
        </span>
        <VendorFilterMenu
          label="Category"
          selected={category}
          onChange={setCategory}
          options={filterOptions.category.map((item) => ({ value: item, label: item }))}
        />
        <VendorFilterMenu
          label="Created"
          selected={created}
          onChange={setCreated}
          options={
            filterOptions.created.length
              ? filterOptions.created
              : [
                  { value: "today", label: "Today" },
                  { value: "this_week", label: "This week" },
                  { value: "this_month", label: "This month" },
                  { value: "last_3_months", label: "Last 3 months" },
                ]
          }
        />
        <VendorFilterMenu
          label="Country"
          selected={country}
          onChange={setCountry}
          options={filterOptions.country.map((item) => ({ value: item, label: item }))}
        />
        <VendorFilterMenu
          label="State"
          selected={state}
          onChange={setState}
          options={filterOptions.state.map((item) => ({ value: item, label: item }))}
        />
        <VendorFilterMenu
          label="City"
          selected={city}
          onChange={setCity}
          options={filterOptions.city.map((item) => ({ value: item, label: item }))}
        />
        {activeFilterCount > 0 || workingModelTab !== "all" ? (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-sm font-medium text-[#9a7748] hover:bg-white dark:hover:bg-white/10"
          >
            Reset
            {activeFilterCount > 0 || workingModelTab !== "all"
              ? ` · ${activeFilterCount + (workingModelTab !== "all" ? 1 : 0)}`
              : ""}
          </button>
        ) : (
          <span className="text-xs text-[#8a7b68]">Filter by records already in the directory</span>
        )}
      </div>

      <div className="vendor-form-card overflow-visible rounded-2xl border border-[#eadfcf] bg-white dark:border-[#3a342c] dark:bg-[#161411]">
        <div className="max-w-full overflow-x-auto rounded-2xl">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#f0e8db] bg-[#fbf8f3] text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8a7b68] dark:border-[#3a342c] dark:bg-[#1c1914]">
                {["Vendor", "Phone", "City", "Category", "Working model", "Status", ""].map((heading) => (
                  <th key={heading || "actions"} className="whitespace-nowrap px-4 py-3.5">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-0">
                    <TableSkeleton cols={6} rows={6} />
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center">
                    <p className="font-serif text-xl text-[#1c1610] dark:text-[#f4efe6]">
                      {workingModelTab === "all" ? "No vendors yet" : "No vendors in this working model"}
                    </p>
                    <p className="mt-1 text-sm text-[#8a7b68]">
                      {workingModelTab === "all"
                        ? "Add a vendor to start procurement and payouts."
                        : "Switch tabs or add a vendor with this working model."}
                    </p>
                    {workingModelTab === "all" ? (
                      <button
                        type="button"
                        onClick={openAdd}
                        className="mt-4 h-10 rounded-xl bg-[#1c1610] px-4 text-sm font-semibold text-[#e8d5b5]"
                      >
                        + New vendor
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setWorkingModelTab("all")}
                        className="mt-4 h-10 rounded-xl border border-[#eadfcf] bg-white px-4 text-sm font-semibold text-[#1c1610] dark:border-[#3a342c] dark:bg-[#1c1914] dark:text-[#f4efe6]"
                      >
                        View all vendors
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                items.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-[#f0e8db] last:border-0 hover:bg-[#fbf8f3] dark:border-[#3a342c] dark:hover:bg-white/[0.03]"
                  >
                    <td className="min-w-[240px] px-4 py-3.5">
                      <button type="button" onClick={() => openVendor(row)} className="flex min-w-0 items-center gap-3 text-left">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1c1610] text-[11px] font-semibold text-[#e8d5b5]">
                          {initials(row.name || "V")}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-[#1c1610] dark:text-[#f4efe6]">
                            {row.name}
                          </span>
                          <span className="block truncate text-xs text-[#8a7b68]">
                            {row.contactPerson || row.email || "Open profile"}
                          </span>
                        </span>
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-[#6f6254] dark:text-[#b5aa9c]">
                      {row.phone || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-[#6f6254] dark:text-[#b5aa9c]">
                      {row.city || "—"}
                    </td>
                    <td className="max-w-[220px] px-4 py-3.5">
                      <span className="line-clamp-2 text-[#6f6254] dark:text-[#b5aa9c]">
                        {row.category || "—"}
                      </span>
                    </td>
                    <td className="min-w-[200px] px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuId(null);
                          setModelTarget(row);
                        }}
                        className="inline-flex max-w-[240px] items-center gap-1.5 rounded-lg border border-transparent px-2 py-1.5 text-left text-sm text-[#6f6254] hover:border-[#eadfcf] hover:bg-white dark:text-[#b5aa9c] dark:hover:border-[#3a342c] dark:hover:bg-[#1c1914]"
                        title="Change working model"
                      >
                        <span className="truncate">
                          {row.workingModel || "Set working model"}
                        </span>
                        <span className="shrink-0 text-[#b3a594]" aria-hidden>
                          ▾
                        </span>
                      </button>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] ${statusClass(row.status)}`}
                      >
                        {row.status || "Created"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        ref={(el) => {
                          menuButtonRefs.current[row.id] = el;
                        }}
                        type="button"
                        onClick={(e) => openRowMenu(row.id, e.currentTarget)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#8a7b68] hover:bg-[#f6efe4] hover:text-[#1c1610] dark:hover:bg-white/10 dark:hover:text-[#f4efe6]"
                        aria-label="Vendor actions"
                        aria-expanded={menuId === row.id}
                      >
                        ⋮
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-3 border-t border-[#f0e8db] px-4 py-3 text-sm text-[#8a7b68] sm:flex-row sm:items-center sm:justify-between dark:border-[#3a342c]">
          <div className="flex items-center gap-2">
            <span>Rows</span>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="h-9 rounded-lg border border-[#eadfcf] bg-[#fdfbf7] px-2 text-sm text-[#1c1610] dark:border-[#3a342c] dark:bg-[#1c1914] dark:text-[#f4efe6]"
            >
              {[10, 25, 50].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            <span>
              {from} – {to} of {total}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-9 rounded-lg px-3 disabled:opacity-40 hover:bg-[#fbf8f3] dark:hover:bg-white/5"
            >
              Prev
            </button>
            {pageButtons.map((n, index) => {
              const prev = pageButtons[index - 1];
              return (
                <React.Fragment key={n}>
                  {prev && n - prev > 1 ? <span className="px-1">…</span> : null}
                  <button
                    type="button"
                    onClick={() => setPage(n)}
                    className={`h-9 min-w-9 rounded-lg px-2 ${
                      n === page
                        ? "bg-[#1c1610] text-[#e8d5b5]"
                        : "hover:bg-[#fbf8f3] dark:hover:bg-white/5"
                    }`}
                  >
                    {n}
                  </button>
                </React.Fragment>
              );
            })}
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-9 rounded-lg px-3 disabled:opacity-40 hover:bg-[#fbf8f3] dark:hover:bg-white/5"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {menuRow && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={menuRef}
              className="fixed z-[300] w-44 overflow-hidden rounded-xl border border-[#eadfcf] bg-white py-1 shadow-xl dark:border-[#3a342c] dark:bg-[#161411]"
              style={{ top: menuStyle.top, left: menuStyle.left }}
            >
              <button
                type="button"
                onClick={() => {
                  setMenuId(null);
                  openVendor(menuRow);
                }}
                className="block w-full px-3 py-2 text-left text-sm text-[#1c1610] hover:bg-[#fbf8f3] dark:text-[#f4efe6] dark:hover:bg-white/5"
              >
                Open
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuId(null);
                  openEdit(menuRow);
                }}
                className="block w-full px-3 py-2 text-left text-sm text-[#1c1610] hover:bg-[#fbf8f3] dark:text-[#f4efe6] dark:hover:bg-white/5"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuId(null);
                  setModelTarget(menuRow);
                }}
                className="block w-full px-3 py-2 text-left text-sm text-[#1c1610] hover:bg-[#fbf8f3] dark:text-[#f4efe6] dark:hover:bg-white/5"
              >
                Change working model
              </button>
              <button
                type="button"
                onClick={() => void remove(menuRow)}
                className="block w-full px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
              >
                Delete
              </button>
            </div>,
            document.body
          )
        : null}

      <VendorWorkingModelModal
        vendor={modelTarget}
        onClose={() => setModelTarget(null)}
        onSuccess={handleWorkingModelSuccess}
      />
    </div>
  );
}
