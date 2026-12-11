import {
  CatalogueCharacterId,
  CharacterAnimState,
  FacialExpression,
} from './types';

/**
 * Shared proportional & kinematic profile for every established PARADOX character (10/23).
 * Keeps proportions, gait weight, posture and animation timing distinct without duplicating logic.
 */
export interface CharacterRigSpec {
  id: CatalogueCharacterId;
  /** Total standing height in world px (approx 44..66) */
  height: number;
  shoulderHalf: number;
  hipHalf: number;
  hipY: number;
  shoulderY: number;
  headY: number;
  headW: number;
  headH: number;
  legWidth: number;
  armWidth: number;
  armLength: number;
  walkFreq: number;
  runFreq: number;
  strideAmp: number;
  bobAmp: number;
  leanAmp: number;
  breathFreq: number;
  breathAmp: number;
  coatSwayAmp: number;
  blinkOffset: number;
  /** Slight latency for Milo's uncanny android expression timing */
  expressionDelay: number;
  /** Natural forward head/shoulder tilt (e.g. heavy weight for Myrin, poised for Vivian) */
  postureTilt: number;
}

export const CHARACTER_RIGS: Record<CatalogueCharacterId, CharacterRigSpec> = {
  jon: {
    id: 'jon',
    height: 58,
    shoulderHalf: 13.5,
    hipHalf: 9.5,
    hipY: -22,
    shoulderY: -40,
    headY: -51,
    headW: 7.9,
    headH: 9.1,
    legWidth: 5.0,
    armWidth: 4.8,
    armLength: 19,
    walkFreq: 5.8,
    runFreq: 11.2,
    strideAmp: 9.2,
    bobAmp: 3.8,
    leanAmp: 0.13,
    breathFreq: 2.0,
    breathAmp: 1.1,
    coatSwayAmp: 4.5,
    blinkOffset: 0.3,
    expressionDelay: 0,
    postureTilt: 0.02,
  },
  vivian: {
    id: 'vivian',
    height: 55,
    shoulderHalf: 10.6,
    hipHalf: 8.2,
    hipY: -22,
    shoulderY: -38,
    headY: -48.5,
    headW: 7.2,
    headH: 8.5,
    legWidth: 3.9,
    armWidth: 3.6,
    armLength: 17.5,
    walkFreq: 6.4,
    runFreq: 12.0,
    strideAmp: 7.8,
    bobAmp: 2.8,
    leanAmp: 0.08,
    breathFreq: 1.75,
    breathAmp: 0.9,
    coatSwayAmp: 5.0,
    blinkOffset: 1.7,
    expressionDelay: 0,
    postureTilt: -0.01,
  },
  yu: {
    id: 'yu',
    height: 61,
    shoulderHalf: 11.2,
    hipHalf: 8.8,
    hipY: -24,
    shoulderY: -43,
    headY: -54,
    headW: 7.4,
    headH: 9.0,
    legWidth: 4.0,
    armWidth: 4.0,
    armLength: 20,
    walkFreq: 4.8,
    runFreq: 8.2,
    strideAmp: 4.2,
    bobAmp: 1.3,
    leanAmp: 0.035,
    breathFreq: 1.25,
    breathAmp: 0.65,
    coatSwayAmp: 2.4,
    blinkOffset: 3.1,
    expressionDelay: 0,
    postureTilt: 0,
  },
  karim: {
    id: 'karim',
    height: 46,
    shoulderHalf: 9.2,
    hipHalf: 7.2,
    hipY: -17,
    shoulderY: -31,
    headY: -40.5,
    headW: 7.0,
    headH: 7.9,
    legWidth: 3.8,
    armWidth: 3.4,
    armLength: 14.5,
    walkFreq: 7.2,
    runFreq: 13.4,
    strideAmp: 7.5,
    bobAmp: 3.2,
    leanAmp: 0.12,
    breathFreq: 2.5,
    breathAmp: 1.0,
    coatSwayAmp: 3.5,
    blinkOffset: 0.9,
    expressionDelay: 0,
    postureTilt: 0.02,
  },
  julian: {
    id: 'julian',
    height: 59,
    shoulderHalf: 12.2,
    hipHalf: 8.8,
    hipY: -23,
    shoulderY: -41.5,
    headY: -52.5,
    headW: 7.3,
    headH: 9.2,
    legWidth: 4.4,
    armWidth: 4.2,
    armLength: 19,
    walkFreq: 5.9,
    runFreq: 11.0,
    strideAmp: 8.0,
    bobAmp: 2.6,
    leanAmp: 0.07,
    breathFreq: 1.8,
    breathAmp: 0.85,
    coatSwayAmp: 4.2,
    blinkOffset: 2.2,
    expressionDelay: 0,
    postureTilt: 0,
  },
  mera: {
    id: 'mera',
    height: 57,
    shoulderHalf: 10.4,
    hipHalf: 8.4,
    hipY: -23,
    shoulderY: -40,
    headY: -50.5,
    headW: 7.2,
    headH: 8.6,
    legWidth: 3.8,
    armWidth: 3.5,
    armLength: 18,
    walkFreq: 4.6,
    runFreq: 8.6,
    strideAmp: 4.8,
    bobAmp: 1.1,
    leanAmp: 0.03,
    breathFreq: 1.35,
    breathAmp: 0.55,
    coatSwayAmp: 2.0,
    blinkOffset: 3.9,
    expressionDelay: 0,
    postureTilt: -0.01,
  },
  myrin: {
    id: 'myrin',
    height: 67,
    shoulderHalf: 18.2,
    hipHalf: 12.8,
    hipY: -24,
    shoulderY: -47,
    headY: -57,
    headW: 10.6,
    headH: 10.8,
    legWidth: 6.8,
    armWidth: 6.4,
    armLength: 23,
    walkFreq: 3.9,
    runFreq: 7.6,
    strideAmp: 9.6,
    bobAmp: 3.0,
    leanAmp: 0.1,
    breathFreq: 1.35,
    breathAmp: 1.4,
    coatSwayAmp: 3.2,
    blinkOffset: 1.4,
    expressionDelay: 0,
    postureTilt: 0.05,
  },
  milo: {
    id: 'milo',
    height: 45,
    shoulderHalf: 8.8,
    hipHalf: 6.8,
    hipY: -17,
    shoulderY: -30.5,
    headY: -40,
    headW: 6.9,
    headH: 7.8,
    legWidth: 3.4,
    armWidth: 3.1,
    armLength: 14.5,
    walkFreq: 6.2,
    runFreq: 11.8,
    strideAmp: 6.8,
    bobAmp: 2.2,
    leanAmp: 0.07,
    breathFreq: 1.6,
    breathAmp: 0.6,
    coatSwayAmp: 2.0,
    blinkOffset: 2.6,
    expressionDelay: 0.42,
    postureTilt: 0,
  },
  tessa: {
    id: 'tessa',
    height: 49,
    shoulderHalf: 9.8,
    hipHalf: 7.8,
    hipY: -19,
    shoulderY: -34,
    headY: -43.5,
    headW: 7.1,
    headH: 8.1,
    legWidth: 3.9,
    armWidth: 3.5,
    armLength: 15.8,
    walkFreq: 7.0,
    runFreq: 13.0,
    strideAmp: 8.6,
    bobAmp: 3.5,
    leanAmp: 0.13,
    breathFreq: 2.35,
    breathAmp: 1.0,
    coatSwayAmp: 4.2,
    blinkOffset: 0.6,
    expressionDelay: 0,
    postureTilt: 0.02,
  },
  caroline: {
    id: 'caroline',
    height: 52,
    shoulderHalf: 11.2,
    hipHalf: 9.4,
    hipY: -20,
    shoulderY: -36,
    headY: -46,
    headW: 7.5,
    headH: 8.4,
    legWidth: 4.1,
    armWidth: 3.8,
    armLength: 16.8,
    walkFreq: 4.0,
    runFreq: 7.4,
    strideAmp: 5.2,
    bobAmp: 1.4,
    leanAmp: 0.04,
    breathFreq: 1.45,
    breathAmp: 0.85,
    coatSwayAmp: 2.2,
    blinkOffset: 2.9,
    expressionDelay: 0,
    postureTilt: 0.03,
  },
};

