// Retailer product images often arrive as thumbnails (Next serves width=180, Zara w=560,
// Adidas w_500, Nike w_300). Stretched across a Similar card on a 2x/3x phone screen they
// look blurred. This rewrites the size hints each retailer CDN understands so the card
// requests a sharp image. scripts/refresh_retailers.py applies the same rules in Python
// (hd_image_url) so refreshed data is stored at full resolution too: keep them in step.

export const HD_IMAGE_WIDTH = 1200;

const QUERY_WIDTH_KEYS = ["w", "width", "wid", "imwidth"] as const;

function scaleTransformSegment(segment: string, target: number): string {
  // Cloudinary-style transforms (Adidas, Puma, Nike): "f_auto,q_auto,w_500,h_500".
  // Commas may be literal or URL-encoded as %2C.
  const separator = segment.includes(",") ? "," : segment.match(/%2C/i)?.[0] ?? ",";
  const parts = segment.split(separator);
  const widthIndex = parts.findIndex((part) => /^w_\d+$/.test(part));
  if (widthIndex === -1) return segment;

  const width = Number(parts[widthIndex].slice(2));
  if (!width || width >= target) return segment;

  const ratio = target / width;
  return parts
    .map((part) => {
      if (/^w_\d+$/.test(part)) return `w_${target}`;
      if (/^h_\d+$/.test(part)) return `h_${Math.round(Number(part.slice(2)) * ratio)}`;
      if (/^q_auto(:|%3A)(eco|low)$/i.test(part)) return "q_auto:good";
      return part;
    })
    .join(separator);
}

export function hdImageUrl(rawUrl: string | undefined | null, target: number = HD_IMAGE_WIDTH): string | undefined {
  if (!rawUrl) return undefined;

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return rawUrl;
  }

  // Next (Akamai Image Manager): ?im=Resize,width=180
  const im = url.searchParams.get("im");
  if (url.hostname.endsWith("next.co.uk")) {
    const match = im?.match(/width=(\d+)/i);
    if (!im || (match && Number(match[1]) < target)) {
      url.searchParams.set("im", `Resize,width=${target}`);
    }
  }

  // Query-string width hints (Zara w=, Mango wid=, H&M imwidth=, generic width=).
  for (const key of QUERY_WIDTH_KEYS) {
    const value = url.searchParams.get(key);
    if (value && /^\d+$/.test(value) && Number(value) < target) {
      url.searchParams.set(key, String(target));
    }
  }

  // Path transform segments (Cloudinary and look-alikes).
  url.pathname = url.pathname
    .split("/")
    .map((segment) => scaleTransformSegment(segment, target))
    .join("/");

  return url.toString();
}
