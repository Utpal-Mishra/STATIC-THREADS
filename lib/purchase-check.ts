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
  return price !== null && Number.isFinite(price) && price > 0 && Number.isSafeInteger(count) && count > 0 ? price / count : null;
}

export type PurchaseItem = { id: string; name: string; category: string; subcategory?: string; colour: string; status: string };
export const purchaseCategories = ["t-shirt", "shirt", "overshirt", "knitwear", "jackets", "trousers", "jeans", "shorts", "shoes", "accessories"] as const;
export type PurchaseInput = { category: string; colour: string; price: number | null; expectedWears: string; budget: number | null; complete: boolean; source: "manual" | "recorded" | "stale" | "range" };
const clean = (x: string) => x.toLowerCase().trim().replace(/[_-]/g, " ").replace(/\s+/g, " ");
export function garmentKind(category: string, subcategory = "") {
  const cat = clean(category), sub = clean(subcategory);
  if (/\bovershirt\b/.test(sub) || cat === "overshirt") return "overshirt";
  if (/\b(t shirt|tee)\b/.test(sub) || ["t shirt", "tee", "t shirts"].includes(cat)) return "t-shirt";
  if (["shirt", "shirts"].includes(cat)) return "shirt";
  if (["top", "tops"].includes(cat)) return "top";
  if (["jacket", "jackets", "outerwear"].includes(cat)) return "jackets";
  if (["knitwear", "sweater", "sweaters", "jumper"].includes(cat)) return "knitwear";
  if (["trouser", "trousers", "pants", "cargo trousers"].includes(cat)) return "trousers";
  if (["jean", "jeans"].includes(cat)) return "jeans";
  if (["short", "shorts"].includes(cat)) return "shorts";
  if (["shoe", "shoes", "footwear", "trainers", "sneakers"].includes(cat)) return "shoes";
  if (["accessory", "accessories"].includes(cat)) return "accessories";
  return cat;
}
function slot(kind: string) {
  if (["shirt", "t-shirt", "top", "knitwear"].includes(kind)) return "top";
  if (["overshirt", "jackets"].includes(kind)) return "layer";
  if (["trousers", "jeans", "shorts"].includes(kind)) return "bottom";
  if (kind === "shoes") return "footwear";
  if (kind === "accessories") return "accessory";
  return null;
}
function colours(value: string) {
  const terms = clean(value).split(/\s*\/\s*|\s+or\s+|\s*,\s*/).filter(Boolean);
  return new Set(terms.map(t => t.replace(/\b(gray)\b/g, "grey").replace(/\b(light|dark|pale|washed|deep|bright)\s+/g, "").trim()).filter(t => t && !["unknown", "various", "mixed", "assorted"].includes(t)));
}
function overlap(a: Set<string>, b: Set<string>) { return [...a].some(c => b.has(c)); }
const neutrals = new Set(["black", "white", "grey", "cream", "beige", "stone", "taupe", "charcoal", "navy", "brown", "natural", "off white"]);
function colourCompatible(a: Set<string>, b: Set<string>) {
  return a.size > 0 && b.size > 0 && (overlap(a, b) || [...a, ...b].some(c => neutrals.has(c)));
}
export function purchaseEvidence(items: readonly PurchaseItem[], input: PurchaseInput) {
  const kind = garmentKind(input.category), candidateSlot = slot(kind), tones = colours(input.colour);
  const known = new Map(items.filter(i => i.id && i.name && i.status !== "deleted").map(i => [i.id, i]));
  const owned = [...known.values()];
  const alternatives = owned.filter(i => garmentKind(i.category, i.subcategory) === kind);
  const duplicates = alternatives.filter(i => overlap(tones, colours(i.colour)));
  const compatible = owned.filter(i => {
    const otherSlot = slot(garmentKind(i.category, i.subcategory));
    return i.status === "available" && !!candidateSlot && !!otherSlot && candidateSlot !== otherSlot && colourCompatible(tones, colours(i.colour));
  });
  const price = typeof input.price === "number" && Number.isFinite(input.price) && input.price > 0 ? input.price : null;
  const budget = typeof input.budget === "number" && Number.isFinite(input.budget) && input.budget >= 0 ? input.budget : null;
  const overBudget = price !== null && budget !== null && price > budget;
  const costPerWear = projectedCostPerWear(price, input.expectedWears);
  const review = !input.complete || !owned.length || !tones.size || !candidateSlot || input.source === "stale" || input.source === "range" || price === null;
  const verdict = overBudget ? "WAIT" : review ? "REVIEW" : duplicates.length ? "SKIP" : compatible.length >= 2 ? "CONSIDER" : "WAIT";
  const reason = overBudget ? "Above the budget you entered." : review ? "Confirm the product and wardrobe details before deciding." :
    duplicates.length ? "You already own pieces of this type and colour. Compare them before buying." :
    compatible.length >= 2 ? "Several available pieces may pair with this item. Check fit and actual outfit combinations before buying." :
    "Few compatible available pieces were found. Try what you own first.";
  return { verdict, reason, alternatives, duplicates, compatible, ownedCount: owned.length, costPerWear, overBudget, complete: input.complete, source: input.source };
}
