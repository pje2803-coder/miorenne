import type { CSSProperties } from "react";

/**
 * How a profile image is framed inside the detail-popup banner.
 * x / y: focal point in % of the image (object-position), zoom: 1–3 scale around that point.
 */
export type BannerCrop = { x: number; y: number; zoom: number };

/** Same as the old fixed framing: centered horizontally, aligned to the top (face). */
export const DEFAULT_BANNER_CROP: BannerCrop = { x: 50, y: 0, zoom: 1 };
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 3;
/** Banner height in px — shared by the popup and the editor preview so they match. */
export const BANNER_HEIGHT = 300;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number) => Math.round(v * 100) / 100;

export function normalizeCrop(c: unknown): BannerCrop {
  const o = (c && typeof c === "object" ? c : {}) as Partial<BannerCrop>;
  const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);
  return {
    x: round(clamp(num(o.x, DEFAULT_BANNER_CROP.x), 0, 100)),
    y: round(clamp(num(o.y, DEFAULT_BANNER_CROP.y), 0, 100)),
    zoom: round(clamp(num(o.zoom, DEFAULT_BANNER_CROP.zoom), MIN_ZOOM, MAX_ZOOM)),
  };
}

export function setZoom(crop: BannerCrop, zoom: number): BannerCrop {
  return normalizeCrop({ ...crop, zoom });
}

/**
 * Moves the image by a finger drag of (dx, dy) px so it follows the finger exactly.
 * With object-fit: cover + object-position p% + scale(z) around p%, the image's left edge sits at
 * p/100 · (box − cover·z), so a drag of d px changes p by d·100 / (box − cover·z).
 */
export function panCrop(
  crop: BannerCrop,
  dx: number,
  dy: number,
  box: { w: number; h: number },
  natural: { w: number; h: number },
): BannerCrop {
  if (!box.w || !box.h || !natural.w || !natural.h) return crop;
  const s = Math.max(box.w / natural.w, box.h / natural.h);
  const spanX = box.w - natural.w * s * crop.zoom;
  const spanY = box.h - natural.h * s * crop.zoom;
  return normalizeCrop({
    ...crop,
    x: spanX < -0.5 ? crop.x + (dx * 100) / spanX : crop.x,
    y: spanY < -0.5 ? crop.y + (dy * 100) / spanY : crop.y,
  });
}

/** Styles for an <img> that fills its banner box with the given framing. */
export function bannerImageStyle(crop?: BannerCrop): CSSProperties {
  const c = normalizeCrop(crop);
  return {
    objectFit: "cover",
    objectPosition: `${c.x}% ${c.y}%`,
    transform: c.zoom === 1 ? undefined : `scale(${c.zoom})`,
    transformOrigin: `${c.x}% ${c.y}%`,
  };
}
