export function retailerProductKey(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    // Keep product-defining queries, removing only common tracking parameters.
    for (const key of Array.from(url.searchParams.keys())) {
      if (/^(utm_|gclid$|fbclid$)/i.test(key)) url.searchParams.delete(key);
    }
    url.searchParams.sort();
    url.hash = "";
    url.pathname = url.pathname.replace(/\/+$/, "");
    return url.href;
  } catch { return null; }
}

export function projectedCostPerWear(price: number | null, wears: string) {
  const count = Number(wears);
  return price !== null && price > 0 && Number.isSafeInteger(count) && count > 0 ? price / count : null;
}
