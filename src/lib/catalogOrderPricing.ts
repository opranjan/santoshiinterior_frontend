/** Catalog Order shows / uses 40% less than catalogue list price. */
export const CATALOG_ORDER_PRICE_FACTOR = 0.6;

/** Order/display amount (40% less than stored catalogue amount). */
export function catalogOrderPrice(value?: number | null): number {
  return Math.round(Number(value || 0) * CATALOG_ORDER_PRICE_FACTOR);
}

/** Convert an edited order/display amount back to stored catalogue amount. */
export function catalogListPriceFromOrder(
  value?: number | string | null
): number {
  const n = Number(value || 0);
  if (!n) return 0;
  return Math.round(n / CATALOG_ORDER_PRICE_FACTOR);
}

export function catalogOrderMoney(value?: number | null): string {
  return `₹ ${catalogOrderPrice(value).toLocaleString("en-IN")}`;
}
