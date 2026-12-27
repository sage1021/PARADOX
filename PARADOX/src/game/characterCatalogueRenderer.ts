import {
  CHARACTER_RIGS,
  computeCharacterPose,
  drawArticulatedArm,
  drawArticulatedLeg,
  drawExpressiveFace,
  drawNeck,
  drawSculptedHead,
  SCRATCH_POSE,
} from './characterAnim';
import { drawKarimModel, drawPlayableCharacter } from './characterRenderer';
import { drawCharacterAuraVfx, drawCharacterShadow } from './characterVfx';
import {
  CatalogueCharacterId,
  CharacterAnimState,
  EquipmentSlot,
  FacialExpression,
  GraphicsQuality,
} from './types';

export interface CatalogueRenderParams {
  id: CatalogueCharacterId;
  x: number;
  y: number;
  facing: number;
  time: number;
  anim: CharacterAnimState;
  animProgress: number;
  expression: FacialExpression;
  quality: GraphicsQuality;
  pressure?: number;
  hitFlash?: number;
  equipped?: Record<EquipmentSlot, string>;
}

/**
 * Unified entry point rendering the full-body articulated low-poly 2.5D visual model
 * for ANY of the 10 established PARADOX characters (reusing shared rig/pose/VFX helpers).
 *
 * Playable in-world: jon, vivian, yu
 * In-world NPC/echo: karim
 * Visual rig ready (gameplay/world integration pending later stage): julian, mera, myrin, milo, tessa, caroline
 */
