import { landscapeReady, paintBiomes } from './landscape';
import { quarterProp, landmark } from './paintedQuarter';
import { birchCrown } from './quarterArt';
import { REGIONS, WORLD_SIZE } from './narrative';
import { GraphicsQuality, PuzzleNode, RegionId, WorldProp } from './types';

const TERRAIN_CACHE_SIZE = 1024;
export const TERRAIN_SCALE = TERRAIN_CACHE_SIZE / WORLD_SIZE;

/**
 * Modular stylized low-poly environment & prop renderer with offscreen caching.
 * Keeps memory low and eliminates per-frame gradient/tree-polygon allocations.
 */
export class EnvRenderer {
  private textured = false;
  private terrainCache: HTMLCanvasElement | null = null;
  private glowCache = new Map<string, HTMLCanvasElement>();
  private treeCache = new Map<string, HTMLCanvasElement>();

  public getTerrainCache(): HTMLCanvasElement {
    const ready = landscapeReady();
    if (this.terrainCache && (this.textured || !ready)) return this.terrainCache;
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
        { x: 760, y: 2400, r: 1580, inner: '#d6ae6c', mid: 'rgba(188, 152, 98, 0.85)' },
        // Rainforest (North — deep Amazon emerald)
        { x: 2400, y: 780, r: 1620, inner: '#2f6848', mid: 'rgba(46, 100, 70, 0.85)' },
        // Darker unexplored deep-forest pocket (NW Rainforest around cave)
        { x: 1560, y: 940, r: 680, inner: '#1a3a2d', mid: 'rgba(26, 58, 45, 0.65)' },
        // Fractured (East — slate-violet weathered basalt, controlled muted mood)
        { x: 4040, y: 2400, r: 1580, inner: '#696575', mid: 'rgba(95, 91, 108, 0.85)' },
        // Coast & Wetlands (South — sea-grass green ground with teal pools and sandy shore)
        { x: 2400, y: 3960, r: 1560, inner: '#607c6c', mid: 'rgba(88, 110, 98, 0.82)' },
        // Forgotten Settlement (Center — lush sunlit meadow with warmer worn ground)
        { x: 2400, y: 2400, r: 1020, inner: '#7b9a55', mid: 'rgba(104, 134, 82, 0.78)' },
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

          g.fillStyle = f1 > 0.5 ? `rgba(255,248,228,${(0.008 + (f1 - 0.5) * 0.02).toFixed(3)})` : `rgba(12,18,16,${(0.009 + (0.5 - f1) * 0.022).toFixed(3)})`;
          g.beginPath();
          g.moveTo(gx, gy);
          g.lineTo(gx + step, gy);
          g.lineTo(gx, gy + step);
          g.closePath();
          g.fill();

          g.fillStyle = f2 > 0.5 ? `rgba(255,248,228,${(0.007 + (f2 - 0.5) * 0.018).toFixed(3)})` : `rgba(12,18,16,${(0.008 + (0.5 - f2) * 0.02).toFixed(3)})`;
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
        { x: 1715, y: 2400, rx: 270, ry: 470, col: 'rgba(188, 164, 112, 0.20)' }, // Desert -> Settlement
        { x: 3085, y: 2400, rx: 270, ry: 470, col: 'rgba(108, 102, 100, 0.18)' }, // Settlement -> Fractured
        { x: 2400, y: 1715, rx: 470, ry: 270, col: 'rgba(76, 106, 84, 0.20)' }, // Rainforest -> Settlement
        { x: 2400, y: 3085, rx: 470, ry: 270, col: 'rgba(96, 118, 112, 0.20)' }, // Settlement -> Coast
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
            ? 'rgba(10, 26, 18, 0.065)'
            : i % 3 === 1
              ? 'rgba(150, 196, 140, 0.035)'
              : 'rgba(74, 52, 32, 0.05)';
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
      g.fillStyle = 'rgba(120, 108, 78, 0.2)';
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
        g.fillStyle = i % 2 === 0 ? 'rgba(214, 202, 176, 0.045)' : 'rgba(44, 52, 40, 0.075)';
        g.beginPath();
        g.ellipse(W(wx), W(wy), W(24 + hash01(i * 4.3) * 52), W(12 + hash01(i * 5.9) * 24), a, 0, Math.PI * 2);
        g.fill();
      }