export interface CharacterPose {
  lookX: number;
  lookY: number;
  facingBack: boolean;
  bodyBob: number;
  hipShift: number;
  breath: number;
  lean: number;
  torsoTwist: number; // -1..1 shoulder rotation cue
  squashX: number;
  squashY: number;
  headTilt: number;
  gazeX: number;
  leftLegSwing: number;
  leftFootLift: number;
  rightLegSwing: number;
  rightFootLift: number;
  leftHandX: number;
  leftHandY: number;
  rightHandX: number;
  rightHandY: number;
  coatSway: number;
  hairSway: number;
  weaponAngle: number;
  attackSwing: number; // 0..1 peak extension
  abilityPhase: number; // 0..1
  hitRecoil: number; // 0..1
  alphaScale: number;
}

export function createEmptyPose(): CharacterPose {
  return {
    lookX: 0,
    lookY: 1,
    facingBack: false,
    bodyBob: 0,
    hipShift: 0,
    breath: 0,
    lean: 0,
    torsoTwist: 0,
    squashX: 1,
    squashY: 1,
    headTilt: 0,
    gazeX: 0,
    leftLegSwing: 0,
    leftFootLift: 0,
    rightLegSwing: 0,
    rightFootLift: 0,
    leftHandX: -12,
    leftHandY: -22,
    rightHandX: 12,
    rightHandY: -22,
    coatSway: 0,
    hairSway: 0,
    weaponAngle: 0,
    attackSwing: 0,
    abilityPhase: 0,
    hitRecoil: 0,
    alphaScale: 1,
  };
}

