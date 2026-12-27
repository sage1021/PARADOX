import {
  CatalogueCharacterId,
  CharacterAnimState,
  GraphicsQuality,
  PlayableCharacterId,
  ShiftTransition,
  ZoneEffect,
} from './types';

export interface WorldLinkTarget {
  x: number;
  y: number;
  kind: 'enemy' | 'secret' | 'anchor';
}

/**
 * Draws the character's ground contact shadow (including Yu's hollow absence ring
 * and Tessa's unusual self-projected shadow).
 */
export function drawCharacterShadow(
  ctx: CanvasRenderingContext2D,
  id: CatalogueCharacterId,
  x: number,
  y: number,
  rx: number,
  ry: number,
  shadowSlip: number,
  time: number,
  anim: CharacterAnimState,
  quality: GraphicsQuality
): void {
  const shOffX = 4.5 - shadowSlip * 12;

  if (id === 'yu') {
    // Stark hollow ring suggesting absence of ordinary weight
    ctx.strokeStyle = 'rgba(18, 20, 24, 0.52)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(x + shOffX * 0.4, y + 3, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }

  if (id === 'tessa') {
    // Unusual projected shadow of herself (slightly delayed/divergent pose rather than a flat oval)
    ctx.save();
    ctx.translate(x + 6 - shadowSlip * 10, y + 3);
    ctx.fillStyle = 'rgba(16, 18, 26, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.9, ry * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    // Projected standing-tilted silhouette that subtly holds its own angle & raised hand
    const lag = Math.sin(time * 1.4 - 0.8) * 0.14;
    const armLift = anim === 'ability' ? -16 : -9 + Math.sin(time * 2.1 - 1.1) * 4;
    ctx.transform(1, -0.14, 0.52 + lag, 0.62, 4, -2);
    ctx.fillStyle = 'rgba(20, 24, 34, 0.38)';
    // Projected body & legs
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(-9, -28);
    ctx.lineTo(9, -28);
    ctx.lineTo(8, 0);
    ctx.lineTo(2, 0);
    ctx.lineTo(1, -12);
    ctx.lineTo(-1, -12);
    ctx.lineTo(-2, 0);
    ctx.closePath();
    ctx.fill();
    // Projected head
    ctx.beginPath();
    ctx.arc(0, -37, 6.8, 0, Math.PI * 2);
    ctx.fill();
    // Projected arm acting slightly ahead/behind Tessa's real arm
    ctx.strokeStyle = 'rgba(20, 24, 34, 0.38)';
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8, -26);
    ctx.lineTo(19, -24 + armLift);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (id === 'jon' && quality !== 'low') {
    // Subtle second, slightly offset timeline shadow
    ctx.fillStyle = 'rgba(16, 14, 18, 0.16)';
    ctx.beginPath();
    ctx.ellipse(x - shOffX * 0.85, y + 3.5, rx * 0.88, ry * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = id === 'myrin' ? 'rgba(10, 12, 14, 0.44)' : 'rgba(10, 13, 16, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x + shOffX, y + 3.5, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Reusable ambient/state-driven visual effect rendered behind or around a character.
 * Lightweight pure-vector strokes (no blur or gradient allocation).
 */
export function drawCharacterAuraVfx(
  ctx: CanvasRenderingContext2D,
  id: CatalogueCharacterId,
  x: number,
  y: number,
  time: number,
  anim: CharacterAnimState,
  pressure: number,
  quality: GraphicsQuality,
  hasLens = false
): void {
  const isLow = quality === 'low';
  const casting = anim === 'ability';

  if (id === 'jon') {
    const pNorm = Math.min(1, pressure / 100);
    if (isLow && pNorm < 0.35 && !casting) return;
    // Twin-timeline registration corner ticks (subtle when calm, crisp under Pressure)
    const alpha = 0.14 + pNorm * 0.34 + (casting ? 0.32 : 0);
    const drift = Math.sin(time * 2.8) * (2.2 + pNorm * 4.5);
    ctx.save();
    ctx.translate(x, y);
    ctx.lineWidth = 1.25;
    // Timeline A corners (warm ivory)
    ctx.strokeStyle = '#e8e2d5';
    ctx.globalAlpha = alpha * 0.72;
    drawCornerTicks(ctx, -18 - drift * 0.4, -58, 36, 56, 6);
    // Timeline B corners (muted terracotta/rust)
    ctx.strokeStyle = '#e07a68';
    ctx.globalAlpha = alpha * 0.82;
    drawCornerTicks(ctx, -18 + drift * 0.6, -56, 36, 56, 6);
    ctx.restore();
    return;
  }

  if (id === 'vivian') {
    if (isLow && !casting) return;
    // Luminous branching auroral paths around shoulders & subtle ground choice-fork
    const alpha = casting ? 0.85 : hasLens ? 0.38 : 0.28;
    const sway = Math.sin(time * 1.9) * 3.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';

    // Primary teal auroral branches
    ctx.strokeStyle = '#6ad9cf';
    ctx.lineWidth = casting ? 1.8 : 1.3;
    ctx.beginPath();
    ctx.moveTo(-12, -37);
    ctx.quadraticCurveTo(-20, -43 + sway * 0.4, -27, -50 + sway);
    ctx.moveTo(-19, -43 + sway * 0.4);
    ctx.lineTo(-29, -39 + sway * 0.6);
    ctx.moveTo(12, -37);
    ctx.quadraticCurveTo(20, -43 - sway * 0.4, 27, -50 - sway);
    ctx.moveTo(19, -43 - sway * 0.4);
    ctx.lineTo(29, -39 - sway * 0.6);
    ctx.stroke();

    // Secondary soft violet alternate branch (extra fork when Cracked Horizon Lens is equipped)
    if (quality !== 'low' || casting) {
      ctx.strokeStyle = '#b7a9f2';
      ctx.lineWidth = 1.05;
      ctx.globalAlpha = alpha * (hasLens ? 0.88 : 0.65);
      ctx.beginPath();
      ctx.moveTo(-16, -41 + sway * 0.3);
      ctx.lineTo(-20, -56 - sway * 0.4);
      ctx.moveTo(16, -41 - sway * 0.3);
      ctx.lineTo(20, -56 + sway * 0.4);
      if (hasLens) {
        ctx.moveTo(-27, -50 + sway);
        ctx.lineTo(-34, -55 + sway);
        ctx.moveTo(27, -50 - sway);
        ctx.lineTo(34, -55 - sway);
      }
      ctx.stroke();

      // Tiny luminous choice-node pips at branch junctions
      ctx.fillStyle = '#e6fffd';
      ctx.beginPath();
      ctx.arc(-19, -43 + sway * 0.4, 1.5, 0, Math.PI * 2);
      ctx.arc(19, -43 - sway * 0.4, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (id === 'yu') {
    if (isLow && !casting) return;
    // Restrained negative-space aperture + 4 subtle outward connection ticks
    // ("holding nothing while connected to everything")
    const pulse = 1 + Math.sin(time * 1.35) * 0.03;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#e8e5dd';
    ctx.globalAlpha = casting ? 0.58 : 0.25;
    ctx.lineWidth = 1.05;
    const hw = 18 * pulse;
    ctx.strokeRect(-hw, -58, hw * 2, 56);

    // Fine faint filaments extending outward at cardinal bearings
    ctx.globalAlpha = casting ? 0.48 : 0.16;
    ctx.beginPath();
    ctx.moveTo(-hw, -30);
    ctx.lineTo(-hw - (casting ? 22 : 10), -30);
    ctx.moveTo(hw, -30);
    ctx.lineTo(hw + (casting ? 22 : 10), -30);
    ctx.moveTo(0, -58);
    ctx.lineTo(0, -58 - (casting ? 14 : 7));
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (id === 'karim') {
    // Segmented clockwork-sand ground ring & subtle drifting out-of-phase sand specks
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#e0b263';
    ctx.globalAlpha = casting ? 0.72 : 0.42;
    ctx.lineWidth = 1.35;
    const a0 = time * 0.75;
    ctx.beginPath();
    ctx.ellipse(0, 3, 22, 10, 0, a0, a0 + Math.PI * 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 3, 22, 10, 0, a0 + Math.PI * 1.15, a0 + Math.PI * 1.75);
    ctx.stroke();

    if (!isLow) {
      ctx.fillStyle = '#f0d38b';
      for (let i = 0; i < 4; i++) {
        const ph = time * 1.4 + i * 1.57;
        const sx = Math.cos(ph) * 18;
        const sy = -8 - ((ph * 9) % 34);
        ctx.globalAlpha = 0.25 + 0.35 * Math.sin(ph);
        ctx.fillRect(sx, sy, 2, 2);
      }
    }
    ctx.restore();
    return;
  }

  if (id === 'julian') {
    if (isLow && !casting) return;
    // Crisp restrained linguistic baseline bars / abstract glyph strokes
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#cfd6e0';
    ctx.globalAlpha = casting ? 0.72 : 0.28;
    ctx.lineWidth = 1.2;
    const drift = Math.sin(time * 1.5) * 3;
    ctx.beginPath();
    ctx.moveTo(-28, -36 + drift);
    ctx.lineTo(-15, -36 + drift);
    ctx.moveTo(-25, -32 + drift);
    ctx.lineTo(-18, -32 + drift);
    ctx.moveTo(15, -28 - drift);
    ctx.lineTo(29, -28 - drift);
    ctx.moveTo(19, -24 - drift);
    ctx.lineTo(26, -24 - drift);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (id === 'mera') {
    // Still, unmoving observation-fixation hairline arcs (reality pinned in place)
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#e5bd49';
    ctx.globalAlpha = casting ? 0.68 : 0.28;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(0, -48, casting ? 26 : 20, -0.5, 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -48, casting ? 26 : 20, Math.PI - 0.5, Math.PI + 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -72);
    ctx.lineTo(0, -65);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (id === 'milo') {
    // Subtle restoration + unsettling exchange counter-arc during ability / gentle pulse in idle
    if (!casting && isLow) return;
    ctx.save();
    ctx.translate(x, y);
    const a = time * 1.1;
    ctx.globalAlpha = casting ? 0.68 : 0.25;
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#89e0b8';
    ctx.beginPath();
    ctx.ellipse(0, 2, 20, 9, 0, a, a + Math.PI * 0.9);
    ctx.stroke();
    // Counter-arc signaling the quiet exchange/cost
    ctx.strokeStyle = '#c9a68b';
    ctx.beginPath();
    ctx.ellipse(0, 2, 20, 9, 0, a + Math.PI, a + Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (id === 'caroline') {
    // Quiet authority & silence — single muted ring, zero exaggerated magical ornaments
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(207, 201, 188, 0.24)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(0, 3, casting ? 34 : 23, casting ? 15 : 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Draws Yu Van Goh's subtle world-connection filaments linking his empty hands to
 * nearby seals, waystones, puzzle nodes, and anomaly sites ("holding nothing, connected to everything").
 */
export function drawYuConnectionFilaments(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  targets: WorldLinkTarget[],
  time: number,
  activeAbility: boolean
): void {
  if (targets.length === 0) return;
  ctx.save();
  ctx.lineWidth = activeAbility ? 1.25 : 0.85;
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    const dist = Math.hypot(t.x - px, t.y - py);
    const fade = Math.max(0, 1 - dist / 460);
    if (fade <= 0.04) continue;
    ctx.strokeStyle = '#e8e5dd';
    ctx.globalAlpha = fade * (activeAbility ? 0.44 : 0.19);
    const mx = (px + t.x) * 0.5;
    const my = (py + t.y) * 0.5 - 12 + Math.sin(time * 1.2 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(px, py - 24);
    ctx.quadraticCurveTo(mx, my, t.x, t.y - 18);
    ctx.stroke();

    // Quiet small hollow ring node at the linked point
    ctx.beginPath();
    ctx.arc(t.x, t.y - 18, 3.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws Vivian's luminous branching Choice-Sight world zone, curving forked auroral paths
 * toward real nearby enemies, secrets and landmarks in addition to radial possibility branches.
 */
export function drawChoiceSightZone(
  ctx: CanvasRenderingContext2D,
  z: ZoneEffect,
  time: number,
  quality: GraphicsQuality
): void {
  const t = 1 - z.life / z.maxLife;
  const expand = 0.22 + 0.78 * Math.pow(t, 0.58);
  const r = z.maxRadius * expand;
  const a = Math.max(0, 1 - t * t);

  ctx.save();
  ctx.translate(z.x, z.y);
  ctx.lineCap = 'round';

  // Soft outer auroral perimeter ring
  ctx.globalAlpha = a * 0.65;
  ctx.strokeStyle = '#6ad9cf';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  if (quality !== 'low') {
    ctx.globalAlpha = a * 0.35;
    ctx.strokeStyle = '#b7a9f2';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Radial luminous branching choice-paths
  const branches = quality === 'low' ? 5 : 8;
  ctx.globalAlpha = a * 0.78;
  ctx.strokeStyle = '#6ad9cf';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let b = 0; b < branches; b++) {
    const ang = (b / branches) * Math.PI * 2 + time * 0.25;
    const midR = r * 0.52;
    const mx = Math.cos(ang) * midR;
    const my = Math.sin(ang) * midR;
    ctx.moveTo(0, 0);
    ctx.lineTo(mx, my);
    // Primary fork
    ctx.lineTo(mx + Math.cos(ang + 0.36) * r * 0.44, my + Math.sin(ang + 0.36) * r * 0.44);
    // Secondary fork
    ctx.moveTo(mx, my);
    ctx.lineTo(mx + Math.cos(ang - 0.36) * r * 0.44, my + Math.sin(ang - 0.36) * r * 0.44);
  }
  ctx.stroke();

  // Decision junction nodes + real-world target choice-branches
  ctx.fillStyle = '#e8fffc';
  ctx.globalAlpha = a * 0.9;
  for (let b = 0; b < branches; b++) {
    const ang = (b / branches) * Math.PI * 2 + time * 0.25;
    const mx = Math.cos(ang) * r * 0.52;
    const my = Math.sin(ang) * r * 0.52;
    ctx.beginPath();
    ctx.arc(mx, my, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (z.targets && z.targets.length > 0) {
    for (let i = 0; i < z.targets.length; i++) {
      const tgt = z.targets[i];
      const dx = tgt.x - z.x;
      const dy = tgt.y - z.y;
      const col = tgt.kind === 'enemy' ? '#b7a9f2' : tgt.kind === 'secret' ? '#9bf7ec' : '#e8dfc8';
      const perpX = -dy * 0.14;
      const perpY = dx * 0.14;
      ctx.strokeStyle = col;
      ctx.globalAlpha = a * 0.72;
      ctx.lineWidth = 1.6;
      // Two slightly diverging arcs curving to the target (two possible approaches!)
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dx * 0.5 + perpX, dy * 0.5 + perpY, dx * expand, dy * expand);
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dx * 0.5 - perpX, dy * 0.5 - perpY, dx * expand, dy * expand);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Draws Yu Van Goh's restrained Irrelevance negative-space zone with geometric subtraction ticks
 * and quiet filament lines to affected entities/seals.
 */
export function drawUnmakeZone(
  ctx: CanvasRenderingContext2D,
  z: ZoneEffect,
  quality: GraphicsQuality
): void {
  const a = Math.min(1, z.life * 2.0);
  const r = z.maxRadius;
  ctx.save();
  ctx.translate(z.x, z.y);

  // Quiet muted interior (emptiness, not fiery explosion)
  ctx.globalAlpha = a * 0.26;
  ctx.fillStyle = '#0e1014';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = a * 0.72;
  ctx.strokeStyle = '#e8e5dd';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  if (quality !== 'low') {
    ctx.globalAlpha = a * 0.35;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      ctx.moveTo(Math.cos(ang) * (r - 12), Math.sin(ang) * (r - 12));
      ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws Jon's dual-timeline Overlap Rift & delayed second-timeline ring.
 */
export function drawOverlapZone(
  ctx: CanvasRenderingContext2D,
  z: ZoneEffect,
  isDelayed: boolean
): void {
  const t = 1 - z.life / z.maxLife;
  ctx.save();
  ctx.translate(z.x, z.y);
  if (isDelayed) {
    const r = z.maxRadius * (1 - t * 0.42);
    const sep = (1 - t) * 16;
    ctx.globalAlpha = 0.35 + t * 0.5;
    ctx.lineWidth = 2.0;
    // Two slightly offset timeline circles sliding into alignment before striking!
    ctx.strokeStyle = '#e8e2d5';
    ctx.beginPath();
    ctx.arc(-sep, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#e07a68';
    ctx.beginPath();
    ctx.arc(sep, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const r = z.maxRadius * (0.2 + 0.8 * Math.pow(t, 0.55));
    const a = Math.max(0, 1 - t);
    ctx.globalAlpha = a * 0.78;
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#e8e2d5';
    ctx.beginPath();
    ctx.arc(-5, -2, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#e07a68';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(5, 2, r * 0.94, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws a crisp, character-specific visual seam at the player's location during
 * character switching so switching reads as a smooth, meaningful perspective shift.
 */
export function drawShiftLocusVfx(
  ctx: CanvasRenderingContext2D,
  tr: ShiftTransition,
  px: number,
  py: number
): void {
  const t = 1 - Math.max(0, tr.timer / tr.duration); // 0 -> 1
  const bell = Math.sin(t * Math.PI);
  ctx.save();
  ctx.translate(px, py - 28);

  if (tr.toChar === 'jon') {
    // Two opposing timeline frames sliding into one locked silhouette
    const sep = (1 - t) * 28;
    ctx.globalAlpha = bell * 0.82;
    ctx.lineWidth = tr.surge ? 2.4 : 1.7;
    ctx.strokeStyle = '#e8e2d5';
    ctx.strokeRect(-18 - sep, -28, 36, 56);
    ctx.strokeStyle = '#e07a68';
    ctx.strokeRect(-18 + sep, -28, 36, 56);
  } else if (tr.toChar === 'vivian') {
    // Branching auroral paths converging into a single focused vertical line
    const spread = (1 - t) * 38;
    ctx.globalAlpha = bell * 0.85;
    ctx.lineWidth = tr.surge ? 2.2 : 1.6;
    ctx.strokeStyle = '#6ad9cf';
    ctx.beginPath();
    ctx.moveTo(-spread, -34);
    ctx.quadraticCurveTo(-spread * 0.4, 0, 0, 28);
    ctx.moveTo(spread, -34);
    ctx.quadraticCurveTo(spread * 0.4, 0, 0, 28);
    ctx.moveTo(0, -38);
    ctx.lineTo(0, 28);
    ctx.stroke();
    ctx.strokeStyle = '#b7a9f2';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 8 + (1 - t) * 24, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Yu Van Goh: calm negative-space vertical aperture opening and closing silently
    const slitW = bell * (tr.surge ? 44 : 32);
    ctx.globalAlpha = bell * 0.42;
    ctx.fillStyle = '#0d0f13';
    ctx.fillRect(-slitW * 0.5, -34, slitW, 66);
    ctx.globalAlpha = bell * 0.88;
    ctx.strokeStyle = '#e8e5dd';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-slitW * 0.5, -34, slitW, 66);
  }

  ctx.restore();
}

/** Subtle screen-edge transition accent (replaces harsh giant screen-wide ring). */
export function drawScreenShiftVfx(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  shiftFlash: number,
  color: string,
  toChar: PlayableCharacterId,
  quality: GraphicsQuality
): void {
  if (shiftFlash <= 0.01) return;
  const p = 1 - shiftFlash;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = shiftFlash * (toChar === 'yu' ? 0.35 : 0.48);
  ctx.lineWidth = 3.0 * shiftFlash;
  const inset = 12 + p * 22;
  ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
  if (quality !== 'low') {
    ctx.globalAlpha = shiftFlash * 0.24;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, (0.08 + p * 0.42) * Math.min(w, h), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCornerTicks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  len: number
): void {
  ctx.beginPath();
  // TL
  ctx.moveTo(x, y + len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + len, y);
  // TR
  ctx.moveTo(x + w - len, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + len);
  // BL
  ctx.moveTo(x, y + h - len);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + len, y + h);
  // BR
  ctx.moveTo(x + w - len, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - len);
  ctx.stroke();
}
