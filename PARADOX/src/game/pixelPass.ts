import { GraphicsQuality } from './types';

/**
 * Pixel-art presentation pass for the 2D world canvas.
 *
 * The live scene is drawn into a low-resolution buffer, colour graded for the
 * richer reference look, every pixel is snapped to the fixed 64-colour continent
 * palette, strong edges receive a dark ink outline, and the buffer is stretched
 * back over the display canvas with hard (nearest-neighbour) edges. There is no
 * dithering, so colour bands stay clean like the reference pixel art. Text
 * prompts, labels and floating numbers are drawn afterwards at full resolution
 * by ParadoxRenderer.renderOverlay.
 */

export const PIXEL_PALETTE: readonly string[] = [
  // Ink, night navy, cool steel stone and sea-moss green
  '#0a0c12', '#12141e', '#1c2030', '#2b3044', '#414a5d', '#5d6878', '#87919a', '#4f8672',
  // Bone, cream and warm plaza stone
  '#e6dfcb', '#fff9ea', '#6f6557', '#9b917f', '#c4b8a0',
  // Deep earth, timber browns and roof umber
  '#2a1914', '#3f271b', '#5a3824', '#7a4c2d', '#9c6538', '#c1884c', '#e0ad64',
  // Sand, ochre and torch gold
  '#f3cf86', '#ffe4a8', '#7a5a2a',
  // Warm meadow olive, then canopy greens from forest shadow to sunlit leaf
  '#5a7a3e', '#7ea14f', '#a4c266',
  '#0e2a1d', '#143a27', '#1d5032', '#28683e', '#368447', '#4aa24f', '#97d46a', '#c2e784',
  // Wetland teals and sea glass
  '#0c2b34', '#103d49', '#165763', '#1f7680', '#2d979c', '#52b9b8', '#8cdcd4',
  // Crystal blues (dungeon light, deep water, waystone glow)
  '#101f4a', '#173472', '#1f4fa0', '#2c72c9', '#4a99e2', '#7cc2f3', '#b6e3fb',
  // Split Mesa violets
  '#20172f', '#322247', '#493163', '#654586', '#8661a8', '#ae92c8', '#d9cbea',
  // Ember and firelight
  '#6e2418', '#a4341e', '#d44f27', '#f0762b', '#fa9e3e', '#ffc95f',
  // Rose and warning reds
  '#8f2740', '#d63f52', '#ff7d86',
];

/** Target pixel-grid height for each quality preset. Block size is rounded to whole pixels. */
export const PIXEL_TARGET_HEIGHT: Record<GraphicsQuality, number> = {
  low: 180,
  medium: 240,
  high: 320,
};

/** Minimum luminance jump that turns the brighter pixel into a dark ink outline pixel. */
export const PIXEL_OUTLINE_THRESHOLD = 56;

export interface PixelFrame {
  ctx: CanvasRenderingContext2D;
  lowWidth: number;
  lowHeight: number;
  block: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/** Soft S-curve: keeps mid-tones while pushing highlights and shadows apart. */
function sCurve(c: number): number {
  return c * 0.82 + c * c * (3 - 2 * c) * 0.18;
}

export class PixelPass {
  private readonly low = document.createElement('canvas');
  private readonly quant = document.createElement('canvas');
  private readonly lowCtx: CanvasRenderingContext2D;
  private readonly quantCtx: CanvasRenderingContext2D;

  /** 5-5-5 RGB lookup table: bucket -> nearest palette colour. */
  private readonly lut = new Uint8Array(32768 * 3);
  private lumaBuf = new Uint8Array(0);

  public lowWidth = 1;
  public lowHeight = 1;
  public block = 1;

  constructor() {
    this.lowCtx = this.low.getContext('2d', { alpha: false })!;
    this.quantCtx = this.quant.getContext('2d', { alpha: false })!;
    this.buildLut();
  }