/** Shared scratch pose to avoid allocations during gameplay frames. */
export const SCRATCH_POSE: CharacterPose = createEmptyPose();
export const SCRATCH_GHOST_POSE: CharacterPose = createEmptyPose();

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const k = 1 - clamp01(t);
  return 1 - k * k * k;
}

/**
 * Computes articulated 2.5D kinematic pose for any PARADOX character using its CharacterRigSpec.
 * Writes directly into `out` so zero garbage is produced per frame.
 */
export function computeCharacterPose(
  spec: CharacterRigSpec,
  anim: CharacterAnimState,
  time: number,
  facing: number,
  animProgress: number, // 0..1 normalized progress through one-shot animations
  comboStep: number,
  idleLookOffset: number,
  idleAdjust: number,
  hitDirX: number,
  out: CharacterPose
): CharacterPose {
  const lookX = Math.cos(facing);
  const lookY = Math.sin(facing);
  const facingBack = lookY < -0.66;
  const p = clamp01(animProgress);

  const breath = Math.sin(time * spec.breathFreq) * spec.breathAmp;
  let bodyBob = breath;
  let hipShift = 0;
  let lean = spec.postureTilt * (lookX >= 0 ? 1 : -1);
  let torsoTwist = lookX * 0.25;
  let squashX = 1;
  let squashY = 1;
  let headTilt = 0;
  let gazeX = lookX * 2.2;
  let leftLegSwing = 0;
  let leftFootLift = 0;
  let rightLegSwing = 0;
  let rightFootLift = 0;
  let coatSway = Math.sin(time * 1.6 + spec.blinkOffset) * 1.1;
  let hairSway = Math.sin(time * 1.9 + spec.blinkOffset) * 0.9;
  let attackSwing = 0;
  let abilityPhase = 0;
  let hitRecoil = 0;
  let alphaScale = 1;

  const sy = spec.shoulderY;
  const al = spec.armLength;
  const sh = spec.shoulderHalf;

  // Base resting hand coordinates relative to feet (0,0)
  let leftHandX = -sh - 0.8;
  let leftHandY = sy + al * 0.86 + breath * 0.5;
  let rightHandX = sh + 0.8;
  let rightHandY = sy + al * 0.86 + breath * 0.5;
  let weaponAngle = facing * 0.35 + (lookX >= 0 ? 0.35 : Math.PI - 0.35);

  if (anim === 'idle') {
    const shiftWave = Math.sin(time * 0.72 + spec.blinkOffset);
    hipShift = shiftWave * (spec.id === 'yu' || spec.id === 'mera' ? 0.2 : 1.0);
    headTilt = idleLookOffset * 0.08;
    gazeX = lookX * 2.0 + idleLookOffset * (spec.id === 'yu' || spec.id === 'mera' ? 0.9 : 2.1);

    // Character-specific subtle idle gesture when idleAdjust > 0
    if (idleAdjust > 0.01) {
      if (spec.id === 'jon') {
        // Adjusts scarf / high coat collar with left hand
        leftHandX += 7.5 * idleAdjust;
        leftHandY -= 11.5 * idleAdjust;
        headTilt -= 0.06 * idleAdjust;
      } else if (spec.id === 'vivian') {
        // Analytical head tilt & light touch to collar brooch / chin
        rightHandX -= 5.5 * idleAdjust;
        rightHandY -= 11.0 * idleAdjust;
        headTilt += 0.1 * idleAdjust;
      } else if (spec.id === 'yu') {
        // Barely perceptible calm open-palm lift
        rightHandY -= 3.5 * idleAdjust;
        rightHandX += 2.0 * idleAdjust;
      } else if (spec.id === 'karim') {
        // Wary glance over shoulder toward echo
        gazeX -= 2.2 * idleAdjust;
        headTilt -= 0.08 * idleAdjust;
      } else if (spec.id === 'tessa') {
        // Restless wrist flex / brush raise
        rightHandY -= 7.5 * idleAdjust;
        rightHandX += 3.0 * idleAdjust;
      } else if (spec.id === 'julian') {
        // Raises small notebook slightly toward gaze
        leftHandX += 4.5 * idleAdjust;
        leftHandY -= 6.5 * idleAdjust;
      }
    }
    weaponAngle = lookX >= 0 ? 0.55 : Math.PI - 0.55;
  } else if (anim === 'walk' || anim === 'run') {
    const isRun = anim === 'run';
    const freq = isRun ? spec.runFreq : spec.walkFreq;
    const amp = isRun ? spec.strideAmp : spec.strideAmp * 0.54;
    const phase = time * freq;
    const s = Math.sin(phase);
    const c = Math.cos(phase);

    leftLegSwing = s * amp;
    rightLegSwing = -s * amp;
    leftFootLift = Math.max(0, c) * (isRun ? 4.4 : 2.1) * (spec.bobAmp / 3.2);
    rightFootLift = Math.max(0, -c) * (isRun ? 4.4 : 2.1) * (spec.bobAmp / 3.2);

    bodyBob = -Math.abs(s) * (isRun ? spec.bobAmp : spec.bobAmp * 0.45);
    hipShift = s * (isRun ? 1.2 : 0.7);
    lean += lookX * spec.leanAmp * (isRun ? 1.0 : 0.42);
    torsoTwist = lookX * 0.25 + s * (isRun ? 0.28 : 0.14);
    squashY = 1 + (isRun ? Math.abs(c) * 0.035 - 0.015 : 0);
    squashX = 1 / squashY;

    // Counter-swinging articulated arms
    const armSwing = isRun ? amp * 0.92 : amp * 0.62;
    leftHandX = -sh - 0.6 - s * armSwing * 0.72 + lookX * (isRun ? 2 : 0);
    leftHandY = sy + al * (isRun ? 0.72 : 0.85) + bodyBob * 0.6 - Math.max(0, -s) * (isRun ? 4.5 : 1.5);
    rightHandX = sh + 0.6 + s * armSwing * 0.72 + lookX * (isRun ? 2 : 0);
    rightHandY = sy + al * (isRun ? 0.72 : 0.85) + bodyBob * 0.6 - Math.max(0, s) * (isRun ? 4.5 : 1.5);

    coatSway = -lookX * spec.coatSwayAmp * (isRun ? 1.25 : 0.65) + s * spec.coatSwayAmp * 0.45;
    hairSway = -lookX * (isRun ? 3.2 : 1.2) + Math.sin(phase - 0.7) * 1.4;
    weaponAngle = (lookX >= 0 ? 0.42 : Math.PI - 0.42) + s * 0.18;
  } else if (anim === 'attack') {
    // 3-stage anticipation -> snap strike -> follow-through
    const isFinisher = comboStep === 2;
    const isBackhand = comboStep === 1;
    let swing = 0;
    if (p < 0.24) {
      // Windup (pulls back slightly before snapping forward)
      swing = -(p / 0.24) * 0.45;
    } else if (p < 0.58) {
      // Crisp strike acceleration
      const u = (p - 0.24) / 0.34;
      swing = -0.45 + 1.45 * easeOutCubic(u);
    } else {
      // Follow-through settle
      const u = (p - 0.58) / 0.42;
      swing = 1.0 - u * 0.55;
    }
    attackSwing = Math.max(0, swing);

    const dirSign = lookX >= 0 ? 1 : -1;
    const power = isFinisher ? 1.38 : 1.0;
    lean += lookX * swing * 0.22 * power;
    torsoTwist = (isBackhand ? -1 : 1) * swing * 0.55 * dirSign;
    bodyBob = isFinisher ? -Math.max(0, swing) * 3.2 + 1.5 : Math.max(0, swing) * 1.8;
    squashX = 1 + Math.max(0, swing) * (isFinisher ? 0.08 : 0.045);
    squashY = 1 / squashX;

    // Wide planted combat stance
    leftLegSwing = -dirSign * (4 + attackSwing * 3);
    rightLegSwing = dirSign * (4 + attackSwing * 3);

    const reach = (al * 0.85 + attackSwing * (isFinisher ? 11 : 8));
    if (isBackhand && spec.id === 'jon') {
      // Left-hand heavy cross on 2nd hit for physical duality
      leftHandX = lookX * reach - 2;
      leftHandY = sy + al * 0.48 + lookY * reach * 0.42 + bodyBob;
      rightHandX = -lookX * 8 + sh * 0.4;
      rightHandY = sy + al * 0.68 + bodyBob;
    } else {
      rightHandX = lookX * reach + (isBackhand ? -2 : 2);
      rightHandY = sy + al * (isFinisher ? 0.36 : 0.52) + lookY * reach * 0.45 + bodyBob;
      leftHandX = -sh * 0.85 - lookX * (3 + attackSwing * 5);
      leftHandY = sy + al * 0.72 + bodyBob;
    }
    coatSway = -lookX * spec.coatSwayAmp * (1.2 + attackSwing * 0.9);
    hairSway = -lookX * (2.5 + attackSwing * 2.5);
    const arcOff = isBackhand ? -0.9 + p * 1.9 : 0.9 - p * 1.9;
    weaponAngle = facing + (isFinisher ? arcOff * 1.35 : arcOff);
  } else if (anim === 'ability') {
    // Smooth rise -> hold -> release
    abilityPhase = Math.sin(p * Math.PI);
    const ease = easeOutCubic(Math.min(1, p * 2.2));
    if (spec.id === 'jon') {
      // Heavy grounded stance pulling two overlapping realities together
      bodyBob = 2.5 * ease;
      squashX = 1 + abilityPhase * 0.09;
      squashY = 1 - abilityPhase * 0.07;
      leftLegSwing = -6.5 * ease;
      rightLegSwing = 6.5 * ease;
      const spread = 12 * (1 - p) + 3;
      leftHandX = -spread;
      leftHandY = sy + al * 0.55 + bodyBob;
      rightHandX = spread;
      rightHandY = sy + al * 0.55 + bodyBob;
      coatSway = Math.sin(p * Math.PI * 2) * 5;
      weaponAngle = facing;
    } else if (spec.id === 'vivian') {
      // Elevated, composed auroral gesture
      bodyBob = -4.2 * abilityPhase;
      headTilt = -0.09 * abilityPhase;
      rightHandX = sh + 5 * ease + lookX * 5;
      rightHandY = sy - 7 * ease + bodyBob;
      leftHandX = -sh - 4 * ease;
      leftHandY = sy + al * 0.5 + bodyBob;
      coatSway = Math.sin(p * Math.PI) * 5.2;
      hairSway = -2.6 * abilityPhase;
      weaponAngle = -Math.PI * 0.38;
    } else if (spec.id === 'yu') {
      // Serene bilateral open-palm parting (minimal effort, vast stillness)
      bodyBob = -1.6 * abilityPhase;
      leftHandX = -sh - 8.5 * abilityPhase;
      leftHandY = sy + al * 0.45 + bodyBob;
      rightHandX = sh + 8.5 * abilityPhase;
      rightHandY = sy + al * 0.45 + bodyBob;
      coatSway = 0;
      weaponAngle = 0;
    } else {
      // Generic calm paradox channel for previewed catalogue characters
      bodyBob = -2.2 * abilityPhase;
      leftHandX = -sh - 4.5 * abilityPhase;
      leftHandY = sy + al * 0.45 + bodyBob;
      rightHandX = sh + 5.5 * abilityPhase;
      rightHandY = sy + al * 0.32 + bodyBob;
      coatSway = abilityPhase * 3.4;
    }
  } else if (anim === 'dodge') {
    const arc = Math.sin(p * Math.PI);
    bodyBob = -4.5 * arc;
    lean = lookX * (spec.id === 'jon' ? 0.34 : spec.id === 'vivian' ? 0.2 : 0.06);
    squashX = 1.07;
    squashY = 0.93;
    leftLegSwing = -lookX * 7;
    rightLegSwing = lookX * 7;
    leftFootLift = 3.5 * arc;
    rightFootLift = 2.0 * arc;
    coatSway = -lookX * spec.coatSwayAmp * 1.9;
    hairSway = -lookX * 4.5;
    if (spec.id === 'yu') alphaScale = 0.36 + Math.abs(p - 0.5) * 0.7;
  } else if (anim === 'hit') {
    // Crisp directional recoil + brief flinch crouch
    hitRecoil = 1 - p;
    const pushDir = Math.abs(hitDirX) > 0.1 ? Math.sign(hitDirX) : -Math.sign(lookX || 1);
    lean = pushDir * (0.28 * hitRecoil);
    headTilt = pushDir * (0.18 * hitRecoil);
    bodyBob = 2.6 * hitRecoil;
    hipShift = pushDir * 2.5 * hitRecoil;
    squashX = 1 + 0.08 * hitRecoil;
    squashY = 1 - 0.08 * hitRecoil;
    // Defensive arm lift
    leftHandX = -sh * 0.55;
    leftHandY = sy + al * 0.38 + bodyBob;
    rightHandX = sh * 0.65;
    rightHandY = sy + al * 0.48 + bodyBob;
    coatSway = pushDir * 4.5 * hitRecoil;
  } else if (anim === 'interact') {
    const reach = Math.sin(p * Math.PI);
    lean = lookX * 0.12 * reach;
    bodyBob = 1.8 * reach;
    rightHandX = sh * 0.6 + lookX * (10 * reach);
    rightHandY = sy + al * 0.52 + lookY * (4 * reach) + bodyBob;
    headTilt = lookX * 0.06 * reach;
  }

  out.lookX = lookX;
  out.lookY = lookY;
  out.facingBack = facingBack;
  out.bodyBob = bodyBob;
  out.hipShift = hipShift;
  out.breath = breath;
  out.lean = lean;
  out.torsoTwist = torsoTwist;
  out.squashX = squashX;
  out.squashY = squashY;
  out.headTilt = headTilt;
  out.gazeX = gazeX;
  out.leftLegSwing = leftLegSwing;
  out.leftFootLift = leftFootLift;
  out.rightLegSwing = rightLegSwing;
  out.rightFootLift = rightFootLift;
  out.leftHandX = leftHandX;
  out.leftHandY = leftHandY;
  out.rightHandX = rightHandX;
  out.rightHandY = rightHandY;
  out.coatSway = coatSway;
  out.hairSway = hairSway;
  out.weaponAngle = weaponAngle;
  out.attackSwing = attackSwing;
  out.abilityPhase = abilityPhase;
  out.hitRecoil = hitRecoil;
  out.alphaScale = alphaScale;
  return out;
}

