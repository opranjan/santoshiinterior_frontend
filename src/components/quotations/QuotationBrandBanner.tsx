"use client";

import React, { useEffect, useRef, useState } from "react";
import { designAssetUrl, unwrapFrontendPublicUrl } from "@/lib/designAssets";

export const BRAND_LOGO_URL = "/images/logo/santoshi-interiors.jpg";
/** Pre-designed letterhead: black left + gold curve + living room. */
export const DEFAULT_BANNER_HERO = "/images/casual/quotation-banner-hero-v2.jpg";
export const BRAND_GOLD = "#c4a574";
export const BRAND_CREAM = "#fdf9f2";

type Props = {
  heroUrl?: string;
  logoUrl?: string;
  selected?: boolean;
  onSelect?: () => void;
  onLogoChange?: (url: string) => void;
  onRemove?: () => void;
};

function resolvePublicOrUpload(url?: string, fallback = "") {
  const raw = unwrapFrontendPublicUrl((url || "").trim()) || (url || "").trim();
  const value = raw || fallback;
  if (!value) return "";
  if (
    value.startsWith("blob:") ||
    value.startsWith("data:") ||
    value.startsWith("http://") ||
    value.startsWith("https://")
  ) {
    // Public assets wrongly stored on API host → relative /images/…
    const unwrapped = unwrapFrontendPublicUrl(value);
    if (unwrapped.startsWith("/images/")) return unwrapped;
    return value;
  }
  if (value.startsWith("/images/")) return value;
  return designAssetUrl(value);
}

/**
 * Full-bleed branded banner. Uses class names + inline sizes so PDF print
 * (iframe without Tailwind) matches the screen layout.
 */
export default function QuotationBrandBanner({
  heroUrl,
  logoUrl,
  selected,
  onSelect,
  onLogoChange,
  onRemove,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [hero, setHero] = useState(() =>
    resolvePublicOrUpload(heroUrl, DEFAULT_BANNER_HERO)
  );
  const [logo, setLogo] = useState(() =>
    resolvePublicOrUpload(logoUrl, BRAND_LOGO_URL)
  );

  useEffect(() => {
    setHero(resolvePublicOrUpload(heroUrl, DEFAULT_BANNER_HERO));
  }, [heroUrl]);

  useEffect(() => {
    setLogo(resolvePublicOrUpload(logoUrl, BRAND_LOGO_URL));
  }, [logoUrl]);

  return (
    <div
      className={`quotation-brand-banner relative overflow-hidden rounded-2xl ${
        selected ? "ring-2 ring-[#c4a574]/80 ring-offset-2" : ""
      }`}
      style={{
        boxShadow:
          "0 12px 32px rgba(20,16,12,0.16), inset 0 0 0 1px rgba(196,165,116,0.4)",
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.();
      }}
    >
      <div
        className="quotation-brand-banner-inner relative w-full overflow-hidden bg-black"
        style={{ height: 176 }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="quotation-brand-banner-hero absolute inset-0 h-full w-full object-cover object-center"
          src={hero}
          alt=""
          draggable={false}
          onError={() => {
            if (hero !== DEFAULT_BANNER_HERO) setHero(DEFAULT_BANNER_HERO);
          }}
        />

        <div
          className="quotation-brand-banner-lockup absolute inset-y-0 left-0 z-[2] flex flex-col items-start justify-center gap-2.5"
          style={{ width: "42%", paddingLeft: 22, paddingRight: 12 }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="quotation-brand-banner-logo object-contain object-left"
            src={logo}
            alt="Santoshi Interiors"
            style={{ height: 92, width: "auto", maxWidth: 280 }}
            onError={() => {
              if (logo !== BRAND_LOGO_URL) setLogo(BRAND_LOGO_URL);
            }}
          />
          <div
            className="quotation-brand-banner-tagline flex items-center gap-2.5"
            style={{ paddingLeft: 2 }}
          >
            <span
              className="quotation-brand-banner-rule shrink-0"
              style={{
                display: "block",
                width: 24,
                height: 1,
                backgroundColor: BRAND_GOLD,
              }}
            />
            <p
              className="m-0 font-semibold uppercase text-white/85"
              style={{ fontSize: 8, letterSpacing: "0.36em" }}
            >
              Design · Build · Inspire
            </p>
          </div>
        </div>
      </div>

      {(onLogoChange || onRemove) && (
        <div
          className="no-print quotation-brand-banner-actions absolute right-2.5 top-2.5 z-[5] flex gap-1.5"
        >
          {onLogoChange ? (
            <>
              <button
                type="button"
                className="rounded-full border border-white/20 bg-black/55 px-3 py-1 text-[11px] font-medium text-white shadow-sm backdrop-blur-md hover:bg-black/75"
                onClick={(e) => {
                  e.stopPropagation();
                  inputRef.current?.click();
                }}
              >
                Change logo
              </button>
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  onLogoChange(URL.createObjectURL(file));
                  e.target.value = "";
                }}
              />
            </>
          ) : null}
          {onRemove ? (
            <button
              type="button"
              className="rounded-full border border-white/20 bg-black/55 px-3 py-1 text-[11px] font-medium text-white shadow-sm backdrop-blur-md hover:bg-black/75"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
            >
              Remove
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
