import { drawResident } from './paintedQuarter';
import { paintActor } from './illustrated';
import {
  CHARACTER_RIGS,
  CharacterPose,
  computeCharacterPose,
  drawArticulatedArm,
  drawArticulatedLeg,
  drawExpressiveFace,
  drawNeck,
  drawSculptedHead,
  SCRATCH_GHOST_POSE,
  SCRATCH_POSE,
} from './characterAnim';
import { drawPopulationNpc, drawPopulationNpcLabels } from './populationRenderer';
import { labelState } from './labelState';
import { renderJonModel, renderVivianModel, renderYuModel } from './characterModels';
import { drawCharacterAuraVfx, drawCharacterShadow } from './characterVfx';
import { drawEnemySprite } from './enemySprites';
import {
  CharacterAnimState,
  EnemyEntity,
  EquipmentSlot,
  FacialExpression,
  GraphicsQuality,
  NPCEntity,
  PlayableCharacterId,
} from './types';

export interface CharacterRenderParams {
  id: PlayableCharacterId;
  x: number;
  y: number;
  facing: number;
  speed: number;
  time: number;
  anim: CharacterAnimState;
  animProgress: number; // 0..1 normalized progress through one-shot animations
  comboStep: number;
  expression: FacialExpression;
  hitFlash: number;
  hitDirX?: number;
  pressure: number; // 0..100 (drives Jon's overlapping duality)
  flicker: boolean;
  shadowSlip: number; // 0..1 from ambient anomaly event
  quality: GraphicsQuality;
  idleLookOffset: number;
  idleAdjust: number; // 0..1 subtle coat/scarf adjustment
  deathProgress: number; // 0..1
  scarfTrail: Array<{ x: number; y: number }>;
  equipped?: Record<EquipmentSlot, string>;
  alphaOverride?: number;
  scaleXOverride?: number;
  scaleYOverride?: number;
  skipShadow?: boolean;
  skipAura?: boolean;
}

const DEFAULT_EQUIPPED: Record<PlayableCharacterId, Record<EquipmentSlot, string>> = {
  jon: { weapon: 'eq_jon_knuckles', garment: 'eq_jon_coat', keepsake: 'eq_jon_pendant' },
  vivian: { weapon: 'eq_viv_stylus', garment: 'eq_viv_trench', keepsake: 'eq_viv_prism' },
  yu: { weapon: 'eq_yu_band', garment: 'eq_yu_drape', keepsake: 'eq_yu_key' },
};

/**
 * Draws an articulated, stylized low-poly 2.5D character model for the core playable
 * PARADOX characters (Jon Lee Han, Vivian Smith, Yu Van Goh) with live equipment visuals,
 * front/back directional clothing, sculpted faces, and character-specific visual effects.
 */
