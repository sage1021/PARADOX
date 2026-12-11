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
    // === 6. MERA — Deep blue hair, striking golden eyes, elegant unusual silhouette, quiet fixation ===
    // Long flowing deep-blue back hair
    ctx.fillStyle = flash ? '#fff' : '#182b57';
    ctx.beginPath();
    ctx.moveTo(-9.5, -52 + bob);
    ctx.lineTo(9.5, -52 + bob);
    ctx.lineTo(12.5 + sway * 0.35, -18 + bob * 0.5);
    ctx.lineTo(-12.5 + sway * 0.35, -18 + bob * 0.5);
    ctx.closePath();
    ctx.fill();

    drawArticulatedLeg(ctx, -3.8, -20 + bob * 0.3, pose.leftLegSwing * 0.5, pose.leftFootLift * 0.4, 3.6, '#141a2b', '#101420', pose.lookX, flash);
    drawArticulatedLeg(ctx, 3.8, -20 + bob * 0.3, pose.rightLegSwing * 0.5, pose.rightFootLift * 0.4, 3.6, '#141a2b', '#101420', pose.lookX, flash);

    // Elegant dark-indigo asymmetrical mantle over ivory column dress
    ctx.fillStyle = flash ? '#fff' : '#1b2640';
    ctx.beginPath();
    ctx.moveTo(-10.6, -40 + bob);
    ctx.lineTo(10.6, -40 + bob);
    ctx.lineTo(13.8 + sway * 0.45, -3 + bob * 0.25);
    ctx.lineTo(-12.0 + sway * 0.45, -3 + bob * 0.25);
    ctx.closePath();
    ctx.fill();
    if (!flash && !pose.facingBack) {
      ctx.fillStyle = '#e6e1d6';
      ctx.beginPath();
      ctx.moveTo(-3.5, -39 + bob);
      ctx.lineTo(2.5, -39 + bob);
      ctx.lineTo(4.0, -4 + bob * 0.25);
      ctx.lineTo(-2.5, -4 + bob * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d9b44a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-8, -38 + bob);
      ctx.lineTo(8, -38 + bob);
      ctx.stroke();
    }

    drawArticulatedArm(ctx, -9.8, -37 + bob, pose.leftHandX, pose.leftHandY, 3.5, '#1b2640', '#f0dfd0', -1.2, flash);
    drawArticulatedArm(ctx, 9.8, -37 + bob, pose.rightHandX, pose.rightHandY, 3.5, '#151e33', '#f0dfd0', 1.2, flash);
    drawNeck(ctx, -39 + bob, -49.5 + bob, 2.8, '#f0dfd0', '#d4bfb0', flash);

    ctx.save();
    ctx.translate(0, -50.5 + bob);
    drawSculptedHead(ctx, 0, 7.2, 8.6, '#f0dfd0', '#d4bfb0', '#161f33', flash, 0.64);
    if (!pose.facingBack && !flash) {
      drawExpressiveFace(ctx, 0, pose.gazeX * 0.6, expression, time, {
        eyeColor: '#ecc24d',
        browColor: '#1b2d59',
        eyeWidth: 3.1,
        eyeHeight: 2.0,
        eyeSpacing: 2.75,
        blinkOffset: 3.9,
        luminous: true,
        mouthTone: 'rgba(105,72,62,0.55)',
      });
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
    ctx.restore();
  } else if (id === 'myrin') {
    // === 7. EELDER MYRIN — Large humanoid wolf, dark weathered fur, scars, tired distinctly human eyes ===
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
      // Muzzle plane (darker weathered fur + nose)
      ctx.fillStyle = '#3a3430';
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

      // Tired, distinctly HUMAN eyes (clear warm sclera, iris, catchlight, weary drooping brows)
      const gx = pose.gazeX * 0.65;
      for (const side of [-1, 1]) {
        const ex = gx + side * 4.2;
        ctx.fillStyle = '#e8dfd2';
        ctx.fillRect(ex - 2.2, -2.0, 4.4, 2.3);
        ctx.fillStyle = '#574536';
        ctx.fillRect(ex - 1.0, -2.0, 2.0, 2.3);
        ctx.fillStyle = '#ffffff';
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
    // === 8. MILO — Android child, slight early-teen build, luminous eyes, subtle mechanical details ===
    drawArticulatedLeg(ctx, -3.6, -16 + bob * 0.4, pose.leftLegSwing, pose.leftFootLift, 3.4, '#47555e', '#2e3840', pose.lookX, flash);
    drawArticulatedLeg(ctx, 3.6, -16 + bob * 0.4, pose.rightLegSwing, pose.rightFootLift, 3.4, '#3e4b54', '#2e3840', pose.lookX, flash);

    // Clean understated slate utility tunic
    ctx.fillStyle = flash ? '#fff' : '#5e707a';
    ctx.beginPath();
    ctx.moveTo(-8.5, -30 + bob);
    ctx.lineTo(8.5, -30 + bob);
    ctx.lineTo(9.4, -12 + bob * 0.4);
    ctx.lineTo(-9.4, -12 + bob * 0.4);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = '#cfd8dc';
      ctx.fillRect(-3.0, -29.5 + bob, 6.0, 12);
      // Subtle chest seam + tiny status pin
      ctx.strokeStyle = '#38444c';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(-6.5, -28 + bob, 13, 8);
    }

    // Arms with subtle wrist mechanical joint rings
    drawArticulatedArm(ctx, -8.2, -28 + bob, pose.leftHandX, pose.leftHandY, 3.1, '#5e707a', '#e4e2dc', -1.4, flash, '#7d8c94');
    drawArticulatedArm(ctx, 8.2, -28 + bob, pose.rightHandX, pose.rightHandY, 3.1, '#50616b', '#e4e2dc', 1.4, flash, '#7d8c94');
    drawNeck(ctx, -29.5 + bob, -39 + bob, 2.5, '#d8dad6', '#9aa6ad', flash);
    if (!flash) {
      // Subtle mechanical collar ring on neck
      ctx.strokeStyle = '#73828a';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-2.6, -32 + bob);
      ctx.lineTo(2.6, -32 + bob);
      ctx.stroke();
    }

    // Head with subtle cheek seams & luminous eyes (delayed expression clock!)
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
        eyeColor: '#89e0b8',
        browColor: '#48545c',
        eyeWidth: 2.7,
        eyeHeight: 2.1,
        eyeSpacing: 2.5,
        blinkOffset: 2.6,
        luminous: true,
        mouthTone: 'rgba(84, 94, 100, 0.55)',
      });
    }
    ctx.fillStyle = flash ? '#fff' : '#4a555e';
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
      ctx.lineTo(0, -4.4);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (id === 'tessa') {
    // === 9. TESSA GIBBINS — Teenage girl, practical clothing, paint-stained hands, unusual projected shadow ===
    drawArticulatedLeg(ctx, -4.2, -18.5 + bob * 0.4, pose.leftLegSwing, pose.leftFootLift, 3.9, '#333b42', '#4a3529', pose.lookX, flash);
    drawArticulatedLeg(ctx, 4.2, -18.5 + bob * 0.4, pose.rightLegSwing, pose.rightFootLift, 3.9, '#2b3238', '#4a3529', pose.lookX, flash);

    // Practical cropped canvas jacket + inner shirt + utility belt
    ctx.fillStyle = flash ? '#fff' : '#e0d9cc';
    ctx.fillRect(-6.5, -33 + bob, 13, 16);
    ctx.fillStyle = flash ? '#fff' : '#485e70';
    ctx.beginPath();
    ctx.moveTo(-10.2, -33.5 + bob);
    ctx.lineTo(10.2, -33.5 + bob);
    ctx.lineTo(9.6, -20.5 + bob);
    ctx.lineTo(-9.6, -20.5 + bob);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      if (!pose.facingBack) {
        ctx.fillStyle = '#dfd8ca';
        ctx.fillRect(-3.0, -33 + bob, 6.0, 12.5);
        // Subtle paint splatters on jacket
        ctx.fillStyle = '#c97b63';
        ctx.fillRect(-7.6, -25.5 + bob, 2.6, 2.2);
        ctx.fillStyle = '#e0b263';
        ctx.fillRect(5.2, -23.5 + bob, 2.2, 2.0);
      }
      ctx.fillStyle = '#5c412d';
      ctx.fillRect(-8.8, -19.8 + bob, 17.6, 2.6);
      ctx.fillRect(4.5, -20 + bob, 4.2, 5.2); // brush/supply pouch
    }

    // Rolled-sleeve arms & paint-stained hands
    drawArticulatedArm(ctx, -9.2, -31 + bob, pose.leftHandX, pose.leftHandY, 3.5, '#485e70', '#ecd5c0', -1.8, flash, '#647b8f');
    drawArticulatedArm(ctx, 9.2, -31 + bob, pose.rightHandX, pose.rightHandY, 3.5, '#3b4e5e', '#ecd5c0', 1.8, flash, '#647b8f');
    if (!flash) {
      // Distinct paint stains on both hands + small wooden paintbrush
      ctx.fillStyle = '#c97b63';
      ctx.beginPath();
      ctx.arc(pose.leftHandX - 0.6, pose.leftHandY + 0.5, 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e0b263';
      ctx.beginPath();
      ctx.arc(pose.rightHandX + 0.7, pose.rightHandY + 0.4, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#755338';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pose.rightHandX - 2, pose.rightHandY + 1);
      ctx.lineTo(pose.rightHandX + 10, pose.rightHandY - 5);
      ctx.stroke();
      ctx.fillStyle = '#c97b63';
      ctx.fillRect(pose.rightHandX + 9, pose.rightHandY - 6.5, 3, 2.4);
    }

    drawNeck(ctx, -33 + bob, -42.5 + bob, 2.7, '#ecd5c0', '#d1b59d', flash);
    ctx.save();
    ctx.translate(0, -43.5 + bob);
    ctx.rotate(pose.headTilt);
    // Messy short ponytail behind head
    ctx.fillStyle = flash ? '#fff' : '#593629';
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.lineTo(-9 + pose.hairSway * 0.6, 5.5);
    ctx.lineTo(-2, 4);
    ctx.closePath();
    ctx.fill();
    drawSculptedHead(ctx, 0, 7.1, 8.1, '#ecd5c0', '#d1b69f', '#241d19', flash, 0.74);
    if (!pose.facingBack && !flash) {
      drawExpressiveFace(ctx, 0, pose.gazeX, expression, time, {
        eyeColor: '#2d241f',
        browColor: '#4f3024',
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
    ctx.fillStyle = flash ? '#fff' : '#6e4434';
    ctx.beginPath();
    if (pose.facingBack) {
      ctx.moveTo(-8.6, 4.2);
      ctx.lineTo(-8.2, -7.2);
      ctx.lineTo(0, -10.4);
      ctx.lineTo(8.2, -7.0);
      ctx.lineTo(8.6, 4.2);
      ctx.lineTo(0, 6.2);
    } else {
      ctx.moveTo(-8.4, 1.8);
      ctx.lineTo(-8.0, -7.2);
      ctx.lineTo(0, -10.4);
      ctx.lineTo(8.0, -7.0);
      ctx.lineTo(8.5, 2.0);
      ctx.lineTo(5.0, -3.5);
      ctx.lineTo(-1.0, -5.0);
      ctx.lineTo(-5.5, -3.2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    // === 10. MA CAROLINE — Older woman, loose white hair, weathered natural features, quiet authority ===
    // Loose white back hair falling naturally across shoulders
    ctx.fillStyle = flash ? '#fff' : '#d2cec6';
    ctx.beginPath();
    ctx.moveTo(-9.2, -48 + bob);
    ctx.lineTo(9.2, -48 + bob);
    ctx.lineTo(11.5 + sway * 0.3, -24 + bob * 0.6);
    ctx.lineTo(-11.5 + sway * 0.3, -24 + bob * 0.6);
    ctx.closePath();
    ctx.fill();

    drawArticulatedLeg(ctx, -4.2, -18 + bob * 0.3, pose.leftLegSwing * 0.6, pose.leftFootLift * 0.4, 4.1, '#2d2b28', '#22201d', pose.lookX, flash);
    drawArticulatedLeg(ctx, 4.2, -18 + bob * 0.3, pose.rightLegSwing * 0.6, pose.rightFootLift * 0.4, 4.1, '#2d2b28', '#22201d', pose.lookX, flash);

    // Plain, dignified dark wool coat & woven natural-grey shawl (zero magical decorations!)
    ctx.fillStyle = flash ? '#fff' : '#3d3a35';
    ctx.beginPath();
    ctx.moveTo(-11.5, -36 + bob);
    ctx.lineTo(11.5, -36 + bob);
    ctx.lineTo(13.8 + sway * 0.4, -3.5 + bob * 0.3);
    ctx.lineTo(-13.8 + sway * 0.4, -3.5 + bob * 0.3);
    ctx.closePath();
    ctx.fill();

    if (!flash) {
      ctx.fillStyle = '#6e6a62';
      ctx.beginPath();
      ctx.moveTo(-12.5, -35.5 + bob);
      ctx.lineTo(0, -37.5 + bob);
      ctx.lineTo(12.5, -35.5 + bob);
      ctx.lineTo(9.5, -23.5 + bob);
      ctx.lineTo(0, -21 + bob);
      ctx.lineTo(-9.5, -23.5 + bob);
      ctx.closePath();
      ctx.fill();
    }

    drawArticulatedArm(ctx, -10.6, -33.5 + bob, pose.leftHandX, pose.leftHandY, 3.8, '#4a4741', '#cfb69f', -1.4, flash);
    drawArticulatedArm(ctx, 10.6, -33.5 + bob, pose.rightHandX, pose.rightHandY, 3.8, '#3d3a35', '#cfb69f', 1.4, flash);
    drawNeck(ctx, -35.5 + bob, -45.5 + bob, 3.0, '#cfb69f', '#b39982', flash);

    ctx.save();
    ctx.translate(0, -46 + bob);
    ctx.rotate(pose.headTilt);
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
    // Loose natural white hair framing face
    ctx.fillStyle = flash ? '#fff' : '#e3e0d8';
    ctx.beginPath();
    if (pose.facingBack) {
      ctx.moveTo(-10.2, 14);
      ctx.lineTo(-9.4, -7.2);
      ctx.lineTo(0, -10.8);
      ctx.lineTo(9.4, -7.2);
      ctx.lineTo(10.2, 14);
    } else {
      ctx.moveTo(-9.8, 9.5);
      ctx.lineTo(-9.2, -7.0);
      ctx.lineTo(0, -10.8);
      ctx.lineTo(9.2, -7.0);
      ctx.lineTo(9.8, 9.5);
      ctx.lineTo(6.8, -3.2);
      ctx.lineTo(0, -5.8);
      ctx.lineTo(-6.8, -3.2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}
