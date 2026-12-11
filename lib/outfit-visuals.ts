import { styleProfile } from "@/data/style-profile";
import { recommendationColourVariants } from "@/data/recommendation-colour-variants";
import inspirationImageSets from "@/data/inspiration-image-sets.json";
import type { BoardFrame } from "@/data/recommendation-colour-variants";
import type { PlannerItem } from "@/lib/outfit-planner";
export const mannequinViews = ["Walking", "Sitting", "Front", "Back", "Side"] as const;
export type MannequinBoard = { asset: string; width: number; height: number; frames: readonly BoardFrame[]; label: string };
export function catalogueMannequin(items: PlannerItem[]): MannequinBoard | null {
  const ids = items.map(item => item.id).sort().join("|");
  const look = styleProfile.outfits.find(outfit => [...outfit.itemIds].sort().join("|") === ids);
  if (!look || !(look.id in recommendationColourVariants)) return null;
  const variants = recommendationColourVariants[look.id as keyof typeof recommendationColourVariants];
  // Existing boards are labelled style previews, never exact product/fit renders.
  const best = variants.find(variant => {
    const tones = Object.values(variant.colours).join(" ").toLowerCase();
    return items.filter(item => item.category !== "accessories").every(item => tones.includes(item.colour.toLowerCase()));
  }) ?? variants.find(variant => variant.original) ?? variants[0];
  return { asset: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${best.asset}`, width: best.width, height: best.height, frames: best.frames, label: `${look.name} · ${best.label}` };
}

type BoardVariant = { id: string; label: string; colours: Record<string, string | undefined>; asset: string; width: number; height: number; frames: readonly BoardFrame[]; original: boolean };
const inspirationBoards = inspirationImageSets as unknown as Record<string, readonly BoardVariant[]>;
// Outfits without their own board borrow the closest saved-inspiration board,
// chosen by garment colours (olive tee / grey jeans / white trainers; warm
// brown top over black jeans). The gallery already labels boards as style
// previews whose colours and details may differ from the owned pieces.
const closestInspirationBoard: Record<string, { set: string; variant: string }> = {
  "green-grey-tonal": { set: "black-light-denim", variant: "olive-washed-grey" },
  "dark-earth-city": { set: "brown-black-olive", variant: "chocolate-olive" }
};
function garmentPart(category: string) {
  if (category === "jackets") return "layer";
  if (category === "tops" || category === "shirts") return "top";
  if (["jeans", "trousers", "shorts"].includes(category)) return "trousers";
  if (category === "shoes") return "footwear";
  if (category === "accessories") return "cap";
  return null;
}
function colourScore(owned: string, shown: string | undefined) {
  if (!shown) return 0;
  const a = owned.toLowerCase(), b = shown.toLowerCase();
  if (a === b) return 2;
  return a.includes(b) || b.includes(a) ? 1 : 0;
}
/** Picks the mannequin board for a recommended combination: the board variant whose garment colours best match the owned pieces. */
export function recommendationMannequin(look: { id: string; name: string }, items: { category: string; colour: string }[]): MannequinBoard | null {
  let variant: BoardVariant | undefined;
  if (look.id in recommendationColourVariants) {
    const variants = recommendationColourVariants[look.id as keyof typeof recommendationColourVariants] as readonly BoardVariant[];
    const score = (candidate: BoardVariant) => items.reduce((total, item) => {
      const part = garmentPart(item.category);
      return total + (part ? colourScore(item.colour, candidate.colours[part]) : 0);
    }, 0);
    variant = [...variants].sort((a, b) => score(b) - score(a) || Number(b.original) - Number(a.original))[0];
  } else if (closestInspirationBoard[look.id]) {
    const { set, variant: id } = closestInspirationBoard[look.id];
    variant = inspirationBoards[set]?.find(entry => entry.id === id);
  }
  if (!variant) return null;
  return { asset: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${variant.asset}`, width: variant.width, height: variant.height, frames: variant.frames, label: `${look.name} · ${variant.label}` };
}