export function drawPlayableCharacter(ctx: CanvasRenderingContext2D, p: CharacterRenderParams): void {
  const { id, x, y, facing, time, anim, expression, hitFlash, pressure, quality } = p;
  const spec = CHARACTER_RIGS[id];
  const isLow = quality === 'low';
  const eq = p.equipped ?? DEFAULT_EQUIPPED[id];
  const baseAlpha = p.alphaOverride ?? 1;
  if (baseAlpha <= 0.02) return;

  // 1. Ground contact shadow (with dual-timeline offset for Jon & hollow ring for Yu)
  if (!p.skipShadow) {
    ctx.save();
    ctx.globalAlpha = baseAlpha;
    drawCharacterShadow(ctx, id, x, y, id === 'jon' ? 16.5 : id === 'yu' ? 14.5 : 13.5, 7.2, p.shadowSlip, time, anim, quality);
    ctx.restore();
  }

  // 2. Character-specific ambient/state paradox VFX (behind torso)
  if (!p.skipAura && anim !== 'death') {
    ctx.save();
    ctx.globalAlpha = baseAlpha;
    drawCharacterAuraVfx(ctx, id, x, y, time, anim, pressure, quality, eq.keepsake === 'eq_viv_lens');
    ctx.restore();
  }

  const opacity = anim === 'death' ? 1 - p.deathProgress * 0.78 :
    (p.flicker || hitFlash > 0) && Math.floor(time * 18) % 2 === 0 ? 0.6 : 1;
  if (paintActor(ctx, id, anim, x, y, facing, time,
    anim === 'death' ? p.deathProgress : p.animProgress,
    baseAlpha * opacity, p.scaleXOverride, p.scaleYOverride)) return;

  const pose = computeCharacterPose(
    spec,
    anim,
    time,
    facing,
    p.animProgress,
    p.comboStep,
    p.idleLookOffset,
    p.idleAdjust,
    p.hitDirX ?? 0,
    SCRATCH_POSE
  );

  // 3. Jon Lee Han's articulated second-timeline overlapping silhouette (0.16s out of phase)
  if (id === 'jon' && !p.skipAura && anim !== 'death' && (!isLow || pressure > 30 || anim === 'ability')) {
    const pNorm = Math.min(1, pressure / 100);
    const shiftX = Math.sin(time * 2.7) * (4.2 + pNorm * 7.5) + (anim === 'attack' ? -pose.lookX * 9 : 0);
    const shiftY = Math.cos(time * 2.1) * (1.2 + pNorm * 2.0);
    const ghostAlpha = (0.13 + pNorm * 0.25 + (anim === 'ability' ? 0.22 : 0)) * baseAlpha;
    const gPose = computeCharacterPose(
      spec,
      anim,
      time - 0.16,
      facing,
      Math.max(0, p.animProgress - 0.14),
      p.comboStep,
      p.idleLookOffset,
      0,
      p.hitDirX ?? 0,
      SCRATCH_GHOST_POSE
    );
    drawJonTimelineGhost(ctx, x + shiftX, y + shiftY, gPose, ghostAlpha, pNorm > 0.42 ? '#e07a68' : '#b8c3d4');
  }

  // 4. Flowing scarf / auroral ribbon trail (Jon & Vivian; Yu remains austere and quiet)
  if (!p.skipAura && !isLow && p.scarfTrail.length > 2 && id !== 'yu' && baseAlpha > 0.4) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (id === 'jon') {
      // Dark scarf tail + delicate pale contrast thread
      ctx.strokeStyle = pressure > 52 ? '#d96e5b' : '#2a303c';
      ctx.lineWidth = 4.6;
      ctx.globalAlpha = 0.55 * baseAlpha;
      ctx.beginPath();
      ctx.moveTo(p.scarfTrail[0].x, p.scarfTrail[0].y - 35);
      for (let i = 1; i < p.scarfTrail.length; i++) {
        ctx.lineTo(p.scarfTrail[i].x, p.scarfTrail[i].y - 35);
      }
      ctx.stroke();
      ctx.strokeStyle = '#e8e2d5';
      ctx.lineWidth = 1.1;
      ctx.globalAlpha = 0.36 * baseAlpha;
      ctx.stroke();
    } else {
      // Delicate dual-tone auroral ribbon for Vivian
      ctx.strokeStyle = '#6ad9cf';
      ctx.lineWidth = 2.1;
      ctx.globalAlpha = 0.44 * baseAlpha;
      ctx.beginPath();
      ctx.moveTo(p.scarfTrail[0].x, p.scarfTrail[0].y - 33);
      for (let i = 1; i < p.scarfTrail.length; i++) {
        ctx.lineTo(p.scarfTrail[i].x, p.scarfTrail[i].y - 33);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // 5. Main articulated character body
  ctx.save();
  ctx.translate(x + pose.hipShift, y);

  let alpha = baseAlpha * pose.alphaScale;
  if (anim === 'death') {
    const dp = Math.min(1, p.deathProgress);
    alpha *= Math.max(0.12, 1 - dp * 0.78);
    // Drop smoothly onto one knee then collapse sideways
    const kneeDrop = Math.min(1, dp * 2.2) * 8;
    const fall = Math.max(0, (dp - 0.3) / 0.7);
    ctx.translate(0, kneeDrop * (1 - fall * 0.4));
    ctx.rotate(fall * 1.18);
  } else if (p.flicker && Math.floor(time * 18) % 2 === 0) {
    alpha *= 0.6;
  }
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  const sx = pose.squashX * (p.scaleXOverride ?? 1);
  const sy = pose.squashY * (p.scaleYOverride ?? 1);
  ctx.scale(sx, sy);
  ctx.rotate(pose.lean);

  const flash = hitFlash > 0;

  if (id === 'jon') {
    renderJonModel(ctx, pose, eq, expression, time, pressure, flash, anim);
  } else if (id === 'vivian') {
    renderVivianModel(ctx, pose, eq, expression, time, flash, anim);
  } else {
    renderYuModel(ctx, pose, eq, expression, time, flash, anim);
  }

  ctx.restore();
}

function drawJonTimelineGhost(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pose: CharacterPose,
  alpha: number,
  color: string
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(pose.lean);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const bob = pose.bodyBob;
  // Ghost legs
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(-5, -20 + bob);
  ctx.lineTo(-5 + pose.leftLegSwing * 0.65, 1 - pose.leftFootLift);
  ctx.moveTo(5, -20 + bob);
  ctx.lineTo(5 + pose.rightLegSwing * 0.65, 1 - pose.rightFootLift);
  ctx.stroke();
  // Ghost coat & shoulders
  ctx.beginPath();
  ctx.moveTo(-13, -39 + bob);
  ctx.lineTo(13, -39 + bob);
  ctx.lineTo(14 + pose.coatSway * 0.5, -5 + bob * 0.4);
  ctx.lineTo(-14 + pose.coatSway * 0.5, -5 + bob * 0.4);
  ctx.closePath();
  ctx.fill();
  // Ghost head
  ctx.beginPath();
  ctx.arc(0, -51 + bob, 7.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** === 4. KARIM — The Sands of Borrowed Time • The Child of Echo (Full articulated model) === */
export function drawKarimModel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: number,
  time: number,
  anim: CharacterAnimState,
  animProgress: number,
  quality: GraphicsQuality,
  shadowSlip: number,
  expr: FacialExpression = 'observant',
  idleLookOffset = 0,
  idleAdjust = 0
): void {
  const spec = CHARACTER_RIGS.karim;
  const pose = computeCharacterPose(spec, anim, time, facing, animProgress, 0, idleLookOffset, idleAdjust, 0, SCRATCH_POSE);

  drawCharacterShadow(ctx, 'karim', x, y, 12.2, 5.8, shadowSlip, time, anim, quality);
  drawCharacterAuraVfx(ctx, 'karim', x, y, time, anim, 0, quality);

  // Subtle overlapping temporal echo impressions: articulated silhouettes sampled
  // slightly behind/ahead in time, so limbs and scarf trail out of phase with Karim.
  if (quality !== 'low') {
    const echoOffsets: Array<{ dx: number; dy: number; a: number; dt: number }> =
      quality === 'high'
        ? [
            { dx: Math.sin(time * 1.35) * 16, dy: Math.cos(time * 1.1) * 4, a: 0.2, dt: -0.3 },
            { dx: -Math.sin(time * 1.35 + 0.8) * 11, dy: Math.sin(time * 0.9) * 3, a: 0.12, dt: 0.24 },
          ]
        : [{ dx: Math.sin(time * 1.35) * 15, dy: Math.cos(time * 1.1) * 4, a: 0.19, dt: -0.28 }];

    for (let i = 0; i < echoOffsets.length; i++) {
      const e = echoOffsets[i];
      const gp = computeCharacterPose(
        spec,
        anim,
        time + e.dt,
        facing,
        anim === 'walk' || anim === 'run' ? animProgress : Math.max(0, Math.min(1, animProgress + e.dt * 0.4)),
        0,
        idleLookOffset,
        0,
        0,
        SCRATCH_GHOST_POSE
      );
      ctx.save();
      ctx.globalAlpha = e.a;
      ctx.translate(x + e.dx + gp.hipShift, y + e.dy);
      ctx.scale(gp.squashX, gp.squashY);
      ctx.rotate(gp.lean);
      ctx.fillStyle = '#e0b263';
      ctx.strokeStyle = '#e0b263';

      // Ghost legs (same 2-segment articulation, flat sand tint)
      drawArticulatedLeg(ctx, -4.0, -16.5 + gp.bodyBob * 0.4, gp.leftLegSwing, gp.leftFootLift, 3.8, '#e0b263', '#e0b263', gp.lookX, false);
      drawArticulatedLeg(ctx, 4.0, -16.5 + gp.bodyBob * 0.4, gp.rightLegSwing, gp.rightFootLift, 3.8, '#e0b263', '#e0b263', gp.lookX, false);

      // Ghost torso following the lagging/preceding pose's bob and coat sway
      ctx.beginPath();
      ctx.moveTo(-8.8, -30.5 + gp.bodyBob);
      ctx.lineTo(8.8, -30.5 + gp.bodyBob);
      ctx.lineTo(10.5 + gp.coatSway * 0.45, -10.5 + gp.bodyBob * 0.4);
      ctx.lineTo(-10.5 + gp.coatSway * 0.45, -10.5 + gp.bodyBob * 0.4);
      ctx.closePath();
      ctx.fill();

      // Ghost arms sampled from the offset-time pose
      drawArticulatedArm(ctx, -8.5, -28 + gp.bodyBob, gp.leftHandX, gp.leftHandY, 3.4, '#e0b263', '#e0b263', -1.8, false);
      drawArticulatedArm(ctx, 8.5, -28 + gp.bodyBob, gp.rightHandX, gp.rightHandY, 3.4, '#e0b263', '#e0b263', 1.8, false);

      // Ghost head at the offset pose's head height
      ctx.beginPath();
      ctx.arc(0, -40.5 + gp.bodyBob, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.save();
  ctx.translate(x + pose.hipShift, y);
  ctx.scale(pose.squashX, pose.squashY);
  ctx.rotate(pose.lean);

  const bob = pose.bodyBob;
  // Youthful teenage articulated legs & wrapped desert boots
  drawArticulatedLeg(ctx, -4.0, -16.5 + bob * 0.4, pose.leftLegSwing, pose.leftFootLift, 3.8, '#3f342c', '#5e4631', pose.lookX, false);
  drawArticulatedLeg(ctx, 4.0, -16.5 + bob * 0.4, pose.rightLegSwing, pose.rightFootLift, 3.8, '#362c25', '#543e2b', pose.lookX, false);

  // Ochre tunic with subtle linen layering & short dark vest
  ctx.fillStyle = '#c49352';
  ctx.beginPath();
  ctx.moveTo(-8.8, -30.5 + bob);
  ctx.lineTo(8.8, -30.5 + bob);
  ctx.lineTo(10.5 + pose.coatSway * 0.45, -10.5 + bob * 0.4);
  ctx.lineTo(-10.5 + pose.coatSway * 0.45, -10.5 + bob * 0.4);
  ctx.closePath();
  ctx.fill();

  // Shaded right panel & open vest edge
  ctx.fillStyle = '#5c4634';
  ctx.fillRect(-8.8, -30 + bob, 4.4, 12.5);
  ctx.fillRect(4.4, -30 + bob, 4.4, 12.5);

  // Leather belt & understated brass clockwork wheel clasp
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(-9.4, -19.5 + bob, 18.8, 2.8);
  if (!pose.facingBack) {
    ctx.strokeStyle = '#f2d896';
    ctx.fillStyle = '#8f6c38';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -18.1 + bob, 2.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Rolled-sleeve arms
  drawArticulatedArm(ctx, -8.5, -28 + bob, pose.leftHandX, pose.leftHandY, 3.4, '#c49352', '#d8b28c', -1.8, false, '#e5d4b3');
  drawArticulatedArm(ctx, 8.5, -28 + bob, pose.rightHandX, pose.rightHandY, 3.4, '#a6793e', '#d8b28c', 1.8, false, '#e5d4b3');

  // Sand-wrapped scarf & small trailing fold
  ctx.fillStyle = '#e5d5b6';
  ctx.beginPath();
  ctx.moveTo(-9.6, -32.5 + bob);
  ctx.lineTo(9.6, -32.5 + bob);
  ctx.lineTo(8.2, -26.8 + bob);
  ctx.lineTo(-8.2, -26.8 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#cdb995';
  ctx.beginPath();
  ctx.moveTo(2, -27.5 + bob);
  ctx.lineTo(7, -27.5 + bob);
  ctx.lineTo(8.5 + pose.coatSway * 0.4, -20.5 + bob);
  ctx.lineTo(3.5 + pose.coatSway * 0.4, -21.5 + bob);
  ctx.closePath();
  ctx.fill();

  drawNeck(ctx, -31 + bob, -39.8 + bob, 2.8, '#d8b28c', '#ba936d', false);

  // Head & textured curly dark low-poly hair
  ctx.save();
  ctx.translate(0, -40.5 + bob);
  ctx.rotate(pose.headTilt);
  drawSculptedHead(ctx, 0, 7.0, 7.9, '#d8b28c', '#bd9671', '#241b14', false, 0.78);

  if (!pose.facingBack) {
    drawExpressiveFace(ctx, 0, pose.gazeX, expr, time, {
      eyeColor: '#2a1d13',
      browColor: '#221811',
      eyeWidth: 2.7,
      eyeHeight: 2.15,
      eyeSpacing: 2.55,
      blinkOffset: 0.9,
      mouthTone: 'rgba(66, 44, 30, 0.58)',
    });
  }

  ctx.fillStyle = '#241b15';
  ctx.beginPath();
  if (pose.facingBack) {
    ctx.moveTo(-8.4, 3);
    ctx.lineTo(-8.2, -6.8);
    ctx.lineTo(-3, -10.2);
    ctx.lineTo(3, -9.8);
    ctx.lineTo(8.2, -6.5);
    ctx.lineTo(8.4, 3);
    ctx.lineTo(0, 5.2);
  } else {
    ctx.moveTo(-8.4, 0.5);
    ctx.lineTo(-7.8, -7.4);
    ctx.lineTo(-3.2, -10.4);
    ctx.lineTo(1.8, -9.6);
    ctx.lineTo(6.5, -8.8);
    ctx.lineTo(8.4, 0.5);
    ctx.lineTo(5.2, -3.5);
    ctx.lineTo(1.5, -5.4);
    ctx.lineTo(-2.5, -3.4);
    ctx.lineTo(-5.8, -4.4);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** Draws distinct in-world NPCs (Vivian, Yu, Karim, Orin, Maren, Dax). */
export function drawNpc(
  ctx: CanvasRenderingContext2D,
  n: NPCEntity,
  time: number,
  quality: GraphicsQuality,
  shadowSlip: number,
  showTags = true
): void {
  if (drawResident(ctx, n, time)) {
    if (!labelState.suppressInWorld) drawNpcLabel(ctx, n, time, showTags);
    return;
  }
  if (n.population) {
    drawPopulationNpc(ctx, n, time, quality, showTags);
    return;
  }
  if (n.characterId === 'vivian' || n.characterId === 'yu') {
    drawPlayableCharacter(ctx, {
      id: n.characterId,
      x: n.x,
      y: n.y,
      facing: n.facing,
      speed: 0,
      time,
      anim: 'idle',
      animProgress: 0,
      comboStep: 0,
      expression: 'observant',
      hitFlash: 0,
      pressure: 0,
      flicker: false,
      shadowSlip,
      quality,
      idleLookOffset: Math.sin(time * 0.7) * 0.45,
      idleAdjust: 0,
      deathProgress: 0,
      scarfTrail: [],
    });
    if (!labelState.suppressInWorld) drawNpcLabel(ctx, n, time, showTags);
    return;
  }

  if (n.characterId === 'karim') {
    const idleCycle = time % 6.5;
    const adj = idleCycle > 4.6 && idleCycle < 5.6 ? Math.sin((idleCycle - 4.6) * Math.PI) : 0;
    drawKarimModel(ctx, n.x, n.y, n.facing, time, 'idle', 0, quality, shadowSlip, 'observant', Math.sin(time * 0.85) * 0.5, adj);
    if (!labelState.suppressInWorld) drawNpcLabel(ctx, n, time, showTags);
    return;
  }

  // Upgraded articulated grounded NPCs (Orin, Maren, Dax)
  const bob = Math.sin(time * 1.9 + n.x * 0.02) * 1.1;
  ctx.save();
  ctx.translate(n.x, n.y);

  ctx.fillStyle = 'rgba(12, 14, 15, 0.32)';
  ctx.beginPath();
  ctx.ellipse(3.5 - shadowSlip * 8, 3.5, 14, 6.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Maren's rolled surveyor map tube behind her shoulder
  if (n.id === 'npc_maren') {
    ctx.strokeStyle = '#d9ccb2';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-11, -43 + bob);
    ctx.lineTo(10, -21 + bob);
    ctx.stroke();
  }

  drawArticulatedLeg(ctx, -4.6, -18 + bob * 0.4, 0, 0, 4.4, '#2b2926', '#1b1a18', 1, false);
  drawArticulatedLeg(ctx, 4.6, -18 + bob * 0.4, 0, 0, 4.4, '#242220', '#1b1a18', 1, false);

  // Layered low-poly coat
  ctx.fillStyle = n.coatColor;
  ctx.beginPath();
  ctx.moveTo(-11.8, -37 + bob);
  ctx.lineTo(11.8, -37 + bob);
  ctx.lineTo(13.2, -9 + bob * 0.5);
  ctx.lineTo(-13.2, -9 + bob * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.beginPath();
  ctx.moveTo(2, -37 + bob);
  ctx.lineTo(11.8, -37 + bob);
  ctx.lineTo(13.2, -9 + bob * 0.5);
  ctx.lineTo(2, -9 + bob * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = n.accentColor;
  ctx.fillRect(-3.4, -36 + bob, 6.8, 17);

  // Distinctive NPC accessories
  if (n.id === 'npc_orin') {
    // Cross-body caretaker satchel
    ctx.strokeStyle = '#3d2f24';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-9, -36 + bob);
    ctx.lineTo(9, -18 + bob);
    ctx.stroke();
    ctx.fillStyle = '#4f3c2d';
    ctx.fillRect(5, -20 + bob, 7, 7);
  } else if (n.id === 'npc_dax') {
    // Weathered harbor guard belt & shoulder guard
    ctx.fillStyle = '#2d2621';
    ctx.fillRect(-11.5, -22 + bob, 23, 3);
    ctx.fillStyle = '#6b757d';
    ctx.fillRect(-13, -38 + bob, 8, 5);
  }

  drawArticulatedArm(ctx, -11, -34 + bob, -12, -19 + bob, 4.0, n.coatColor, '#e3cbb2', -1.4, false);
  drawArticulatedArm(ctx, 11, -34 + bob, 12, -19 + bob, 4.0, n.coatColor, '#e3cbb2', 1.4, false);
  drawNeck(ctx, -36 + bob, -46 + bob, 3.1, '#e3cbb2', '#c7ae94', false);

  const hy = -46.5 + bob;
  drawSculptedHead(ctx, hy, 7.5, 8.4, '#e3cbb2', '#c9b095', '#1b1d20', false, 0.74);
  drawExpressiveFace(ctx, hy, Math.sin(time * 0.6 + n.x) * 1.2, 'neutral', time, {
    eyeColor: '#25201c',
    browColor: n.id === 'npc_orin' ? '#b0aba2' : '#332922',
    eyeWidth: 2.5,
    eyeHeight: 1.7,
    eyeSpacing: 2.6,
    blinkOffset: n.x * 0.01,
    weathered: n.id === 'npc_orin',
    mouthTone: 'rgba(65,48,38,0.55)',
  });

  if (n.id === 'npc_orin') {
    ctx.fillStyle = '#cfcac0';
    ctx.beginPath();
    ctx.moveTo(-5.5, hy + 3.2);
    ctx.lineTo(5.5, hy + 3.2);
    ctx.lineTo(0, hy + 10.2);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = n.id === 'npc_orin' ? '#c9c4ba' : n.id === 'npc_maren' ? '#473326' : '#2e2926';
  ctx.beginPath();
  ctx.moveTo(-8.4, hy - 0.5);
  ctx.lineTo(-7.6, hy - 8.8);
  ctx.lineTo(0, hy - 10.4);
  ctx.lineTo(7.6, hy - 8.8);
  ctx.lineTo(8.4, hy - 0.5);
  ctx.lineTo(0, hy - 4.8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (!labelState.suppressInWorld) drawNpcLabel(ctx, n, time, showTags);
}

/**
 * Draws the name tag (and speech bubble) for one NPC. Shared by the low-res
 * world pass and the crisp overlay pass, so anchors never drift apart.
 */
export function drawNpcLabel(
  ctx: CanvasRenderingContext2D,
  n: NPCEntity,
  time: number,
  showTags = true
): void {
  if (!showTags) return;
  if (n.population) {
    drawPopulationNpcLabels(ctx, n, showTags);
    return;
  }
  if (n.characterId === 'karim') {
    drawNpcTag(ctx, n.x, n.y - 60, 'Karim (Echo)', n.talkedCount === 0, '#e0b263', time);
    return;
  }
  const dy = n.characterId === 'vivian' || n.characterId === 'yu' ? 72 : 66;
  drawNpcTag(ctx, n.x, n.y - dy, n.name, n.talkedCount === 0, n.accentColor, time);
}

function drawNpcTag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  unread: boolean,
  accent: string,
  time: number
): void {
  ctx.font = '500 10px "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10, 12, 16, 0.74)';
  ctx.fillText(label, x + 1, y + 1);
  ctx.fillStyle = '#f2ede2';
  ctx.fillText(label, x, y);

  if (unread) {
    const dy = Math.sin(time * 3.8) * 2;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(x, y - 16 + dy);
    ctx.lineTo(x + 3.8, y - 11.5 + dy);
    ctx.lineTo(x, y - 7 + dy);
    ctx.lineTo(x - 3.8, y - 11.5 + dy);
    ctx.closePath();
    ctx.fill();
  }
}

/** Draws the 4 planned PARADOX enemy categories with distinct low-poly silhouettes & readable animations. */
export function drawEnemy(
  ctx: CanvasRenderingContext2D,
  en: EnemyEntity,
  time: number,
  quality: GraphicsQuality,
  lodFar: boolean
): void {
  if (drawEnemySprite(ctx, en, time, quality)) return;
  ctx.save();
  ctx.translate(en.x, en.y);

  const r = en.radius;
  const muted = en.nullTimer > 0; // Yu Van Goh's "losing meaning" desaturation
  const bodyColor = en.hitFlash > 0 ? '#ffffff' : muted ? '#6e7278' : en.color;
  const accentColor = en.hitFlash > 0 ? '#ffffff' : muted ? '#b0b3b8' : en.accent;

  if (en.state === 'dying') {
    const dp = Math.min(1, en.deathProgress);
    const fall = Math.cos(en.facing) >= 0 ? 1 : -1;
    ctx.globalAlpha = Math.max(0, 1 - dp);
    ctx.rotate(dp * 0.34 * fall);
    ctx.translate(0, dp * (en.isElite ? 10 : 5));
    ctx.scale(1 + dp * 0.12, 1 - dp * 0.58);
  } else if (muted) {
    ctx.globalAlpha = 0.76; // visibly losing presence/meaning
  }

  // Contact shadow
  ctx.fillStyle = 'rgba(10, 12, 14, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 4, r * 0.92, r * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  // Vivian's Choice-Sight branching vulnerability mark
  if (en.sightMarkedTimer > 0 && en.state !== 'dying') {
    ctx.strokeStyle = '#6ad9cf';
    ctx.lineWidth = 1.6;
    const my = -r * 1.95;
    ctx.beginPath();
    ctx.moveTo(0, my - 6);
    ctx.lineTo(5, my);
    ctx.lineTo(0, my + 6);
    ctx.lineTo(-5, my);
    ctx.closePath();
    ctx.moveTo(0, my - 6);
    ctx.lineTo(-4, my - 11);
    ctx.moveTo(0, my - 6);
    ctx.lineTo(4, my - 11);
    ctx.stroke();
  }

  // Clear, fair attack windup ring (preserved even in Low quality!)
  if (en.state === 'windup') {
    ctx.strokeStyle = '#e8685c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -r * 0.7, r * 1.28, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (en.state === 'stagger') {
    ctx.rotate(Math.sin(time * 28) * 0.12);
  }

  const bob = lodFar ? 0 : Math.sin(time * 4.5 + en.animTime) * (en.isElite ? 3.5 : 2.2);

  const strike = en.state === 'windup' || en.state === 'charge';
  const recoil = en.hitFlash > 0 ? Math.sin(time * 68) * 1.5 : 0;
  ctx.translate(recoil, 0);
  // Elites read as bosses: taller and wider than any standard enemy.
  if (en.category === 'elite') ctx.scale(1.32, 1.32);

  if (en.category === 'vector') {
    // Silt drone: a hovering sentinel core on three thin mooring prongs.
    const hover = Math.sin(time * 3.1 + en.animTime) * 2.2;
    const twitch = Math.sin(time * 11 + en.animTime) * 2.4;
    ctx.strokeStyle = '#161a1f';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, -14 + hover);
    ctx.lineTo(-12 + twitch, 2);
    ctx.moveTo(0, -12 + hover);
    ctx.lineTo(1 - twitch * 0.5, 2);
    ctx.moveTo(7, -14 + hover);
    ctx.lineTo(12 - twitch, 2);
    ctx.stroke();

    // Side vanes
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.85;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 11, -26 + hover);
      ctx.lineTo(side * 21, -30 + hover + (strike ? -3 : 0));
      ctx.lineTo(side * 15, -19 + hover);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Faceted hull
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(0, -37 + hover);
    ctx.lineTo(14, -25 + hover);
    ctx.lineTo(8, -13 + hover);
    ctx.lineTo(-8, -13 + hover);
    ctx.lineTo(-14, -25 + hover);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#10141a';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    if (en.hitFlash <= 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.beginPath();
      ctx.moveTo(0, -37 + hover);
      ctx.lineTo(-14, -25 + hover);
      ctx.lineTo(0, -21 + hover);
      ctx.closePath();
      ctx.fill();
    }

    // Central lens
    ctx.fillStyle = '#0a0d11';
    ctx.beginPath();
    ctx.ellipse(0, -25 + hover, 6.6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.ellipse(0, -25 + hover, 3.2, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Antenna
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -37 + hover);
    ctx.lineTo(0, -45 + hover + Math.sin(time * 6) * 1.2);
    ctx.stroke();

    if (quality !== 'low') {
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, -25 + hover, 19, 7, Math.sin(time * 0.8) * 0.25, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  } else if (en.category === 'hunter') {
    // Reed stalker: tall hooded silhouette and a long single blade.
    const dir = Math.cos(en.facing) >= 0 ? 1 : -1;
    const sway = Math.sin(time * 1.8 + en.animTime) * 1.4;
    const coat = Math.sin(time * 4.2 + en.animTime) * 2.2;

    // Legs
    ctx.strokeStyle = '#171b20';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-5, -20 + bob * 0.4);
    ctx.lineTo(-7 + coat * 0.4, 1);
    ctx.moveTo(5, -20 + bob * 0.4);
    ctx.lineTo(8 - coat * 0.4, 1);
    ctx.stroke();

    // Split coat tail
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(-10, -40 + bob);
    ctx.lineTo(-13 + sway, -6);
    ctx.lineTo(-3 + coat, -12);
    ctx.lineTo(0, -30 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, -40 + bob);
    ctx.lineTo(14 + sway, -7);
    ctx.lineTo(6, -13);
    ctx.lineTo(2, -30 + bob);
    ctx.closePath();
    ctx.fill();

    // Torso and shoulder wraps
    ctx.beginPath();
    ctx.moveTo(-10, -43 + bob);
    ctx.lineTo(11, -43 + bob);
    ctx.lineTo(9, -17 + bob * 0.5);
    ctx.lineTo(-9, -17 + bob * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#111419';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(-9, -34 + bob, 18, 2.2);
    ctx.fillRect(-4, -43 + bob, 8, 2);
    ctx.globalAlpha = 1;

    // Hood and mask slit
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(0, -58 + bob);
    ctx.lineTo(9, -48 + bob);
    ctx.lineTo(7, -41 + bob);
    ctx.lineTo(-7, -41 + bob);
    ctx.lineTo(-9, -48 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#111419';
    ctx.stroke();
    ctx.fillStyle = '#0a0d11';
    ctx.fillRect(-4.5, -49.5 + bob, 9, 3.4);
    ctx.fillStyle = accentColor;
    ctx.fillRect(-3.4, -48.6 + bob, 2.2, 1.5);
    ctx.fillRect(1.2, -48.6 + bob, 2.2, 1.5);

    // Blade arm: drawn back on windup, extended on strike/recover
    const reach = strike ? 12 : en.state === 'recover' ? 30 : 22;
    ctx.strokeStyle = '#c9d2cc';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(dir * 6, -34 + bob);
    ctx.lineTo(dir * reach, -22 + bob + (strike ? -6 : 0));
    ctx.stroke();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(dir * 7, -33 + bob);
    ctx.lineTo(dir * (reach - 6), -24 + bob + (strike ? -4 : 0));
    ctx.stroke();
  } else if (en.category === 'corrupted') {
    // Root / silt beast: low four-legged mass with a spined back.
    const dir = Math.cos(en.facing) >= 0 ? 1 : -1;
    const crouch = en.state === 'windup' ? 5 : 0;
    const gallop = en.state === 'charge' ? Math.sin(time * 22) * 8 : Math.sin(time * 9 + en.animTime) * 4;
    ctx.save();
    ctx.scale(dir, 1);

    ctx.strokeStyle = '#17161a';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-15, -13 + crouch);
    ctx.lineTo(-18 - gallop, 1);
    ctx.moveTo(-7, -12 + crouch);
    ctx.lineTo(-5 + gallop * 0.8, 1);
    ctx.moveTo(9, -13 + crouch);
    ctx.lineTo(7 - gallop * 0.8, 1);
    ctx.moveTo(15, -14 + crouch);
    ctx.lineTo(18 + gallop, 1);
    ctx.stroke();

    // Tail
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-19, -18 + crouch);
    ctx.quadraticCurveTo(-28, -28 + crouch, -23, -34 + crouch);
    ctx.stroke();

    // Barrel body
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(-20, -15 + crouch);
    ctx.lineTo(-8, -27 + crouch);
    ctx.lineTo(10, -27 + crouch);
    ctx.lineTo(20, -18 + crouch);
    ctx.lineTo(15, -8 + crouch);
    ctx.lineTo(-15, -8 + crouch);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#111114';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    // Spine spikes
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.9;
    for (let i = 0; i < 4; i++) {
      const sx = -10 + i * 7;
      ctx.beginPath();
      ctx.moveTo(sx, -27 + crouch);
      ctx.lineTo(sx + 3, -35 + crouch - (i % 2) * 2);
      ctx.lineTo(sx + 6, -27 + crouch);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Head, horn and jaw
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(14, -26 + crouch);
    ctx.lineTo(17, -37 + crouch);
    ctx.lineTo(23, -27 + crouch);
    ctx.lineTo(30, -21 + crouch);
    ctx.lineTo(21, -15 + crouch);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#d8d2c4';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(21, -35 + crouch);
    ctx.lineTo(27, -42 + crouch);
    ctx.stroke();
    ctx.fillStyle = accentColor;
    ctx.fillRect(20, -24 + crouch, 4, 2.6);

    // Rib lines
    ctx.strokeStyle = 'rgba(10, 10, 12, 0.5)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-6 + i * 6, -23 + crouch);
      ctx.lineTo(-8 + i * 6, -12 + crouch);
      ctx.stroke();
    }

    if (en.state === 'charge' && quality !== 'low') {
      ctx.strokeStyle = 'rgba(232, 223, 200, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-26, -20 + crouch);
      ctx.lineTo(-40, -20 + crouch);
      ctx.moveTo(-24, -14 + crouch);
      ctx.lineTo(-34, -14 + crouch);
      ctx.stroke();
    }
    ctx.restore();
  } else if (en.kind === 'elite_desert') {
    // Sand-Bound Warden: broad stone armour under a sun-disc crown.
    const sway = Math.sin(time * 1.1 + en.animTime) * 1.6;
    const halo = time * 0.55;
    if (quality !== 'low') {
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = 0.16 + Math.sin(time * 1.4) * 0.05;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 3, r * 1.55, r * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 3, r * 1.15, r * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Tattered cloak behind the armour
    ctx.fillStyle = '#3a2c1c';
    ctx.beginPath();
    ctx.moveTo(-24, -60 + bob);
    ctx.lineTo(24, -60 + bob);
    ctx.lineTo(35 + sway, -6);
    ctx.lineTo(18, -12);
    ctx.lineTo(4, -4);
    ctx.lineTo(-12, -12);
    ctx.lineTo(-35 + sway, -6);
    ctx.closePath();
    ctx.fill();

    // Skirt slabs
    ctx.fillStyle = '#4a3a24';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 12 - 6, -26 + bob);
      ctx.lineTo(i * 12 + 6, -26 + bob);
      ctx.lineTo(i * 12 + 8 + sway, -4);
      ctx.lineTo(i * 12 - 8, -6);
      ctx.closePath();
      ctx.fill();
    }

    // Torso plates
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(-27, -58 + bob);
    ctx.lineTo(27, -58 + bob);
    ctx.lineTo(21, -23 + bob * 0.4);
    ctx.lineTo(-21, -23 + bob * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#282016';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-18, -50 + i * 9 + bob);
      ctx.lineTo(18, -48 + i * 9 + bob);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Shoulder slabs and head
    ctx.fillStyle = '#5c4727';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 21, -62 + bob);
      ctx.lineTo(side * 37, -54 + bob);
      ctx.lineTo(side * 31, -38 + bob);
      ctx.lineTo(side * 18, -44 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#282016';
      ctx.stroke();
    }
    // Shoulder spikes
    ctx.fillStyle = '#8a6a3a';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 26, -60 + bob);
      ctx.lineTo(side * 33, -74 + bob);
      ctx.lineTo(side * 36, -56 + bob);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(0, -80 + bob);
    ctx.lineTo(12, -67 + bob);
    ctx.lineTo(8, -55 + bob);
    ctx.lineTo(-8, -55 + bob);
    ctx.lineTo(-12, -67 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0d0b08';
    ctx.fillRect(-7, -69 + bob, 14, 3.4);
    ctx.fillStyle = accentColor;
    ctx.fillRect(-6, -68.2 + bob, 3.4, 1.8);
    ctx.fillRect(2.6, -68.2 + bob, 3.4, 1.8);

    // Sun-disc crown
    ctx.save();
    ctx.translate(0, -88 + bob);
    ctx.rotate(halo * 0.4);
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.moveTo(Math.cos(a) * 15, Math.sin(a) * 15);
      ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
    }
    ctx.stroke();
    ctx.restore();

    // Curved blade arms
    ctx.strokeStyle = '#c9b48a';
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 28, -50 + bob);
      ctx.quadraticCurveTo(side * 44, -44 + bob, side * 48, strike ? -58 + bob : -30 + bob);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(side * 33, -49 + bob);
      ctx.quadraticCurveTo(side * 44, -45 + bob, side * 46, strike ? -55 + bob : -33 + bob);
      ctx.stroke();
      ctx.strokeStyle = '#c9b48a';
      ctx.lineWidth = 3;
    }

    // Long sun-spear held across the body
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(30, -40 + bob);
    ctx.lineTo(52, -102 + bob);
    ctx.stroke();
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(52, -102 + bob);
    ctx.lineTo(57, -92 + bob);
    ctx.lineTo(48, -94 + bob);
    ctx.closePath();
    ctx.fill();
  } else if (en.kind === 'elite_rainforest') {
    // Overgrown Sentinel: a hunched root colossus with antlers and a seed core.
    const core = 0.55 + Math.sin(time * 2.6) * 0.25;
    if (quality !== 'low') {
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = 0.14;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 3, r * 1.5, r * 0.7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Root legs
    ctx.strokeStyle = '#2c3a2c';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, -22 + bob);
    ctx.lineTo(-20, -6);
    ctx.lineTo(-16, 2);
    ctx.moveTo(13, -22 + bob);
    ctx.lineTo(20, -6);
    ctx.lineTo(16, 2);
    ctx.stroke();

    // Moss mantle / back
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(-30, -52 + bob);
    ctx.lineTo(-16, -64 + bob);
    ctx.lineTo(14, -62 + bob);
    ctx.lineTo(30, -48 + bob);
    ctx.lineTo(20, -18 + bob * 0.4);
    ctx.lineTo(-20, -18 + bob * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#10231a';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Ribs of exposed wood
    ctx.strokeStyle = '#4b6247';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-20 + i * 3, -46 + i * 8 + bob);
      ctx.lineTo(20 - i * 3, -44 + i * 8 + bob);
      ctx.stroke();
    }

    // Long arms with hanging vines
    ctx.strokeStyle = '#2a3a2a';
    ctx.lineWidth = 4.4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 25, -48 + bob);
      ctx.lineTo(side * 34, -20 + bob);
      ctx.lineTo(side * 28, strike ? -6 : -2);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(side * 32, -30 + bob);
      ctx.lineTo(side * 33, -12 + bob);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#2a3a2a';
      ctx.lineWidth = 4.4;
    }

    // Low head and root antlers
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(-8, -60 + bob);
    ctx.lineTo(0, -70 + bob);
    ctx.lineTo(9, -60 + bob);
    ctx.lineTo(6, -52 + bob);
    ctx.lineTo(-6, -52 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accentColor;
    ctx.fillRect(-5, -62 + bob, 3, 1.8);
    ctx.fillRect(2, -62 + bob, 3, 1.8);

    ctx.strokeStyle = '#4a5c42';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-4, -69 + bob);
    ctx.lineTo(-12, -82 + bob);
    ctx.lineTo(-17, -84 + bob);
    ctx.moveTo(-10, -78 + bob);
    ctx.lineTo(-14, -88 + bob);
    ctx.moveTo(3, -69 + bob);
    ctx.lineTo(11, -81 + bob);
    ctx.lineTo(16, -82 + bob);
    ctx.stroke();

    // Seed core
    ctx.fillStyle = '#0c1a12';
    ctx.beginPath();
    ctx.arc(0, -36 + bob, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = core;
    ctx.beginPath();
    ctx.arc(0, -36 + bob, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (en.phase >= 2 && quality !== 'low') {
      ctx.fillStyle = accentColor;
      ctx.globalAlpha = 0.55;
      for (let i = 0; i < 4; i++) {
        const a = time * 0.9 + i * 1.7;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 30, -44 + Math.sin(a * 1.3) * 16, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  } else {
    // Fracture Arbiter: a floating, split stone judge ringed by shards.
    const hover = Math.sin(time * 1.7 + en.animTime) * 3;
    const split = en.phase >= 2 ? 8 + Math.sin(time * 3) * 2 : 4;
    if (quality !== 'low') {
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = 0.17;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 3, r * 1.6, r * 0.7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Lower floating plates
    ctx.fillStyle = '#2b2533';
    ctx.beginPath();
    ctx.moveTo(-15, -22 + hover);
    ctx.lineTo(-3, -26 + hover);
    ctx.lineTo(2, -10 + hover);
    ctx.lineTo(-11, -6 + hover);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, -26 + hover);
    ctx.lineTo(17, -22 + hover);
    ctx.lineTo(13, -6 + hover);
    ctx.lineTo(1, -10 + hover);
    ctx.closePath();
    ctx.fill();

    // Torso above the split
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(-28, -66 + hover);
    ctx.lineTo(28, -66 + hover);
    ctx.lineTo(20, -48 + hover + split);
    ctx.lineTo(-20, -48 + hover + split);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#191521';
    ctx.lineWidth = 2;
    ctx.stroke();

    // The seam of light through the body
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-21, -48 + hover + split * 0.5);
    ctx.lineTo(21, -48 + hover + split * 0.5);
    ctx.stroke();
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Asymmetric shoulder plates
    ctx.fillStyle = '#413a4d';
    ctx.beginPath();
    ctx.moveTo(-27, -68 + hover);
    ctx.lineTo(-42, -58 + hover);
    ctx.lineTo(-24, -50 + hover);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(24, -68 + hover);
    ctx.lineTo(38, -62 + hover);
    ctx.lineTo(36, -50 + hover);
    ctx.lineTo(22, -52 + hover);
    ctx.closePath();
    ctx.fill();

    // Mask head with one vertical slit
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(0, -84 + hover);
    ctx.lineTo(9, -72 + hover);
    ctx.lineTo(7, -64 + hover);
    ctx.lineTo(-7, -64 + hover);
    ctx.lineTo(-9, -72 + hover);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(-1, -79 + hover, 2, 12);
    ctx.globalAlpha = 1;

    // Shard arm
    ctx.strokeStyle = '#d6d0e2';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(27, -58 + hover);
    ctx.lineTo(strike ? 44 : 38, strike ? -76 + hover : -40 + hover);
    ctx.stroke();

    // Orbiting shards
    const shards = en.phase >= 2 && quality !== 'low' ? 5 : 3;
    for (let i = 0; i < shards; i++) {
      const a = time * 0.7 + (i / shards) * Math.PI * 2;
      const sx = Math.cos(a) * 36;
      const sy = -48 + Math.sin(a) * 17 + hover;
      ctx.fillStyle = accentColor;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 6);
      ctx.lineTo(sx + 3.4, sy);
      ctx.lineTo(sx, sy + 6);
      ctx.lineTo(sx - 3.4, sy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (en.phase >= 2 && quality !== 'low') {
      ctx.save();
      ctx.translate(0, -58 + hover);
      ctx.rotate(time * 1.1);
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-42, -26, 84, 52);
      ctx.restore();
    }
  }

  // Detection meter: diamond gauge above non-combat enemies (fills as awareness rises)
  if (
    (en.state === 'idle' || en.state === 'patrol' || en.state === 'investigate') &&
    en.awareness > 0.04
  ) {
    const ay = -r * 2.3 - 8;
    ctx.strokeStyle = 'rgba(232, 223, 200, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, ay - 7);
    ctx.lineTo(5, ay);
    ctx.lineTo(0, ay + 7);
    ctx.lineTo(-5, ay);
    ctx.closePath();
    ctx.stroke();
    ctx.globalAlpha = Math.max(0, Math.min(1, en.awareness));
    ctx.fillStyle = en.awareness >= 0.99 ? '#e8685c' : '#e8d49c';
    ctx.beginPath();
    ctx.moveTo(0, ay - 5);
    ctx.lineTo(3.4, ay);
    ctx.lineTo(0, ay + 5);
    ctx.lineTo(-3.4, ay);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Elite frontal guard arc (strike from behind to break it)
  if (en.state === 'guard') {
    ctx.save();
    ctx.translate(0, -r * 0.75 + bob);
    ctx.rotate(en.facing);
    ctx.strokeStyle = '#e8e5dd';
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.38, -1.1, 1.1);
    ctx.stroke();
    ctx.strokeStyle = en.accent;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.18, -0.9, 0.9);
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // Protective ward ring
  if (en.ward > 0 && en.state !== 'dying') {
    ctx.strokeStyle = 'rgba(220, 218, 210, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -r * 0.75 + bob, r * 1.22, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Compact overhead HP bar for damaged standard enemies
  if (!en.isElite && en.state !== 'dying' && (en.hp < en.maxHp || en.ward < en.maxWard)) {
    ctx.globalAlpha = 1;
    const bw = 38;
    const by = en.category === 'corrupted' ? -44 : -52;
    ctx.fillStyle = 'rgba(10, 12, 16, 0.84)';
    ctx.fillRect(-bw * 0.5, by, bw, 5);
    ctx.fillStyle = '#e06458';
    ctx.fillRect(-bw * 0.5 + 1, by + 1, (bw - 2) * Math.max(0, en.hp / en.maxHp), 3);
    if (en.maxWard > 0 && en.ward > 0) {
      ctx.fillStyle = '#e2e0d8';
      ctx.fillRect(-bw * 0.5 + 1, by - 2.5, (bw - 2) * (en.ward / en.maxWard), 2);
    }
  }

  ctx.restore();
}
