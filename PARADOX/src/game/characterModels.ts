import {
  CharacterPose,
  drawArticulatedArm,
  drawArticulatedLeg,
  drawExpressiveFace,
  drawNeck,
  drawSculptedHead,
} from './characterAnim';
import { CharacterAnimState, EquipmentSlot, FacialExpression } from './types';

/**
 * Playable character body models for the 2D world sprites.
 *
 * Outfits follow the PARADOX character reference sheet (see CHARACTERS.md):
 * - Jon Lee Han: black leather biker jacket worn open over a plain black shirt,
 *   silver zips and pendant, black fingerless gloves, black cargo trousers, boots.
 * - Vivian Smith: dark skin, long black locs in a high ponytail, gold hoops and
 *   necklaces, cream puff-sleeve blouse, fitted black corset vest with gold
 *   buttons, long black skirt with a gold chain belt and gold embroidered hem.
 * - Yu Van Goh: white high-collar tunic with frog-clasp buttons, white sash belt
 *   with hanging tails, baggy white trousers, pale boots and gloves. Short black hair is kept.
 *
 * Stats, equipment rules, rigs, animation poses and VFX are unchanged; only the
 * drawn outfits, skin and hair follow the sheet.
 */

/** === 1. JON LEE HAN — The Son of Good • The Forsaken Paradox === */
export function renderJonModel(
  ctx: CanvasRenderingContext2D,
  pose: CharacterPose,
  eq: Record<EquipmentSlot, string>,
  expr: FacialExpression,
  time: number,
  pressure: number,
  flash: boolean,
  anim: CharacterAnimState
): void {
  const bob = pose.bodyBob;
  const sway = pose.coatSway;
  const heavyCoat = eq.garment === 'eq_jon_coat_heavy';
  const hasBlade = eq.weapon === 'eq_jon_blade';
  const highPressure = pressure > 48;
  const twist = pose.torsoTwist * 2.2;

  const leatherL = heavyCoat ? '#24272e' : '#1f2229';
  const leatherR = heavyCoat ? '#181a20' : '#15171c';
  const leatherHi = heavyCoat ? '#2d313a' : '#282c35';
  const zip = highPressure ? '#e07a68' : '#bfc7d2';
  const shirt = '#121317';
  const glove = '#17191e';
  const hemY = heavyCoat ? -4.5 : -11.5;

  // Back jacket tail behind the legs
  ctx.fillStyle = flash ? '#fff' : leatherR;
  ctx.beginPath();
  ctx.moveTo(-12.4, -25 + bob);
  ctx.lineTo(12.4, -25 + bob);
  ctx.lineTo((heavyCoat ? 16.2 : 14.6) + sway * 0.85, hemY - 1 + bob * 0.35);
  ctx.lineTo(sway * 0.6, -13 + bob * 0.35);
  ctx.lineTo(-(heavyCoat ? 16.2 : 14.6) + sway * 0.85, hemY - 1 + bob * 0.35);
  ctx.closePath();
  ctx.fill();

  // Black cargo trousers and black boots
  drawArticulatedLeg(ctx, -5.2, -21 + bob * 0.45, pose.leftLegSwing, pose.leftFootLift, 5.6, '#191b20', '#0c0d10', pose.lookX, flash);
  drawArticulatedLeg(ctx, 5.2, -21 + bob * 0.45, pose.rightLegSwing, pose.rightFootLift, 5.6, '#14161a', '#0c0d10', pose.lookX, flash);

  // Cargo thigh pockets with a thin pale seam
  if (!flash) {
    ctx.fillStyle = '#23262d';
    ctx.fillRect(-8.6, -16.4 + bob * 0.45, 5.4, 5.4);
    ctx.fillStyle = '#1d2026';
    ctx.fillRect(3.2, -16.4 + bob * 0.45, 5.4, 5.4);
    ctx.fillStyle = 'rgba(208, 216, 228, 0.2)';
    ctx.fillRect(-8.6, -16.4 + bob * 0.45, 5.4, 1.0);
    ctx.fillRect(3.2, -16.4 + bob * 0.45, 5.4, 1.0);
  }

  // Plain black shirt visible through the open jacket
  ctx.fillStyle = flash ? '#fff' : shirt;
  ctx.beginPath();
  ctx.moveTo(-8.6 + twist * 0.5, -40 + bob);
  ctx.lineTo(8.6 + twist * 0.5, -40 + bob);
  ctx.lineTo(7.2 + twist * 0.4, -20 + bob * 0.5);
  ctx.lineTo(-7.2 + twist * 0.4, -20 + bob * 0.5);
  ctx.closePath();
  ctx.fill();
  if (!flash) {
    ctx.fillStyle = '#1b1e24';
    ctx.beginPath();
    ctx.moveTo(-2.6 + twist * 0.5, -39 + bob);
    ctx.lineTo(2.6 + twist * 0.5, -39 + bob);
    ctx.lineTo(2.0 + twist * 0.4, -22 + bob * 0.5);
    ctx.lineTo(-2.0 + twist * 0.4, -22 + bob * 0.5);
    ctx.closePath();
    ctx.fill();
  }

  // Black belt with a silver buckle
  if (!flash) {
    ctx.fillStyle = '#0d0e12';
    ctx.fillRect(-9.6, -23.6 + bob, 19.2, 3.0);
    if (!pose.facingBack) {
      ctx.fillStyle = '#c9d0da';
      ctx.fillRect(-2.4, -24.1 + bob, 4.8, 3.8);
      ctx.fillStyle = '#2a2d34';
      ctx.fillRect(-0.9, -23.1 + bob, 1.8, 1.8);
    }
  }

  // Open black leather jacket
  if (pose.facingBack) {
    ctx.fillStyle = flash ? '#fff' : leatherL;
    ctx.beginPath();
    ctx.moveTo(-14.4, -39.8 + bob);
    ctx.lineTo(14.4, -39.8 + bob);
    ctx.lineTo((heavyCoat ? 16.2 : 14.2) + sway * 0.6, hemY + bob * 0.4);
    ctx.lineTo(-(heavyCoat ? 16.2 : 14.2) + sway * 0.6, hemY + bob * 0.4);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = leatherR;
      ctx.beginPath();
      ctx.moveTo(1.2, -39.8 + bob);
      ctx.lineTo(14.4, -39.8 + bob);
      ctx.lineTo((heavyCoat ? 16.2 : 14.2) + sway * 0.6, hemY + bob * 0.4);
      ctx.lineTo(1.0 + sway * 0.3, hemY + bob * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = highPressure ? 'rgba(224, 122, 104, 0.75)' : 'rgba(200, 208, 220, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -39 + bob);
      ctx.lineTo(sway * 0.3, hemY + 1 + bob * 0.4);
      ctx.moveTo(-12.6, -35 + bob);
      ctx.lineTo(12.6, -35 + bob);
      ctx.stroke();
    }
  } else {
    // Left and right open panels
    ctx.fillStyle = flash ? '#fff' : leatherL;
    ctx.beginPath();
    ctx.moveTo(-14.6 + twist * 0.4, -39.5 + bob);
    ctx.lineTo(-4.6 + twist * 0.6, -40.2 + bob);
    ctx.lineTo(-5.2 + twist * 0.4, hemY + bob * 0.5);
    ctx.lineTo(-14.2 + sway * 0.45, hemY + bob * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = flash ? '#fff' : leatherR;
    ctx.beginPath();
    ctx.moveTo(4.6 + twist * 0.6, -40.2 + bob);
    ctx.lineTo(14.6 + twist * 0.4, -39.5 + bob);
    ctx.lineTo(14.2 + sway * 0.45, hemY + bob * 0.5);
    ctx.lineTo(5.2 + twist * 0.4, hemY + bob * 0.5);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      // Notched leather lapels
      ctx.fillStyle = leatherHi;
      ctx.beginPath();
      ctx.moveTo(-4.4 + twist * 0.6, -40.4 + bob);
      ctx.lineTo(-9.4 + twist * 0.4, -34.4 + bob);
      ctx.lineTo(-5.6 + twist * 0.5, -32.6 + bob);
      ctx.lineTo(-3.4 + twist * 0.5, -35.6 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4.4 + twist * 0.6, -40.4 + bob);
      ctx.lineTo(9.4 + twist * 0.4, -34.4 + bob);
      ctx.lineTo(5.6 + twist * 0.5, -32.6 + bob);
      ctx.lineTo(3.4 + twist * 0.5, -35.6 + bob);
      ctx.closePath();
      ctx.fill();
      // Silver zip teeth along both open edges, with a pull at the right chest
      ctx.strokeStyle = zip;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-5.0 + twist * 0.5, -39.2 + bob);
      ctx.lineTo(-5.4 + twist * 0.4, hemY + 1 + bob * 0.5);
      ctx.moveTo(5.0 + twist * 0.5, -39.2 + bob);
      ctx.lineTo(5.4 + twist * 0.4, hemY + 1 + bob * 0.5);
      ctx.stroke();
      ctx.fillStyle = zip;
      ctx.fillRect(3.6 + twist * 0.6, -34.8 + bob, 1.6, 2.6);
      // Diagonal chest zip on the left panel
      ctx.strokeStyle = highPressure ? 'rgba(224, 122, 104, 0.8)' : 'rgba(191, 199, 210, 0.7)';
      ctx.beginPath();
      ctx.moveTo(-12.2 + twist * 0.4, -33.4 + bob);
      ctx.lineTo(-8.4 + twist * 0.5, -27.0 + bob);
      ctx.stroke();
      // Leather sheen on the lit shoulder
      ctx.strokeStyle = 'rgba(196, 206, 220, 0.26)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-13.8 + twist * 0.4, -38.2 + bob);
      ctx.lineTo(-11.2 + twist * 0.4, -30.0 + bob);
      ctx.stroke();
    }
  }

  // Silver pendant on a chain in the open collar. Drawn after the heavy-coat
  // mantle so the keepsake tag stays visible while that garment is equipped.
  if (!flash && !pose.facingBack) {
    ctx.strokeStyle = '#c8cfd9';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-3.0, -38.6 + bob);
    ctx.lineTo(0, -32.6 + bob);
    ctx.lineTo(3.0, -38.6 + bob);
    ctx.stroke();
    if (eq.keepsake === 'eq_jon_pendant') {
      ctx.fillStyle = '#e2e7ee';
      ctx.fillRect(-1.5, -32.8 + bob, 3.0, 4.2);
      ctx.fillStyle = '#9fa8b4';
      ctx.fillRect(0.4, -31.8 + bob, 1.6, 3.0);
    }
  }

  // Heavy leather coat upgrade: reinforced shoulder mantle and silver stitching
  if (heavyCoat && !flash) {
    ctx.fillStyle = '#2b2f37';
    ctx.beginPath();
    ctx.moveTo(-16.2, -35.5 + bob);
    ctx.lineTo(-10.2, -41.8 + bob);
    ctx.lineTo(10.2, -41.8 + bob);
    ctx.lineTo(16.2, -35.5 + bob);
    ctx.lineTo(13.2, -31.5 + bob);
    ctx.lineTo(-13.2, -31.5 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = highPressure ? '#e07a68' : '#c3cad5';
    ctx.lineWidth = 1.0;
    ctx.setLineDash([2.6, 2.4]);
    ctx.beginPath();
    ctx.moveTo(-12.6, -33.4 + bob);
    ctx.lineTo(12.6, -33.4 + bob);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Turned-up leather collar
  ctx.fillStyle = flash ? '#fff' : heavyCoat ? '#282c34' : '#21242b';
  ctx.beginPath();
  if (pose.facingBack) {
    ctx.moveTo(-9.6, -42.8 + bob);
    ctx.lineTo(9.6, -42.8 + bob);
    ctx.lineTo(10.4, -37.6 + bob);
    ctx.lineTo(-10.4, -37.6 + bob);
    ctx.closePath();
  } else {
    ctx.moveTo(-9.8, -37.4 + bob);
    ctx.lineTo(-8.2, -43.4 + bob);
    ctx.lineTo(-4.2, -40.2 + bob);
    ctx.lineTo(4.2, -40.2 + bob);
    ctx.lineTo(8.2, -43.4 + bob);
    ctx.lineTo(9.8, -37.4 + bob);
    ctx.lineTo(5.6, -39.0 + bob);
    ctx.lineTo(-5.6, -39.0 + bob);
    ctx.closePath();
  }
  ctx.fill();

  // Neck
  drawNeck(ctx, -39.5 + bob, -50.5 + bob, 3.4, '#e6ccb5', '#c4a38a', flash);

  // Leather sleeves with black fingerless gloves
  drawArticulatedArm(ctx, -12.6, -36.5 + bob, pose.leftHandX, pose.leftHandY, 4.9, leatherL, glove, -2.4, flash, '#20232a');
  drawArticulatedArm(ctx, 12.6, -36.5 + bob, pose.rightHandX, pose.rightHandY, 4.9, leatherR, glove, 2.4, flash, '#20232a');

  // Dynamic Weapon Rendering (Jon)
  if (!flash) {
    if (hasBlade) {
      // Split-Edge Shortblade: steel blade + faint doubled second-timeline ghost edge
      ctx.save();
      ctx.translate(pose.rightHandX, pose.rightHandY);
      ctx.rotate(pose.weaponAngle);
      ctx.strokeStyle = highPressure ? 'rgba(224,122,104,0.65)' : 'rgba(216,224,235,0.42)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(3, -3.2);
      ctx.lineTo(24, -3.2);
      ctx.stroke();
      ctx.fillStyle = '#cfd5dc';
      ctx.beginPath();
      ctx.moveTo(2, -2.1);
      ctx.lineTo(20, -2.1);
      ctx.lineTo(26, 0);
      ctx.lineTo(20, 2.1);
      ctx.lineTo(2, 1.8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7e8794';
      ctx.fillRect(2, 0, 18, 1.8);
      ctx.fillStyle = '#25282e';
      ctx.fillRect(0, -4.5, 2.6, 9);
      ctx.fillRect(-4, -1.6, 4.5, 3.2);
      ctx.restore();
    } else {
      // Wrapped Iron Knuckles on both gloved fists
      ctx.fillStyle = '#565c68';
      ctx.fillRect(pose.rightHandX - 2.6, pose.rightHandY - 1.6, 5.4, 2.6);
      ctx.fillRect(pose.leftHandX - 2.6, pose.leftHandY - 1.6, 5.4, 2.6);
      if (anim === 'attack' || highPressure) {
        ctx.strokeStyle = '#e07a68';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(pose.rightHandX, pose.rightHandY, 5.2, pose.weaponAngle - 0.9, pose.weaponAngle + 0.9);
        ctx.stroke();
      }
    }
  }

  // Sculpted head + messy black hair
  ctx.save();
  ctx.translate(0, -51 + bob);
  ctx.rotate(pose.headTilt);

  // Back hair silhouette
  ctx.fillStyle = flash ? '#fff' : '#101216';
  ctx.beginPath();
  ctx.moveTo(-9.2, -1);
  ctx.lineTo(-8.4, -8.5);
  ctx.lineTo(8.4, -8.5);
  ctx.lineTo(9.2, -1);
  ctx.lineTo(7.8, 6.2);
  ctx.lineTo(-7.8, 6.2);
  ctx.closePath();
  ctx.fill();

  drawSculptedHead(ctx, 0, 7.9, 9.0, '#e6ccb5', '#caa88f', '#101216', flash, 0.72);

  if (!pose.facingBack && !flash) {
    drawExpressiveFace(
      ctx,
      0,
      pose.gazeX,
      expr,
      time,
      {
        eyeColor: '#2a201c',
        browColor: '#15171c',
        eyeWidth: 2.8,
        eyeHeight: 1.9,
        eyeSpacing: 2.9,
        blinkOffset: 0.3,
        mouthTone: 'rgba(62, 42, 34, 0.62)',
      },
      pressure > 62 ? '#d96a57' : undefined
    );
  }

  // Layered faceted black hair crown & side bangs
  ctx.fillStyle = flash ? '#fff' : '#171a20';
  const hs = pose.hairSway * 0.35;
  ctx.beginPath();
  if (pose.facingBack) {
    ctx.moveTo(-9.5, 4);
    ctx.lineTo(-9.8, -7);
    ctx.lineTo(-2, -12.2);
    ctx.lineTo(8.2, -10.2);
    ctx.lineTo(9.8, 4);
    ctx.lineTo(3, 6.8);
    ctx.lineTo(-3, 6.8);
  } else {
    ctx.moveTo(-9.6, 1.5);
    ctx.lineTo(-9.2, -7.8);
    ctx.lineTo(-1.5, -12.4);
    ctx.lineTo(7.8, -10.0);
    ctx.lineTo(9.8, 1.0);
    ctx.lineTo(7.2 + hs, -3.6);
    ctx.lineTo(2.4 + hs, -6.2);
    ctx.lineTo(-1.8 + hs, -2.2); // signature angled forelock over brow
    ctx.lineTo(-5.6 + hs, -5.0);
  }
  ctx.closePath();
  ctx.fill();

  // Hair sheen plane
  if (!flash) {
    ctx.fillStyle = '#2b303a';
    ctx.beginPath();
    ctx.moveTo(-7.2, -6.5);
    ctx.lineTo(-1.5, -11.4);
    ctx.lineTo(4.2, -8.8);
    ctx.lineTo(-2.2, -6.4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** === 3. VIVIAN SMITH — The Auroral Witness • The Wound of Wisdom === */
export function renderVivianModel(
  ctx: CanvasRenderingContext2D,
  pose: CharacterPose,
  eq: Record<EquipmentSlot, string>,
  expr: FacialExpression,
  time: number,
  flash: boolean,
  anim: CharacterAnimState
): void {
  const bob = pose.bodyBob;
  const sway = pose.coatSway;
  const hasCaliper = eq.weapon === 'eq_viv_compass_rod';
  const hasLens = eq.keepsake === 'eq_viv_lens';

  const skin = '#7a4d38';
  const skinSh = '#5c3827';
  const hair = '#0e0f13';
  const hairHi = '#232632';
  const dressL = '#1c1d24';
  const dressR = '#131419';
  const cream = '#efe4cd';
  const creamSh = '#d6c5a6';
  const gold = '#d9b45a';
  const goldHi = '#f3d98a';
  const goldSh = '#a8823a';

  // Long black locs in a high ponytail, hanging behind the shoulders and waist
  const hs = pose.hairSway * 0.6 + sway * 0.4;
  const locRootY = -48 + bob;
  ctx.lineCap = 'round';
  const strands: Array<[number, number, number, number, number]> = [
    // rootX, rootY, endX, endY, width
    [3.2, locRootY - 8, 7.6 + hs, -27 + bob * 0.5, 3.2],
    [4.4, locRootY - 6, 10.4 + hs, -24 + bob * 0.5, 3.0],
    [2.4, locRootY - 5, 5.2 + hs * 0.8, -22 + bob * 0.5, 2.8],
    [5.0, locRootY - 4, 12.4 + hs, -29 + bob * 0.5, 2.6],
    [1.8, locRootY - 3, 8.2 + hs, -19.5 + bob * 0.4, 2.4],
  ];
  const drawLocs = () => {
    for (let i = 0; i < strands.length; i++) {
      const [rx, ry, ex, ey, w] = strands[i];
      ctx.strokeStyle = flash ? '#fff' : i % 2 === 0 ? hair : '#171922';
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.quadraticCurveTo(rx + 4.2 + hs * 0.4, (ry + ey) * 0.5, ex, ey);
      ctx.stroke();
      // Small loc bead highlight
      if (!flash) {
        ctx.fillStyle = hairHi;
        ctx.beginPath();
        ctx.arc(ex - 0.4, ey + 0.6, w * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  // In front view the locs hang behind the shoulders. In back view they are
  // drawn again over the back below, so the ponytail is not hidden.
  drawLocs();

  // Legs hidden under the long skirt; dark shoes peek out at the floor
  drawArticulatedLeg(ctx, -3.6, -18 + bob * 0.3, pose.leftLegSwing * 0.35, pose.leftFootLift * 0.3, 3.2, '#1a1418', '#121014', pose.lookX, flash);
  drawArticulatedLeg(ctx, 3.6, -18 + bob * 0.3, pose.rightLegSwing * 0.35, pose.rightFootLift * 0.3, 3.2, '#161216', '#121014', pose.lookX, flash);

  // Long black skirt with a lit left plane and shaded right plane
  const skirtHem = -4.5 + bob * 0.3;
  ctx.fillStyle = flash ? '#fff' : dressL;
  ctx.beginPath();
  ctx.moveTo(-7.6, -25.5 + bob);
  ctx.lineTo(0.8, -25.5 + bob);
  ctx.lineTo(1.2 + sway * 0.3, skirtHem);
  ctx.lineTo(-15.4 + sway * 0.6, skirtHem);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = flash ? '#fff' : dressR;
  ctx.beginPath();
  ctx.moveTo(0.8, -25.5 + bob);
  ctx.lineTo(7.6, -25.5 + bob);
  ctx.lineTo(15.4 + sway * 0.6, skirtHem);
  ctx.lineTo(1.2 + sway * 0.3, skirtHem);
  ctx.closePath();
  ctx.fill();

  if (!flash) {
    // Skirt folds
    ctx.strokeStyle = 'rgba(214, 198, 160, 0.16)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-3.4, -24.5 + bob);
    ctx.lineTo(-6.8 + sway * 0.3, skirtHem + 2.6);
    ctx.moveTo(3.8, -24.5 + bob);
    ctx.lineTo(6.4 + sway * 0.3, skirtHem + 2.6);
    ctx.stroke();
    // Gold embroidered hem: band, zigzag and diamond studs
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-13.4 + sway * 0.5, skirtHem - 2.2);
    ctx.lineTo(13.4 + sway * 0.5, skirtHem - 2.2);
    ctx.stroke();
    ctx.strokeStyle = goldSh;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const px = -11.2 + i * 2.24 + sway * 0.45;
      const py = i % 2 === 0 ? skirtHem - 3.6 : skirtHem - 5.6;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = goldHi;
    for (const gx of [-9.6, -4.8, 0, 4.8, 9.6]) {
      ctx.beginPath();
      ctx.arc(gx + sway * 0.45, skirtHem - 5.6, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cream blouse torso (puff-sleeve blouse under the black vest)
  if (!pose.facingBack) {
    ctx.fillStyle = flash ? '#fff' : cream;
    ctx.beginPath();
    ctx.moveTo(-9.0, -39 + bob);
    ctx.lineTo(0, -38.4 + bob);
    ctx.lineTo(9.0, -39 + bob);
    ctx.lineTo(8.0, -29 + bob);
    ctx.lineTo(-8.0, -29 + bob);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = creamSh;
      ctx.beginPath();
      ctx.moveTo(1.0, -38.6 + bob);
      ctx.lineTo(9.0, -39 + bob);
      ctx.lineTo(8.0, -29 + bob);
      ctx.lineTo(1.0, -29 + bob);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Fitted black corset vest with sweetheart neckline and gold buttons
  ctx.fillStyle = flash ? '#fff' : dressL;
  ctx.beginPath();
  ctx.moveTo(-8.8, -36.8 + bob);
  ctx.lineTo(-3.6, -35.0 + bob);
  ctx.lineTo(-2.2, -36.0 + bob);
  ctx.lineTo(0, -34.4 + bob);
  ctx.lineTo(2.2, -36.0 + bob);
  ctx.lineTo(3.6, -35.0 + bob);
  ctx.lineTo(8.8, -36.8 + bob);
  ctx.lineTo(7.6, -24.6 + bob);
  ctx.lineTo(-7.6, -24.6 + bob);
  ctx.closePath();
  ctx.fill();
  if (!flash) {
    ctx.fillStyle = dressR;
    ctx.beginPath();
    ctx.moveTo(0.6, -34.6 + bob);
    ctx.lineTo(8.8, -36.8 + bob);
    ctx.lineTo(7.6, -24.6 + bob);
    ctx.lineTo(0.6, -24.6 + bob);
    ctx.closePath();
    ctx.fill();
    // Corset boning lines
    ctx.strokeStyle = 'rgba(232, 223, 200, 0.12)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-3.6, -34.4 + bob);
    ctx.lineTo(-3.2, -25.2 + bob);
    ctx.moveTo(3.6, -34.4 + bob);
    ctx.lineTo(3.2, -25.2 + bob);
    ctx.stroke();
    // Gold buttons down the centre (front of the vest only)
    if (!pose.facingBack) {
      for (const by of [-32.2, -30.2, -28.2, -26.2]) {
        ctx.fillStyle = gold;
        ctx.beginPath();
        ctx.arc(0, by + bob, 1.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = goldHi;
        ctx.fillRect(-0.4, by - 0.5 + bob, 0.8, 0.8);
      }
    }
    // Shoulder straps
    ctx.fillStyle = dressL;
    ctx.beginPath();
    ctx.moveTo(-7.6, -36.4 + bob);
    ctx.lineTo(-6.2, -39.2 + bob);
    ctx.lineTo(-4.8, -38.8 + bob);
    ctx.lineTo(-6.4, -36.0 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(7.6, -36.4 + bob);
    ctx.lineTo(6.2, -39.2 + bob);
    ctx.lineTo(4.8, -38.8 + bob);
    ctx.lineTo(6.4, -36.0 + bob);
    ctx.closePath();
    ctx.fill();
  }

  // Gold chain belt with a hanging loop
  if (!flash) {
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8.0, -24.4 + bob);
    ctx.quadraticCurveTo(0, -22.8 + bob, 8.0, -24.4 + bob);
    ctx.stroke();
    ctx.strokeStyle = goldHi;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-3.4, -23.6 + bob);
    ctx.quadraticCurveTo(-5.2, -20.6 + bob, -3.2, -17.8 + bob);
    ctx.stroke();
    ctx.fillStyle = goldHi;
    ctx.beginPath();
    ctx.arc(-3.2, -17.6 + bob, 1.1, 0, Math.PI * 2);
    ctx.fill();
    // Gold necklace over the cream neckline
    if (!pose.facingBack) {
      ctx.strokeStyle = goldHi;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-4.6 + pose.lookX * 1.2, -38.6 + bob);
      ctx.lineTo(0, -35.8 + bob);
      ctx.lineTo(4.6 + pose.lookX * 1.2, -38.6 + bob);
      ctx.stroke();
      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.arc(0, -35.6 + bob, 1.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Bare dark forearms with gold bangles, under cream puff sleeves
  drawArticulatedArm(ctx, -10.2, -34.2 + bob, pose.leftHandX, pose.leftHandY, 3.2, skin, skin, -1.8, flash);
  drawArticulatedArm(ctx, 10.2, -34.2 + bob, pose.rightHandX, pose.rightHandY, 3.2, skin, skin, 1.8, flash);
  if (!flash) {
    for (const [shX, handX, handY] of [
      [-10.2, pose.leftHandX, pose.leftHandY],
      [10.2, pose.rightHandX, pose.rightHandY],
    ]) {
      const bx = shX + (handX - shX) * 0.8;
      const by = -34.2 + bob + (handY - (-34.2 + bob)) * 0.8;
      ctx.fillStyle = gold;
      ctx.fillRect(bx - 2.0, by - 1.8, 4.0, 1.5);
      ctx.fillStyle = goldSh;
      ctx.fillRect(bx - 2.0, by - 0.1, 4.0, 1.2);
    }
  }
  // Cream puff sleeves at the shoulders with a gathered band
  for (const side of [-1, 1]) {
    const px = side * 10.6;
    const py = -35.2 + bob;
    ctx.fillStyle = flash ? '#fff' : cream;
    ctx.beginPath();
    ctx.ellipse(px, py, 4.6, 5.0, side * 0.16, 0, Math.PI * 2);
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = creamSh;
      ctx.beginPath();
      ctx.ellipse(px + side * 1.0, py + 1.3, 3.0, 3.4, side * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = goldSh;
      ctx.fillRect(px - 2.6, py + 3.4, 5.2, 1.2);
    }
  }

  // Keepsake: Auroral Collar Brooch or Cracked Horizon Lens on the chest
  if (!flash && !pose.facingBack) {
    if (hasLens) {
      ctx.fillStyle = '#b7f5ef';
      ctx.beginPath();
      ctx.arc(-5.0, -31.4 + bob, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = gold;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.strokeStyle = '#b7a9f2';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-6.4, -32.4 + bob);
      ctx.lineTo(-3.6, -30.2 + bob);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#6ad9cf';
      ctx.beginPath();
      ctx.moveTo(-5.0, -33.6 + bob);
      ctx.lineTo(-2.8, -31.4 + bob);
      ctx.lineTo(-5.0, -29.2 + bob);
      ctx.lineTo(-7.2, -31.4 + bob);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Back view: the hanging locs fall over the back of the vest and skirt
  if (pose.facingBack) drawLocs();

  // Neck
  drawNeck(ctx, -37.5 + bob, -47.8 + bob, 2.9, skin, skinSh, flash);

  // Dynamic Weapon Rendering (Vivian)
  if (!flash) {
    ctx.save();
    ctx.translate(pose.rightHandX, pose.rightHandY);
    ctx.rotate(pose.weaponAngle);
    if (hasCaliper) {
      // Refracted Brass Caliper: twin curved brass prongs framing a suspended auroral prism
      ctx.strokeStyle = '#d8bc7e';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-3, 0);
      ctx.lineTo(10, 0);
      ctx.moveTo(9, 0);
      ctx.lineTo(20, -4.5);
      ctx.lineTo(24, -1.8);
      ctx.moveTo(9, 0);
      ctx.lineTo(20, 4.5);
      ctx.lineTo(24, 1.8);
      ctx.stroke();
      ctx.fillStyle = anim === 'ability' ? '#e8fffc' : '#6ad9cf';
      ctx.beginPath();
      ctx.moveTo(19, -2.6);
      ctx.lineTo(22.5, 0);
      ctx.lineTo(19, 2.6);
      ctx.lineTo(15.5, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      // Glass Surveyor's Stylus: brass grip + faceted translucent crystal tip
      ctx.strokeStyle = '#bfa268';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-3, 0);
      ctx.lineTo(7, 0);
      ctx.stroke();
      ctx.fillStyle = '#9bf2ea';
      ctx.beginPath();
      ctx.moveTo(7, -1.6);
      ctx.lineTo(21, 0);
      ctx.lineTo(7, 1.6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Head: dark skin, black locs crown and high ponytail knot
  ctx.save();
  ctx.translate(0, -48.5 + bob);
  ctx.rotate(pose.headTilt);

  drawSculptedHead(ctx, 0, 7.2, 8.5, skin, skinSh, '#0c0d11', flash, 0.68);

  if (!pose.facingBack && !flash) {
    drawExpressiveFace(ctx, 0, pose.gazeX, expr, time, {
      eyeColor: '#2b1c15',
      browColor: '#111218',
      eyeWidth: 2.8,
      eyeHeight: 2.0,
      eyeSpacing: 2.7,
      blinkOffset: 1.7,
      scleraColor: 'rgba(250, 246, 238, 0.92)',
      mouthTone: 'rgba(70, 36, 28, 0.7)',
    });
    // Subtle auroral eye reflection while activating Choice-Sight
    if (anim === 'ability') {
      ctx.fillStyle = '#b7fff8';
      ctx.fillRect(pose.gazeX - 3.6, -0.5, 1.8, 1.1);
      ctx.fillRect(pose.gazeX + 1.8, -0.5, 1.8, 1.1);
    }
  }

  // Black locs crown with a centre part and a high ponytail knot
  ctx.fillStyle = flash ? '#fff' : hair;
  ctx.beginPath();
  if (pose.facingBack) {
    ctx.moveTo(-9.0, 3.8);
    ctx.lineTo(-8.8, -7.4);
    ctx.lineTo(0, -11.2);
    ctx.lineTo(8.8, -7.4);
    ctx.lineTo(9.0, 3.8);
    ctx.lineTo(0, 6.4);
  } else {
    ctx.moveTo(-8.9, 2.6);
    ctx.lineTo(-8.6, -7.2);
    ctx.lineTo(-4.6, -10.6);
    ctx.lineTo(0, -11.6);
    ctx.lineTo(4.6, -10.6);
    ctx.lineTo(8.6, -7.2);
    ctx.lineTo(8.9, 2.6);
    ctx.lineTo(6.6, -4.2);
    ctx.lineTo(2.8, -6.4);
    ctx.lineTo(-1.0, -5.0);
    ctx.lineTo(-5.2, -6.0);
    ctx.lineTo(-7.0, 0.8);
  }
  ctx.closePath();
  ctx.fill();

  if (!flash) {
    // Loc ridges from the crown, gathered at the pony knot
    ctx.strokeStyle = hairHi;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-5.4, -8.0);
    ctx.lineTo(-2.2, -10.4);
    ctx.moveTo(5.4, -8.0);
    ctx.lineTo(2.2, -10.4);
    ctx.moveTo(0, -6.6);
    ctx.lineTo(0, -10.6);
    ctx.stroke();
    // High ponytail knot at the crown back
    ctx.fillStyle = hairHi;
    ctx.beginPath();
    ctx.ellipse(1.0, -9.8, 2.9, 2.4, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.ellipse(1.4, -9.4, 1.6, 1.3, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Gold hoop earrings
    if (!pose.facingBack) {
      ctx.strokeStyle = gold;
      ctx.lineWidth = 1.2;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * 7.8 + pose.gazeX * 0.6, 1.6, 1.9, 2.4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/** === 2. YU VAN GOH — The One Who Holds Nothing • The Key to Everything === */
export function renderYuModel(
  ctx: CanvasRenderingContext2D,
  pose: CharacterPose,
  eq: Record<EquipmentSlot, string>,
  expr: FacialExpression,
  time: number,
  flash: boolean,
  anim: CharacterAnimState
): void {
  const bob = pose.bodyBob;
  const sway = pose.coatSway;
  const hasRing = eq.weapon === 'eq_yu_ring';

  // White clothing (canon): ivory lit planes and warm grey shaded planes so the
  // silhouette still reads on pale ground.
  const tunicL = '#ecebe4';
  const tunicR = '#cfcabd';
  const tunicHi = '#f8f6ef';
  const sash = '#e2ded2';
  const sashSh = '#bdb7a8';
  const sashHi = '#f6f3ea';
  const frog = '#9a7b45';
  const frogHi = '#c9a86a';
  const glove = '#d9d5ca';
  const skin = '#e5d4c3';
  const skinSh = '#cbb7a4';

  // Baggy white trousers and pale boots
  drawArticulatedLeg(ctx, -4.6, -20.5 + bob * 0.3, pose.leftLegSwing, pose.leftFootLift, 5.9, '#e4e1d8', '#c4bfb2', pose.lookX, flash);
  drawArticulatedLeg(ctx, 4.6, -20.5 + bob * 0.3, pose.rightLegSwing, pose.rightFootLift, 5.9, '#d3cec1', '#c4bfb2', pose.lookX, flash);

  // White tunic: lit left plane and shaded right plane, hem above the baggy trousers
  const hemY = -16.5 + bob * 0.3;
  ctx.fillStyle = flash ? '#fff' : tunicL;
  ctx.beginPath();
  ctx.moveTo(-10.8, -43 + bob);
  ctx.lineTo(1.2, -43 + bob);
  ctx.lineTo(1.4 + sway * 0.25, hemY);
  ctx.lineTo(-11.6 + sway * 0.4, hemY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = flash ? '#fff' : tunicR;
  ctx.beginPath();
  ctx.moveTo(1.2, -43 + bob);
  ctx.lineTo(10.8, -43 + bob);
  ctx.lineTo(11.6 + sway * 0.4, hemY);
  ctx.lineTo(1.4 + sway * 0.25, hemY);
  ctx.closePath();
  ctx.fill();

  if (!flash) {
    // Side vent and hem trim
    ctx.strokeStyle = '#b9b3a4';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-9.2 + sway * 0.4, hemY);
    ctx.lineTo(-9.2 + sway * 0.4, hemY - 3.4);
    ctx.moveTo(9.2 + sway * 0.4, hemY);
    ctx.lineTo(9.2 + sway * 0.4, hemY - 3.4);
    ctx.stroke();
  }

  // Center placket with frog-clasp buttons (front view)
  const twist = pose.torsoTwist * 1.6;
  if (!pose.facingBack && !flash) {
    ctx.fillStyle = '#dedad0';
    ctx.beginPath();
    ctx.moveTo(-2.3 + twist * 0.5, -42 + bob);
    ctx.lineTo(2.3 + twist * 0.5, -42 + bob);
    ctx.lineTo(2.0 + twist * 0.3, -27.5 + bob);
    ctx.lineTo(-2.0 + twist * 0.3, -27.5 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = frog;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(twist * 0.4, -41.6 + bob);
    ctx.lineTo(twist * 0.3, -27.8 + bob);
    ctx.stroke();
    for (const fy of [-39.2, -35.6, -32.0]) {
      const y = fy + bob;
      // Frog bar, end knots and centre loop
      ctx.strokeStyle = frog;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-4.6 + twist * 0.4, y);
      ctx.quadraticCurveTo(0 + twist * 0.4, y - 1.2, 4.6 + twist * 0.4, y);
      ctx.stroke();
      ctx.fillStyle = frogHi;
      ctx.beginPath();
      ctx.arc(-4.5 + twist * 0.4, y, 1.25, 0, Math.PI * 2);
      ctx.arc(4.5 + twist * 0.4, y, 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = frog;
      ctx.fillRect(-0.7 + twist * 0.4, y - 1.3, 1.4, 2.4);
    }
  } else if (pose.facingBack && !flash) {
    // Centre back seam
    ctx.strokeStyle = 'rgba(120, 112, 98, 0.28)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(0, -43 + bob);
    ctx.lineTo(sway * 0.25, hemY + 1);
    ctx.stroke();
  }

  // Dark waist sash with knot and hanging tails
  ctx.fillStyle = flash ? '#fff' : sash;
  ctx.fillRect(-10.8, -28.4 + bob, 21.6, 3.8);
  if (!flash) {
    ctx.fillStyle = sashHi;
    ctx.fillRect(-10.8, -28.4 + bob, 21.6, 0.9);
    ctx.fillStyle = sashSh;
    ctx.fillRect(-10.8, -25.5 + bob, 21.6, 0.9);
    // Hanging sash tails
    ctx.fillStyle = sway > 0 ? sash : sashSh;
    ctx.beginPath();
    ctx.moveTo(-7.0, -26.4 + bob);
    ctx.lineTo(-4.8, -26.4 + bob);
    ctx.lineTo(-3.4 + sway * 0.3, -13.4 + bob * 0.3);
    ctx.lineTo(-5.8 + sway * 0.3, -14.2 + bob * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = sash;
    ctx.beginPath();
    ctx.moveTo(-5.6, -26.2 + bob);
    ctx.lineTo(-3.8, -26.2 + bob);
    ctx.lineTo(-2.6 + sway * 0.25, -17.4 + bob * 0.3);
    ctx.lineTo(-4.4 + sway * 0.25, -17.8 + bob * 0.3);
    ctx.closePath();
    ctx.fill();
    // Knot
    ctx.fillStyle = sashHi;
    ctx.beginPath();
    ctx.ellipse(-5.9, -26.6 + bob, 2.5, 2.1, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sashSh;
    ctx.beginPath();
    ctx.ellipse(-5.9, -26.4 + bob, 1.0, 0.9, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Blank Key-Blank (smooth toothless metal key) hanging from the sash
  if (!flash && eq.keepsake === 'eq_yu_key') {
    ctx.strokeStyle = '#8c8678';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(7.4, -24.4 + bob, 1.8, 0, Math.PI * 2);
    ctx.moveTo(7.4, -22.6 + bob);
    ctx.lineTo(7.4, -17.2 + bob);
    ctx.stroke();
  }

  // Mandarin high collar behind the neck
  ctx.fillStyle = flash ? '#fff' : tunicL;
  ctx.fillRect(-5.2, -46.2 + bob, 10.4, 4.4);
  if (!flash) {
    ctx.fillStyle = tunicHi;
    ctx.fillRect(-5.2, -46.2 + bob, 10.4, 0.9);
    if (!pose.facingBack) {
      ctx.fillStyle = frog;
      ctx.fillRect(-1.2, -45.0 + bob, 2.4, 2.4);
    }
  }

  // Neck
  drawNeck(ctx, -43.5 + bob, -53.5 + bob, 3.0, skin, skinSh, flash);

  // White sleeves with pale gloves
  drawArticulatedArm(ctx, -10.8, -40.8 + bob, pose.leftHandX, pose.leftHandY, 4.0, tunicL, glove, -1.4, flash, '#20232a');
  drawArticulatedArm(ctx, 10.8, -40.8 + bob, pose.rightHandX, pose.rightHandY, 4.0, tunicR, glove, 1.4, flash, '#20232a');

  // Dynamic Weapon Rendering (Yu: empty hands vs. stark Unmarked Silver Band)
  if (!flash) {
    if (hasRing) {
      ctx.strokeStyle = '#f2f0ea';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(pose.rightHandX, pose.rightHandY, 3.6, 0, Math.PI * 2);
      ctx.stroke();
      if (anim === 'attack' || anim === 'ability') {
        ctx.strokeStyle = 'rgba(242,240,234,0.55)';
        ctx.beginPath();
        ctx.arc(pose.rightHandX, pose.rightHandY, 7.2, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (anim === 'ability') {
      // Quiet empty open-palm circles
      ctx.strokeStyle = 'rgba(232,229,221,0.65)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(pose.leftHandX, pose.leftHandY, 4.5, 0, Math.PI * 2);
      ctx.arc(pose.rightHandX, pose.rightHandY, 4.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Serene head and short black hair with a straight fringe
  ctx.save();
  ctx.translate(0, -54 + bob);
  ctx.rotate(pose.headTilt);

  drawSculptedHead(ctx, 0, 7.4, 9.0, skin, skinSh, '#101216', flash, 0.7);

  if (!pose.facingBack && !flash) {
    drawExpressiveFace(ctx, 0, pose.gazeX, expr, time, {
      eyeColor: '#3b414a',
      browColor: '#121419',
      eyeWidth: 2.8,
      eyeHeight: 1.6,
      eyeSpacing: 2.75,
      blinkOffset: 3.1,
      calmNarrow: true,
      mouthTone: 'rgba(84, 68, 60, 0.5)',
    });
  }

  ctx.fillStyle = flash ? '#fff' : '#131419';
  ctx.beginPath();
  if (pose.facingBack) {
    ctx.moveTo(-8.8, 3.5);
    ctx.lineTo(-8.6, -7.8);
    ctx.lineTo(0, -11.6);
    ctx.lineTo(8.6, -7.8);
    ctx.lineTo(8.8, 3.5);
    ctx.lineTo(0, 6.2);
  } else {
    ctx.moveTo(-8.8, 1.2);
    ctx.lineTo(-8.6, -7.8);
    ctx.lineTo(-5.0, -11.0);
    ctx.lineTo(0, -12.0);
    ctx.lineTo(5.0, -11.0);
    ctx.lineTo(8.6, -7.8);
    ctx.lineTo(8.8, 1.2);
    ctx.lineTo(7.0, -2.6);
    ctx.lineTo(3.2, -3.4);
    ctx.lineTo(0, -3.0);
    ctx.lineTo(-3.2, -3.4);
    ctx.lineTo(-7.0, -2.6);
  }
  ctx.closePath();
  ctx.fill();

  if (!flash) {
    ctx.fillStyle = '#272c35';
    ctx.beginPath();
    ctx.moveTo(-5.6, -8.2);
    ctx.lineTo(0, -11.0);
    ctx.lineTo(4.8, -8.6);
    ctx.lineTo(0, -8.2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