// === REUSABLE LOW-POLY ARTICULATED PRIMITIVES ===

/** Draws a 2-segment low-poly leg (thigh -> knee -> calf -> shaped boot). */
export function drawArticulatedLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  swing: number,
  lift: number,
  width: number,
  pantColor: string,
  bootColor: string,
  lookX: number,
  flash: boolean
): void {
  const footX = hipX + swing * 0.68;
  const footY = 1.5 - lift;
  const kneeX = (hipX + footX) * 0.5 + (swing > 0 ? 1.4 : -0.6) + (lookX * lift * 0.25);
  const kneeY = (hipY + footY) * 0.52;
  const hw = width * 0.52;
  const kw = width * 0.46;
  const aw = width * 0.4;

  // Thigh
  ctx.fillStyle = flash ? '#fff' : pantColor;
  ctx.beginPath();
  ctx.moveTo(hipX - hw, hipY);
  ctx.lineTo(hipX + hw, hipY);
  ctx.lineTo(kneeX + kw, kneeY + 1);
  ctx.lineTo(kneeX - kw, kneeY + 1);
  ctx.closePath();
  ctx.fill();

  // Lower shin & boot
  const bootTopY = kneeY + (footY - kneeY) * 0.36;
  const bootTopX = kneeX + (footX - kneeX) * 0.36;
  ctx.fillStyle = flash ? '#fff' : bootColor;
  ctx.beginPath();
  ctx.moveTo(bootTopX - kw * 0.95, bootTopY);
  ctx.lineTo(bootTopX + kw * 0.95, bootTopY);
  ctx.lineTo(footX + aw + (lookX >= 0 ? 2.2 : 0.4), footY);
  ctx.lineTo(footX - aw - (lookX < 0 ? 2.2 : 0.4), footY);
  ctx.closePath();
  ctx.fill();
}