export function drawCatalogueCharacter(ctx: CanvasRenderingContext2D, p: CatalogueRenderParams): void {
  const { id, x, y, facing, time, anim, animProgress, expression, quality } = p;
  const idleLook = anim === 'idle' ? Math.sin(time * 0.85) * 0.5 : 0;
  const idleCycle = time % 6.2;
  const idleAdj = anim === 'idle' && idleCycle > 4.2 && idleCycle < 5.2 ? Math.sin((idleCycle - 4.2) * Math.PI) : 0;

  if (id === 'jon' || id === 'vivian' || id === 'yu') {
    drawPlayableCharacter(ctx, {
      id,
      x,
      y,
      facing,
      speed: anim === 'run' ? 280 : anim === 'walk' ? 140 : 0,
      time,
      anim,
      animProgress,
      comboStep: anim === 'attack' ? Math.floor(time * 1.4) % 3 : 0,
      expression,
      hitFlash: p.hitFlash ?? 0,
      pressure: p.pressure ?? (id === 'jon' && anim === 'ability' ? 65 : 22),
      flicker: false,
      shadowSlip: 0,
      quality,
      idleLookOffset: idleLook,
      idleAdjust: idleAdj,
      deathProgress: 0,
      scarfTrail: [],
      equipped: p.equipped,
    });
    return;
  }

  if (id === 'karim') {
    drawKarimModel(ctx, x, y, facing, time, anim, animProgress, quality, 0, expression, idleLook, idleAdj);
    return;
  }

  const spec = CHARACTER_RIGS[id];
  const pose = computeCharacterPose(
    spec,
    anim,
    time,
    facing,
    animProgress,
    0,
    idleLook,
    idleAdj,
    -1,
    SCRATCH_POSE
  );
  const flash = (p.hitFlash ?? 0) > 0;

  const shadowRx = id === 'myrin' ? 21 : id === 'milo' ? 11.5 : id === 'tessa' ? 13 : 14.5;
  drawCharacterShadow(ctx, id, x, y, shadowRx, shadowRx * 0.45, 0, time, anim, quality);
  drawCharacterAuraVfx(ctx, id, x, y, time, anim, 0, quality);

  ctx.save();
  ctx.translate(x + pose.hipShift, y);
  ctx.scale(pose.squashX, pose.squashY);
  ctx.rotate(pose.lean);
  const bob = pose.bodyBob;
  const sway = pose.coatSway;

  if (id === 'julian') {
    // === 5. JULIAN ROGERS — Sharp features, storm-grey eyes, throat scar, long coat, gloves, small notebook ===
    drawArticulatedLeg(ctx, -4.6, -22 + bob * 0.4, pose.leftLegSwing, pose.leftFootLift, 4.4, '#1f242c', '#15181e', pose.lookX, flash);
    drawArticulatedLeg(ctx, 4.6, -22 + bob * 0.4, pose.rightLegSwing, pose.rightFootLift, 4.4, '#1a1f26', '#15181e', pose.lookX, flash);

    // Long tailored storm-slate coat
    ctx.fillStyle = flash ? '#fff' : '#2a323e';
    ctx.beginPath();
    ctx.moveTo(-12.2, -41 + bob);
    ctx.lineTo(12.2, -41 + bob);
    ctx.lineTo(14.0 + sway * 0.7, -4.5 + bob * 0.35);
    ctx.lineTo(-14.0 + sway * 0.7, -4.5 + bob * 0.35);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = '#202731';
      ctx.fillRect(2, -41 + bob, 10.2, 35);
      if (!pose.facingBack) {
        // Open collar shirt exposing the throat scar clearly
        ctx.fillStyle = '#d6d4ce';
        ctx.beginPath();
        ctx.moveTo(-4.2, -41 + bob);
        ctx.lineTo(4.2, -41 + bob);
        ctx.lineTo(2.8, -22 + bob);
        ctx.lineTo(-2.8, -22 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#362d28';
        ctx.fillRect(-11, -24 + bob, 22, 2.5);
      }
    }

    // Neck with visible diagonal scar across throat
    drawNeck(ctx, -40 + bob, -51.5 + bob, 3.2, '#e8d8ca', '#ccb9a8', flash);
    if (!pose.facingBack && !flash) {
      ctx.strokeStyle = '#a85249';
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(-2.8, -42.2 + bob);
      ctx.lineTo(2.8, -43.3 + bob);
      ctx.stroke();
    }

    // Arms with dark leather gloves
    drawArticulatedArm(ctx, -11.5, -38.5 + bob, pose.leftHandX, pose.leftHandY, 4.2, '#2a323e', '#1a191b', -1.8, flash, '#1a191b');
    drawArticulatedArm(ctx, 11.5, -38.5 + bob, pose.rightHandX, pose.rightHandY, 4.2, '#202731', '#1a191b', 1.8, flash, '#1a191b');

    // Small leather notebook rests in his left gloved hand during calm movement;
    // during combat/ability poses he has put it away and draws a fine brass pen instead.
    if (!flash) {
      if (anim === 'attack' || anim === 'ability' || anim === 'dodge' || anim === 'hit' || anim === 'death') {
        ctx.strokeStyle = '#d8bc7e';
        ctx.lineWidth = 1.7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pose.rightHandX - 2, pose.rightHandY + 1);
        ctx.lineTo(pose.rightHandX + pose.lookX * 11, pose.rightHandY + pose.lookY * 8 - 1);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#4f3e32';
        ctx.strokeStyle = '#d4cec2';
        ctx.lineWidth = 0.9;
        ctx.fillRect(pose.leftHandX - 3.5, pose.leftHandY - 5, 6.8, 9.2);
        ctx.strokeRect(pose.leftHandX - 3.5, pose.leftHandY - 5, 6.8, 9.2);
        // Fine brass pen tucked against the notebook's lower edge
        ctx.strokeStyle = '#d8bc7e';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pose.leftHandX + 1.5, pose.leftHandY + 3);
        ctx.lineTo(pose.leftHandX + 4.5, pose.leftHandY - 3);
        ctx.stroke();
      }
    }

    // Sharp angular face & storm-grey eyes
    ctx.save();
    ctx.translate(0, -52.5 + bob);
    ctx.rotate(pose.headTilt);
    drawSculptedHead(ctx, 0, 7.2, 9.2, '#e8d8ca', '#cbb7a6', '#1a1e24', flash, 0.58);
    if (!pose.facingBack && !flash) {
      drawExpressiveFace(ctx, 0, pose.gazeX, expression, time, {
        eyeColor: '#7689a1',
        browColor: '#23272e',
        eyeWidth: 2.8,
        eyeHeight: 1.7,
        eyeSpacing: 2.75,
        blinkOffset: 2.2,
        sharpNose: true,
        mouthTone: 'rgba(72,54,48,0.6)',
      });
    }
    ctx.fillStyle = flash ? '#fff' : '#262b32';
    ctx.beginPath();
    if (pose.facingBack) {
      ctx.moveTo(-8.6, 3.8);
      ctx.lineTo(-8.2, -8.8);
      ctx.lineTo(0, -12.0);
      ctx.lineTo(8.2, -8.5);
      ctx.lineTo(8.6, 3.8);
      ctx.lineTo(0, 6.2);
    } else {
      ctx.moveTo(-8.4, 0.5);
      ctx.lineTo(-7.8, -8.8);
      ctx.lineTo(0, -12.0);
      ctx.lineTo(8.0, -8.5);
      ctx.lineTo(8.4, 0.5);
      ctx.lineTo(3.5, -5.2);
      ctx.lineTo(-4.0, -4.5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (id === 'mera') {
    // === 6. MERA — Dark-skinned woman, long wavy deep-blue hair, golden eyes, royal-blue off-the-shoulder gown ===
    const meraSkin = '#8a5a3e';
    const meraSkinSh = '#6b4330';
    const meraHair = '#182b57';
    const meraHairHi = '#2f53a0';
    const meraGown = '#1d3f9e';
    const meraGownSh = '#15307a';
    const meraGold = '#d9b44a';
    const meraGoldHi = '#f3d98a';

    // Long wavy deep-blue back hair falling past the waist
    ctx.fillStyle = flash ? '#fff' : meraHair;
    ctx.beginPath();
    ctx.moveTo(-9.5, -52 + bob);
    ctx.lineTo(9.5, -52 + bob);
    ctx.lineTo(12.8 + sway * 0.35, -20 + bob * 0.5);
    ctx.quadraticCurveTo(14.5 + sway * 0.3, -14 + bob * 0.3, 10.5 + sway * 0.35, -11 + bob * 0.3);
    ctx.lineTo(-10.5 + sway * 0.35, -11 + bob * 0.3);
    ctx.quadraticCurveTo(-14.5 + sway * 0.3, -14 + bob * 0.3, -12.8 + sway * 0.35, -20 + bob * 0.5);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      ctx.strokeStyle = meraHairHi;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-10.4, -44 + bob);
      ctx.quadraticCurveTo(-13, -32 + bob * 0.5, -10.8 + sway * 0.35, -18 + bob * 0.4);
      ctx.moveTo(10.4, -44 + bob);
      ctx.quadraticCurveTo(13, -32 + bob * 0.5, 10.8 + sway * 0.35, -18 + bob * 0.4);
      ctx.stroke();
    }

    // Dark shoes peek out under the gown hem
    drawArticulatedLeg(ctx, -3.4, -16 + bob * 0.3, pose.leftLegSwing * 0.3, pose.leftFootLift * 0.3, 3.0, '#161b2c', '#101420', pose.lookX, flash);
    drawArticulatedLeg(ctx, 3.4, -16 + bob * 0.3, pose.rightLegSwing * 0.3, pose.rightFootLift * 0.3, 3.0, '#131726', '#101420', pose.lookX, flash);

    // Royal-blue floor-length gown with lit and shaded planes
    const gownHem = -2.5 + bob * 0.25;
    ctx.fillStyle = flash ? '#fff' : meraGown;
    ctx.beginPath();
    ctx.moveTo(-9.4, -38.5 + bob);
    ctx.lineTo(1.0, -38.5 + bob);
    ctx.lineTo(1.6 + sway * 0.3, gownHem);
    ctx.lineTo(-13.8 + sway * 0.45, gownHem);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = flash ? '#fff' : meraGownSh;
    ctx.beginPath();
    ctx.moveTo(1.0, -38.5 + bob);
    ctx.lineTo(9.4, -38.5 + bob);
    ctx.lineTo(13.8 + sway * 0.45, gownHem);
    ctx.lineTo(1.6 + sway * 0.3, gownHem);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      // Skirt folds
      ctx.strokeStyle = 'rgba(10, 22, 64, 0.45)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-4.2, -32 + bob);
      ctx.lineTo(-8.6 + sway * 0.35, gownHem - 1.4);
      ctx.moveTo(4.4, -32 + bob);
      ctx.lineTo(8.2 + sway * 0.35, gownHem - 1.4);
      ctx.stroke();
      // Gold embroidered hem
      ctx.strokeStyle = meraGold;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-12.8 + sway * 0.45, gownHem - 2.2);
      ctx.lineTo(12.8 + sway * 0.45, gownHem - 2.2);
      ctx.moveTo(-11.2 + sway * 0.45, gownHem - 4.0);
      ctx.lineTo(11.2 + sway * 0.45, gownHem - 4.0);
      ctx.stroke();
      ctx.fillStyle = meraGoldHi;
      for (const gx of [-8.4, -4.2, 0, 4.2, 8.4]) {
        ctx.beginPath();
        ctx.arc(gx + sway * 0.45, gownHem - 3.1, 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Bare dark shoulders (off-the-shoulder neckline) with gold trim
    if (!flash && !pose.facingBack) {
      ctx.fillStyle = meraSkin;
      ctx.beginPath();
      ctx.moveTo(-9.6, -38.5 + bob);
      ctx.lineTo(-7.0, -41.4 + bob);
      ctx.lineTo(-2.8, -40.2 + bob);
      ctx.lineTo(0, -37.6 + bob);
      ctx.lineTo(2.8, -40.2 + bob);
      ctx.lineTo(7.0, -41.4 + bob);
      ctx.lineTo(9.6, -38.5 + bob);
      ctx.lineTo(8.8, -35.6 + bob);
      ctx.lineTo(-8.8, -35.6 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = meraGold;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-9.0, -38.2 + bob);
      ctx.quadraticCurveTo(-4.6, -36.2 + bob, 0, -37.6 + bob);
      ctx.quadraticCurveTo(4.6, -36.2 + bob, 9.0, -38.2 + bob);
      ctx.stroke();
    }

    // Fitted bodice with gold chain belt
    ctx.fillStyle = flash ? '#fff' : meraGown;
    ctx.beginPath();
    ctx.moveTo(-8.8, -35.8 + bob);
    ctx.lineTo(8.8, -35.8 + bob);
    ctx.lineTo(7.8, -24.6 + bob);
    ctx.lineTo(-7.8, -24.6 + bob);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      ctx.strokeStyle = meraGold;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-8.0, -24.6 + bob);
      ctx.quadraticCurveTo(0, -22.8 + bob, 8.0, -24.6 + bob);
      ctx.stroke();
      ctx.fillStyle = meraGoldHi;
      ctx.beginPath();
      ctx.arc(0, -23.6 + bob, 1.4, 0, Math.PI * 2);
      ctx.fill();
      // Hanging gold chain loop
      ctx.strokeStyle = meraGoldHi;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-3.2, -23.4 + bob);
      ctx.quadraticCurveTo(-5.0, -19.8 + bob, -3.0, -16.8 + bob);
      ctx.stroke();
      // Gold necklace
      if (!pose.facingBack) {
        ctx.strokeStyle = meraGoldHi;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-4.4, -38.4 + bob);
        ctx.lineTo(0, -35.2 + bob);
        ctx.lineTo(4.4, -38.4 + bob);
        ctx.stroke();
        ctx.fillStyle = meraGold;
        ctx.beginPath();
        ctx.arc(0, -35.0 + bob, 1.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Bare dark arms with gold bracelets (gown is off the shoulders)
    drawArticulatedArm(ctx, -9.8, -36.4 + bob, pose.leftHandX, pose.leftHandY, 3.3, meraSkin, meraSkin, -1.2, flash);
    drawArticulatedArm(ctx, 9.8, -36.4 + bob, pose.rightHandX, pose.rightHandY, 3.3, meraSkinSh, meraSkin, 1.2, flash);
    if (!flash) {
      for (const [shX, handX, handY] of [
        [-9.8, pose.leftHandX, pose.leftHandY],
        [9.8, pose.rightHandX, pose.rightHandY],
      ]) {
        const bx = shX + (handX - shX) * 0.78;
        const by = -36.4 + bob + (handY - (-36.4 + bob)) * 0.78;
        ctx.fillStyle = meraGold;
        ctx.fillRect(bx - 2.0, by - 1.8, 4.0, 1.5);
        ctx.fillStyle = meraGoldHi;
        ctx.fillRect(bx - 2.0, by + 0.1, 4.0, 1.2);
      }
    }

    drawNeck(ctx, -39 + bob, -49.5 + bob, 2.8, meraSkin, meraSkinSh, flash);

    ctx.save();
    ctx.translate(0, -50.5 + bob);
    drawSculptedHead(ctx, 0, 7.2, 8.6, meraSkin, meraSkinSh, '#161f33', flash, 0.64);
    if (!pose.facingBack && !flash) {
      drawExpressiveFace(ctx, 0, pose.gazeX * 0.6, expression, time, {
        eyeColor: '#ecc24d',
        browColor: '#141c38',
        eyeWidth: 3.1,
        eyeHeight: 2.0,
        eyeSpacing: 2.75,
        blinkOffset: 3.9,
        luminous: true,
        mouthTone: 'rgba(70, 36, 28, 0.6)',
      });
      // Gold hoop earrings
      ctx.strokeStyle = meraGold;
      ctx.lineWidth = 1.2;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * 8.0 + pose.gazeX * 0.5, 1.6, 1.9, 2.4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Sculpted deep-blue hair crown & framing side locks
    ctx.fillStyle = flash ? '#fff' : '#203a73';
    ctx.beginPath();
    if (pose.facingBack) {
      ctx.moveTo(-10, 12);
      ctx.lineTo(-9.5, -7);
      ctx.lineTo(0, -11.4);
      ctx.lineTo(9.5, -7);
      ctx.lineTo(10, 12);
    } else {
      ctx.moveTo(-9.6, 10);
      ctx.lineTo(-9.2, -7.2);
      ctx.lineTo(0, -11.4);
      ctx.lineTo(9.2, -7.2);
      ctx.lineTo(9.6, 10);
      ctx.lineTo(6.8, -3.5);
      ctx.lineTo(0, -6.2);
      ctx.lineTo(-6.8, -3.5);
    }
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = meraHairHi;
      ctx.beginPath();
      ctx.moveTo(-6.4, -6.6);
      ctx.lineTo(0, -10.6);
      ctx.lineTo(5.8, -7.0);
      ctx.lineTo(0, -8.2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (id === 'myrin') {
    // === 7. EELDER MYRIN — Large wolf (not human), dark grey fur, lighter muzzle, amber-yellow eyes ===
    // Heavy deliberate legs & weathered boots/wraps
    drawArticulatedLeg(ctx, -7.2, -24 + bob * 0.4, pose.leftLegSwing, pose.leftFootLift, 6.8, '#36322f', '#252220', pose.lookX, flash);
    drawArticulatedLeg(ctx, 7.2, -24 + bob * 0.4, pose.rightLegSwing, pose.rightFootLift, 6.8, '#2d2927', '#252220', pose.lookX, flash);

    // Heavy broad-shouldered torso + worn traveller's cloak/mantle (grounded, NOT feral werewolf)
    ctx.fillStyle = flash ? '#fff' : '#3e3834';
    ctx.beginPath();
    ctx.moveTo(-18.5, -45 + bob);
    ctx.lineTo(18.5, -45 + bob);
    ctx.lineTo(14.5 + sway * 0.4, -14 + bob * 0.4);
    ctx.lineTo(-14.5 + sway * 0.4, -14 + bob * 0.4);
    ctx.closePath();
    ctx.fill();

    // Draped weathered grey-brown mantle across shoulders
    if (!flash) {
      ctx.fillStyle = '#4d4640';
      ctx.beginPath();
      ctx.moveTo(-19.5, -43 + bob);
      ctx.lineTo(-12, -49 + bob);
      ctx.lineTo(12, -49 + bob);
      ctx.lineTo(19.5, -43 + bob);
      ctx.lineTo(15, -31 + bob);
      ctx.lineTo(-15, -31 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#292421';
      ctx.fillRect(-14, -24 + bob, 28, 3.6);
    }

    // Thick scarred furred arms
    drawArticulatedArm(ctx, -16.5, -42 + bob, pose.leftHandX, pose.leftHandY, 6.4, '#47413d', '#332e2b', -2.8, flash, '#6b6258');
    drawArticulatedArm(ctx, 16.5, -42 + bob, pose.rightHandX, pose.rightHandY, 6.4, '#3b3633', '#332e2b', 2.8, flash, '#6b6258');
    if (!flash) {
      // Old pale forearm scar
      ctx.strokeStyle = '#9c8679';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pose.rightHandX - 3, pose.rightHandY - 8);
      ctx.lineTo(pose.rightHandX + 2, pose.rightHandY - 4);
      ctx.stroke();
    }

    // Sculpted low-poly wolf head with weathered fur, notched ear, old scar & tired HUMAN eyes
    ctx.save();
    ctx.translate(0, -56 + bob);
    ctx.rotate(pose.headTilt);

    // Pointed ears (left ear subtly notched)
    ctx.fillStyle = flash ? '#fff' : '#3d3733';
    ctx.beginPath();
    ctx.moveTo(-9.5, -4);
    ctx.lineTo(-10.5, -16.5);
    ctx.lineTo(-6.2, -12.5);
    ctx.lineTo(-5.2, -13.8);
    ctx.lineTo(-2.5, -7);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(9.5, -4);
    ctx.lineTo(10.5, -17);
    ctx.lineTo(2.5, -7);
    ctx.closePath();
    ctx.fill();

    // Broad weathered wolf skull with faceted cheek ruff
    ctx.fillStyle = flash ? '#fff' : '#4f4842';
    ctx.strokeStyle = '#1f1c1a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -10.5);
    ctx.lineTo(10.5, -4.5);
    ctx.lineTo(12.2, 2.5);
    ctx.lineTo(7.5, 8.5);
    ctx.lineTo(0, 11.2);
    ctx.lineTo(-7.5, 8.5);
    ctx.lineTo(-12.2, 2.5);
    ctx.lineTo(-10.5, -4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!pose.facingBack && !flash) {
      // Lighter grey muzzle plane and nose
      ctx.fillStyle = '#7d766e';
      ctx.beginPath();
      ctx.moveTo(-4.8, 1.5);
      ctx.lineTo(4.8, 1.5);
      ctx.lineTo(3.8, 9.2);
      ctx.lineTo(0, 10.5);
      ctx.lineTo(-3.8, 9.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1b1817';
      ctx.beginPath();
      ctx.moveTo(-2.4, 5.5);
      ctx.lineTo(2.4, 5.5);
      ctx.lineTo(0, 7.8);
      ctx.closePath();
      ctx.fill();

      // Old diagonal scar across left brow
      ctx.strokeStyle = '#9c8679';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-7.2, -5.5);
      ctx.lineTo(-2.6, 1.4);
      ctx.stroke();

      // Amber-yellow wolf eyes with dark pupils and heavy, weary brows
      const gx = pose.gazeX * 0.65;
      for (const side of [-1, 1]) {
        const ex = gx + side * 4.2;
        ctx.fillStyle = '#f0b63c';
        ctx.beginPath();
        ctx.moveTo(ex - 2.4 * side, -0.6);
        ctx.lineTo(ex + 2.2 * side, -2.4);
        ctx.lineTo(ex + 2.2 * side, 0.2);
        ctx.lineTo(ex - 1.6 * side, 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#231a0d';
        ctx.fillRect(ex - 0.8, -2.0, 1.6, 2.3);
        ctx.fillStyle = '#fff7d6';
        ctx.fillRect(ex - 0.5, -1.7, 0.7, 0.7);
        // Heavy, weary brow
        ctx.strokeStyle = '#26221f';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(ex - 2.6 * side, -4.2);
        ctx.lineTo(ex + 2.5 * side, -3.1);
        ctx.stroke();
      }
    }
    ctx.restore();
  } else if (id === 'milo') {
    // === 8. MILO — Android boy, early-teen build, dark hair, bright blue glowing eyes, NO goggles ===
    // Exposed silver mechanical legs with dark joints, dark shorts over the upper legs
    drawArticulatedLeg(ctx, -3.6, -16 + bob * 0.4, pose.leftLegSwing, pose.leftFootLift, 3.4, '#3d4850', '#b9c1c6', pose.lookX, flash);
    drawArticulatedLeg(ctx, 3.6, -16 + bob * 0.4, pose.rightLegSwing, pose.rightFootLift, 3.4, '#343e46', '#aab3b9', pose.lookX, flash);

    // Dark under-shirt with white cropped jacket panels and dark shoulder straps
    ctx.fillStyle = flash ? '#fff' : '#2f3a42';
    ctx.fillRect(-5.2, -30 + bob, 10.4, 14);
    ctx.fillStyle = flash ? '#fff' : '#e9e8e2';
    ctx.beginPath();
    ctx.moveTo(-8.8, -30 + bob);
    ctx.lineTo(-4.4, -30 + bob);
    ctx.lineTo(-4.8, -17 + bob * 0.4);
    ctx.lineTo(-9.2, -17 + bob * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = flash ? '#fff' : '#d3d2cc';
    ctx.beginPath();
    ctx.moveTo(4.4, -30 + bob);
    ctx.lineTo(8.8, -30 + bob);
    ctx.lineTo(9.2, -17 + bob * 0.4);
    ctx.lineTo(4.8, -17 + bob * 0.4);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      // Dark shoulder straps and chest buckle
      ctx.fillStyle = '#39454e';
      ctx.fillRect(-6.8, -30.4 + bob, 2.4, 9.6);
      ctx.fillRect(4.4, -30.4 + bob, 2.4, 9.6);
      ctx.fillStyle = '#1f262c';
      ctx.fillRect(-8.8, -20 + bob, 17.6, 2.6);
      ctx.fillStyle = '#c9d0d4';
      ctx.fillRect(-1.5, -20.2 + bob, 3.0, 3.0);
      // Subtle jacket seam
      ctx.strokeStyle = '#a9b2b8';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-8.2, -24 + bob);
      ctx.lineTo(-5.2, -24 + bob);
      ctx.moveTo(8.2, -24 + bob);
      ctx.lineTo(5.2, -24 + bob);
      ctx.stroke();
    }

    // Exposed silver mechanical arms with dark joints
    drawArticulatedArm(ctx, -8.2, -28 + bob, pose.leftHandX, pose.leftHandY, 3.1, '#c9d0d4', '#e4e2dc', -1.4, flash, '#39454e');
    drawArticulatedArm(ctx, 8.2, -28 + bob, pose.rightHandX, pose.rightHandY, 3.1, '#aeb7bd', '#e4e2dc', 1.4, flash, '#39454e');
    drawNeck(ctx, -29.5 + bob, -39 + bob, 2.5, '#d8dad6', '#9aa6ad', flash);
    if (!flash) {
      // Mechanical collar ring on neck
      ctx.strokeStyle = '#39454e';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-2.6, -32 + bob);
      ctx.lineTo(2.6, -32 + bob);
      ctx.stroke();
    }

    // Head with subtle cheek seams & bright blue eyes; no goggles anywhere
    ctx.save();
    ctx.translate(0, -40 + bob);
    ctx.rotate(pose.headTilt);
    drawSculptedHead(ctx, 0, 6.9, 7.8, '#e6e4de', '#c9cecf', '#37424a', flash, 0.78);
    if (!pose.facingBack && !flash) {
      // Subtle fine mechanical panel seams on cheeks
      ctx.strokeStyle = 'rgba(106, 122, 132, 0.52)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-6.6, 1.8);
      ctx.lineTo(-3.6, 2.8);
      ctx.moveTo(6.6, 1.8);
      ctx.lineTo(3.6, 2.8);
      ctx.stroke();

      drawExpressiveFace(ctx, 0, pose.gazeX, expression, time - spec.expressionDelay, {
        eyeColor: '#74cfff',
        browColor: '#3d474f',
        eyeWidth: 2.7,
        eyeHeight: 2.1,
        eyeSpacing: 2.5,
        blinkOffset: 2.6,
        luminous: true,
        mouthTone: 'rgba(84, 94, 100, 0.55)',
      });
    }
    ctx.fillStyle = flash ? '#fff' : '#3a4048';
    ctx.beginPath();
    if (pose.facingBack) {
      ctx.moveTo(-8.0, 3.2);
      ctx.lineTo(-7.6, -7.0);
      ctx.lineTo(0, -9.8);
      ctx.lineTo(7.6, -7.0);
      ctx.lineTo(8.0, 3.2);
      ctx.lineTo(0, 5.2);
    } else {
      ctx.moveTo(-7.8, 0.2);
      ctx.lineTo(-7.4, -7.0);
      ctx.lineTo(0, -9.8);
      ctx.lineTo(7.4, -7.0);
      ctx.lineTo(7.8, 0.2);
      ctx.lineTo(4.6, -3.8);
      ctx.lineTo(0, -2.8);
      ctx.lineTo(-4.6, -3.8);
    }
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = '#525b64';
      ctx.beginPath();
      ctx.moveTo(-5.2, -7.0);
      ctx.lineTo(0, -9.4);
      ctx.lineTo(4.6, -7.2);
      ctx.lineTo(0, -6.6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (id === 'tessa') {
    // === 9. TESSA GIBBINS — Teenage girl, short dark bob, cream rolled-sleeve shirt, dark bib overalls with paint stains, sketchbook (NO bow or arrow) ===
    drawArticulatedLeg(ctx, -4.2, -18.5 + bob * 0.4, pose.leftLegSwing, pose.leftFootLift, 3.9, '#333b44', '#3a2c22', pose.lookX, flash);
    drawArticulatedLeg(ctx, 4.2, -18.5 + bob * 0.4, pose.rightLegSwing, pose.rightFootLift, 3.9, '#2c343c', '#3a2c22', pose.lookX, flash);

    // Cream shirt with dark bib overalls over it
    ctx.fillStyle = flash ? '#fff' : '#e6dcc8';
    ctx.fillRect(-8.4, -33.5 + bob, 16.8, 15);
    ctx.fillStyle = flash ? '#fff' : '#2f3a44';
    ctx.beginPath();
    ctx.moveTo(-7.4, -27.5 + bob);
    ctx.lineTo(7.4, -27.5 + bob);
    ctx.lineTo(9.4, -14.5 + bob * 0.4);
    ctx.lineTo(-9.4, -14.5 + bob * 0.4);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      // Bib front with shoulder straps
      if (!pose.facingBack) {
        ctx.fillStyle = '#2f3a44';
        ctx.fillRect(-5.2, -32 + bob, 10.4, 12);
        ctx.fillRect(-6.4, -34 + bob, 2.4, 10);
        ctx.fillRect(4.0, -34 + bob, 2.4, 10);
        ctx.fillStyle = '#e6dcc8';
        ctx.fillRect(-2.4, -29.5 + bob, 4.8, 4.4);
      } else {
        ctx.fillStyle = '#26303a';
        ctx.fillRect(-6.4, -34 + bob, 2.4, 10);
        ctx.fillRect(4.0, -34 + bob, 2.4, 10);
      }
      // Blue and orange paint stains on the overalls
      ctx.fillStyle = '#4a86c8';
      ctx.fillRect(-8.0, -22.5 + bob, 2.8, 2.4);
      ctx.fillRect(5.4, -18.4 + bob, 2.4, 2.6);
      ctx.fillStyle = '#d98a3f';
      ctx.fillRect(-7.2, -16.8 + bob, 2.6, 2.2);
      ctx.fillRect(3.6, -23.6 + bob, 2.2, 2.0);
    }

    // Rolled cream sleeves, dark gloves, paint-stained hands
    drawArticulatedArm(ctx, -9.2, -31.5 + bob, pose.leftHandX, pose.leftHandY, 3.4, '#e6dcc8', '#2b2f36', -1.8, flash, '#d8ccb4');
    drawArticulatedArm(ctx, 9.2, -31.5 + bob, pose.rightHandX, pose.rightHandY, 3.4, '#d8ceb8', '#2b2f36', 1.8, flash, '#c9bca2');
    if (!flash) {
      ctx.fillStyle = 'rgba(201,123,99,0.8)';
      ctx.beginPath();
      ctx.arc(pose.leftHandX - 0.6, pose.leftHandY + 0.5, 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(pose.rightHandX + 0.7, pose.rightHandY + 0.4, 0.9, 0, Math.PI * 2);
      ctx.fill();
      // Sketchbook held in the left hand (no bow or arrow)
      ctx.save();
      ctx.translate(pose.leftHandX - 1.0, pose.leftHandY - 2.2);
      ctx.rotate(-0.22);
      ctx.fillStyle = '#ece5d6';
      ctx.strokeStyle = '#4a3f3a';
      ctx.lineWidth = 0.7;
      ctx.fillRect(-4.4, -5.6, 8.8, 11.0);
      ctx.strokeRect(-4.4, -5.6, 8.8, 11.0);
      ctx.strokeStyle = '#8a7f72';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(-2.6, -2.8);
      ctx.lineTo(2.6, -2.8);
      ctx.moveTo(-2.6, -0.4);
      ctx.lineTo(2.6, -0.4);
      ctx.moveTo(-2.6, 2.0);
      ctx.lineTo(1.6, 2.0);
      ctx.stroke();
      ctx.restore();
    }

    drawNeck(ctx, -33 + bob, -42.5 + bob, 2.7, '#ecd5c0', '#d1b59d', flash);
    ctx.save();
    ctx.translate(0, -43.5 + bob);
    ctx.rotate(pose.headTilt);
    drawSculptedHead(ctx, 0, 7.1, 8.1, '#ecd5c0', '#d1b69f', '#241d19', flash, 0.74);
    if (!pose.facingBack && !flash) {
      drawExpressiveFace(ctx, 0, pose.gazeX, expression, time, {
        eyeColor: '#3d6fa8',
        browColor: '#2e2926',
        eyeWidth: 2.7,
        eyeHeight: 2.0,
        eyeSpacing: 2.6,
        blinkOffset: 0.6,
        mouthTone: 'rgba(102,65,55,0.58)',
      });
      // Tiny paint smudge on cheek
      ctx.fillStyle = 'rgba(201,123,99,0.72)';
      ctx.fillRect(pose.gazeX + 3.6, 2.2, 1.6, 1.2);
    }
    // Short dark bob
    ctx.fillStyle = flash ? '#fff' : '#2a2220';
    ctx.beginPath();
    if (pose.facingBack) {
      ctx.moveTo(-8.8, 5.2);
      ctx.lineTo(-8.4, -7.2);
      ctx.lineTo(0, -10.4);
      ctx.lineTo(8.4, -7.0);
      ctx.lineTo(8.8, 5.2);
      ctx.lineTo(0, 7.2);
    } else {
      ctx.moveTo(-8.8, 3.6);
      ctx.lineTo(-8.2, -7.2);
      ctx.lineTo(0, -10.4);
      ctx.lineTo(8.2, -7.0);
      ctx.lineTo(8.8, 3.6);
      ctx.lineTo(7.0, -1.4);
      ctx.lineTo(4.8, -3.6);
      ctx.lineTo(0, -2.6);
      ctx.lineTo(-4.8, -3.6);
      ctx.lineTo(-7.0, -1.4);
    }
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = '#3d3430';
      ctx.beginPath();
      ctx.moveTo(-5.6, -7.2);
      ctx.lineTo(0, -9.8);
      ctx.lineTo(4.8, -7.4);
      ctx.lineTo(0, -6.6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else {
    // === 10. MA CAROLINE — Older woman, white hair pulled back, brown cardigan and shawl over a grey-teal top, long tan skirt, brown bag, necklace, walking stick ===
    drawArticulatedLeg(ctx, -4.2, -17 + bob * 0.3, pose.leftLegSwing * 0.4, pose.leftFootLift * 0.3, 3.8, '#b89b72', '#2f2823', pose.lookX, flash);
    drawArticulatedLeg(ctx, 4.2, -17 + bob * 0.3, pose.rightLegSwing * 0.4, pose.rightFootLift * 0.3, 3.8, '#a88c65', '#2f2823', pose.lookX, flash);

    // Long tan skirt over the legs
    ctx.fillStyle = flash ? '#fff' : '#b89b72';
    ctx.beginPath();
    ctx.moveTo(-9.2, -23 + bob);
    ctx.lineTo(9.2, -23 + bob);
    ctx.lineTo(11.8 + sway * 0.4, -3.0 + bob * 0.25);
    ctx.lineTo(-11.8 + sway * 0.4, -3.0 + bob * 0.25);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = '#a0855e';
      ctx.beginPath();
      ctx.moveTo(1.0, -23 + bob);
      ctx.lineTo(9.2, -23 + bob);
      ctx.lineTo(11.8 + sway * 0.4, -3.0 + bob * 0.25);
      ctx.lineTo(1.6 + sway * 0.3, -3.0 + bob * 0.25);
      ctx.closePath();
      ctx.fill();
      // Skirt folds
      ctx.strokeStyle = 'rgba(90, 72, 48, 0.35)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-4.6, -21 + bob);
      ctx.lineTo(-7.0 + sway * 0.3, -5 + bob * 0.25);
      ctx.moveTo(4.8, -21 + bob);
      ctx.lineTo(6.8 + sway * 0.3, -5 + bob * 0.25);
      ctx.stroke();
    }

    // Brown cardigan over a grey-teal top
    ctx.fillStyle = flash ? '#fff' : '#6b4a35';
    ctx.beginPath();
    ctx.moveTo(-11.2, -36 + bob);
    ctx.lineTo(11.2, -36 + bob);
    ctx.lineTo(10.8, -21.5 + bob);
    ctx.lineTo(-10.8, -21.5 + bob);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = '#4f3424';
      ctx.beginPath();
      ctx.moveTo(1.0, -36 + bob);
      ctx.lineTo(11.2, -36 + bob);
      ctx.lineTo(10.8, -21.5 + bob);
      ctx.lineTo(1.0, -21.5 + bob);
      ctx.closePath();
      ctx.fill();
      // Grey-teal top showing under the open cardigan (front view)
      if (!pose.facingBack) {
        ctx.fillStyle = '#6f8a86';
        ctx.beginPath();
        ctx.moveTo(-4.4, -35.6 + bob);
        ctx.lineTo(4.4, -35.6 + bob);
        ctx.lineTo(3.0, -22 + bob);
        ctx.lineTo(-3.0, -22 + bob);
        ctx.closePath();
        ctx.fill();
      }
      // Brown shawl draped over the shoulders
      ctx.fillStyle = '#7d5a42';
      ctx.beginPath();
      ctx.moveTo(-12.5, -35.2 + bob);
      ctx.lineTo(-6.4, -38.4 + bob);
      ctx.lineTo(0, -36.4 + bob);
      ctx.lineTo(6.4, -38.4 + bob);
      ctx.lineTo(12.5, -35.2 + bob);
      ctx.lineTo(9.0, -27.0 + bob);
      ctx.lineTo(0, -24.6 + bob);
      ctx.lineTo(-9.0, -27.0 + bob);
      ctx.closePath();
      ctx.fill();
      // Simple necklace at the collar
      if (!pose.facingBack) {
        ctx.strokeStyle = '#c9b78e';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-3.8, -36.0 + bob);
        ctx.lineTo(0, -32.8 + bob);
        ctx.lineTo(3.8, -36.0 + bob);
        ctx.stroke();
        ctx.fillStyle = '#b7d6d0';
        ctx.beginPath();
        ctx.arc(0, -32.6 + bob, 1.0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Brown shoulder bag with strap across the chest
      ctx.strokeStyle = '#3f2c1d';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-8.4, -35.6 + bob);
      ctx.lineTo(7.4, -22.6 + bob);
      ctx.stroke();
      ctx.fillStyle = '#7a5334';
      ctx.strokeStyle = '#3f2c1d';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.roundRect(5.6, -23.4 + bob, 8.0, 8.2, 1.2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(6.4, -21.4 + bob);
      ctx.quadraticCurveTo(9.6, -23.6 + bob, 12.8, -21.4 + bob);
      ctx.stroke();
    }

    drawArticulatedArm(ctx, -10.2, -34 + bob, pose.leftHandX, pose.leftHandY, 3.6, '#6b4a35', '#cfb69f', -1.4, flash, '#553726');
    drawArticulatedArm(ctx, 10.2, -34 + bob, pose.rightHandX, pose.rightHandY, 3.6, '#5e402e', '#cfb69f', 1.4, flash, '#4a2f20');
    drawNeck(ctx, -35.5 + bob, -45.5 + bob, 3.0, '#cfb69f', '#b39982', flash);

    // Dark walking stick held in the right hand, planted toward the floor
    if (!flash) {
      ctx.strokeStyle = '#2e241c';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pose.rightHandX + 1.0, pose.rightHandY - 2.0);
      ctx.lineTo(pose.rightHandX + 3.6, 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pose.rightHandX + 0.4, pose.rightHandY - 2.4, 2.2, Math.PI * 0.9, Math.PI * 2.1);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(0, -46 + bob);
    ctx.rotate(pose.headTilt);
    // White hair pulled back into a low bun behind the head
    ctx.fillStyle = flash ? '#fff' : '#cfc9bd';
    ctx.beginPath();
    ctx.ellipse(-0.4, -6.4, 5.6, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    drawSculptedHead(ctx, 0, 7.5, 8.4, '#cfb69f', '#b59a84', '#262320', flash, 0.74);
    if (!pose.facingBack && !flash) {
      drawExpressiveFace(ctx, 0, pose.gazeX * 0.75, expression, time, {
        eyeColor: '#2b2724',
        browColor: '#9e998f',
        eyeWidth: 2.7,
        eyeHeight: 1.65,
        eyeSpacing: 2.7,
        blinkOffset: 2.9,
        weathered: true,
        calmNarrow: true,
        mouthTone: 'rgba(82, 62, 50, 0.62)',
      });
    }
    // White hair pulled back close to the crown
    ctx.fillStyle = flash ? '#fff' : '#e3e0d8';
    ctx.beginPath();
    if (pose.facingBack) {
      ctx.moveTo(-9.6, 4.4);
      ctx.lineTo(-9.0, -6.8);
      ctx.lineTo(0, -10.4);
      ctx.lineTo(9.0, -6.8);
      ctx.lineTo(9.6, 4.4);
      ctx.lineTo(0, 6.4);
    } else {
      ctx.moveTo(-9.4, 2.6);
      ctx.lineTo(-8.8, -6.8);
      ctx.lineTo(0, -10.4);
      ctx.lineTo(8.8, -6.8);
      ctx.lineTo(9.4, 2.6);
      ctx.lineTo(6.6, -3.4);
      ctx.lineTo(0, -5.8);
      ctx.lineTo(-6.6, -3.4);
    }
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      ctx.strokeStyle = '#b9b3a6';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-5.6, -6.4);
      ctx.lineTo(-1.6, -9.2);
      ctx.moveTo(5.6, -6.4);
      ctx.lineTo(1.6, -9.2);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}
