import { drawSanctum } from './sanctum';
import { getDungeonBounds } from './dungeons';
import { DungeonDef, DungeonDoor, DungeonPuzzleDevice, FloorTrapState, GraphicsQuality } from './types';

function clampTrapAlpha(trap: FloorTrapState, time: number): number {
  if (!trap.armed) return 0.12;
  return 0.45 + Math.sin(time * 4.5) * 0.12;
}

function doorLabelColor(kind: DungeonDoor['kind']): string {
  if (kind === 'secret') return '#6e6a62';
  if (kind === 'puzzle') return '#d8c9a6';
  return '#8d8578';
}

function _puzzleAccentFor(kind: DungeonPuzzleDevice['kind']): string {
  if (kind === 'echo_stone') return '#a8cfb0';
  if (kind === 'mirror_pair') return '#dcd4e6';
  if (kind === 'prism_lock') return '#d9c9a6';
  if (kind === 'cog_lock') return '#6ad9cf';
  return '#c8c0b0';
}
void _puzzleAccentFor;

export class DungeonRenderer {
  /** Distinct low-poly floor & wall treatment per interior theme (vector-only; no textures). */
  public drawInterior(
    ctx: CanvasRenderingContext2D,
    dungeon: DungeonDef,
    time: number,
    quality: GraphicsQuality,
    vl: number,
    vr: number,
    vt: number,
    vb: number
  ): void {
    const isLow = quality === 'low';
    if (dungeon.id === 'dungeon_sanctum' && drawSanctum(ctx,dungeon,time,isLow,vl,vr,vt,vb)) {
      this.drawInteriorMotes(ctx,dungeon,time,quality,vl,vr,vt,vb);
      return;
    }
    const b = getDungeonBounds(dungeon);
    const pad = 40;
    if (b.maxX + pad < vl || b.minX - pad > vr || b.maxY + pad < vt || b.minY - pad > vb) return;

    // Soft exterior vignette so the entrance reads as a recessed interior
    ctx.fillStyle = 'rgba(10, 12, 16, 0.18)';
    ctx.fillRect(b.minX - pad, b.minY - pad, b.maxX - b.minX + pad * 2, b.maxY - b.minY + pad * 2);

    // --- Themed floor: one flat color per dungeon category, plus subtle theme cues ---
    for (const r of dungeon.rooms) {
      if (r.x + r.w < vl || r.x > vr || r.y + r.h < vt || r.y > vb) continue;
      ctx.fillStyle = r.floorColor;
      ctx.fillRect(r.x, r.y, r.w, r.h);

      if (r.theme === 'sanctuary') {
        // Thin inner floor line for sanctuary hush
        ctx.strokeStyle = 'rgba(110, 106, 98, 0.28)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(r.x + 14, r.y + 14, r.w - 28, r.h - 28);
      } else if (r.theme === 'cave') {
        if (!isLow) {
          // Drip pool sheen in the pool grotto
          if (r.id.includes('pool')) {
            ctx.fillStyle = 'rgba(122, 205, 218, 0.18)';
            ctx.beginPath();
            ctx.ellipse(r.x + r.w * 0.5, r.y + r.h * 0.5, r.w * 0.32, r.h * 0.24, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (r.theme === 'temple') {
        // Sun-bleached grout lines
        ctx.strokeStyle = 'rgba(110, 92, 54, 0.22)';
        ctx.lineWidth = 1.1;
        ctx.strokeRect(r.x + 12, r.y + 12, r.w - 24, r.h - 24);
        if (!isLow && r.id === 'temple_court') {
          // Sun patch at noon
          ctx.fillStyle = 'rgba(232, 216, 168, 0.22)';
          ctx.beginPath();
          ctx.ellipse(r.x + r.w * 0.52, r.y + r.h * 0.52, 46, 36, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (r.theme === 'laboratory') {
        // Clean gridded tile seams
        ctx.strokeStyle = 'rgba(77, 84, 96, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = r.x + 40; x < r.x + r.w; x += 40) {
          ctx.moveTo(x, r.y + 8);
          ctx.lineTo(x, r.y + r.h - 8);
        }
        for (let y = r.y + 40; y < r.y + r.h; y += 40) {
          ctx.moveTo(r.x + 8, y);
          ctx.lineTo(r.x + r.w - 8, y);
        }
        ctx.stroke();
      }
    }

    // Corridors (themed floor, slightly darker than rooms, no wall lines inside)
    const corridorFloor: Record<string, string> = {
      temple: '#b9a980',
      dungeon: '#9d9382',
      tomb: '#a89c88',
      dungeon_ruins: '#b0a695',
      laboratory: '#a9b4bd',
      cave: '#968d80',
      sanctuary: '#b3afa2',
      anomalous: '#a89a95',
    };
    for (const c of dungeon.corridors) {
      if (c.x + c.w < vl || c.x > vr || c.y + c.h < vt || c.y > vb) continue;
      ctx.fillStyle = corridorFloor[c.theme] ?? '#a8a093';
      ctx.fillRect(c.x, c.y, c.w, c.h);
    }

    // --- Perimeter & interior walls (thick flat color, faceted low-poly look) ---
    ctx.fillStyle = '#2a2520';
    const outer = [
      { x: b.minX - 12, y: b.minY - 12, w: b.maxX - b.minX + 24, h: 14 },
      { x: b.minX - 12, y: b.maxY - 2, w: b.maxX - b.minX + 24, h: 14 },
      { x: b.minX - 12, y: b.minY, w: 14, h: b.maxY - b.minY },
      { x: b.maxX - 2, y: b.minY, w: 14, h: b.maxY - b.minY },
    ];
    for (const w of outer) ctx.fillRect(w.x, w.y, w.w, w.h);

    // Interior wall ribs between rooms (omit segments that are doorways or open corridor mouths)
    for (const r of dungeon.rooms) {
      if (r.x + r.w < vl || r.x > vr || r.y + r.h < vt || r.y > vb) continue;
      // Top & bottom wall runs (leave a 30px gap at each corridor mouth)
      const gap = (room: typeof r, corridor: typeof dungeon.corridors[number]): boolean => {
        if (corridor.theme !== room.theme) return false;
        if (Math.abs(corridor.y - (room.y + room.h)) < 8) return corridor.x < room.x + room.w && corridor.x + corridor.w > room.x;
        if (Math.abs(corridor.y + corridor.h - room.y) < 8) return corridor.x < room.x + room.w && corridor.x + corridor.w > room.x;
        return false;
      };
      const hasTopGap = dungeon.corridors.some((c) => gap(r, c));
      const hasBottomGap = dungeon.corridors.some((c) => gap({ ...r, y: r.y - r.h } as typeof r, c));
      ctx.fillStyle = r.wallColor;
      if (!hasTopGap) ctx.fillRect(r.x - 4, r.y - 10, r.w + 8, 10);
      if (!hasBottomGap) ctx.fillRect(r.x - 4, r.y + r.h, r.w + 8, 10);
    }

    // --- Atmospheric depth: subtle interior fog band near floor bottom (non-blocking, medium/high only) ---
    if (!isLow) {
      ctx.fillStyle = 'rgba(12, 16, 22, 0.09)';
      ctx.fillRect(b.minX, b.maxY - 80, b.maxX - b.minX, 80);
    }

    // --- Subtle interior light cones (stylised, not real-time shadows) ---
    if (quality !== 'low') {
      for (const r of dungeon.rooms) {
        if (r.theme === 'temple' && r.id === 'temple_court') continue; // sun patch already above
        if (r.theme === 'cave' || r.theme === 'anomalous') continue;
        ctx.fillStyle =
          r.theme === 'laboratory' ? 'rgba(106, 217, 207, 0.09)' : r.theme === 'sanctuary' ? 'rgba(232, 223, 200, 0.08)' : 'rgba(232, 223, 200, 0.06)';
        ctx.beginPath();
        ctx.moveTo(r.x + r.w * 0.5 - 22, r.y);
        ctx.lineTo(r.x + r.w * 0.5 + 22, r.y);
        ctx.lineTo(r.x + r.w * 0.5 + 46, r.y + r.h * 0.55);
        ctx.lineTo(r.x + r.w * 0.5 - 46, r.y + r.h * 0.55);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Reusable interior dressing: props, banners, lamps, shadows, dust and room light pools.
    this.drawInteriorDecor(ctx, dungeon, time, quality, vl, vr, vt, vb);
    this.drawInteriorLighting(ctx, dungeon, time, quality, vl, vr, vt, vb);
    this.drawInteriorMotes(ctx, dungeon, time, quality, vl, vr, vt, vb);
  }

  /** Deterministic pseudo-random value in [0,1) from a room id, so props never flicker per frame. */
  private seeded(id: string, salt: number): number {
    let h = 2166136261 ^ salt;
    for (let i = 0; i < id.length; i++) {
      h ^= id.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 10000) / 10000;
  }

  private themeLight(theme: string): { r: number; g: number; b: number } {
    switch (theme) {
      case 'temple':
        return { r: 240, g: 214, b: 150 };
      case 'laboratory':
        return { r: 106, g: 217, b: 207 };
      case 'cave':
        return { r: 150, g: 200, b: 160 };
      case 'anomalous':
        return { r: 224, g: 122, b: 140 };
      case 'tomb':
        return { r: 226, g: 190, b: 132 };
      default:
        return { r: 232, g: 223, b: 200 };
    }
  }

  /** Theme-specific props and architecture, drawn only for rooms in view. */
  private drawInteriorDecor(
    ctx: CanvasRenderingContext2D,
    dungeon: DungeonDef,
    time: number,
    quality: GraphicsQuality,
    vl: number,
    vr: number,
    vt: number,
    vb: number
  ): void {
    const isLow = quality === 'low';
    for (const r of dungeon.rooms) {
      if (r.x + r.w < vl || r.x > vr || r.y + r.h < vt || r.y > vb) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(r.x + 4, r.y + 4, r.w - 8, r.h - 8);
      ctx.clip();

      // Architectural anchors: distinct silhouette per category.
      if (r.theme === 'sanctuary') {
        ctx.fillStyle = '#7d786c';
        for (const cx of [r.x + 34, r.x + r.w - 42]) {
          ctx.fillRect(cx, r.y + 18, 12, r.h - 36);
          ctx.fillStyle = '#8f8a7c';
          ctx.fillRect(cx - 5, r.y + 18, 22, 6);
          ctx.fillRect(cx - 5, r.y + r.h - 24, 22, 6);
          ctx.fillStyle = '#7d786c';
        }
        // Hanging cloth strips
        ctx.fillStyle = 'rgba(160, 148, 126, 0.35)';
        for (let i = 0; i < 3; i++) {
          const sx = r.x + 72 + i * ((r.w - 144) / 2);
          const len = 26 + Math.sin(time * 0.8 + i) * 4;
          ctx.fillRect(sx, r.y + 12, 8, len);
        }
      } else if (r.theme === 'temple') {
        ctx.fillStyle = '#c2b48e';
        for (let i = 0; i < 3; i++) {
          const cx = r.x + 60 + i * ((r.w - 120) / 2);
          const hh = r.h * (0.32 + this.seeded(r.id, i + 3) * 0.2);
          ctx.fillRect(cx, r.y + 18, 14, hh);
          ctx.fillStyle = '#a8986f';
          ctx.fillRect(cx - 4, r.y + 18 + hh - 5, 22, 5);
          ctx.fillStyle = '#c2b48e';
        }
        // Fallen lintel
        ctx.fillStyle = '#b0a382';
        ctx.fillRect(r.x + r.w * 0.2, r.y + r.h - 34, r.w * 0.3, 10);
      } else if (r.theme === 'laboratory') {
        ctx.strokeStyle = '#6f7b88';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(r.x + 14, r.y + 16);
        ctx.lineTo(r.x + r.w - 14, r.y + 16);
        ctx.stroke();
        ctx.fillStyle = '#5d6874';
        for (let i = 0; i < 4; i++) {
          const px = r.x + 24 + i * ((r.w - 48) / 3);
          ctx.fillRect(px, r.y + 12, 10, 9);
        }
        // Wall consoles with blinking status lights
        ctx.fillStyle = '#4a525d';
        ctx.fillRect(r.x + r.w - 92, r.y + r.h - 58, 66, 30);
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = i === Math.floor(time * 2) % 3 ? '#6ad9cf' : '#3d4a52';
          ctx.fillRect(r.x + r.w - 84 + i * 16, r.y + r.h - 48, 6, 4);
        }
      } else if (r.theme === 'cave') {
        ctx.fillStyle = '#5f5a50';
        for (let i = 0; i < 5; i++) {
          const sx = r.x + 26 + this.seeded(r.id, i + 11) * (r.w - 52);
          const sy = r.y + 30 + this.seeded(r.id, i + 21) * (r.h - 60);
          const hh = 10 + this.seeded(r.id, i + 31) * 16;
          ctx.beginPath();
          ctx.moveTo(sx - 5, sy + 5);
          ctx.lineTo(sx, sy - hh);
          ctx.lineTo(sx + 5, sy + 5);
          ctx.closePath();
          ctx.fill();
        }
        // Hanging roots
        ctx.strokeStyle = 'rgba(90, 78, 58, 0.55)';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 4; i++) {
          const sx = r.x + 30 + i * ((r.w - 60) / 3);
          ctx.beginPath();
          ctx.moveTo(sx, r.y + 10);
          ctx.quadraticCurveTo(sx + 8, r.y + 30, sx - 4, r.y + 48 + Math.sin(time + i) * 3);
          ctx.stroke();
        }
      } else if (r.theme === 'anomalous') {
        for (let i = 0; i < 4; i++) {
          const sx = r.x + 40 + this.seeded(r.id, i + 5) * (r.w - 80);
          const sy = r.y + 34 + this.seeded(r.id, i + 15) * (r.h - 68) + Math.sin(time * 0.9 + i) * 6;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(time * 0.3 + i);
          ctx.fillStyle = 'rgba(224, 122, 140, 0.5)';
          ctx.beginPath();
          ctx.moveTo(0, -11);
          ctx.lineTo(6, 0);
          ctx.lineTo(0, 11);
          ctx.lineTo(-6, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      } else {
        // Tomb / dungeon / ruins: wall niches, rubble, torch bracket
        ctx.fillStyle = 'rgba(30, 26, 22, 0.35)';
        for (let i = 0; i < 3; i++) {
          const nx = r.x + 40 + i * ((r.w - 80) / 2);
          ctx.fillRect(nx, r.y + 12, 26, 30);
          ctx.fillStyle = 'rgba(120, 108, 92, 0.35)';
          ctx.fillRect(nx + 7, r.y + 34, 12, 8);
          ctx.fillStyle = 'rgba(30, 26, 22, 0.35)';
        }
        ctx.fillStyle = '#6b5f4e';
        for (let i = 0; i < 6; i++) {
          const sx = r.x + 24 + this.seeded(r.id, i + 7) * (r.w - 48);
          const sy = r.y + r.h - 26 - this.seeded(r.id, i + 17) * 24;
          ctx.fillRect(sx, sy, 10 + this.seeded(r.id, i + 27) * 8, 5);
        }
      }

      // Scattered floor props with soft contact shadows (all themes)
      const propCount = isLow ? 2 : quality === 'high' ? 6 : 4;
      for (let i = 0; i < propCount; i++) {
        const px = r.x + 30 + this.seeded(r.id, i * 7 + 2) * (r.w - 60);
        const py = r.y + 40 + this.seeded(r.id, i * 13 + 5) * (r.h - 80);
        if (Math.abs(px - (r.x + r.w / 2)) < 46 && Math.abs(py - (r.y + r.h / 2)) < 46) continue;
        ctx.fillStyle = 'rgba(24, 21, 18, 0.18)';
        ctx.beginPath();
        ctx.ellipse(px, py + 4, 11, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        if (r.theme === 'laboratory') {
          ctx.fillStyle = '#596370';
          ctx.fillRect(px - 7, py - 10, 14, 10);
          ctx.fillStyle = '#6ad9cf';
          ctx.fillRect(px - 4, py - 7, 3, 2);
        } else if (r.theme === 'cave') {
          ctx.fillStyle = '#7a9a7a';
          ctx.beginPath();
          ctx.arc(px, py - 3, 3.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(160, 220, 170, 0.22)';
          ctx.beginPath();
          ctx.arc(px, py - 3, 6, 0, Math.PI * 2);
          ctx.fill();
        } else if (r.theme === 'anomalous') {
          ctx.fillStyle = 'rgba(224, 122, 140, 0.35)';
          ctx.fillRect(px - 3, py - 9, 6, 9);
        } else {
          ctx.fillStyle = r.theme === 'temple' ? '#b8a880' : '#7e7464';
          ctx.fillRect(px - 4, py - 8, 8, 8);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fillRect(px - 4, py - 8, 8, 3);
        }
      }
      ctx.restore();
    }
  }

  /** Warm/cool light pools, flickering lamps, and room-edge shadow gradients. */
  private drawInteriorLighting(
    ctx: CanvasRenderingContext2D,
    dungeon: DungeonDef,
    time: number,
    quality: GraphicsQuality,
    vl: number,
    vr: number,
    vt: number,
    vb: number
  ): void {
    if (quality === 'low') return;
    for (const r of dungeon.rooms) {
      if (r.x + r.w < vl || r.x > vr || r.y + r.h < vt || r.y > vb) continue;
      const c = this.themeLight(r.theme);
      // Overall room tint so lit pools and props read against the walls
      ctx.fillStyle = 'rgba(26, 21, 17, 0.14)';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      // Main room light pool
      const cx = r.x + r.w * 0.5;
      const cy = r.y + r.h * 0.42;
      const rad = Math.max(60, Math.min(r.w, r.h) * 0.7);
      const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, rad);
      g.addColorStop(0, `rgba(${c.r}, ${c.g}, ${c.b}, 0.24)`);
      g.addColorStop(0.55, `rgba(${c.r}, ${c.g}, ${c.b}, 0.07)`);
      g.addColorStop(1, `rgba(${c.r}, ${c.g}, ${c.b}, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(r.x, r.y, r.w, r.h);

      // Flickering braziers for warm themes
      if (r.theme === 'sanctuary' || r.theme === 'tomb' || r.theme === 'dungeon' || r.theme === 'temple') {
        for (const bx of [r.x + 26, r.x + r.w - 26]) {
          const by = r.y + r.h - 30;
          const flick = 0.7 + Math.sin(time * 6 + bx) * 0.18;
          const lg = ctx.createRadialGradient(bx, by, 2, bx, by, 70);
          lg.addColorStop(0, `rgba(240, 190, 110, ${0.22 * flick})`);
          lg.addColorStop(1, 'rgba(240, 190, 110, 0)');
          ctx.fillStyle = lg;
          ctx.fillRect(bx - 70, by - 70, 140, 140);
        }
      }

      // Room-edge shadow so walls read as depth
      const edge = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      edge.addColorStop(0, 'rgba(14, 12, 10, 0.32)');
      edge.addColorStop(0.18, 'rgba(14, 12, 10, 0)');
      edge.addColorStop(0.82, 'rgba(14, 12, 10, 0)');
      edge.addColorStop(1, 'rgba(14, 12, 10, 0.38)');
      ctx.fillStyle = edge;
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }
  }

  /** Drifting dust / spores / data motes; skipped on low quality. */
  private drawInteriorMotes(
    ctx: CanvasRenderingContext2D,
    dungeon: DungeonDef,
    time: number,
    quality: GraphicsQuality,
    vl: number,
    vr: number,
    vt: number,
    vb: number
  ): void {
    if (quality === 'low') return;
    const perRoom = quality === 'high' ? 12 : 6;
    for (const r of dungeon.rooms) {
      if (r.x + r.w < vl || r.x > vr || r.y + r.h < vt || r.y > vb) continue;
      const c = this.themeLight(r.theme);
      ctx.fillStyle = `rgba(${c.r}, ${c.g}, ${c.b}, 0.35)`;
      for (let i = 0; i < perRoom; i++) {
        const speed = 3 + this.seeded(r.id, i * 3 + 1) * 7;
        const mx = r.x + ((this.seeded(r.id, i * 5 + 2) * r.w + time * speed) % r.w);
        const my =
          r.y +
          ((this.seeded(r.id, i * 11 + 4) * r.h + Math.sin(time * 0.7 + i) * 12 + r.h) % r.h);
        const size = 1 + this.seeded(r.id, i * 17 + 6) * 1.6;
        ctx.globalAlpha = 0.25 + this.seeded(r.id, i * 19 + 8) * 0.4;
        ctx.beginPath();
        ctx.arc(mx, my, size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  /** Distinct floor-trap look per interior theme (still vector-only). */
  public drawFloorTrap(
    ctx: CanvasRenderingContext2D,
    trap: FloorTrapState,
    time: number,
    quality: GraphicsQuality
  ): void {
    const isLow = quality === 'low';
    if (trap.id === 'trap_sanctum_inner') {
      const ready = trap.armed && trap.cooldown <= 0;
      ctx.save();
      ctx.translate(trap.hitX,trap.hitY);
      ctx.fillStyle='#3b302a';
      ctx.strokeStyle=ready ? '#ff8759' : '#a28b67';
      ctx.lineWidth=3;
      ctx.beginPath(); ctx.arc(0,0,trap.hitR,0,Math.PI*2); ctx.fill(); ctx.stroke();
      for(let i=0;i<9;i++){
        ctx.rotate(Math.PI*2/9);
        ctx.fillStyle=ready ? '#e4c697' : '#716256';
        ctx.beginPath(); ctx.moveTo(-5,-28); ctx.lineTo(5,-28); ctx.lineTo(0,ready ? -9 : -24); ctx.fill();
      }
      ctx.restore();
      return;
    }
    const alpha = clampTrapAlpha(trap, time);
    ctx.save();
    ctx.globalAlpha = trap.armed ? alpha : 0.18;
    if (trap.kind === 'spike') {
      ctx.fillStyle = trap.armed ? '#8b6b54' : '#6e5d4a';
      ctx.fillRect(trap.x, trap.y, trap.w, trap.h);
      if (!isLow) {
        ctx.strokeStyle = 'rgba(40, 28, 20, 0.45)';
        ctx.lineWidth = 1.2;
        for (let x = trap.x + 12; x < trap.x + trap.w; x += 18) {
          ctx.beginPath();
          ctx.moveTo(x, trap.y + 8);
          ctx.lineTo(x, trap.y + trap.h - 8);
          ctx.stroke();
        }
      }
    } else {
      // Falling sand trench (temple)
      ctx.fillStyle = '#c9aa6a';
      ctx.fillRect(trap.x, trap.y, trap.w, trap.h);
      if (!isLow && trap.armed) {
        ctx.fillStyle = 'rgba(110, 92, 54, 0.28)';
        for (let i = 0; i < 4; i++) {
        const sx = trap.x + 14 + i * 30 + Math.sin(time * 3 + i) * 2;
          ctx.fillRect(sx, trap.y + 6, 8, trap.h - 12);
        }
      }
    }
    // Armed rim
    ctx.strokeStyle = trap.armed ? '#e8d8a8' : '#5a5046';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(trap.x, trap.y, trap.w, trap.h);
    ctx.restore();
  }

  /** Door rendering with distinct closed/locked, puzzle-gated, and secret-hidden appearances. */
  public drawDoor(ctx: CanvasRenderingContext2D, door: DungeonDoor, puzzleSolved: boolean, flagSeen: boolean): void {
    if (door.opened || puzzleSolved) return;

    // Secret doors are invisible until the correct observation angle/flag is met.
    if (door.kind === 'secret' && !flagSeen) return;

    const isHidden = door.kind === 'secret' && !door.opened;
    ctx.save();
    ctx.globalAlpha = isHidden ? 0.42 : 0.95;

    ctx.fillStyle = door.color;
    ctx.fillRect(door.x, door.y, door.w, door.h);
    ctx.strokeStyle = doorLabelColor(door.kind);
    ctx.lineWidth = 2;
    ctx.strokeRect(door.x, door.y, door.w, door.h);

    // Keyhole / glyph hint
    if (door.kind === 'locked') {
      ctx.fillStyle = '#1a1510';
      ctx.beginPath();
      ctx.arc(door.x + door.w * 0.5, door.y + door.h * 0.5, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(door.x + door.w * 0.5 - 1, door.y + door.h * 0.5, 2, 8);
    } else if (door.kind === 'puzzle') {
      ctx.strokeStyle = '#3a3228';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(door.x + door.w * 0.5, door.y + door.h * 0.5, 7, 0, Math.PI * 2);
      ctx.moveTo(door.x + door.w * 0.5 - 5, door.y + door.h * 0.5);
      ctx.lineTo(door.x + door.w * 0.5 + 5, door.y + door.h * 0.5);
      ctx.stroke();
    } else {
      // Secret door: hairline seam only
      ctx.strokeStyle = 'rgba(40, 38, 34, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(door.x + 2, door.y + door.h * 0.5);
      ctx.lineTo(door.x + door.w - 2, door.y + door.h * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Reuses existing puzzle visuals but supports two new proposal kinds (prism/cog). */
  public drawPuzzleDevice(
    ctx: CanvasRenderingContext2D,
    node: DungeonPuzzleDevice,
    solved: boolean,
    vivianHint: boolean,
    time: number
  ): void {
    const col = solved ? '#7ee6b2' : node.state === node.targetState ? '#f0cf7d' : '#c8c0b0';
    ctx.save();
    ctx.translate(node.x, node.y);

    // Pedestal
    ctx.fillStyle = '#42403c';
    ctx.beginPath();
    ctx.ellipse(0, 3, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body by kind
    if (node.kind === 'prism_lock') {
      ctx.fillStyle = '#6e6658';
      ctx.fillRect(-12, -36, 24, 38);
      ctx.fillStyle = '#c9aa6a';
      ctx.beginPath();
      ctx.moveTo(0, -36);
      ctx.lineTo(10, -22);
      ctx.lineTo(0, -8);
      ctx.lineTo(-10, -22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.stroke();
      const a = (node.state / Math.max(1, node.maxStates)) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 10);
      ctx.stroke();
      ctx.restore();
    } else if (node.kind === 'cog_lock') {
      ctx.fillStyle = '#4d5460';
      ctx.fillRect(-12, -34, 24, 36);
      const teeth = 8;
      ctx.save();
      ctx.translate(0, -22);
      ctx.rotate((node.state / Math.max(1, node.maxStates)) * Math.PI * 2);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
        ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (node.kind === 'echo_stone') {
      // Reuse settlement echo-stone look
      ctx.fillStyle = node.state === node.targetState ? '#6d8a6a' : '#7d8478';
      ctx.beginPath();
      ctx.moveTo(-11, 3);
      ctx.lineTo(-8, -40);
      ctx.lineTo(2, -52);
      ctx.lineTo(12, -38);
      ctx.lineTo(10, 3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = node.state === node.targetState ? '#a8f0c8' : '#4d544b';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(1, -28, 7, -0.9, 0.9);
      ctx.arc(1, -28, 11, -0.7, 0.7);
      ctx.stroke();
    } else if (node.kind === 'mirror_pair') {
      ctx.fillStyle = node.linkedNodeId ? '#8b93a3' : '#7a7f8b';
      ctx.fillRect(-10, -6, 20, 9);
      ctx.save();
      ctx.translate(0, -18);
      ctx.rotate((node.state / Math.max(1, node.maxStates)) * 0.8 - 0.4);
      ctx.fillStyle = node.state === node.targetState ? '#e6e9f2' : '#b9c0cc';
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
      ctx.save();
      ctx.translate(0, -32);
      ctx.rotate((node.state / Math.max(1, node.maxStates)) * Math.PI * 2);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -11);
      ctx.stroke();
      ctx.restore();
    }

    if (vivianHint && !solved) {
      ctx.fillStyle = '#6ad9cf';
      ctx.globalAlpha = 0.65 + Math.sin(time * 5) * 0.25;
      ctx.beginPath();
      ctx.arc(10, -42, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.globalAlpha = 0.9;
    ctx.font = '600 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = col;
    ctx.fillText(solved ? 'OK' : ['I', 'II', 'III'][node.state] ?? `${node.state + 1}`, 0, -49);
    ctx.restore();
  }

  /** Floating hint when a player lingers near a locked exterior door. */
  public drawExteriorDoorHint(
    ctx: CanvasRenderingContext2D,
    door: DungeonDoor,
    time: number,
    pulse = true
  ): void {
    const a = pulse ? 0.55 + Math.sin(time * 2.5) * 0.25 : 0.6;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = door.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(door.x, door.y, door.w, door.h);
    ctx.fillStyle = door.kind === 'locked' ? 'rgba(45, 38, 30, 0.92)' : 'rgba(70, 62, 50, 0.92)';
    ctx.fillRect(door.x - 8, door.y - 14, door.w + 16, 12);
    ctx.restore();
  }

  /** Interior door label — lightweight text near the door frame. */
  public drawInteriorDoorLabels(ctx: CanvasRenderingContext2D, dungeon: DungeonDef): void {
    for (const door of dungeon.doors) {
      if (door.opened) continue;
      const lbl =
        door.kind === 'locked'
          ? `Requires ${door.requiredKey ?? 'key'}`
          : door.kind === 'puzzle'
            ? 'Interlock'
            : 'Concealed seam';
      ctx.font = '500 9px "Inter", sans-serif';
      ctx.fillStyle = 'rgba(232, 223, 200, 0.75)';
      ctx.textAlign = 'center';
      const labelX = door.x + door.w * 0.5;
      const labelY = door.w > door.h ? door.y + door.h + 10 : door.y - 8;
      ctx.fillText(lbl, labelX, labelY);
    }
  }
}