  private buildLut(): void {
    const pal = PIXEL_PALETTE.map(hexToRgb);
    for (let i = 0; i < 32768; i++) {
      const r = ((i >> 10) & 31) * 8 + 4;
      const g = ((i >> 5) & 31) * 8 + 4;
      const b = (i & 31) * 8 + 4;
      let best = 0;
      let bestD = Infinity;
      for (let p = 0; p < pal.length; p++) {
        const dr = r - pal[p][0];
        const dg = g - pal[p][1];
        const db = b - pal[p][2];
        // Weighted for perceived luminance; green errors count most.
        const d = dr * dr * 2 + dg * dg * 4 + db * db * 3;
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      this.lut[i * 3] = pal[best][0];
      this.lut[i * 3 + 1] = pal[best][1];
      this.lut[i * 3 + 2] = pal[best][2];
    }
  }

  /** Prepare the low-resolution buffer for a logical viewport of w × h units. */
  public begin(w: number, h: number, quality: GraphicsQuality): PixelFrame {
    const targetH = PIXEL_TARGET_HEIGHT[quality];
    const block = Math.max(1, Math.round(h / targetH));
    const lowW = Math.max(1, Math.ceil(w / block));
    const lowH = Math.max(1, Math.ceil(h / block));
    this.block = block;
    this.lowWidth = lowW;
    this.lowHeight = lowH;

    if (this.low.width !== lowW || this.low.height !== lowH) {
      this.low.width = lowW;
      this.low.height = lowH;
      this.quant.width = lowW;
      this.quant.height = lowH;
      this.lumaBuf = new Uint8Array(lowW * lowH);
    }

    const c = this.lowCtx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    // Keep gameplay coordinates in logical units so camera, prompts and hit
    // areas are unchanged; only the raster resolution drops.
    c.setTransform(lowW / w, 0, 0, lowH / h, 0, 0);
    c.fillStyle = '#101318';
    c.fillRect(0, 0, w, h);
    return { ctx: c, lowWidth: lowW, lowHeight: lowH, block };
  }

  /** Quantise the low-res buffer, add ink outlines and stretch it over the display canvas. */
  public present(target: CanvasRenderingContext2D): void {
    const lw = this.lowWidth;
    const lh = this.lowHeight;
    const src = this.lowCtx.getImageData(0, 0, lw, lh);
    const sd = src.data;
    const out = this.quantCtx.createImageData(lw, lh);
    const od = out.data;
    const lut = this.lut;
    const luma = this.lumaBuf;

    // Pass 1 — grade and snap to the palette.
    for (let y = 0; y < lh; y++) {
      for (let x = 0; x < lw; x++) {
        const p = y * lw + x;
        const i = p * 4;
        const r0 = sd[i];
        const g0 = sd[i + 1];
        const b0 = sd[i + 2];

        // Rich reference grade: lifted saturation and contrast, a soft S-curve
        // and a small warm bias. Kept modest so muted stone and ground do not
        // turn into neon confetti.
        const lum = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
        const cr = clamp255((lum + (r0 - lum) * 1.14 - 120) * 1.07 + 122) / 255;
        const cg = clamp255((lum + (g0 - lum) * 1.14 - 120) * 1.07 + 122) / 255;
        const cb = clamp255((lum + (b0 - lum) * 1.14 - 120) * 1.07 + 123) / 255;
        const r = (sCurve(cr) * 255) | 0;
        const g = (sCurve(cg) * 255) | 0;
        const b = (sCurve(cb) * 255) | 0;

        const k = (((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)) * 3;
        const pr = lut[k];
        const pg = lut[k + 1];
        const pb = lut[k + 2];
        od[i] = pr;
        od[i + 1] = pg;
        od[i + 2] = pb;
        od[i + 3] = 255;
        luma[p] = (pr * 77 + pg * 150 + pb * 29) >> 8;
      }
    }

    // Pass 2 — ink edges: where a light pixel sits beside a much darker one,
    // pull the light pixel toward dark navy ink. This outlines characters, props,
    // trees and terrain features in the style of the reference pixel art.
    const thresh = PIXEL_OUTLINE_THRESHOLD;
    for (let y = 0; y < lh; y++) {
      const up = y > 0 ? (y - 1) * lw : -1;
      const down = y + 1 < lh ? (y + 1) * lw : -1;
      for (let x = 0; x < lw; x++) {
        const p = y * lw + x;
        const l = luma[p];
        if (l < 60) continue;
        let minN = l;
        if (x > 0 && luma[p - 1] < minN) minN = luma[p - 1];
        if (x + 1 < lw && luma[p + 1] < minN) minN = luma[p + 1];
        if (up >= 0 && luma[up + x] < minN) minN = luma[up + x];
        if (down >= 0 && luma[down + x] < minN) minN = luma[down + x];
        if (l - minN >= thresh) {
          const i = p * 4;
          od[i] = (od[i] * 0.18 + 6) | 0;
          od[i + 1] = (od[i + 1] * 0.18 + 7) | 0;
          od[i + 2] = (od[i + 2] * 0.18 + 12) | 0;
        }
      }
    }

    this.quantCtx.putImageData(out, 0, 0);

    target.save();
    target.setTransform(1, 0, 0, 1, 0, 0);
    target.imageSmoothingEnabled = false;
    target.drawImage(this.quant, 0, 0, lw, lh, 0, 0, target.canvas.width, target.canvas.height);
    target.restore();
  }
}
