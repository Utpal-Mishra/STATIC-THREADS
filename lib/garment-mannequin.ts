import garmentImageSets from "../data/garment-image-sets.json";
import inspirationImageSets from "../data/inspiration-image-sets.json";
import recommendationImageSets from "../data/recommendation-image-sets.json";
import { colourHex } from "./palette-colours";

// Picks the five-pose mannequin photograph closest to a saved piece, and which
// part of the mannequin to show. Everything comes from text the user reviewed;
// no photo of them is read, sent or stored.
export type MannequinPiece = { name: string; category: string; subcategory?: string | null; colour?: string | null };
export type GarmentKind =
  | "tee" | "vest" | "long-top" | "polo" | "shirt" | "short-shirt" | "striped-shirt" | "knit" | "kurta" | "tunic"
  | "trousers" | "jeans" | "cargo" | "shorts" | "skirt" | "long-skirt"
  | "dress" | "long-dress" | "drape" | "jumpsuit" | "set"
  | "jacket" | "overshirt" | "coat" | "trainers" | "loafers" | "sandals" | "shoes" | "boots" | "cap" | "bag" | "scarf" | "tie" | "belt";
export type MannequinRegion = "upper" | "lower" | "full" | "feet" | "head";
type Frame = [number, number, number, number];
type Board = { id: string; label: string; colours: Record<string, string | undefined>; asset: string; width: number; height: number; frames: Frame[] };
export type MannequinLook = {
  asset: string; width: number; height: number; region: MannequinRegion;
  /** One crop per pose, in the order Walking, Sitting, Front, Back, Side. */
  crops: Frame[];
  /** What the photograph shows, such as "navy shirt". */
  shows: string;
  /** False when the photograph is only the nearest garment type or shade. */
  exact: boolean;
};

const extraColours: Record<string, string> = {
  taupe: "#8b7d6f", lilac: "#b9a6cf", purple: "#6b4a86", violet: "#7a5ba6", lavender: "#b8aed6", pink: "#d99bab", rose: "#c98088",
  red: "#a8322f", maroon: "#632a31", wine: "#5e2733", orange: "#cc7437", rust: "#9c4f2e", coral: "#df8071", peach: "#e6b596",
  yellow: "#d9bb4e", mustard: "#b98f33", gold: "#b99a55", silver: "#b9bdc1", green: "#4c7355", mint: "#a5ceb8", turquoise: "#4a9c9b",
  tan: "#b08d65", camel: "#b48b5a", ivory: "#ece5d3", gray: "#777b7f", "light gray": "#b1b6b8", "light blue": "#a9c3d6",
  "dark blue": "#2c3f5e", "dark navy": "#1b2438", "dark green": "#2b4a37", "olive green": "#687153", "off white": "#ece8dc"
};
const palette = new Map<string, string>([...Object.entries(extraColours), ...Object.entries(colourHex).map(([name, hex]): [string, string] => [name.toLowerCase(), hex])]);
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

function accessoryKind(text: string): GarmentKind | null {
  if (/ (cap|hat|beanie|headwear) /.test(text)) return "cap";
  if (/ (bag|tote|backpack|handbag|satchel) /.test(text)) return "bag";
  if (/ (scarf|shawl|dupatta|stole) /.test(text)) return "scarf";
  if (/ (tie|necktie) /.test(text)) return "tie";
  if (/ belt /.test(text)) return "belt";
  return null;
}

