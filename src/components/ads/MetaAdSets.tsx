"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import MetaAdsShell from "@/components/ads/MetaAdsShell";
import MetaDeliveryToggle, { metaDeliveryLabel } from "@/components/ads/MetaDeliveryToggle";
import { TableSkeleton } from "@/components/ui/loader/CrmLoader";
import { metaLeadAdsApi, type MetaAdsAdSetDto } from "@/services/crmApi";

function moneyMinor(raw?: string | null) {
  if (raw == null || raw === "") return "—";
  const n = Number(raw);
  if (!Number.isFinite(n)) return raw;
  return `₹${(n / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export default function MetaAdSets() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<MetaAdsAdSetDto[]>([]);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [adAccountId, setAdAccountId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rowError, setRowError] = useState("");
  const [budgetRow, setBudgetRow] = useState<MetaAdsAdSetDto | null>(null);
  const [budgetDraft, setBudgetDraft] = useState("");
  const [budgetBusy, setBudgetBusy] = useState(false);
  const [budgetError, setBudgetError] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await metaLeadAdsApi.listAdSets({ search: query || undefined });
      setItems(data.items || []);
      setMetaError(data.metaError || null);
      setAdAccountId(data.adAccountId || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load ad sets");
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    void load();
  }, [load]);

  const setDelivery = async (row: MetaAdsAdSetDto, status: "ACTIVE" | "PAUSED") => {
    try {
      setBusyId(row.id);
      setRowError("");
      const updated = await metaLeadAdsApi.setDeliveryStatus({
        level: "adset",
        id: row.id,
        status,
      });
      setItems((prev) =>
        prev.map((item) =>
          item.id === row.id
            ? { ...item, status: updated.status, configuredStatus: updated.configuredStatus }
            : item
        )
      );
    } catch (err) {
      setRowError(err instanceof Error ? err.message : "Could not update this ad set");
    } finally {
      setBusyId(null);
    }
  };

  const openBudget = (row: MetaAdsAdSetDto) => {
    const raw = row.dailyBudget || row.campaignDailyBudget;
    const current = raw ? Number(raw) / 100 : 0;
    setBudgetRow(row);
    setBudgetDraft(current > 0 ? String(Math.round(current)) : "");
    setBudgetError("");
  };

  const saveBudget = async () => {
    if (!budgetRow) return;
    const amount = Number(budgetDraft);
    if (!Number.isFinite(amount) || amount <= 0) {
      setBudgetError("Enter a daily budget greater than 0");
      return;
    }
    try {
      setBudgetBusy(true);
      setBudgetError("");
      const updated = await metaLeadAdsApi.updateAdSetBudget(budgetRow.id, amount);
      setItems((prev) =>
        prev.map((item) => {
          const sameCampaign =
            updated.budgetOn === "campaign" &&
            Boolean(budgetRow.campaignId) &&
            item.campaignId === budgetRow.campaignId;
          if (item.id !== budgetRow.id && !sameCampaign) return item;
          return {
            ...item,
            dailyBudget: item.id === budgetRow.id ? updated.dailyBudget ?? item.dailyBudget : item.dailyBudget,
            campaignDailyBudget: updated.campaignDailyBudget ?? item.campaignDailyBudget,
          };
        })
      );
      setBudgetRow(null);
    } catch (err) {
      setBudgetError(err instanceof Error ? err.message : "Could not update the daily budget");
    } finally {
      setBudgetBusy(false);
    }
  };

  return (
    <MetaAdsShell title="Ad Sets" subtitle="Live from your Meta ad account">
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(search.trim());
        }}
      >
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search ad sets…"
          className="h-11 min-w-[220px] flex-1 rounded-xl border border-slate-200 bg-white px-3.5 text-sm"
        />
        <button
          type="submit"
          className="inline-flex h-11 items-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700"
        >
          Search
        </button>
        <Link
          href="/ads/meta/campaigns/new"
          className="inline-flex h-11 items-center rounded-xl bg-orange-600 px-4 text-xs font-semibold text-white"
        >
          + Create Campaign
        </Link>
      </form>

      <p className="text-xs text-slate-500">
        {adAccountId ? `Ad account act_${adAccountId}` : "Ad account not set"}
        {metaError ? <span className="text-amber-700"> · {metaError}</span> : null}
      </p>

      {loading ? <TableSkeleton rows={6} /> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {rowError ? <p className="text-sm text-red-600">{rowError}</p> : null}

      {!loading && !error ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {items.length === 0 ? (
            <p className="px-4 py-12 text-center text-sm text-slate-500">
              No ad sets yet. Publish a lead ad from Create Campaign.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] uppercase tracking-[0.14em] text-slate-500">
                    <th className="px-4 py-3 font-semibold">Ad set</th>
                    <th className="px-4 py-3 font-semibold">Campaign</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Delivery</th>
                    <th className="px-4 py-3 font-semibold">Daily budget</th>
                    <th className="px-4 py-3 font-semibold">Goal</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((row) => (
                    <tr key={row.id} className="border-b border-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{row.name}</p>
                        <p className="font-mono text-[11px] text-slate-400">{row.id}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {row.campaignName || row.campaignId || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold">
                          {metaDeliveryLabel(row.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <MetaDeliveryToggle
                          status={row.status}
                          configuredStatus={row.configuredStatus}
                          busy={busyId === row.id}
                          onChange={(status) => void setDelivery(row, status)}
                        />
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        <button
                          type="button"
                          onClick={() => openBudget(row)}
                          className="rounded-lg px-2 py-1 text-left hover:bg-orange-50"
                          title="Change daily budget"
                        >
                          <span className="font-medium">
                            {moneyMinor(row.dailyBudget || row.campaignDailyBudget)}
                          </span>
                          <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wide text-orange-600">
                            Change
                          </span>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{row.optimizationGoal || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {budgetRow ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900">Daily budget</h3>
            <p className="mt-1 text-sm text-slate-500">{budgetRow.name}</p>
            <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Amount per day (₹)
              <input
                autoFocus
                inputMode="decimal"
                value={budgetDraft}
                onChange={(e) => setBudgetDraft(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-900 outline-none focus:border-orange-400"
              />
            </label>
            {!budgetRow.dailyBudget && budgetRow.campaignDailyBudget ? (
              <p className="mt-2 text-xs text-slate-500">
                This budget is on the campaign, so the change applies to every ad set in it.
              </p>
            ) : null}
            {budgetError ? <p className="mt-2 text-sm text-red-600">{budgetError}</p> : null}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={budgetBusy}
                onClick={() => setBudgetRow(null)}
                className="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={budgetBusy}
                onClick={() => void saveBudget()}
                className="h-10 rounded-xl bg-orange-600 px-4 text-xs font-semibold text-white disabled:opacity-60"
              >
                {budgetBusy ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </MetaAdsShell>
  );
}
