// A phone keeps the canvases of a page within a fixed budget (Safari on an iPhone above all) and paints them black past
// it. A texture that is drawn once and never again gives its canvas up for a bitmap there: the picture stays (also for
// a WebGL context that is built again), the canvas budget is freed. The bitmap is turned over as the texture store's
// are (texture-store.js): WebGL ignores three's flipY for a bitmap.
import { touch } from '../core/platform.js';

/** The texture `t` (its image a canvas nobody draws on again) with a bitmap instead, a moment later; on a phone. */
export function bitmapOnPhone(t) {
  const c = t?.image;
  if (!touch || typeof createImageBitmap !== 'function' || typeof HTMLCanvasElement === 'undefined' || !(c instanceof HTMLCanvasElement) || !c.width) return t;
  createImageBitmap(c, { imageOrientation: t.flipY ? 'flipY' : 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
    .then((b) => { if (t.image !== c) { b.close(); return; } t.image = b; t.needsUpdate = true; c.width = c.height = 0; })
    .catch(() => { /* the canvas stays */ });
  return t;
}
