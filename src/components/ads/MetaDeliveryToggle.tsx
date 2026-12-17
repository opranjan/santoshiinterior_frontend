"use client";

import React from "react";

const LOCKED = new Set(["DELETED", "ARCHIVED"]);
const STARTING = new Set(["IN_PROCESS", "PENDING_REVIEW", "PREAPPROVED"]);

export function metaDeliveryLabel(status?: string | null) {
  const value = String(status || "").toUpperCase();
  if (!value) return "—";
  if (STARTING.has(value)) return "Active";
  if (value === "ACTIVE") return "Active";
  if (value === "PAUSED" || value === "CAMPAIGN_PAUSED" || value === "ADSET_PAUSED") {
    return "Paused";
  }
  return value.replaceAll("_", " ");
}

export default function MetaDeliveryToggle({
  status,
  configuredStatus,
  busy,
  onChange,
}: {
  status?: string | null;
  configuredStatus?: string | null;
  busy?: boolean;
  onChange: (next: "ACTIVE" | "PAUSED") => void;
}) {
  const effective = String(status || "").toUpperCase();
  const configured = String(configuredStatus || status || "").toUpperCase();
  const locked = LOCKED.has(effective) || LOCKED.has(configured);
  const running = effective === "ACTIVE" || STARTING.has(effective);

  return (
    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
      <button
        type="button"
        disabled={busy || locked || running}
        onClick={(e) => {
          e.stopPropagation();
          onChange("ACTIVE");
        }}
        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold disabled:cursor-default ${
          running
            ? "bg-emerald-600 text-white"
            : "text-slate-600 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50"
        }`}
      >
        {busy && !running ? "Starting…" : "Start"}
      </button>
      <button
        type="button"
        disabled={busy || locked || !running}
        onClick={(e) => {
          e.stopPropagation();
          onChange("PAUSED");
        }}
        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold disabled:cursor-default ${
          !running
            ? "bg-slate-800 text-white"
            : "text-slate-600 hover:bg-slate-100 disabled:opacity-50"
        }`}
      >
        {busy && running ? "Pausing…" : "Pause"}
      </button>
    </div>
  );
}