/** The garment type of a piece, or null when the saved details do not say. */
export function garmentKind(piece: MannequinPiece): GarmentKind | null {
  const text = words(`${piece.subcategory ?? ""} ${piece.name}`);
  const has = (pattern: RegExp) => pattern.test(text);
  const wrapped = has(/ (sari|saree|lehenga) /), kurta = has(/ (kurtas?|kurtis?|kameez) /), tunic = has(/ (tunic|kaftan|sherwani) /);
  const long = has(/ (long|maxi|gown|full length|ankle length) /);
  switch (piece.category.toLowerCase()) {
    case "tops":
      if (wrapped) return "drape";
      if (kurta) return "kurta";
      if (tunic) return "tunic";
      if (has(/ (vest|tank|cami|camisole|sleeveless) /)) return "vest";
      if (has(/ (sweater|jumper|hoodie|sweatshirt|cardigan|pullover) /)) return "knit";
      if (has(/ polo /)) return "polo";
      return has(/ (long sleeves?|full sleeves?|turtleneck|roll neck) /) ? "long-top" : "tee";
    case "shirts":
      if (kurta) return "kurta";
      if (tunic) return "tunic";
      if (has(/ polo /)) return "polo";
      if (has(/ (short|half) sleeves? /)) return "short-shirt";
      return has(/ (striped?|stripes|pinstripe) /) ? "striped-shirt" : "shirt";
    case "knitwear": return "knit";
    case "jackets":
      if (has(/ (coat|overcoat|trench|parka) /)) return "coat";
      return has(/ (overshirt|shacket|shirt jacket) /) ? "overshirt" : "jacket";
    case "bottoms": case "trousers":
      if (has(/ skirt /)) return long ? "long-skirt" : "skirt";
      if (has(/ shorts /)) return "shorts";
      if (has(/ (jeans?|denim) /)) return "jeans";
      return has(/ cargos? /) ? "cargo" : "trousers";
    case "jeans": return "jeans";
    case "shorts": return "shorts";
    case "skirts": return long ? "long-skirt" : "skirt";
    case "dresses": return wrapped ? "drape" : kurta ? "kurta" : long ? "long-dress" : "dress";
    case "jumpsuits": return "jumpsuit";
    case "sets": return wrapped ? "drape" : kurta ? "kurta" : "set";
    case "shoes":
      if (has(/ boots? /)) return "boots";
      if (has(/ (sandals?|slides?|sliders?|flip flops?) /)) return "sandals";
      if (has(/ (loafers?|moccasins?) /)) return "loafers";
      return has(/ (trainers?|sneakers?|runners?|running) /) ? "trainers" : "shoes";
    case "accessories": return accessoryKind(text);
    default:
      if (wrapped) return "drape";
      return kurta ? "kurta" : tunic ? "tunic" : accessoryKind(text);
  }
}

const boardSets: Record<string, Board[]> = { ...recommendationImageSets, ...inspirationImageSets, ...garmentImageSets } as unknown as Record<string, Board[]>;
/** One garment that is clearly visible in a set of boards. */
type Source = { noun: string; region: MannequinRegion; part: string; sets: string[] };
const sources = {
  tee: { noun: "t-shirt", region: "upper", part: "top", sets: ["utility-travel", "forest-cream", "black-cream-sandal", "black-light-denim"] },
  shirt: { noun: "shirt", region: "upper", part: "top", sets: ["city-minimal", "powder-blue-cream", "teal-washed-grey", "weekend-ease"] },
  stripedShirt: { noun: "striped shirt", region: "upper", part: "top", sets: ["stripe-denim-knit"] },
  polo: { noun: "polo shirt", region: "upper", part: "top", sets: ["espresso-cream"] },
  sweater: { noun: "sweater", region: "upper", part: "top", sets: ["crew-sweater"] },
  overshirt: { noun: "overshirt", region: "upper", part: "layer", sets: ["layered-neutral"] },
  kurta: { noun: "kurta", region: "full", part: "top", sets: ["kurta"] },
  coat: { noun: "long coat", region: "full", part: "layer", sets: ["long-coat"] },
  dress: { noun: "dress", region: "full", part: "dress", sets: ["knee-dress"] },
  trousers: { noun: "trousers", region: "lower", part: "trousers", sets: ["city-minimal", "powder-blue-cream", "espresso-cream", "forest-cream", "brown-black-olive"] },
  jeans: { noun: "jeans", region: "lower", part: "trousers", sets: ["black-light-denim", "stripe-denim-knit", "layered-neutral", "teal-washed-grey"] },
  cargo: { noun: "cargo trousers", region: "lower", part: "trousers", sets: ["utility-travel"] },
  shorts: { noun: "shorts", region: "lower", part: "trousers", sets: ["denim-shorts"] },
  skirt: { noun: "skirt", region: "lower", part: "trousers", sets: ["midi-skirt"] },
  trainers: { noun: "trainers", region: "feet", part: "footwear", sets: ["weekend-ease", "layered-neutral", "stripe-denim-knit", "utility-travel"] },
  loafers: { noun: "loafers", region: "feet", part: "footwear", sets: ["city-minimal", "espresso-cream"] },
  sandals: { noun: "sandals", region: "feet", part: "footwear", sets: ["forest-cream", "black-cream-sandal"] },
  cap: { noun: "cap", region: "head", part: "cap", sets: ["utility-travel"] }
} satisfies Record<string, Source>;

