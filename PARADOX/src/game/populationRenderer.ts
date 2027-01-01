import { paintActor } from './illustrated';
const actors: Record<string,string> = {
  npc_pop_brann: 'smith', npc_pop_ilsa: 'healer', npc_pop_hob: 'watch',
  npc_pop_ren: 'guard', npc_pop_mira: 'historian', npc_pop_kest: 'quest',
};
import type { GraphicsQuality, NPCEntity } from './types';
import { labelState } from './labelState';

/**
 * Low-poly population NPC renderer.
 * Every inhabitant is assembled from proportions, clothing, hair, props and age marks,
 * so the Quarter is not a crowd of recoloured copies.
 */
export function drawPopulationNpc(
  ctx: CanvasRenderingContext2D,
  n: NPCEntity,
  time: number,
  quality: GraphicsQuality,
  showTags = true
): void {
  const look = n.look;
  if (!look) return;
  const isLow = quality === 'low';
  const phase = n.animPhase ?? 0;
  const moving = !!n.moving;
  const actor = actors[n.id];
  if (actor && paintActor(ctx, actor, moving ? 'walk' : 'idle', n.x, n.y, n.facing, time + phase, 0)) {
    if (!labelState.suppressInWorld) drawPopulationNpcLabels(ctx, n, showTags);
    return;
  }
  const walk = n.walkAmount ?? 0;
  const stride = moving ? Math.sin(time * 7.2 + phase) * (0.45 + walk * 0.55) : 0;
  const idleSway = Math.sin(time * 1.4 + phase) * 0.6;
  const bob = moving ? Math.abs(Math.sin(time * 7.2 + phase)) * 1.8 : idleSway * 0.5;

  const flip = Math.cos(n.facing) < 0 ? -1 : 1;
  const H = look.height;
  const B = look.build;

  ctx.save();
  ctx.translate(n.x, n.y);

  // Contact shadow
  ctx.fillStyle = 'rgba(12, 14, 15, 0.3)';
  ctx.beginPath();
  ctx.ellipse(2, 2, 12.5 * B, 5.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(flip, 1);
  ctx.translate(0, -bob);

  const legLen = 15 * H;
  const legW = 4.4 * B;
  const hipY = -legLen;
  const shoulderY = -36 * H;
  const headR = 7.1 * look.head;

  // Legs with a simple walk swing
  for (const side of [-1, 1]) {
    const lx = side * 4.2 * B;
    const swing = stride * side;
    ctx.strokeStyle = look.trousers;
    ctx.lineWidth = legW;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx, hipY);
    ctx.lineTo(lx + swing * 3.4, -3);
    ctx.stroke();
    // Boot
    ctx.fillStyle = '#241f1b';
    ctx.fillRect(lx + swing * 3.4 - 2.6, -4.4, 5.4, 4.4);
  }

  // Torso silhouette (build and role shape the cut)
  const shoulderW = 10.6 * B;
  const waistW = 8.4 * B;
  const coatBottom = hipY + 6;
  const role = n.category ?? 'villager';
  const longCoat = role === 'historian' || role === 'faction' || role === 'special';
  ctx.fillStyle = look.coat;
  ctx.beginPath();
  ctx.moveTo(-shoulderW, shoulderY);
  ctx.lineTo(shoulderW, shoulderY);
  ctx.lineTo(waistW, longCoat ? hipY + 12 : coatBottom);
  ctx.lineTo(-waistW, longCoat ? hipY + 12 : coatBottom);
  ctx.closePath();
  ctx.fill();

  // Side shading
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.moveTo(2, shoulderY);
  ctx.lineTo(shoulderW, shoulderY);
  ctx.lineTo(waistW, longCoat ? hipY + 12 : coatBottom);
  ctx.lineTo(2, longCoat ? hipY + 12 : coatBottom);
  ctx.closePath();
  ctx.fill();

  // Role clothing details
  if (role === 'blacksmith') {
    ctx.fillStyle = '#8a5c38';
    ctx.fillRect(-6.8 * B, shoulderY + 2, 13.6 * B, 19 * H);
    ctx.fillStyle = '#3a2f26';
    ctx.fillRect(-6.8 * B, shoulderY + 12 * H, 13.6 * B, 2.4);
  } else if (role === 'guard') {
    ctx.fillStyle = '#2d3339';
    ctx.fillRect(-shoulderW - 1.5, shoulderY + 1, 5, 14 * H);
    ctx.fillStyle = look.accent;
    ctx.fillRect(-shoulderW - 0.5, shoulderY + 2.4, 3, 2.2);
    ctx.fillStyle = '#2a2f34';
    ctx.fillRect(-waistW, hipY - 3, waistW * 2, 3.2);
  } else if (role === 'merchant' || role === 'traveller') {
    ctx.fillStyle = look.accent;
    ctx.fillRect(-2.6, shoulderY + 2, 5.2, 15 * H);
  } else if (role === 'healer') {
    ctx.fillStyle = '#d9ccb2';
    ctx.fillRect(-8.4 * B, shoulderY + 4, 3.4, 6.4);
    ctx.fillStyle = '#7ea878';
    ctx.fillRect(-7.6 * B, shoulderY + 5.2, 1.6, 4);
  } else if (role === 'researcher') {
    ctx.strokeStyle = '#8fd6cd';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-shoulderW + 2, shoulderY + 4);
    ctx.lineTo(waistW - 2, hipY);
    ctx.stroke();
  } else if (role === 'special') {
    ctx.fillStyle = 'rgba(159, 179, 184, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, shoulderY + 14, 15, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Arm swing
  const armSwing = stride * 5.2;
  const armLen = 14 * H;
  const drawArm = (side: number, extraLift = 0) => {
    const sx = side * (shoulderW - 1);
    ctx.strokeStyle = look.coat;
    ctx.lineWidth = 3.8 * B;
    ctx.beginPath();
    ctx.moveTo(sx, shoulderY + 2);
    const ex = sx + side * 1.8;
    const ey = shoulderY + armLen - armSwing * side - extraLift;
    ctx.lineTo(ex, ey);
    ctx.stroke();
    // Hand
    ctx.fillStyle = look.skin;
    ctx.beginPath();
    ctx.arc(ex, ey + 1.4, 2.1, 0, Math.PI * 2);
    ctx.fill();
    return { x: ex, y: ey + 1.4 };
  };

  const backHand = drawArm(-1);
  const frontHand = drawArm(1, n.moveStyle === 'worker' ? Math.max(0, Math.sin(time * 4.4 + phase)) * 5 : 0);

  // Role props
  if (role === 'guard') {
    ctx.strokeStyle = '#8a7a5c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(backHand.x, backHand.y + 8);
    ctx.lineTo(backHand.x - 2, shoulderY - 22);
    ctx.stroke();
    ctx.fillStyle = '#c9c4ba';
    ctx.beginPath();
    ctx.moveTo(backHand.x - 3, shoulderY - 28);
    ctx.lineTo(backHand.x - 0.5, shoulderY - 20);
    ctx.lineTo(backHand.x - 5.5, shoulderY - 20);
    ctx.closePath();
    ctx.fill();
  } else if (role === 'blacksmith') {
    ctx.strokeStyle = '#6b5136';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(frontHand.x, frontHand.y);
    ctx.lineTo(frontHand.x + 6, frontHand.y - 8);
    ctx.stroke();
    ctx.fillStyle = '#4a4a4d';
    ctx.fillRect(frontHand.x + 4, frontHand.y - 12, 7, 5);
    // Spark when the hammer lands
    if (!isLow && n.moveStyle === 'worker' && Math.sin(time * 4.4 + phase) > 0.88) {
      ctx.fillStyle = 'rgba(240, 190, 110, 0.9)';
      ctx.beginPath();
      ctx.arc(frontHand.x + 8, frontHand.y - 6, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (role === 'merchant') {
    ctx.fillStyle = '#4f3c2d';
    ctx.fillRect(-shoulderW - 2, shoulderY + 8, 6, 8);
    ctx.fillStyle = look.accent;
    ctx.beginPath();
    ctx.arc(shoulderW + 2.5, shoulderY + 13, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (role === 'traveller') {
    ctx.fillStyle = '#3f5a44';
    ctx.fillRect(-shoulderW - 4, shoulderY + 4, 6, 15 * H);
    // Wide hat
    ctx.fillStyle = '#6a5a42';
    ctx.beginPath();
    ctx.ellipse(0, shoulderY - 15 * 0 + headR * 0.0 - 19 * H, headR + 5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (role === 'healer') {
    ctx.fillStyle = '#4f3c2d';
    ctx.fillRect(backHand.x - 3, backHand.y - 2, 7, 8);
    ctx.fillStyle = '#a8c9a0';
    ctx.fillRect(backHand.x + 3, backHand.y - 4, 2.4, 5);
  } else if (role === 'researcher') {
    ctx.fillStyle = '#d9ccb2';
    ctx.fillRect(frontHand.x - 3, frontHand.y - 6, 8, 5.4);
    ctx.fillStyle = '#8fd6cd';
    ctx.fillRect(frontHand.x - 2, frontHand.y - 4.6, 6, 0.9);
  } else if (role === 'historian') {
    ctx.fillStyle = '#c9b9a0';
    ctx.fillRect(backHand.x - 4, backHand.y - 3, 10, 5);
  } else if (role === 'villager' || role === 'questgiver') {
    ctx.fillStyle = '#6a5a42';
    ctx.fillRect(backHand.x - 3, backHand.y - 1, 6, 6);
  }

  // Neck + head
  ctx.fillStyle = look.skin;
  ctx.fillRect(-2.4, shoulderY - 3, 4.8, 4);
  const headY = shoulderY - headR * 0.62;
  ctx.beginPath();
  ctx.ellipse(0, headY, headR * 0.82, headR, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ear
  ctx.beginPath();
  ctx.arc(headR * 0.74, headY + 0.6, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Hair / headwear by style
  ctx.fillStyle = look.hair;
  const hs = look.hairStyle;
  if (hs === 0) {
    ctx.beginPath();
    ctx.ellipse(0, headY - headR * 0.46, headR * 0.84, headR * 0.38, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  } else if (hs === 1) {
    ctx.beginPath();
    ctx.ellipse(0, headY - headR * 0.38, headR * 0.88, headR * 0.5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-headR * 0.9, headY - 2, headR * 0.3, headR * 1.5);
    ctx.fillRect(headR * 0.62, headY - 2, headR * 0.28, headR * 1.4);
  } else if (hs === 2) {
    ctx.beginPath();
    ctx.ellipse(0, headY - headR * 0.42, headR * 0.86, headR * 0.4, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, headY - headR * 0.95, headR * 0.34, 0, Math.PI * 2);
    ctx.fill();
  } else if (hs === 3) {
    // Bald with a short beard
    ctx.fillStyle = look.hair;
    ctx.beginPath();
    ctx.ellipse(0, headY + headR * 0.62, headR * 0.55, headR * 0.4, 0, 0, Math.PI);
    ctx.fill();
  } else if (hs === 4) {
    // Headscarf / wrapped band
    ctx.fillStyle = look.accent;
    ctx.beginPath();
    ctx.ellipse(0, headY - headR * 0.34, headR * 0.9, headR * 0.5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-headR * 0.9, headY - headR * 0.34, headR * 1.8, 2.2);
  } else if (hs === 5) {
    // Hood
    ctx.fillStyle = look.coat;
    ctx.beginPath();
    ctx.ellipse(0, headY - headR * 0.18, headR * 1.05, headR * 1.12, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(8, 10, 12, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, headY + 1, headR * 0.78, headR * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Wild / youthful tufts
    ctx.beginPath();
    ctx.ellipse(0, headY - headR * 0.45, headR * 0.86, headR * 0.42, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    for (const off of [-0.5, 0, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(headR * off, headY - headR * 0.8);
      ctx.lineTo(headR * (off + 0.16), headY - headR * 1.15);
      ctx.lineTo(headR * (off + 0.3), headY - headR * 0.78);
      ctx.closePath();
      ctx.fill();
    }
  }

  if (!isLow) {
    // Face: brows, eyes, nose, mouth. Older faces carry lines.
    ctx.fillStyle = '#2a231e';
    const eyeY = headY + 0.4;
    ctx.fillRect(-headR * 0.42, eyeY - 1.7, 2.1, 0.9);
    ctx.fillRect(headR * 0.16, eyeY - 1.7, 2.1, 0.9);
    ctx.fillStyle = look.hair;
    ctx.fillRect(-headR * 0.46, eyeY - 3, 2.7, 0.8);
    ctx.fillRect(headR * 0.12, eyeY - 3, 2.7, 0.8);
    ctx.fillStyle = 'rgba(120, 82, 62, 0.5)';
    ctx.fillRect(-0.7, eyeY + 1.6, 1.6, 1.8);
    ctx.fillStyle = 'rgba(80, 52, 40, 0.75)';
    ctx.fillRect(-2.2, eyeY + headR * 0.62, 4.4, 0.9);
    if (look.age >= 2) {
      ctx.strokeStyle = 'rgba(110, 78, 60, 0.35)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(-headR * 0.5, eyeY + 2.6);
      ctx.lineTo(-headR * 0.3, eyeY + 2.9);
      ctx.moveTo(headR * 0.3, eyeY + 2.9);
      ctx.lineTo(headR * 0.5, eyeY + 2.6);
      ctx.stroke();
    }
    // Blink
    const blink = Math.sin(time * 1.1 + (n.animPhase ?? 0) * 3) > 0.97;
    if (blink) {
      ctx.fillStyle = look.skin;
      ctx.fillRect(-headR * 0.46, eyeY - 1.9, 2.7, 1.3);
      ctx.fillRect(headR * 0.12, eyeY - 1.9, 2.7, 1.3);
    }
  }

  ctx.restore();

  if (!labelState.suppressInWorld) drawPopulationNpcLabels(ctx, n, showTags);
}

/** Name tag and speech bubble in world space (unflipped). Also called from the crisp overlay pass. */
export function drawPopulationNpcLabels(
  ctx: CanvasRenderingContext2D,
  n: NPCEntity,
  showTags = true
): void {
  const look = n.look;
  if (!look) return;
  const H = look.height;
  const tagY = n.y - 58 * H;
  if (showTags && (n.priority ?? 1) >= 2) {
    ctx.font = '500 9px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10, 12, 16, 0.7)';
    ctx.fillText(n.name, n.x + 1, tagY + 1);
    ctx.fillStyle = n.alertTimer && n.alertTimer > 0 ? '#e07a68' : '#efe9dc';
    ctx.fillText(n.name, n.x, tagY);
  }

  const bubble = showTags ? n.bubble : null;
  if (bubble) {
    const bx = n.x;
    const by = tagY - 18 - ((n.priority ?? 1) >= 2 ? 6 : 0);
    ctx.font = '600 9px "Inter", sans-serif';
    const w = Math.min(120, ctx.measureText(bubble).width + 12);
    ctx.fillStyle = 'rgba(12, 15, 19, 0.86)';
    ctx.strokeStyle = 'rgba(232, 223, 200, 0.35)';
    ctx.lineWidth = 1;
    ctx.fillRect(bx - w / 2, by - 11, w, 16);
    ctx.strokeRect(bx - w / 2, by - 11, w, 16);
    ctx.fillStyle = '#f2ede2';
    ctx.textAlign = 'center';
    ctx.fillText(bubble, bx, by + 0.5);
  }
}
