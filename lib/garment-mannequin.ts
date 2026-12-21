import { colourHex } from "./palette-colours";

// Maps saved clothing details to drawn mannequin garments. Everything here comes
// from text the user reviewed; no photo is read, sent or stored.
export type MannequinPiece = { name: string; category: string; subcategory?: string | null; colour?: string | null };
export type GarmentKind =
  | "tee" | "vest" | "long-top" | "shirt" | "short-shirt" | "knit" | "tunic"
  | "trousers" | "shorts" | "skirt" | "long-skirt"
  | "dress" | "long-dress" | "drape" | "jumpsuit" | "set"
  | "jacket" | "coat" | "shoes" | "boots" | "cap" | "bag" | "scarf" | "tie" | "belt";
export type GarmentSlot = "bottom" | "top" | "full" | "layer" | "feet" | "head" | "bag" | "scarf" | "tie" | "belt";
export type DressedGarment = { kind: GarmentKind; slot: GarmentSlot; colour: string; colourKnown: boolean; pattern: "stripe" | "check" | null; piece: MannequinPiece };

const extraColours: Record<string, string> = {
  taupe: "#8b7d6f", lilac: "#b9a6cf", purple: "#6b4a86", violet: "#7a5ba6", lavender: "#b8aed6", pink: "#d99bab", rose: "#c98088",
  red: "#a8322f", maroon: "#632a31", wine: "#5e2733", orange: "#cc7437", rust: "#9c4f2e", coral: "#df8071", peach: "#e6b596",
  yellow: "#d9bb4e", mustard: "#b98f33", gold: "#b99a55", silver: "#b9bdc1", green: "#4c7355", mint: "#a5ceb8", turquoise: "#4a9c9b",
  tan: "#b08d65", camel: "#b48b5a", ivory: "#ece5d3", gray: "#777b7f", "light gray": "#b1b6b8", "light blue": "#a9c3d6",
  "dark blue": "#2c3f5e", "dark navy": "#1b2438", "dark green": "#2b4a37", "olive green": "#687153", "off white": "#ece8dc"
};
const palette = new Map<string, string>([...Object.entries(extraColours), ...Object.entries(colourHex).map(([name, hex]): [string, string] => [name.toLowerCase(), hex])]);
const unknownColour = "#8f9994";
const words = (value: string) => ` ${value.toLowerCase().replace(/[^a-z]+/g, " ").trim()} `;

/** Finds the first named colour in the text; longer names win at the same position. */
export function garmentColour(text: string): string | null {
  const source = words(text);
  let best: { at: number; length: number; hex: string } | null = null;
  for (const [name, hex] of palette) {
    const at = source.indexOf(` ${name} `);
    if (at >= 0 && (!best || at < best.at || (at === best.at && name.length > best.length))) best = { at, length: name.length, hex };
  }
  return best?.hex ?? null;
}

const slots: Record<GarmentKind, GarmentSlot> = {
  tee: "top", vest: "top", "long-top": "top", shirt: "top", "short-shirt": "top", knit: "top", tunic: "top",
  trousers: "bottom", shorts: "bottom", skirt: "bottom", "long-skirt": "bottom",
  dress: "full", "long-dress": "full", drape: "full", jumpsuit: "full", set: "full",
  jacket: "layer", coat: "layer", shoes: "feet", boots: "feet", cap: "head", bag: "bag", scarf: "scarf", tie: "tie", belt: "belt"
};

function accessoryKind(text: string): GarmentKind | null {
  if (/ (cap|hat|beanie|headwear) /.test(text)) return "cap";
  if (/ (bag|tote|backpack|handbag|satchel) /.test(text)) return "bag";
  if (/ (scarf|shawl|dupatta|stole) /.test(text)) return "scarf";
  if (/ (tie|necktie) /.test(text)) return "tie";
  if (/ belt /.test(text)) return "belt";
  return null;
}

/** The drawable shape for a piece, or null when there is no honest shape for it. */
export function garmentKind(piece: MannequinPiece): GarmentKind | null {
  const text = words(`${piece.subcategory ?? ""} ${piece.name}`);
  const has = (pattern: RegExp) => pattern.test(text);
  const wrapped = has(/ (sari|saree|lehenga) /), tunic = has(/ (kurta|kurti|tunic|kameez|kaftan|sherwani) /);
  const long = has(/ (long|maxi|gown|full length|ankle length) /);
  switch (piece.category.toLowerCase()) {
    case "tops":
      if (wrapped) return "drape";
      if (tunic) return "tunic";
      if (has(/ (vest|tank|cami|camisole|sleeveless) /)) return "vest";
      if (has(/ (sweater|jumper|hoodie|sweatshirt|cardigan|pullover) /)) return "knit";
      return has(/ (long sleeves?|full sleeves?|turtleneck|roll neck) /) ? "long-top" : "tee";
    case "shirts":
      if (tunic) return "tunic";
      return has(/ (short|half) sleeves? /) ? "short-shirt" : "shirt";
    case "knitwear": return "knit";
    case "jackets": return has(/ (coat|overcoat|trench|parka) /) ? "coat" : "jacket";
    case "bottoms":
      if (has(/ skirt /)) return long ? "long-skirt" : "skirt";
      return has(/ shorts /) ? "shorts" : "trousers";
    case "jeans": case "trousers": return "trousers";
    case "shorts": return "shorts";
    case "skirts": return long ? "long-skirt" : "skirt";
    case "dresses": return wrapped ? "drape" : long ? "long-dress" : "dress";
    case "jumpsuits": return "jumpsuit";
    case "sets": return wrapped ? "drape" : "set";
    case "shoes": return has(/ boots? /) ? "boots" : "shoes";
    case "accessories": return accessoryKind(text);
    default:
      if (wrapped) return "drape";
      return tunic ? "tunic" : accessoryKind(text);
  }
}

/** One garment per body position, in order. Anything that cannot be drawn is returned so the UI can say so. */
export function dressMannequin(pieces: MannequinPiece[]): { garments: DressedGarment[]; notShown: MannequinPiece[] } {
  const garments: DressedGarment[] = [], notShown: MannequinPiece[] = [];
  for (const piece of pieces) {
    const kind = garmentKind(piece);
    const slot = kind && slots[kind];
    const taken = garments.some(other => other.slot === slot
      || (slot === "full" && (other.slot === "top" || other.slot === "bottom"))
      || (other.slot === "full" && (slot === "top" || slot === "bottom")));
    if (!kind || !slot || taken) { notShown.push(piece); continue; }
    const colour = garmentColour(piece.colour ?? "") ?? garmentColour(piece.name);
    const text = words(`${piece.subcategory ?? ""} ${piece.name}`);
    const pattern = / (striped?|stripes|pinstripe) /.test(text) ? "stripe" : / (plaid|check|checked|tartan|gingham) /.test(text) ? "check" : null;
    garments.push({ kind, slot, colour: colour ?? unknownColour, colourKnown: colour !== null, pattern, piece });
  }
  return { garments, notShown };
}