// `exact` marks the same garment type; the others are the nearest type we have
// a photograph of, and the UI says so. Types left out (sari, jumpsuit,
// matching set, boots, bag, scarf, tie, belt) have no honest stand-in.
const matches: Partial<Record<GarmentKind, { source: (keyof typeof sources)[]; exact: boolean }>> = {
  tee: { source: ["tee"], exact: true }, vest: { source: ["tee"], exact: false }, "long-top": { source: ["sweater"], exact: false },
  polo: { source: ["polo"], exact: true }, shirt: { source: ["shirt"], exact: true }, "short-shirt": { source: ["polo"], exact: false },
  "striped-shirt": { source: ["stripedShirt"], exact: true }, knit: { source: ["sweater"], exact: true },
  kurta: { source: ["kurta"], exact: true }, tunic: { source: ["kurta"], exact: false },
  overshirt: { source: ["overshirt"], exact: true }, jacket: { source: ["overshirt"], exact: false }, coat: { source: ["coat"], exact: true },
  trousers: { source: ["trousers"], exact: true }, jeans: { source: ["jeans"], exact: true }, cargo: { source: ["cargo"], exact: true },
  shorts: { source: ["shorts"], exact: true }, skirt: { source: ["skirt"], exact: true }, "long-skirt": { source: ["skirt"], exact: false },
  dress: { source: ["dress"], exact: true }, "long-dress": { source: ["dress"], exact: false },
  trainers: { source: ["trainers"], exact: true }, loafers: { source: ["loafers"], exact: true }, sandals: { source: ["sandals"], exact: true },
  shoes: { source: ["loafers", "trainers"], exact: false }, cap: { source: ["cap"], exact: true }
};

// Crop per pose as [centre x, top, bottom], in fractions of that pose's panel.
const cropShape: Record<MannequinRegion, [number, number, number][]> = {
  upper: [[.52, 0, .52], [.47, 0, .6], [.5, 0, .5], [.5, 0, .52], [.52, 0, .52]],
  lower: [[.52, .36, .97], [.6, .42, .98], [.5, .32, .95], [.5, .36, .97], [.52, .36, .97]],
  full: [[.5, 0, 1], [.5, 0, 1], [.5, 0, 1], [.5, 0, 1], [.5, 0, 1]],
  feet: [[.52, .6, 1], [.6, .6, 1], [.5, .64, .98], [.5, .6, 1], [.52, .6, 1]],
  head: [[.54, 0, .32], [.5, 0, .34], [.5, 0, .3], [.52, 0, .32], [.5, 0, .32]]
};
function crop(frame: Frame, [centre, top, bottom]: [number, number, number]): Frame {
  // The panels sit on a thin white grid; stay clear of it so small thumbnails do not pick it up.
  const x = frame[0] + 6, y = frame[1] + 6, w = frame[2] - 12, h = frame[3] - 12;
  const height = (bottom - top) * h, width = Math.min(height * .8, w);
  return [Math.min(Math.max(x + centre * w - width / 2, x), x + w - width), y + top * h, width, height].map(Math.round) as Frame;
}

function lab(hex: string) {
  const [r, g, b] = [1, 3, 5].map(at => { const v = parseInt(hex.slice(at, at + 2), 16) / 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; });
  const [x, y, z] = [(.4124 * r + .3576 * g + .1805 * b) / .9505, .2126 * r + .7152 * g + .0722 * b, (.0193 * r + .1192 * g + .9505 * b) / 1.089]
    .map(v => v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const colourDistance = (a: string, b: string) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

/** The closest five-pose photograph for a piece, or null when there is no honest one. */
export function mannequinLook(piece: MannequinPiece): MannequinLook | null {
  const kind = garmentKind(piece), match = kind && matches[kind];
  if (!match) return null;
  const wanted = garmentColour(piece.colour ?? "") ?? garmentColour(piece.name);
  let best: { board: Board; source: Source; colour: string; distance: number } | null = null;
  for (const source of match.source.map(key => sources[key] as Source)) for (const set of source.sets) for (const board of boardSets[set] ?? []) {
    const colour = board.colours[source.part];
    const hex = colour && garmentColour(colour);
    if (!colour || !hex) continue;
    const distance = wanted ? colourDistance(wanted, hex) : 0;
    if (!best || distance < best.distance) best = { board, source, colour, distance };
  }
  if (!best) return null;
  const { board, source, colour, distance } = best;
  return {
    asset: `/lookbooks/mannequin/v1/${board.asset.split("/").pop()}`, width: board.width, height: board.height, region: source.region,
    crops: board.frames.map((frame, pose) => crop(frame, cropShape[source.region][pose])),
    shows: `${colour.toLowerCase()} ${source.noun}`, exact: match.exact && wanted !== null && distance < 12
  };
}
