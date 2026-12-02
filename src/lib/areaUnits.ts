/**
 * Area unit helpers.
 *
 * `row.area` / `line.area` in the PDF editor, and `areaSize` + `areaUnit`
 * on a quotation catalog, store the unit as a free string taken from the
 * UOMs list (e.g. "Sq Ft", "SQ MT"). These helpers split a stored label
 * into number + unit for the number input + unit dropdown, and re-join
 * them on edit. Legacy values ("50 (SQ.FT)", "120 sq ft", plain "120")
 * still parse.
 */

export type UomLike = {
  id?: string;
  name?: string;
  abbreviation?: string;
};

export const DEFAULT_AREA_UNIT = "sq.ft";

export type AreaUnitOption = { value: string; label: string };

const FALLBACK_OPTIONS: ReadonlyArray<AreaUnitOption> = [
  { value: "Sq Ft", label: "Sq Ft" },
  { value: "SQ MT", label: "SQ MT" },
];

/**
 * Build dropdown options from the UOMs list, deduplicated
 * case-insensitively by abbreviation (the DB has near-duplicate rows
 * like "Sq Ft" / "Sq ft" / "Sq. Ft"). Falls back to Sq Ft / SQ MT
 * when no UOMs are loaded yet.
 */
export function areaUnitOptionsFromUoms(
  uoms: ReadonlyArray<UomLike> | undefined | null,
  currentUnit?: string
): AreaUnitOption[] {
  const seen = new Map<string, AreaUnitOption>();
  for (const u of uoms || []) {
    const value = String(u?.abbreviation || u?.name || "").trim();
    if (!value) continue;
    const key = value.toLowerCase();
    if (!seen.has(key)) seen.set(key, { value, label: value });
  }
  const options = [...seen.values()];
  if (!options.length) options.push(...FALLBACK_OPTIONS);
  const current = String(currentUnit || "").trim();
  if (current && !options.some((o) => o.value.toLowerCase() === current.toLowerCase())) {
    options.unshift({ value: current, label: current });
  }
  return options;
}

/** Split a stored area label into its numeric part and unit suffix. */
export function parseAreaLabel(
  value: unknown,
  defaultUnit: string = DEFAULT_AREA_UNIT
): { num: string; unit: string } {
  const raw = String(value ?? "").trim();
  if (!raw) return { num: "", unit: defaultUnit };
  const match = raw.match(/(\d[\d,]*(?:\.\d+)?)/);
  if (!match) {
    // Bare unit with no number, e.g. "sq.ft"
    if (/^[a-zA-Z][a-zA-Z.\s]*$/.test(raw)) return { num: "", unit: raw };
    return { num: "", unit: defaultUnit };
  }
  const num = match[1].replace(/,/g, "");
  const suffix = raw
    .slice((match.index ?? 0) + match[0].length)
    .replace(/^[)\s]+/, "")
    .replace(/\s+/g, " ")
    .trim();
  return { num, unit: suffix || defaultUnit };
}

/** Join a numeric part + unit back into the stored label string. */
export function formatAreaLabel(num: string, unit: string): string {
  const trimmed = String(num ?? "").trim().replace(/,/g, "");
  if (!trimmed) return "";
  const unitText = String(unit || "").trim() || DEFAULT_AREA_UNIT;
  return `${trimmed} ${unitText}`;
}