      // ---- Small ground accents (baked into the 1024px cache) ----
      {
        const rect = (x: number, y: number, w: number, h: number, color: string) => {
          g.fillStyle = color;
          g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
        };
        const rng = (seed: number) => {
          let st = (seed * 2654435761) >>> 0;
          return () => {
            st = (st * 1664525 + 1013904223) >>> 0;
            return st / 4294967296;
          };
        };

        // Settlement meadow: grass tufts, worn patches and tiny wildflowers around the plaza.
        const rs = rng(11);
        for (let i = 0; i < 620; i++) {
          const a = rs() * Math.PI * 2;
          const rad = Math.sqrt(rs()) * 205;
          const x = 512 + Math.cos(a) * rad;
          const y = 512 + Math.sin(a) * rad;
          const t = rs();
          if (t < 0.42) {
            rect(x, y, 1, 2 + Math.floor(rs() * 2), 'rgba(29, 52, 36, 0.42)');
            rect(x + 1, y + 1, 1, 1, 'rgba(29, 52, 36, 0.32)');
          } else if (t < 0.7) {
            rect(x, y, 1 + Math.floor(rs() * 2), 1, 'rgba(184, 190, 164, 0.34)');
            rect(x + 1, y + 1, 1, 1, 'rgba(184, 190, 164, 0.22)');
          } else if (t < 0.87) {
            rect(x, y, 2 + Math.floor(rs() * 3), 1 + Math.floor(rs() * 2), 'rgba(126, 140, 104, 0.32)');
          } else {
            const col = ['rgba(242, 238, 220, 0.85)', 'rgba(232, 196, 134, 0.8)', 'rgba(194, 178, 216, 0.75)'][
              Math.floor(rs() * 3)
            ];
            rect(x, y, 1, 1, 'rgba(29, 52, 36, 0.6)');
            rect(x, y - 1, 1, 1, col);
            rect(x + 1, y, 1, 1, col);
          }
        }

        // Desert: wind-carved dune dashes, pebbles and sun-bleached grains.
        const rd = rng(37);
        for (let i = 0; i < 190; i++) {
          const x = 22 + rd() * 330;
          const y = 266 + rd() * 500;
          const len = 3 + Math.floor(rd() * 5);
          rect(x, y, len, 1, 'rgba(245, 221, 171, 0.34)');
          rect(x + 1, y + 1, len - 1, 1, 'rgba(79, 54, 38, 0.22)');
        }
        for (let i = 0; i < 300; i++) {
          const x = 22 + rd() * 338;
          const y = 266 + rd() * 512;
          rect(
            x,
            y,
            rd() < 0.25 ? 2 : 1,
            1,
            rd() < 0.5 ? 'rgba(79, 54, 38, 0.32)' : 'rgba(245, 221, 171, 0.4)'
          );
        }

        // Rainforest: clustered canopy crowns, leaf highlights and rare bright blossoms.
        const rr = rng(23);
        for (let i = 0; i < 560; i++) {
          const x = 16 + rr() * 992;
          const y = 14 + rr() * 352;
          const darkPocket = x < 430 && y < 320;
          const t = rr();
          if (t < 0.55) {
            const w = 3 + Math.floor(rr() * 5);
            const h = 2 + Math.floor(rr() * 3);
            rect(x, y, w, h, darkPocket ? 'rgba(19, 48, 38, 0.36)' : 'rgba(23, 58, 45, 0.28)');
            rect(x + 1, y, w - 2, 1, darkPocket ? 'rgba(58, 111, 82, 0.32)' : 'rgba(92, 148, 114, 0.34)');
          } else if (t < 0.86) {
            rect(x, y, 2, 1, 'rgba(136, 187, 149, 0.32)');
            rect(x + 1, y + 1, 1, 1, 'rgba(184, 224, 196, 0.3)');
          } else {
            rect(x, y, 1, 1, rr() < 0.7 ? 'rgba(184, 224, 196, 0.75)' : 'rgba(232, 196, 134, 0.68)');
          }
        }

        // Fractured mesa: violet-slate slabs, exposed light edges and jagged hairline cracks.
        const rf = rng(41);
        for (let i = 0; i < 400; i++) {
          const x = 666 + rf() * 330;
          const y = 258 + rf() * 540;
          const t = rf();
          const w = 2 + Math.floor(rf() * 5);
          if (t < 0.5) {
            rect(x, y, w, 1 + Math.floor(rf() * 3), 'rgba(47, 41, 56, 0.32)');
          } else if (t < 0.82) {
            rect(x, y, w, 1, 'rgba(194, 178, 216, 0.28)');
          } else {
            rect(x, y, 1, 2 + Math.floor(rf() * 3), 'rgba(47, 41, 56, 0.42)');
          }
        }
        const rc = rng(43);
        g.strokeStyle = 'rgba(11, 15, 20, 0.42)';
        g.lineWidth = 1;
        g.beginPath();
        for (let i = 0; i < 30; i++) {
          let x = 676 + rc() * 314;
          let y = 268 + rc() * 520;
          g.moveTo(x, y);
          for (let seg = 0; seg < 5; seg++) {
            x += 2 + rc() * 4;
            y += (rc() - 0.5) * 5;
            g.lineTo(x, y);
          }
        }
        g.stroke();

        // Coast: reed clumps, shallow marsh glints and pale shell/sand specks.
        const rk = rng(53);
        for (let i = 0; i < 420; i++) {
          const x = 22 + rk() * 986;
          const y = 700 + rk() * 250;
          const t = rk();
          if (t < 0.34) {
            rect(x, y, 2 + Math.floor(rk() * 5), 1 + Math.floor(rk() * 2), 'rgba(42, 98, 116, 0.38)');
            rect(x + 1, y, 1, 1, 'rgba(130, 204, 214, 0.6)');
          } else if (t < 0.74) {
            rect(x, y - 2, 1, 3, 'rgba(38, 77, 58, 0.55)');
            rect(x + 1, y - 1, 1, 2, 'rgba(92, 148, 114, 0.45)');
          } else {
            rect(x, y, 1, 1, 'rgba(245, 221, 171, 0.4)');
          }
        }
      }

