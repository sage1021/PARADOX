import { REGIONS, WORLD_SIZE } from './narrative';
import { GraphicsQuality, PuzzleNode, RegionId, WorldProp } from './types';

const TERRAIN_CACHE_SIZE = 1024;
export const TERRAIN_SCALE = TERRAIN_CACHE_SIZE / WORLD_SIZE;

/**
 * Modular stylized low-poly environment & prop renderer with offscreen caching.
 * Keeps memory low and eliminates per-frame gradient/tree-polygon allocations.
 */
export class EnvRenderer {
  private terrainCache: HTMLCanvasElement | null = null;
  private glowCache = new Map<string, HTMLCanvasElement>();
  private treeCache = new Map<string, HTMLCanvasElement>();

  public getTerrainCache(): HTMLCanvasElement {
    if (this.terrainCache) return this.terrainCache;
    const c = document.createElement('canvas');
    c.width = TERRAIN_CACHE_SIZE;
    c.height = TERRAIN_CACHE_SIZE;
    const g = c.getContext('2d');
    if (g) {
      const s = TERRAIN_SCALE;
      // Neutral earthy-slate base
      g.fillStyle = '#4e594c';
      g.fillRect(0, 0, TERRAIN_CACHE_SIZE, TERRAIN_CACHE_SIZE);

      // Regional biome blends (5 distinct geographical environments)
      const washes: Array<{ x: number; y: number; r: number; inner: string; mid: string }> = [
        // Desert (West — warm Egyptian ochre sand)
        { x: 760, y: 2400, r: 1580, inner: '#caa66f', mid: 'rgba(181, 148, 98, 0.85)' },
        // Rainforest (North — deep Amazon emerald)
        { x: 2400, y: 780, r: 1620, inner: '#2e5740', mid: 'rgba(46, 84, 62, 0.85)' },
        // Darker unexplored deep-forest pocket (NW Rainforest around cave)
        { x: 1560, y: 940, r: 680, inner: '#1c382c', mid: 'rgba(28, 56, 44, 0.65)' },
        // Fractured (East — pale weathered slate/basalt, controlled muted mood)
        { x: 4040, y: 2400, r: 1580, inner: '#6e636a', mid: 'rgba(92, 82, 88, 0.85)' },
        // Coast & Wetlands (South — cool sea-grass & sandy shore)
        { x: 2400, y: 3960, r: 1560, inner: '#5a7675', mid: 'rgba(83, 107, 110, 0.82)' },
        // Forgotten Settlement (Center — muted dusty olive-sage meadow)
        { x: 2400, y: 2400, r: 1020, inner: '#68735d', mid: 'rgba(92, 102, 85, 0.72)' },
      ];

      for (const bw of washes) {
        const bx = bw.x * s;
        const by = bw.y * s;
        const br = bw.r * s;
        const grad = g.createRadialGradient(bx, by, br * 0.1, bx, by, br);
        grad.addColorStop(0, bw.inner);
        grad.addColorStop(0.62, bw.mid);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grad;
        g.beginPath();
        g.arc(bx, by, br, 0, Math.PI * 2);
        g.fill();
      }

      // Coastal sandy beach strip along southern sea
      g.fillStyle = 'rgba(196, 182, 148, 0.62)';
      g.fillRect(460 * s, 4080 * s, 3880 * s, 210 * s);

      // Stylized low-poly triangular facet shading across the entire continent (baked ONCE!)
      const step = 48;
      for (let gy = 0; gy < TERRAIN_CACHE_SIZE; gy += step) {
        for (let gx = 0; gx < TERRAIN_CACHE_SIZE; gx += step) {
          const h1 = Math.sin(gx * 0.13 + gy * 0.29) * 43758.5453;
          const f1 = h1 - Math.floor(h1);
          const h2 = Math.sin(gx * 0.37 - gy * 0.19) * 29183.1234;
          const f2 = h2 - Math.floor(h2);

          g.fillStyle = f1 > 0.5 ? `rgba(255,248,228,${(0.018 + (f1 - 0.5) * 0.04).toFixed(3)})` : `rgba(12,18,16,${(0.02 + (0.5 - f1) * 0.045).toFixed(3)})`;
          g.beginPath();
          g.moveTo(gx, gy);
          g.lineTo(gx + step, gy);
          g.lineTo(gx, gy + step);
          g.closePath();
          g.fill();

          g.fillStyle = f2 > 0.5 ? `rgba(255,248,228,${(0.015 + (f2 - 0.5) * 0.035).toFixed(3)})` : `rgba(12,18,16,${(0.018 + (0.5 - f2) * 0.04).toFixed(3)})`;
          g.beginPath();
          g.moveTo(gx + step, gy);
          g.lineTo(gx + step, gy + step);
          g.lineTo(gx, gy + step);
          g.closePath();
          g.fill();
        }
      }

      // ---- Hand-authored environmental variation (baked ONCE; region names remain [Proposal] in narrative.ts) ----
      const hash01 = (n: number): number => {
        const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
        return v - Math.floor(v);
      };
      const W = (v: number): number => v * s;

      // Soft natural transition corridors where neighbouring regions meet along cardinal roads
      const transitions: Array<{ x: number; y: number; rx: number; ry: number; col: string }> = [
        { x: 1715, y: 2400, rx: 270, ry: 470, col: 'rgba(154, 144, 106, 0.30)' }, // Desert -> Settlement
        { x: 3085, y: 2400, rx: 270, ry: 470, col: 'rgba(112, 100, 104, 0.30)' }, // Settlement -> Fractured
        { x: 2400, y: 1715, rx: 470, ry: 270, col: 'rgba(76, 106, 84, 0.32)' }, // Rainforest -> Settlement
        { x: 2400, y: 3085, rx: 470, ry: 270, col: 'rgba(96, 118, 112, 0.32)' }, // Settlement -> Coast
      ];
      for (const t of transitions) {
        g.fillStyle = t.col;
        g.beginPath();
        g.ellipse(W(t.x), W(t.y), W(t.rx), W(t.ry), 0, 0, Math.PI * 2);
        g.fill();
      }

      // Desert wind ripples & silt drifts (West)
      g.strokeStyle = 'rgba(122, 92, 54, 0.20)';
      g.lineWidth = Math.max(0.7, W(2.6));
      g.lineCap = 'round';
      g.beginPath();
      for (let i = 0; i < 150; i++) {
        const wx = 250 + hash01(i * 1.7) * 1460;
        const wy = 1180 + hash01(i * 2.3 + 40) * 2380;
        const len = 34 + hash01(i * 3.1) * 58;
        const drift = (hash01(i * 4.7) - 0.5) * 14;
        g.moveTo(W(wx), W(wy));
        g.quadraticCurveTo(W(wx + len * 0.5), W(wy - 8 + drift), W(wx + len), W(wy + drift));
      }
      g.stroke();

      // Rainforest canopy dapple & leaf-litter patches (North; deeper in NW pocket)
      for (let i = 0; i < 210; i++) {
        const wx = 240 + hash01(i * 1.31 + 90) * 4320;
        const wy = 240 + hash01(i * 2.71 + 12) * 1420;
        const darkPocket = wx < 2050 && wy < 1500;
        const rx = (darkPocket ? 55 : 34) + hash01(i * 3.7) * 65;
        const ry = rx * (0.32 + hash01(i * 5.1) * 0.22);
        g.fillStyle =
          i % 3 === 0
            ? 'rgba(10, 26, 18, 0.16)'
            : i % 3 === 1
              ? 'rgba(150, 196, 140, 0.10)'
              : 'rgba(74, 52, 32, 0.13)';
        g.beginPath();
        g.ellipse(W(wx), W(wy), W(rx), W(ry), hash01(i * 6.3) * Math.PI, 0, Math.PI * 2);
        g.fill();
      }

      // Fractured strata bands & jagged surface cracks (East; controlled, subtle)
      g.strokeStyle = 'rgba(28, 22, 34, 0.20)';
      g.lineWidth = Math.max(0.7, W(2.2));
      g.beginPath();
      for (let row = 0; row < 24; row++) {
        const wy = 1240 + row * 104 + hash01(row * 7.7) * 22;
        g.moveTo(W(3120), W(wy));
        for (let x = 3120; x <= 4580; x += 240) {
          g.lineTo(W(x), W(wy + Math.sin(x * 0.004 + row) * 9));
        }
      }
      g.stroke();

      g.strokeStyle = 'rgba(18, 14, 24, 0.32)';
      g.lineWidth = Math.max(0.8, W(2.8));
      g.beginPath();
      for (let i = 0; i < 44; i++) {
        let wx = 3180 + hash01(i * 1.9 + 200) * 1320;
        let wy = 1220 + hash01(i * 2.9 + 80) * 2360;
        g.moveTo(W(wx), W(wy));
        for (let seg = 0; seg < 4; seg++) {
          wx += (hash01(i * 10 + seg * 3.3) - 0.35) * 110;
          wy += (hash01(i * 12 + seg * 4.1) - 0.5) * 84;
          g.lineTo(W(wx), W(wy));
        }
      }
      g.stroke();

      // Coastal wet sand band, tidal pools & shoreline foam ticks (South)
      g.fillStyle = 'rgba(62, 84, 88, 0.28)';
      g.fillRect(W(460), W(4055), W(3880), W(175));
      for (let i = 0; i < 26; i++) {
        const wx = 1550 + hash01(i * 3.3 + 300) * 1680;
        const wy = 3585 + hash01(i * 4.1 + 20) * 95;
        g.fillStyle = 'rgba(160, 210, 216, 0.16)';
        g.beginPath();
        g.ellipse(W(wx), W(wy), W(28 + hash01(i * 5.7) * 54), W(10 + hash01(i * 6.9) * 14), 0, 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = 'rgba(238, 252, 252, 0.42)';
      g.lineWidth = Math.max(0.8, W(3));
      g.beginPath();
      for (let wx = 560; wx < 4300; wx += 105) {
        const wy = 4248 + Math.sin(wx * 0.012) * 14 + (hash01(wx * 0.37) - 0.5) * 10;
        g.moveTo(W(wx), W(wy));
        g.lineTo(W(wx + 44), W(wy + 4));
      }
      g.stroke();

      // Settlement worn ground around plaza & lane junctions (Center)
      for (let i = 0; i < 95; i++) {
        const a = hash01(i * 1.93 + 500) * Math.PI * 2;
        const rad = 150 + hash01(i * 2.87 + 60) * 570;
        const wx = 2400 + Math.cos(a) * rad;
        const wy = 2400 + Math.sin(a) * rad;
        g.fillStyle = i % 2 === 0 ? 'rgba(214, 202, 176, 0.10)' : 'rgba(44, 52, 40, 0.11)';
        g.beginPath();
        g.ellipse(W(wx), W(wy), W(24 + hash01(i * 4.3) * 52), W(12 + hash01(i * 5.9) * 24), a, 0, Math.PI * 2);
        g.fill();
      }

      // Subtle continent horizon border
      g.strokeStyle = 'rgba(218, 206, 178, 0.28)';
      g.lineWidth = 2;
      g.strokeRect(180 * s, 180 * s, (WORLD_SIZE - 360) * s, (WORLD_SIZE - 360) * s);
    }
    this.terrainCache = c;
    return c;
  }

  public drawGlow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    color: string,
    alpha = 0.45
  ): void {
    const key = `${color}_${alpha}`;
    let spr = this.glowCache.get(key);
    if (!spr) {
      spr = document.createElement('canvas');
      spr.width = 48;
      spr.height = 48;
      const g = spr.getContext('2d');
      if (g) {
        const clean = color.replace('#', '');
        const r = parseInt(clean.slice(0, 2), 16) || 230;
        const gr = parseInt(clean.slice(2, 4), 16) || 220;
        const b = parseInt(clean.slice(4, 6), 16) || 190;
        const grad = g.createRadialGradient(24, 24, 2, 24, 24, 24);
        grad.addColorStop(0, `rgba(${r},${gr},${b},${alpha})`);
        grad.addColorStop(0.55, `rgba(${r},${gr},${b},${(alpha * 0.35).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${r},${gr},${b},0)`);
        g.fillStyle = grad;
        g.fillRect(0, 0, 48, 48);
      }
      this.glowCache.set(key, spr);
    }
    ctx.drawImage(spr, x - radius, y - radius, radius * 2, radius * 2);
  }

  private getTreeSprite(kind: 'tree_birch' | 'kapok_tree' | 'oasis_palm'): HTMLCanvasElement {
    const existing = this.treeCache.get(kind);
    if (existing) return existing;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 136;
    const g = c.getContext('2d');
    if (g) {
      g.translate(64, 114);
      if (kind === 'tree_birch') {
        // Pale faceted trunk
        g.fillStyle = '#c4bdb0';
        g.fillRect(-5.5, -44, 11, 46);
        g.fillStyle = '#4a4640';
        g.fillRect(-5.5, -32, 6, 2.5);
        g.fillRect(-1, -18, 6.5, 2.5);
        // Stylized low-poly faceted canopy
        drawFacetedCrown(g, 0, -58, 34, 28, '#3a5442', '#527358', '#749674');
      } else if (kind === 'kapok_tree') {
        // Thick Amazonian buttress roots + wide low-poly umbrella canopy
        g.fillStyle = '#4a372a';
        g.beginPath();
        g.moveTo(-22, 4);
        g.lineTo(-9, -20);
        g.lineTo(-7, -56);
        g.lineTo(7, -56);
        g.lineTo(9, -20);
        g.lineTo(22, 4);
        g.lineTo(6, -4);
        g.lineTo(-6, -4);
        g.closePath();
        g.fill();
        drawFacetedCrown(g, 0, -68, 48, 30, '#183b2c', '#255c42', '#3f855f');
        // Subtle hanging vines
        g.strokeStyle = 'rgba(110, 186, 134, 0.55)';
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(-26, -54);
        g.lineTo(-24, -22);
        g.moveTo(22, -52);
        g.lineTo(24, -18);
        g.stroke();
      } else {
        // Oasis Palm: curved segmented low-poly trunk + sharp polygonal fronds
        g.strokeStyle = '#73563a';
        g.lineWidth = 9;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(0, 2);
        g.quadraticCurveTo(-8, -32, 4, -64);
        g.stroke();
        const fronds: Array<[number, number, string]> = [
          [-38, -52, '#3c6b42'],
          [-26, -82, '#518552'],
          [16, -88, '#669e60'],
          [42, -64, '#477a4a'],
          [32, -40, '#335c39'],
          [-14, -40, '#2f5435'],
        ];
        for (const [fx, fy, col] of fronds) {
          g.fillStyle = col;
          g.beginPath();
          g.moveTo(4, -64);
          g.lineTo((4 + fx) * 0.5, Math.min(-64, fy) - 8);
          g.lineTo(fx, fy);
          g.lineTo((4 + fx) * 0.5, (fy - 64) * 0.5 + 4);
          g.closePath();
          g.fill();
        }
      }
    }
    this.treeCache.set(kind, c);
    return c;
  }

  public drawFloorProp(ctx: CanvasRenderingContext2D, p: WorldProp, time: number, solvedPuzzles: Set<string>): void {
    const s = p.scale;
    ctx.save();
    ctx.translate(p.x, p.y);

    if (p.kind === 'strange_symbol') {
      ctx.strokeStyle = 'rgba(218, 204, 174, 0.34)';
      ctx.lineWidth = 2;
      const r = 74 * s;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.moveTo(r * 0.62, 0);
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(time * 0.06);
      ctx.strokeStyle = 'rgba(224, 122, 104, 0.28)';
      ctx.strokeRect(-r * 0.44, -r * 0.44, r * 0.88, r * 0.88);
    } else if (p.kind === 'dune_ridge') {
      ctx.fillStyle = 'rgba(232, 200, 142, 0.36)';
      ctx.beginPath();
      ctx.moveTo(-95 * s, 10 * s);
      ctx.lineTo(-15 * s, -18 * s);
      ctx.lineTo(95 * s, 6 * s);
      ctx.lineTo(10 * s, 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(110, 82, 46, 0.18)';
      ctx.beginPath();
      ctx.moveTo(-95 * s, 10 * s);
      ctx.lineTo(10 * s, 2 * s);
      ctx.lineTo(95 * s, 6 * s);
      ctx.lineTo(0, 22 * s);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'thick_roots') {
      ctx.strokeStyle = '#3d2c21';
      ctx.lineWidth = 5 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-48 * s, -12 * s);
      ctx.quadraticCurveTo(0, 8 * s, 52 * s, -10 * s);
      ctx.moveTo(-24 * s, 24 * s);
      ctx.quadraticCurveTo(10 * s, -2 * s, 38 * s, 26 * s);
      ctx.stroke();
    } else if (p.kind === 'floating_isle') {
      const bob = Math.sin(time * 1.1 + p.seed * 6) * 7;
      ctx.translate(0, bob);
      // Underside faceted rock spire
      ctx.fillStyle = '#322b38';
      ctx.beginPath();
      ctx.moveTo(-48 * s, 0);
      ctx.lineTo(48 * s, 0);
      ctx.lineTo(14 * s, 48 * s);
      ctx.lineTo(-18 * s, 38 * s);
      ctx.closePath();
      ctx.fill();
      // Top slate surface
      ctx.fillStyle = '#736775';
      ctx.beginPath();
      ctx.moveTo(-52 * s, -4 * s);
      ctx.lineTo(-12 * s, -22 * s);
      ctx.lineTo(46 * s, -14 * s);
      ctx.lineTo(50 * s, 4 * s);
      ctx.lineTo(-8 * s, 14 * s);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'wooden_dock') {
      ctx.fillStyle = '#5c4634';
      ctx.fillRect(-34 * s, -28 * s, 68 * s, 118 * s);
      ctx.strokeStyle = '#3b2c20';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let y = -20 * s; y < 86 * s; y += 14 * s) {
        ctx.moveTo(-34 * s, y);
        ctx.lineTo(34 * s, y);
      }
      ctx.stroke();
      ctx.fillStyle = '#403023';
      for (const px of [-32 * s, 26 * s]) {
        for (const py of [-24 * s, 26 * s, 78 * s]) {
          ctx.fillRect(px, py, 6 * s, 10 * s);
        }
      }
    } else if (p.kind === 'moored_boat') {
      const bob = Math.sin(time * 1.8 + p.seed * 5) * 2.5;
      ctx.translate(0, bob);
      ctx.rotate(Math.sin(time * 1.1 + p.seed * 4) * 0.04);
      ctx.fillStyle = '#573d2b';
      ctx.strokeStyle = '#2d1e15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-34 * s, 0);
      ctx.lineTo(-18 * s, -13 * s);
      ctx.lineTo(24 * s, -12 * s);
      ctx.lineTo(38 * s, 0);
      ctx.lineTo(24 * s, 12 * s);
      ctx.lineTo(-18 * s, 13 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#75563e';
      ctx.fillRect(-10 * s, -10 * s, 6 * s, 20 * s);
      ctx.fillRect(10 * s, -10 * s, 6 * s, 20 * s);
    } else if (p.kind === 'chamber_entrance' || p.kind === 'cistern_entrance') {
      const isDesert = p.kind === 'chamber_entrance';
      const open = solvedPuzzles.has(isDesert ? 'puz_desert_chamber' : 'puz_coast_sluice');
      ctx.fillStyle = isDesert ? '#876b43' : '#3d565c';
      ctx.fillRect(-38, -26, 76, 52);
      ctx.fillStyle = open ? '#101218' : isDesert ? '#a88958' : '#536c73';
      ctx.fillRect(-28, -18, 56, 36);
      if (open) {
        // Descending stone steps
        ctx.fillStyle = isDesert ? '#6e5738' : '#304952';
        for (let i = 0; i < 4; i++) {
          ctx.fillRect(-26, -16 + i * 8, 52, 4);
        }
        ctx.strokeStyle = isDesert ? '#e0b263' : '#6ad9cf';
        ctx.lineWidth = 2;
        ctx.strokeRect(-28, -18, 56, 36);
      } else {
        ctx.strokeStyle = 'rgba(20, 20, 20, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-28, 0);
        ctx.lineTo(28, 0);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  public drawProp(
    ctx: CanvasRenderingContext2D,
    p: WorldProp,
    time: number,
    quality: GraphicsQuality,
    shadowSlip: number
  ): void {
    const s = p.scale;
    const isLow = quality === 'low';
    const shDir = p.uncannyShadow ? -1 : 1; // Subtle "something is slightly wrong" shadow direction!
    const shX = (12 * shDir - shadowSlip * 18) * s;

    if (p.kind === 'tree_birch' || p.kind === 'kapok_tree' || p.kind === 'oasis_palm') {
      if (!isLow) {
        ctx.fillStyle = 'rgba(12, 18, 15, 0.26)';
        ctx.beginPath();
        ctx.ellipse(p.x + shX, p.y + 7 * s, (p.kind === 'kapok_tree' ? 46 : 32) * s, 17 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const spr = this.getTreeSprite(p.kind);
      const sway = isLow ? 0 : Math.sin(time * 1.2 + p.seed * 8) * 2.0;
      ctx.drawImage(spr, p.x - 64 * s + sway, p.y - 114 * s, 128 * s, 136 * s);
      return;
    }

    ctx.save();
    ctx.translate(p.x, p.y);

    if (p.kind === 'house_abandoned' || p.kind === 'coastal_house') {
      if (!isLow) {
        ctx.fillStyle = 'rgba(12, 15, 16, 0.3)';
        ctx.beginPath();
        ctx.ellipse(shX * 1.3, 12 * s, 52 * s, 24 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const isCoast = p.kind === 'coastal_house';
      // Faceted walls (left sunlit, right shaded)
      ctx.fillStyle = isCoast ? '#b8c7c9' : '#c9bfa8';
      ctx.fillRect(-44 * s, -44 * s, 50 * s, 52 * s);
      ctx.fillStyle = isCoast ? '#92a5a8' : '#a89d86';
      ctx.fillRect(6 * s, -44 * s, 38 * s, 52 * s);
      // Slightly ajar dark door & unlit windows (recently abandoned mood!)
      ctx.fillStyle = '#2d2622';
      ctx.fillRect(-10 * s, -22 * s, 18 * s, 30 * s);
      ctx.fillStyle = '#3b464f';
      ctx.fillRect(-33 * s, -26 * s, 13 * s, 12 * s);
      ctx.fillRect(19 * s, -26 * s, 13 * s, 12 * s);
      // Angular low-poly pitched roof
      ctx.fillStyle = isCoast ? '#405d69' : '#634942';
      ctx.beginPath();
      ctx.moveTo(-52 * s, -40 * s);
      ctx.lineTo(0, -78 * s);
      ctx.lineTo(0, -40 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = isCoast ? '#2e454f' : '#4a3530';
      ctx.beginPath();
      ctx.moveTo(0, -78 * s);
      ctx.lineTo(52 * s, -40 * s);
      ctx.lineTo(0, -40 * s);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'house_ruined' || p.kind === 'buried_house') {
      const desert = p.kind === 'buried_house';
      ctx.fillStyle = desert ? '#b5915b' : '#8a8579';
      ctx.beginPath();
      ctx.moveTo(-40 * s, 6 * s);
      ctx.lineTo(-40 * s, -36 * s);
      ctx.lineTo(-10 * s, -26 * s);
      ctx.lineTo(14 * s, -40 * s);
      ctx.lineTo(40 * s, -24 * s);
      ctx.lineTo(40 * s, 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(25,20,16,0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Sand drift across buried house base
      if (desert) {
        ctx.fillStyle = '#cca973';
        ctx.beginPath();
        ctx.moveTo(-46 * s, 8 * s);
        ctx.lineTo(-4 * s, -10 * s);
        ctx.lineTo(46 * s, 8 * s);
        ctx.closePath();
        ctx.fill();
      }
    } else if (p.kind === 'sand_monument') {
      // Original flat-topped stepped sandstone monument (NOT a generic pyramid)
      if (!isLow) {
        ctx.fillStyle = 'rgba(38, 26, 14, 0.3)';
        ctx.fillRect(-52 * s + shX, -8 * s, 114 * s, 26 * s);
      }
      ctx.fillStyle = '#9e7c4d';
      ctx.beginPath();
      ctx.moveTo(-58 * s, 10 * s);
      ctx.lineTo(-48 * s, -38 * s);
      ctx.lineTo(48 * s, -38 * s);
      ctx.lineTo(58 * s, 10 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c4a068';
      ctx.beginPath();
      ctx.moveTo(-48 * s, -38 * s);
      ctx.lineTo(-34 * s, -66 * s);
      ctx.lineTo(34 * s, -66 * s);
      ctx.lineTo(48 * s, -38 * s);
      ctx.closePath();
      ctx.fill();
      // Carved unfamiliar doorway notch
      ctx.fillStyle = '#332517';
      ctx.fillRect(-12 * s, -24 * s, 24 * s, 34 * s);
    } else if (p.kind === 'mesa_rock') {
      ctx.fillStyle = '#9c7849';
      ctx.beginPath();
      ctx.moveTo(-30 * s, 6 * s);
      ctx.lineTo(-22 * s, -38 * s);
      ctx.lineTo(14 * s, -42 * s);
      ctx.lineTo(30 * s, 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#bf9860';
      ctx.beginPath();
      ctx.moveTo(-22 * s, -38 * s);
      ctx.lineTo(14 * s, -42 * s);
      ctx.lineTo(6 * s, -28 * s);
      ctx.lineTo(-20 * s, -26 * s);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'buried_pillar') {
      if (!isLow) {
        ctx.fillStyle = 'rgba(20, 16, 12, 0.26)';
        ctx.beginPath();
        ctx.ellipse(shX * 0.7, 5 * s, 19 * s, 9 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = p.region === 'desert' ? '#c29f69' : '#9e9788';
      ctx.fillRect(-11 * s, -48 * s, 22 * s, 52 * s);
      ctx.fillStyle = p.region === 'desert' ? '#967648' : '#787266';
      ctx.fillRect(0, -48 * s, 11 * s, 52 * s);
    } else if (p.kind === 'arch_unfinished') {
      // Standing doorway without walls — uncanny environmental storytelling
      if (!isLow) {
        ctx.fillStyle = 'rgba(12,15,18,0.28)';
        ctx.fillRect(-34 + shX, 2, 68, 12);
      }
      ctx.fillStyle = '#9b968a';
      ctx.fillRect(-34, -64, 14, 68);
      ctx.fillRect(20, -52, 14, 56);
      ctx.fillRect(-36, -68, 46, 12); // intentionally unfinished gap!
    } else if (p.kind === 'table_abandoned') {
      ctx.fillStyle = '#594230';
      ctx.fillRect(-20, -14, 40, 16);
      ctx.fillRect(-17, 2, 4, 8);
      ctx.fillRect(13, 2, 4, 8);
      // Two bowls: one dark ash, one pale clean
      ctx.fillStyle = '#3b3735';
      ctx.beginPath();
      ctx.arc(-8, -11, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8e2d5';
      ctx.beginPath();
      ctx.arc(8, -11, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'easel_clue') {
      // Tessa's unfinished painting easel clue
      ctx.strokeStyle = '#634935';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-10, 4);
      ctx.lineTo(0, -34);
      ctx.lineTo(10, 4);
      ctx.stroke();
      ctx.fillStyle = '#e6dfd0';
      ctx.fillRect(-12, -28, 24, 18);
      ctx.fillStyle = '#5c5258';
      ctx.fillRect(-9, -22, 18, 9);
      ctx.fillStyle = '#c97b63';
      ctx.fillRect(-3, -25, 6, 12);
    } else if (p.kind === 'out_of_place_clock') {
      // Anachronistic tall street clock ticking slightly backwards
      if (!isLow) {
        ctx.fillStyle = 'rgba(12,14,16,0.28)';
        ctx.beginPath();
        ctx.ellipse(shX, 4, 18, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#2d3138';
      ctx.fillRect(-6, -54, 12, 58);
      ctx.fillStyle = '#eae3d2';
      ctx.strokeStyle = '#998256';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -56, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Backward-ticking hand
      const a = -time * 0.9;
      ctx.strokeStyle = '#1c1d21';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -56);
      ctx.lineTo(Math.cos(a) * 8, -56 + Math.sin(a) * 8);
      ctx.stroke();
    } else if (p.kind === 'lamp_iron') {
      if (!isLow) this.drawGlow(ctx, 5, -34, 42, '#f0d59c', 0.28);
      ctx.strokeStyle = '#2c3035';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.lineTo(0, -38);
      ctx.lineTo(7, -42);
      ctx.stroke();
      ctx.fillStyle = '#f2da9e';
      ctx.fillRect(4, -39, 6, 7);
    } else if (p.kind === 'waterfall_cliff') {
      // Faceted low-poly moss cliff with wet rock facets and animated falling water ribbons
      ctx.fillStyle = '#3b4a42';
      ctx.beginPath();
      ctx.moveTo(-78, 22);
      ctx.lineTo(-68, -74);
      ctx.lineTo(68, -74);
      ctx.lineTo(78, 22);
      ctx.closePath();
      ctx.fill();
      if (!isLow) {
        // Sunlit upper-left rock facet + darker wet streaks beside the falls
        ctx.fillStyle = '#4d6053';
        ctx.beginPath();
        ctx.moveTo(-68, -74);
        ctx.lineTo(-34, -74);
        ctx.lineTo(-44, -18);
        ctx.lineTo(-72, 8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(16, 28, 22, 0.42)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-52, -60);
        ctx.lineTo(-48, 10);
        ctx.moveTo(52, -58);
        ctx.lineTo(58, 8);
        ctx.stroke();
      }
      // Falling turquoise water sheet + narrower side trickles
      ctx.fillStyle = '#5bb8c7';
      ctx.fillRect(-34, -70, 68, 94);
      if (!isLow) {
        ctx.fillStyle = 'rgba(122, 205, 218, 0.72)';
        ctx.fillRect(-50, -64, 10, 84);
        ctx.fillRect(40, -66, 9, 86);
      }
      ctx.strokeStyle = 'rgba(225, 252, 255, 0.72)';
      ctx.lineWidth = 3;
      const drop = (time * 90) % 28;
      ctx.beginPath();
      for (let x = -24; x <= 24; x += 16) {
        ctx.moveTo(x, -68 + drop);
        ctx.lineTo(x, -44 + drop);
        ctx.moveTo(x + 6, -32 + drop);
        ctx.lineTo(x + 6, -6 + drop);
      }
      ctx.stroke();
      // Foam crest, spreading plunge ripples, and fine spray at the base
      ctx.fillStyle = 'rgba(235, 252, 255, 0.78)';
      ctx.beginPath();
      ctx.ellipse(0, 24, 42 + Math.sin(time * 6) * 4, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!isLow) {
        ctx.strokeStyle = 'rgba(215, 248, 252, 0.5)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < 2; i++) {
          const rr = 52 + ((time * 26 + i * 26) % 34);
          ctx.ellipse(0, 27, rr, rr * 0.24, 0, 0.15, Math.PI * 2 - 0.15);
        }
        ctx.stroke();
        ctx.fillStyle = 'rgba(235, 252, 255, 0.65)';
        for (let i = 0; i < 5; i++) {
          const sx = -30 + i * 15 + Math.sin(time * 7 + i * 1.7 + p.seed * 6) * 3;
          const sy = 8 - ((time * 24 + i * 13) % 18);
          ctx.beginPath();
          ctx.arc(sx, sy, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (p.kind === 'cave_mouth') {
      ctx.fillStyle = '#2d3d35';
      ctx.beginPath();
      ctx.moveTo(-48, 8);
      ctx.lineTo(-34, -52);
      ctx.lineTo(14, -58);
      ctx.lineTo(48, -22);
      ctx.lineTo(46, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0d1412';
      ctx.beginPath();
      ctx.moveTo(-22, 8);
      ctx.lineTo(-18, -26);
      ctx.lineTo(0, -34);
      ctx.lineTo(18, -24);
      ctx.lineTo(22, 8);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'moss_ruin') {
      ctx.fillStyle = '#5b665d';
      ctx.fillRect(-26 * s, -34 * s, 52 * s, 38 * s);
      ctx.fillStyle = '#366e4c';
      ctx.fillRect(-28 * s, -38 * s, 56 * s, 10 * s);
      ctx.fillRect(-18 * s, -28 * s, 12 * s, 16 * s);
    } else if (p.kind === 'fern_cluster') {
      // Layered low-poly fronds: dark base blades + lighter inner leaflets
      ctx.fillStyle = '#22563a';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(i * 12 * s, -17 * s);
        ctx.lineTo(i * 7 * s + 4, -4 * s);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#3f8a5c';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(0, -1);
        ctx.lineTo(i * 8 * s, -13 * s);
        ctx.lineTo(i * 5 * s + 3, -3 * s);
        ctx.closePath();
        ctx.fill();
      }
      if (!isLow) {
        ctx.strokeStyle = 'rgba(190, 240, 200, 0.35)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        for (let i = -2; i <= 2; i++) {
          ctx.moveTo(0, -2);
          ctx.quadraticCurveTo(i * 5 * s, -9 * s, i * 10 * s, -15 * s);
        }
        ctx.stroke();
      }
    } else if (p.kind === 'unusual_flora') {
      // Subtle eerie glowing rainforest pod (not generic fantasy crystal)
      if (!isLow) this.drawGlow(ctx, 0, -14, 28, '#6ad9cf', 0.3);
      ctx.strokeStyle = '#2b5e4c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(0, -18);
      ctx.stroke();
      ctx.fillStyle = '#7ce8d8';
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(8, -16);
      ctx.lineTo(0, -10);
      ctx.lineTo(-8, -16);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'tilted_basalt') {
      ctx.rotate((p.seed - 0.5) * 0.28);
      ctx.fillStyle = '#3c3442';
      ctx.beginPath();
      ctx.moveTo(-20 * s, 6 * s);
      ctx.lineTo(-16 * s, -52 * s);
      ctx.lineTo(14 * s, -48 * s);
      ctx.lineTo(22 * s, 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#584e61';
      ctx.beginPath();
      ctx.moveTo(-16 * s, -52 * s);
      ctx.lineTo(0, -50 * s);
      ctx.lineTo(-2 * s, 6 * s);
      ctx.lineTo(-20 * s, 6 * s);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'inverted_obelisk') {
      const bob = isLow ? 0 : Math.sin(time * 1.9 + p.seed * 6) * 4;
      ctx.fillStyle = 'rgba(14,12,18,0.28)';
      ctx.beginPath();
      ctx.ellipse(shX * 0.5, 4, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Pointing downward and hovering just above ground!
      ctx.fillStyle = '#2d2833';
      ctx.strokeStyle = '#d8d6cf';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -8 + bob);
      ctx.lineTo(17 * s, -58 * s + bob);
      ctx.lineTo(-17 * s, -58 * s + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'suspended_block') {
      const bob = Math.sin(time * 1.6 + p.seed * 10) * 7;
      ctx.fillStyle = 'rgba(14,12,18,0.2)';
      ctx.fillRect(-12 * s, 2, 24 * s, 6);
      ctx.fillStyle = '#62576b';
      ctx.fillRect(-13 * s, -44 * s + bob, 26 * s, 22 * s);
      ctx.fillStyle = '#7e718a';
      ctx.fillRect(-13 * s, -44 * s + bob, 13 * s, 22 * s);
    } else if (p.kind === 'broken_stair') {
      ctx.fillStyle = '#756c78';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(-24 + i * 10, -i * 11, 20, 10 + i * 2);
      }
    } else if (p.kind === 'lighthouse_ruin') {
      ctx.fillStyle = '#c9d2d4';
      ctx.beginPath();
      ctx.moveTo(-24 * s, 8 * s);
      ctx.lineTo(-15 * s, -84 * s);
      ctx.lineTo(15 * s, -84 * s);
      ctx.lineTo(24 * s, 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#475c63';
      ctx.fillRect(-18 * s, -56 * s, 36 * s, 14 * s);
      ctx.fillStyle = '#2e3c42';
      ctx.fillRect(-16 * s, -96 * s, 32 * s, 14 * s);
      if (!isLow) this.drawGlow(ctx, 0, -90 * s, 38, '#6ad9cf', 0.35);
    } else if (p.kind === 'wetland_reeds') {
      ctx.strokeStyle = '#4f6e5c';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = -2; i <= 2; i++) {
        const sw = isLow ? 0 : Math.sin(time * 2 + p.seed * 6 + i) * 3;
        ctx.moveTo(i * 5, 2);
        ctx.lineTo(i * 6 + sw, -20 * s);
      }
      ctx.stroke();
      if (!isLow) {
        // Sparse brown reed seed heads for coastal/wetland readability
        ctx.fillStyle = '#6e5136';
        for (const i of [-1, 1]) {
          const sw = Math.sin(time * 2 + p.seed * 6 + i) * 3;
          ctx.fillRect(i * 6 + sw - 1.4, -24 * s, 2.8, 6 * s);
        }
      }
    } else {
      // Faceted low-poly rock
      ctx.fillStyle = p.region === 'fractured' ? '#494050' : p.region === 'coast' ? '#5c6b6e' : '#7a756b';
      ctx.beginPath();
      ctx.moveTo(-18 * s, 4 * s);
      ctx.lineTo(-13 * s, -14 * s);
      ctx.lineTo(6 * s, -17 * s);
      ctx.lineTo(19 * s, -3 * s);
      ctx.lineTo(14 * s, 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.moveTo(-13 * s, -14 * s);
      ctx.lineTo(6 * s, -17 * s);
      ctx.lineTo(-2 * s, -2 * s);
      ctx.lineTo(-18 * s, 4 * s);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  public drawPuzzleNode(
    ctx: CanvasRenderingContext2D,
    node: PuzzleNode,
    solved: boolean,
    vivianHint: boolean,
    time: number
  ): void {
    ctx.save();
    ctx.translate(node.x, node.y);
    const aligned = solved || node.state === node.targetState;
    const col = solved ? '#7ee6b2' : aligned ? '#f0cf7d' : '#c8c0b0';

    // Pedestal
    ctx.fillStyle = '#42403c';
    ctx.beginPath();
    ctx.ellipse(0, 3, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    if (node.kind === 'echo_stone') {
      // Leaning carved stone with a listening-ear ring; lights when it has heard its turn.
      ctx.fillStyle = aligned ? '#6d8a6a' : '#7d8478';
      ctx.beginPath();
      ctx.moveTo(-11, 3);
      ctx.lineTo(-8, -40);
      ctx.lineTo(2, -52);
      ctx.lineTo(12, -38);
      ctx.lineTo(10, 3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = aligned ? '#a8f0c8' : '#4d544b';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(1, -28, 7, -0.9, 0.9);
      ctx.arc(1, -28, 11, -0.7, 0.7);
      ctx.stroke();
    } else if (node.kind === 'mirror_pair') {
      // Angled reflective plate that tilts as it is turned.
      ctx.fillStyle = node.linkedNodeId ? '#8b93a3' : '#7a7f8b';
      ctx.fillRect(-10, -6, 20, 9);
      ctx.save();
      ctx.translate(0, -18);
      ctx.rotate((node.state / Math.max(1, node.maxStates)) * 0.8 - 0.4);
      ctx.fillStyle = aligned ? '#e6e9f2' : '#b9c0cc';
      ctx.fillRect(-14, -16, 28, 30);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.7;
      ctx.strokeRect(-14, -16, 28, 30);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-10, -6);
      ctx.lineTo(8, 8);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = node.kind === 'sluice_wheel' ? '#8c6d42' : '#9c9382';
      ctx.fillRect(-10, -28, 20, 30);

      // Visual state indicator (rotates clearly when interacted with!)
      ctx.save();
      ctx.translate(0, -32);
      const angle = (node.state / node.maxStates) * Math.PI * 2;
      ctx.rotate(angle);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -11);
      ctx.stroke();
      ctx.restore();
    }

    // Small target notch hint when Vivian's Choice-Sight is active
    if (vivianHint && !solved) {
      const ta = (node.targetState / node.maxStates) * Math.PI * 2 - Math.PI * 0.5;
      ctx.fillStyle = '#6ad9cf';
      ctx.globalAlpha = 0.65 + Math.sin(time * 5) * 0.25;
      ctx.beginPath();
      ctx.arc(Math.cos(ta) * 16, -32 + Math.sin(ta) * 16, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // State pip dots above node
    ctx.globalAlpha = 0.9;
    ctx.font = '600 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = col;
    const roman = ['I', 'II', 'III'][node.state] ?? `${node.state + 1}`;
    ctx.fillText(solved ? 'OK' : roman, 0, -49);
    ctx.restore();
  }

  public getRegionAccent(region: RegionId): string {
    return REGIONS[region].particleColor;
  }
}

function drawFacetedCrown(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  dark: string,
  mid: string,
  light: string
): void {
  // Lower dark polygonal mass
  g.fillStyle = dark;
  g.beginPath();
  g.moveTo(cx - rx, cy + ry * 0.35);
  g.lineTo(cx - rx * 0.65, cy - ry * 0.5);
  g.lineTo(cx + rx * 0.65, cy - ry * 0.5);
  g.lineTo(cx + rx, cy + ry * 0.35);
  g.lineTo(cx + rx * 0.35, cy + ry * 0.8);
  g.lineTo(cx - rx * 0.35, cy + ry * 0.8);
  g.closePath();
  g.fill();

  // Mid facet plane
  g.fillStyle = mid;
  g.beginPath();
  g.moveTo(cx - rx * 0.85, cy + ry * 0.1);
  g.lineTo(cx - rx * 0.35, cy - ry * 0.95);
  g.lineTo(cx + rx * 0.45, cy - ry * 0.8);
  g.lineTo(cx + rx * 0.78, cy + ry * 0.15);
  g.lineTo(cx, cy + ry * 0.45);
  g.closePath();
  g.fill();

  // Sunlit top-left polygon highlight
  g.fillStyle = light;
  g.beginPath();
  g.moveTo(cx - rx * 0.7, cy - ry * 0.1);
  g.lineTo(cx - rx * 0.25, cy - ry * 0.95);
  g.lineTo(cx + rx * 0.25, cy - ry * 0.5);
  g.lineTo(cx - rx * 0.1, cy + ry * 0.08);
  g.closePath();
  g.fill();
}