/** Draws a 2-segment low-poly sleeve + cuff + hand. */
export function drawArticulatedArm(
  ctx: CanvasRenderingContext2D,
  shX: number,
  shY: number,
  handX: number,
  handY: number,
  width: number,
  sleeveColor: string,
  handColor: string,
  elbowBiasX: number,
  flash: boolean,
  cuffColor?: string,
  wideSleeve = false
): void {
  const midX = (shX + handX) * 0.5 + elbowBiasX;
  const midY = (shY + handY) * 0.5 + 1.4;

  ctx.strokeStyle = flash ? '#fff' : sleeveColor;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(shX, shY);
  ctx.lineTo(midX, midY);
  ctx.lineTo(handX, handY);
  ctx.stroke();

  if (wideSleeve && !flash) {
    // Draped wide sleeve silhouette (e.g. Yu's minimal linen sleeve)
    ctx.fillStyle = sleeveColor;
    ctx.beginPath();
    ctx.moveTo(midX - width * 0.6, midY);
    ctx.lineTo(handX - width * 0.9, handY + 1);
    ctx.lineTo(handX + width * 0.9, handY + 1);
    ctx.lineTo(midX + width * 0.6, midY);
    ctx.closePath();
    ctx.fill();
  }

  if (cuffColor && !flash) {
    const cx = midX + (handX - midX) * 0.78;
    const cy = midY + (handY - midY) * 0.78;
    ctx.fillStyle = cuffColor;
    ctx.beginPath();
    ctx.arc(cx, cy, width * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted hand
  ctx.fillStyle = flash ? '#fff' : handColor;
  ctx.beginPath();
  ctx.arc(handX, handY, Math.max(2.0, width * 0.52), 0, Math.PI * 2);
  ctx.fill();
}

/** Draws neck + subtle chin shadow. */
export function drawNeck(
  ctx: CanvasRenderingContext2D,
  shoulderY: number,
  headY: number,
  radius: number,
  skinColor: string,
  shadowColor: string,
  flash: boolean
): void {
  const topY = headY + 4;
  const h = Math.max(4, shoulderY - topY + 2);
  ctx.fillStyle = flash ? '#fff' : skinColor;
  ctx.fillRect(-radius, topY, radius * 2, h);
  if (!flash) {
    ctx.fillStyle = shadowColor;
    ctx.fillRect(-radius, topY, radius * 2, 3.2);
  }
}

/**
 * Draws a sculpted low-poly head with distinct jaw taper, subtle ear, and directional planar shadow
 * (lit from top-left, shaded along right cheek/jaw) for immediate depth without expensive gradients.
 */
export function drawSculptedHead(
  ctx: CanvasRenderingContext2D,
  y: number,
  hw: number,
  hh: number,
  skin: string,
  skinShadow: string,
  outline: string,
  flash: boolean,
  jawSharpness = 0.72
): void {
  ctx.fillStyle = flash ? '#fff' : skin;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(0, y - hh);
  ctx.lineTo(hw * 0.88, y - hh * 0.45);
  ctx.lineTo(hw, y + hh * 0.08);
  ctx.lineTo(hw * jawSharpness, y + hh * 0.62);
  ctx.lineTo(0, y + hh * 0.96);
  ctx.lineTo(-hw * jawSharpness, y + hh * 0.62);
  ctx.lineTo(-hw, y + hh * 0.08);
  ctx.lineTo(-hw * 0.88, y - hh * 0.45);
  ctx.closePath();
  ctx.fill();

  if (!flash) {
    // Subtle directional low-poly cheek/jaw facet shadow on the right side
    ctx.fillStyle = skinShadow;
    ctx.beginPath();
    ctx.moveTo(hw * 0.28, y - hh * 0.25);
    ctx.lineTo(hw, y + hh * 0.08);
    ctx.lineTo(hw * jawSharpness, y + hh * 0.62);
    ctx.lineTo(0, y + hh * 0.96);
    ctx.lineTo(hw * 0.14, y + hh * 0.45);
    ctx.closePath();
    ctx.fill();
  }

  ctx.stroke();
}

export interface FaceStyle {
  eyeColor: string;
  scleraColor?: string;
  browColor: string;
  eyeWidth: number;
  eyeHeight: number;
  eyeSpacing: number;
  blinkOffset: number;
  luminous?: boolean;
  weathered?: boolean;
  calmNarrow?: boolean;
  sharpNose?: boolean;
  mouthTone: string;
}

/** Draws expressive low-poly facial features (sclera, iris, tiny highlight, brows, subtle nose & mouth). */
export function drawExpressiveFace(
  ctx: CanvasRenderingContext2D,
  headY: number,
  gazeX: number,
  expr: FacialExpression,
  time: number,
  style: FaceStyle,
  overrideEyeColor?: string
): void {
  const blinkPhase = (time + style.blinkOffset) % 4.6;
  const blinking = blinkPhase > 4.46 && expr !== 'hurt';

  const lx = gazeX - style.eyeSpacing;
  const rx = gazeX + style.eyeSpacing;
  const ey = headY + 0.1;
  const iris = overrideEyeColor ?? style.eyeColor;

  if (blinking || expr === 'hurt') {
    ctx.strokeStyle = style.browColor;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(lx - style.eyeWidth * 0.6, ey - (expr === 'hurt' ? 0.5 : 0));
    ctx.lineTo(lx + style.eyeWidth * 0.6, ey + (expr === 'hurt' ? 0.9 : 0.2));
    ctx.moveTo(rx - style.eyeWidth * 0.6, ey + (expr === 'hurt' ? 0.9 : 0.2));
    ctx.lineTo(rx + style.eyeWidth * 0.6, ey - (expr === 'hurt' ? 0.5 : 0));
    ctx.stroke();
  } else {
    const eh = expr === 'exhausted' ? style.eyeHeight * 0.65 : style.calmNarrow ? style.eyeHeight * 0.82 : style.eyeHeight;
    const ew = style.eyeWidth;

    if (style.luminous) {
      // Soft luminous eye (e.g. Milo's pale-mint eyes or Mera's golden eyes)
      ctx.fillStyle = iris;
      ctx.fillRect(lx - ew * 0.55, ey - eh * 0.55, ew * 1.1, eh * 1.1);
      ctx.fillRect(rx - ew * 0.55, ey - eh * 0.55, ew * 1.1, eh * 1.1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(lx - ew * 0.25, ey - eh * 0.35, 0.95, 0.95);
      ctx.fillRect(rx - ew * 0.25, ey - eh * 0.35, 0.95, 0.95);
    } else {
      // Subtle sclera + colored iris + tiny catchlight
      ctx.fillStyle = style.scleraColor ?? 'rgba(248, 245, 240, 0.88)';
      ctx.fillRect(lx - ew * 0.55, ey - eh * 0.5, ew * 1.1, eh);
      ctx.fillRect(rx - ew * 0.55, ey - eh * 0.5, ew * 1.1, eh);

      const pupilShift = Math.max(-0.55, Math.min(0.55, gazeX * 0.22));
      ctx.fillStyle = iris;
      ctx.fillRect(lx - ew * 0.32 + pupilShift, ey - eh * 0.5, ew * 0.64, eh);
      ctx.fillRect(rx - ew * 0.32 + pupilShift, ey - eh * 0.5, ew * 0.64, eh);

      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(lx - ew * 0.2 + pupilShift, ey - eh * 0.4, 0.75, 0.75);
      ctx.fillRect(rx - ew * 0.2 + pupilShift, ey - eh * 0.4, 0.75, 0.75);
    }

    // Fine upper eyelash/lid line for crisp character definition
    ctx.strokeStyle = style.browColor;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(lx - ew * 0.58, ey - eh * 0.5);
    ctx.lineTo(lx + ew * 0.58, ey - eh * 0.5);
    ctx.moveTo(rx - ew * 0.58, ey - eh * 0.5);
    ctx.lineTo(rx + ew * 0.58, ey - eh * 0.5);
    ctx.stroke();
  }

  // Expressive eyebrows
  const browTilt =
    expr === 'focused' || expr === 'strained'
      ? 1.15
      : expr === 'hurt' || expr === 'exhausted'
      ? -0.95
      : expr === 'observant'
      ? -0.25
      : 0.15;
  ctx.strokeStyle = style.browColor;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(lx - style.eyeWidth * 0.62, ey - 2.9 - browTilt * 0.35);
  ctx.lineTo(lx + style.eyeWidth * 0.55, ey - 2.9 + browTilt);
  ctx.moveTo(rx - style.eyeWidth * 0.55, ey - 2.9 + browTilt);
  ctx.lineTo(rx + style.eyeWidth * 0.62, ey - 2.9 - browTilt * 0.35);
  ctx.stroke();

  // Subtle low-poly nose shadow plane
  ctx.fillStyle = 'rgba(72, 48, 36, 0.24)';
  ctx.beginPath();
  ctx.moveTo(gazeX, headY + 0.5);
  ctx.lineTo(gazeX + (style.sharpNose ? 1.45 : 1.05), headY + 2.6);
  ctx.lineTo(gazeX - 0.3, headY + 2.7);
  ctx.closePath();
  ctx.fill();

  // Subtle age / weathered lines (e.g. Ma Caroline, Orin)
  if (style.weathered) {
    ctx.strokeStyle = 'rgba(84, 62, 48, 0.32)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(gazeX - 3.6, headY + 2.4);
    ctx.lineTo(gazeX - 2.5, headY + 4.4);
    ctx.moveTo(gazeX + 3.6, headY + 2.4);
    ctx.lineTo(gazeX + 2.5, headY + 4.4);
    ctx.stroke();
  }

  // Mouth
  ctx.strokeStyle = style.mouthTone;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  const my = headY + 4.45;
  if (expr === 'hurt' || expr === 'strained') {
    ctx.moveTo(gazeX - 2.0, my + 0.4);
    ctx.lineTo(gazeX, my - 0.3);
    ctx.lineTo(gazeX + 2.0, my + 0.4);
  } else if (expr === 'exhausted') {
    ctx.moveTo(gazeX - 1.6, my + 0.3);
    ctx.lineTo(gazeX + 1.6, my + 0.5);
  } else if (expr === 'observant') {
    ctx.moveTo(gazeX - 1.6, my);
    ctx.lineTo(gazeX + 1.7, my - 0.25);
  } else {
    ctx.moveTo(gazeX - 1.5, my);
    ctx.lineTo(gazeX + 1.5, my);
  }
  ctx.stroke();
}