      if (ready) {
        paintBiomes(g, s);
        this.textured = true;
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
      g.lineJoin = 'round';
      g.lineCap = 'round';
      if (kind === 'tree_birch') {
        // Pale birch trunk with ink outline, bark marks and root flares.
        g.fillStyle = '#151a1c';
        g.beginPath();
        g.moveTo(-9, 4);
        g.lineTo(-13, -2);
        g.lineTo(-6, -6);
        g.lineTo(-6.5, -46);
        g.lineTo(6.5, -46);
        g.lineTo(6, -6);
        g.lineTo(13, -2);
        g.lineTo(9, 4);
        g.closePath();
        g.fill();
        g.fillStyle = '#b6a58a';
        g.fillRect(-5, -45, 10, 47);
        g.fillStyle = '#8a765d';
        g.fillRect(1, -45, 4, 47);
        g.fillStyle = '#e0d2b8';
        g.fillRect(-5, -45, 2.5, 45);
        g.fillStyle = '#30231b';
        g.fillRect(-5, -34, 6, 2.6);
        g.fillRect(0, -22, 5, 2.6);
        g.fillRect(-4, -11, 4, 2.2);
        g.fillRect(-9, 0, 4, 4);
        g.fillRect(5, -1, 4, 5);
        birchCrown(g);
      } else if (kind === 'kapok_tree') {
        // Thick buttress roots with ink outline and a wide clumped canopy.
        g.fillStyle = '#0f1513';
        g.beginPath();
        g.moveTo(-25, 5);
        g.lineTo(-11, -18);
        g.lineTo(-8, -58);
        g.lineTo(8, -58);
        g.lineTo(11, -18);
        g.lineTo(25, 5);
        g.lineTo(9, -2);
        g.lineTo(-9, -2);
        g.closePath();
        g.fill();
        g.fillStyle = '#5a3824';
        g.beginPath();
        g.moveTo(-21, 2);
        g.lineTo(-8, -18);
        g.lineTo(-5.5, -56);
        g.lineTo(5.5, -56);
        g.lineTo(8, -18);
        g.lineTo(21, 2);
        g.lineTo(5, -4);
        g.lineTo(-5, -4);
        g.closePath();
        g.fill();
        g.fillStyle = '#7a4c2d';
        g.beginPath();
        g.moveTo(-21, 2);
        g.lineTo(-8, -18);
        g.lineTo(-5.5, -56);
        g.lineTo(0, -56);
        g.lineTo(-1, -16);
        g.lineTo(-7, 2);
        g.closePath();
        g.fill();
        g.fillStyle = '#2a1914';
        g.fillRect(-2, -40, 2.5, 26);
        g.fillRect(-5, -30, 3, 8);
        drawLeafCrown(
          g,
          [
            [-32, -62, 22],
            [0, -76, 26],
            [32, -62, 22],
            [-17, -46, 22],
            [18, -46, 22],
            [45, -43, 15],
            [-46, -43, 15],
          ],
          { ink: '#0a1411', dark: '#143a27', mid: '#1d5032', light: '#368447', bright: '#97d46a' }
        );
        // Sunlit speckles and hanging vines.
        g.fillStyle = '#c2e784';
        for (const [lx, ly] of [[-20, -74], [-6, -86], [8, -80], [24, -70], [-34, -62], [38, -56]]) {
          g.beginPath();
          g.arc(lx, ly, 2.4, 0, Math.PI * 2);
          g.fill();
        }
        g.strokeStyle = '#143a27';
        g.lineWidth = 3.2;
        g.beginPath();
        g.moveTo(-28, -50);
        g.quadraticCurveTo(-31, -36, -25, -22);
        g.moveTo(23, -48);
        g.quadraticCurveTo(27, -34, 22, -18);
        g.stroke();
        g.strokeStyle = '#6cbd58';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(-28, -50);
        g.quadraticCurveTo(-31, -36, -25, -22);
        g.moveTo(23, -48);
        g.quadraticCurveTo(27, -34, 22, -18);
        g.stroke();
      } else {
        // Oasis palm: ink-outlined curved trunk and drooping two-tone fronds.
        const trunk = () => {
          g.beginPath();
          g.moveTo(0, 3);
          g.quadraticCurveTo(-9, -32, 4, -64);
        };
        g.strokeStyle = '#10161a';
        g.lineWidth = 11.5;
        trunk();
        g.stroke();
        g.strokeStyle = '#7a4c2d';
        g.lineWidth = 7;
        trunk();
        g.stroke();
        g.strokeStyle = '#c1884c';
        g.lineWidth = 2.2;
        g.setLineDash([4, 5]);
        trunk();
        g.stroke();
        g.setLineDash([]);
        const fronds: Array<[number, number, string]> = [
          [-40, -46, '#368447'],
          [-28, -84, '#4aa24f'],
          [14, -90, '#6cbd58'],
          [44, -64, '#4aa24f'],
          [36, -38, '#28683e'],
          [-16, -34, '#1d5032'],
        ];
        for (const [fx, fy, col] of fronds) {
          g.strokeStyle = '#0e2118';
          g.lineWidth = 10;
          g.beginPath();
          g.moveTo(4, -64);
          g.quadraticCurveTo((4 + fx) * 0.5, Math.min(-64, fy) - 10, fx, fy);
          g.stroke();
          g.strokeStyle = col;
          g.lineWidth = 6;
          g.beginPath();
          g.moveTo(4, -64);
          g.quadraticCurveTo((4 + fx) * 0.5, Math.min(-64, fy) - 10, fx, fy);
          g.stroke();
          g.strokeStyle = '#c2e784';
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(4, -66);
          g.quadraticCurveTo((4 + fx) * 0.5, Math.min(-64, fy) - 13, fx, fy - 3);
          g.stroke();
        }
        // Coconuts under the crown.
        g.fillStyle = '#10161a';
        for (const [cx, cy] of [[-3, -58], [8, -56], [2, -52]]) {
          g.beginPath();
          g.arc(cx, cy, 4.4, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = '#5a3824';
        for (const [cx, cy] of [[-3, -58], [8, -56], [2, -52]]) {
          g.beginPath();
          g.arc(cx, cy, 2.6, 0, Math.PI * 2);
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
    if (quarterProp(ctx,p,shX,time)) return;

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
      const inkCol = '#12141a';
      const beam = '#3a2318';
      const roofLight = isCoast ? '#3f6070' : '#8a5630';
      const roofDark = isCoast ? '#27404c' : '#5a3824';
      const plaster = isCoast ? '#d2d6cc' : '#e6d6b4';
      const plasterShade = isCoast ? '#9fb3b4' : '#b99e7c';

      // Ink silhouettes for the house body and gable, so the sprite reads as a
      // solid outlined object before any interior detail is added.
      ctx.fillStyle = inkCol;
      ctx.fillRect(-47 * s, -47 * s, 96 * s, 58 * s);
      ctx.beginPath();
      ctx.moveTo(-56 * s, -36 * s);
      ctx.lineTo(0, -82 * s);
      ctx.lineTo(56 * s, -36 * s);
      ctx.closePath();
      ctx.fill();

      // Plaster walls: left side lit, right side shaded.
      ctx.fillStyle = plaster;
      ctx.fillRect(-44 * s, -44 * s, 50 * s, 52 * s);
      ctx.fillStyle = plasterShade;
      ctx.fillRect(6 * s, -44 * s, 38 * s, 52 * s);
      ctx.fillStyle = isCoast ? '#b6c0b8' : '#d0bc96';
      for (let i = 0; i < 9; i++) {
        ctx.fillRect((-39 + ((i * 17) % 40)) * s, (-40 + ((i * 23) % 42)) * s, 4 * s, 2 * s);
      }

      // Stone foundation course.
      ctx.fillStyle = '#3f4650';
      ctx.fillRect(-44 * s, 4 * s, 88 * s, 5 * s);
      ctx.fillStyle = '#6e7480';
      for (let i = 0; i < 11; i++) ctx.fillRect((-44 + i * 8) * s, 4 * s, 3.4 * s, 5 * s);

      // Timber frame: corner posts, sill beam, gable tie beam and braces.
      ctx.fillStyle = beam;
      ctx.fillRect(-44 * s, -44 * s, 4 * s, 52 * s);
      ctx.fillRect(4 * s, -44 * s, 4 * s, 52 * s);
      ctx.fillRect(40 * s, -44 * s, 4 * s, 52 * s);
      ctx.fillRect(-44 * s, -26 * s, 88 * s, 3 * s);
      ctx.fillRect(-44 * s, -44 * s, 88 * s, 3 * s);
      ctx.strokeStyle = beam;
      ctx.lineWidth = 3 * s;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(-40 * s, -26 * s);
      ctx.lineTo(-28 * s, -40 * s);
      ctx.moveTo(40 * s, -26 * s);
      ctx.lineTo(28 * s, -40 * s);
      ctx.stroke();

      // Ajar door with a plank leaf, brass knob and worn stone step.
      ctx.fillStyle = inkCol;
      ctx.fillRect(-12 * s, -25 * s, 22 * s, 33 * s);
      ctx.fillStyle = '#2a1914';
      ctx.fillRect(-10 * s, -23 * s, 18 * s, 31 * s);
      ctx.fillStyle = '#6e4a30';
      ctx.fillRect(-10 * s, -23 * s, 12 * s, 31 * s);
      ctx.fillStyle = '#8d603b';
      ctx.fillRect(-10 * s, -23 * s, 3 * s, 31 * s);
      ctx.fillStyle = '#e8c486';
      ctx.fillRect(-1.5 * s, -8 * s, 2.4 * s, 2.4 * s);
      ctx.fillStyle = '#9b917f';
      ctx.fillRect(-16 * s, 8 * s, 30 * s, 4 * s);
      ctx.fillStyle = '#4a4f58';
      ctx.fillRect(-16 * s, 11 * s, 30 * s, 2 * s);

      // Mullioned windows with navy glass, a pale glint and a stone sill.
      const drawHouseWindow = (wx: number, wy: number) => {
        ctx.fillStyle = inkCol;
        ctx.fillRect((wx - 1.5) * s, (wy - 1.5) * s, 20 * s, 20 * s);
        ctx.fillStyle = beam;
        ctx.fillRect(wx * s, wy * s, 17 * s, 17 * s);
        ctx.fillStyle = '#1f3346';
        ctx.fillRect((wx + 2) * s, (wy + 2) * s, 13 * s, 13 * s);
        ctx.fillStyle = '#4a7a94';
        ctx.beginPath();
        ctx.moveTo((wx + 4) * s, (wy + 13) * s);
        ctx.lineTo((wx + 12) * s, (wy + 3) * s);
        ctx.lineTo((wx + 14) * s, (wy + 5) * s);
        ctx.lineTo((wx + 6) * s, (wy + 15) * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#e6dfcb';
        ctx.fillRect((wx + 11) * s, (wy + 4) * s, 2 * s, 2 * s);
        ctx.fillStyle = beam;
        ctx.fillRect((wx + 8) * s, (wy + 2) * s, 2 * s, 13 * s);
        ctx.fillRect((wx + 2) * s, (wy + 8) * s, 13 * s, 2 * s);
        ctx.fillStyle = '#c4b8a0';
        ctx.fillRect((wx - 2) * s, (wy + 17) * s, 21 * s, 3 * s);
      };
      drawHouseWindow(-35, -36);
      drawHouseWindow(20, -36);

      // Flower box under the left window.
      ctx.fillStyle = '#2a1914';
      ctx.fillRect(-36 * s, -17 * s, 21 * s, 5 * s);
      ctx.fillStyle = '#5a3824';
      ctx.fillRect(-35 * s, -16 * s, 19 * s, 3 * s);
      const petals = ['#ff7d86', '#ffe4a8', '#f0762b', '#ff7d86', '#e6dfcb'];
      for (let i = 0; i < 5; i++) {
        const fx = (-33 + i * 4) * s;
        ctx.fillStyle = '#28683e';
        ctx.fillRect(fx, -19 * s, 2.6 * s, 4 * s);
        ctx.fillStyle = petals[i];
        ctx.fillRect(fx - 0.8 * s, -21.5 * s, 4.2 * s, 3.2 * s);
      }

      // Chimney behind the roof with a thin curl of smoke.
      ctx.fillStyle = inkCol;
      ctx.fillRect(28 * s, -96 * s, 14 * s, 28 * s);
      ctx.fillStyle = '#6f6557';
      ctx.fillRect(30 * s, -94 * s, 10 * s, 26 * s);
      ctx.fillStyle = '#9b917f';
      ctx.fillRect(30 * s, -94 * s, 4 * s, 24 * s);
      ctx.fillStyle = '#4a4a52';
      ctx.fillRect(29 * s, -96 * s, 12 * s, 4 * s);
      ctx.strokeStyle = 'rgba(230, 223, 203, 0.5)';
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(34 * s, -100 * s);
      ctx.quadraticCurveTo(39 * s, -109 * s, 32 * s, -115 * s);
      ctx.stroke();

      // Shingled gable roof: lit left plane, shaded right plane.
      ctx.fillStyle = roofLight;
      ctx.beginPath();
      ctx.moveTo(-52 * s, -37 * s);
      ctx.lineTo(0, -78 * s);
      ctx.lineTo(0, -37 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = roofDark;
      ctx.beginPath();
      ctx.moveTo(0, -78 * s);
      ctx.lineTo(52 * s, -37 * s);
      ctx.lineTo(0, -37 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isCoast ? 'rgba(12, 24, 32, 0.5)' : 'rgba(26, 14, 10, 0.5)';
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      for (let row = 1; row <= 5; row++) {
        const yL = -78 * s + row * 7.6 * s;
        const half = row * 10.2 * s;
        ctx.moveTo(-half, yL);
        ctx.lineTo(0, yL);
        ctx.moveTo(0, yL);
        ctx.lineTo(half, yL);
      }
      ctx.stroke();
      ctx.fillStyle = isCoast ? '#7cc2d6' : '#e0ad64';
      ctx.fillRect(-27 * s, -59 * s, 8 * s, 2 * s);
      ctx.fillRect(-40 * s, -46 * s, 9 * s, 2 * s);
      ctx.fillRect(14 * s, -62 * s, 7 * s, 2 * s);
      ctx.strokeStyle = isCoast ? '#8ccbd6' : '#f3cf86';
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(-44 * s, -39 * s);
      ctx.lineTo(0, -76 * s);
      ctx.stroke();
      // Attic vent with a lit brass cross.
      ctx.fillStyle = inkCol;
      ctx.fillRect(-5 * s, -64 * s, 10 * s, 10 * s);
      ctx.fillStyle = '#e8c486';
      ctx.fillRect(-3.4 * s, -62.4 * s, 6.8 * s, 6.8 * s);
      ctx.fillStyle = inkCol;
      ctx.fillRect(-1 * s, -63 * s, 2 * s, 9 * s);
      ctx.fillRect(-4 * s, -59.5 * s, 8 * s, 2 * s);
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
      // Ink-outlined mossy stone block (reads as ruin masonry, not a flat green patch).
      ctx.fillStyle = '#12141a';
      ctx.fillRect(-29 * s, -41 * s, 58 * s, 45 * s);
      ctx.fillStyle = '#9b917f';
      ctx.fillRect(-26 * s, -34 * s, 52 * s, 36 * s);
      ctx.fillStyle = '#6f6557';
      ctx.fillRect(0, -34 * s, 26 * s, 36 * s);
      ctx.fillStyle = '#7ea14f';
      ctx.fillRect(-27 * s, -38 * s, 54 * s, 7 * s);
      ctx.fillStyle = '#5a7a3e';
      ctx.fillRect(-27 * s, -33 * s, 54 * s, 3 * s);
      ctx.fillStyle = '#2a1914';
      ctx.fillRect(-8 * s, -24 * s, 3 * s, 12 * s);
      ctx.fillRect(10 * s, -14 * s, 3 * s, 12 * s);
      ctx.fillRect(-22 * s, -6 * s, 10 * s, 2.5 * s);
      ctx.fillStyle = '#d8b45a';
      ctx.fillRect(4 * s, -24 * s, 3 * s, 3 * s);
      ctx.fillRect(-18 * s, -18 * s, 3 * s, 3 * s);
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
      if (node.kind === "sluice_wheel" || !landmark(ctx, 7, 42)) ctx.fillRect(-10, -28, 20, 30);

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

/**
 * Reference-style clumped leaf crown: one ink silhouette, then dark, mid, light
 * and bright blobs layered from bottom-right to top-left. Painted once into the
 * cached tree sprite; the layered painted tones define the final silhouette.
 */
function drawLeafCrown(
  g: CanvasRenderingContext2D,
  blobs: Array<[number, number, number]>,
  tones: { ink: string; dark: string; mid: string; light: string; bright: string }
): void {
  g.fillStyle = tones.ink;
  for (const [x, y, r] of blobs) {
    g.beginPath();
    g.arc(x, y, r + 2.6, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = tones.dark;
  for (const [x, y, r] of blobs) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  // Small ink notches between leaf clumps for interior depth.
  g.fillStyle = tones.ink;
  for (const [x, y, r] of blobs) {
    g.beginPath();
    g.arc(x + r * 0.5, y + r * 0.5, Math.max(2, r * 0.22), 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = tones.mid;
  for (const [x, y, r] of blobs) {
    g.beginPath();
    g.arc(x - r * 0.06, y - r * 0.08, r * 0.8, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = tones.light;
  for (const [x, y, r] of blobs) {
    g.beginPath();
    g.arc(x - r * 0.14, y - r * 0.2, r * 0.52, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = tones.bright;
  for (let i = 0; i < blobs.length; i++) {
    const [x, y, r] = blobs[i];
    if (i % 2 === 1) continue;
    g.beginPath();
    g.arc(x - r * 0.24, y - r * 0.34, Math.max(2.4, r * 0.24), 0, Math.PI * 2);
    g.fill();
  }
}
