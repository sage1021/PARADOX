import { drawEnemy, drawNpc, drawNpcLabel, drawPlayableCharacter } from './characterRenderer';
import { drawCatalogueCharacter } from './characterCatalogueRenderer';
import { labelState } from './labelState';
import { PLAYABLE_CHARACTERS } from './characters';
import {
  drawChoiceSightZone,
  drawOverlapZone,
  drawScreenShiftVfx,
  drawShiftLocusVfx,
  drawUnmakeZone,
  drawYuConnectionFilaments,
  WorldLinkTarget,
} from './characterVfx';
import { EnvRenderer, TERRAIN_SCALE } from './envRenderer';
import { REGIONS, WORLD_SIZE } from './narrative';
import {
  Afterimage,
  AmbientEvent,
  CharacterAnimState,
  DayPhase,
  EquipmentSlot,
  FacialExpression,
  FloatingText,
  GamePhase,
  GraphicsQuality,
  GrassTuft,
  InteractPrompt,
  Particle,
  PlayableCharacterId,
  Projectile,
  RegionId,
  ShiftTransition,
  SlashEffect,
  WeatherKind,
  ZoneEffect,
} from './types';
import { FOG_RES, waterAt, WorldData } from './world';
import { DungeonRenderer } from './dungeonRenderer';
import { DUNGEON_CATALOG, getDungeonBounds } from './dungeons';
import { DungeonDef } from './types';

export interface RenderState {
  phase: GamePhase;
  quality: GraphicsQuality;
  dayPhase: DayPhase;
  weather: WeatherKind;
  time: number;
  cameraX: number;
  cameraY: number;
  shakeX: number;
  shakeY: number;
  region: RegionId;
  activeChar: PlayableCharacterId;
  unlockedChars: Set<PlayableCharacterId>;
  playerX: number;
  playerY: number;
  playerVx: number;
  playerVy: number;
  playerFacing: number;
  playerAnim: CharacterAnimState;
  playerAnimProgress: number;
  playerCombo: number;
  playerExpr: FacialExpression;
  playerInvuln: number;
  playerHitFlash: number;
  playerHitDirX: number;
  playerBlocking: boolean;
  playerPressure: number;
  playerDeathProgress: number;
  playerEquipped: Record<EquipmentSlot, string>;
  shiftTransition: ShiftTransition | null;
  yuLinkTargets: WorldLinkTarget[];
  idleLookOffset: number;
  idleAdjust: number;
  dashTimer: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  shiftFlash: number;
  shiftFlashColor: string;
  scarfTrail: Array<{ x: number; y: number }>;
  world: WorldData;
  flags: Record<string, boolean>;
  projectiles: Projectile[];
  slashes: SlashEffect[];
  zones: ZoneEffect[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  afterimages: Afterimage[];
  ambientEvent: AmbientEvent | null;
  interactPrompt: InteractPrompt | null;
  stabilizedCount: number;
  objectiveTarget: { x: number; y: number; color: string } | null;
  inInterior: boolean;
  dungeon: DungeonDef | null;
}

const enum DrawKind {
  Marker = 0,
  Confluence = 1,
  Seal = 2,
  Prop = 3,
  Waystone = 4,
  Puzzle = 5,
  Record = 6,
  RecordHidden = 7,
  Treasure = 8,
  TreasureHidden = 9,
  Clue = 10,
  Site = 11,
  Npc = 12,
  Enemy = 13,
  Player = 14,
  Secret = 15,
}

interface DrawEntry {
  y: number;
  kind: DrawKind;
  idx: number;
}

const REGION_LIST: RegionId[] = ['settlement', 'desert', 'rainforest', 'fractured', 'coast'];

export class ParadoxRenderer {
  private env = new EnvRenderer();
  private dungeonRenderer = new DungeonRenderer();
  private drawPool: DrawEntry[] = [];
  private drawCount = 0;
  /** True while the base world is rasterised into the low-res pixel buffer; text is deferred to renderOverlay. */
  private pixelMode = false;
  private minimapBase: HTMLCanvasElement | null = null;
  private minimapSize = 0;
  private vignetteCache = new Map<PlayableCharacterId, HTMLCanvasElement>();
  private vignetteDims = '';
  private grassBuckets: Record<RegionId, GrassTuft[]> = {
    settlement: [],
    desert: [],
    rainforest: [],
    fractured: [],
    coast: [],
  };

  private pushDraw(y: number, kind: DrawKind, idx: number): void {
    if (this.drawCount >= this.drawPool.length) {
      this.drawPool.push({ y, kind, idx });
    } else {
      const e = this.drawPool[this.drawCount];
      e.y = y;
      e.kind = kind;
      e.idx = idx;
    }
    this.drawCount++;
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number, state: RenderState): void {
    this.pixelMode = true;
    labelState.suppressInWorld = true;
    if (state.inInterior && state.dungeon) {
      this.renderInterior(ctx, w, h, state, state.dungeon);
      return;
    }
    const q = state.quality;
    const isLow = q === 'low';
    const camX = state.cameraX + state.shakeX;
    const camY = state.cameraY + state.shakeY;
    const hw = w * 0.5;
    const hh = h * 0.5;
    const vl = camX - hw - 130;
    const vr = camX + hw + 130;
    const vt = camY - hh - 140;
    const vb = camY + hh + 140;

    const shadowSlip =
      state.ambientEvent?.kind === 'shadow_slip'
        ? Math.sin((state.ambientEvent.timer / state.ambientEvent.maxTimer) * Math.PI)
        : 0;

    ctx.save();
    ctx.fillStyle = '#2d352e';
    ctx.fillRect(0, 0, w, h);
    ctx.translate(Math.round(hw - camX), Math.round(hh - camY));

    // 1. Pre-baked stylized low-poly continent terrain
    const x0 = Math.max(0, camX - hw - 4);
    const y0 = Math.max(0, camY - hh - 4);
    const x1 = Math.min(WORLD_SIZE, camX + hw + 4);
    const y1 = Math.min(WORLD_SIZE, camY + hh + 4);
    if (x1 > x0 && y1 > y0) {
      ctx.drawImage(
        this.env.getTerrainCache(),
        x0 * TERRAIN_SCALE,
        y0 * TERRAIN_SCALE,
        (x1 - x0) * TERRAIN_SCALE,
        (y1 - y0) * TERRAIN_SCALE,
        x0,
        y0,
        x1 - x0,
        y1 - y0
      );
    }

    // 2. Roads & settlement plaza flagstones
    this.drawRoads(ctx, state.world, isLow, vl, vr, vt, vb);
    this.drawSettlementPlaza(ctx, state.time, vl, vr, vt, vb);

    // 3. Water, oasis, waterfall pools, wetlands & chasms (zero ctx.clip)
    this.drawWater(ctx, state.world, state.time, q, vl, vr, vt, vb);
    this.drawWadeRings(ctx, state, isLow);

    // 4. Bridges (stone, wood, Jon's overlap span, Vivian's auroral path, puzzle sluice)
    this.drawBridges(ctx, state, vl, vr, vt, vb);

    // 5. Floor-level props (dunes, docks, boats, floating islands, chamber entrances, roots)
    const props = state.world.activeProps;
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      if (!p.floorOnly) continue;
      if (p.x < vl - 100 || p.x > vr + 100 || p.y < vt - 100 || p.y > vb + 100) continue;
      this.env.drawFloorProp(ctx, p, state.time, state.world.solvedPuzzles);
    }

    // 6. Scalable batched vegetation tufts
    this.drawGrass(ctx, state.world.activeGrass, state.time, q, vl, vr, vt, vb);

    // 6b. Dungeon entrances (always visible so players can find and enter them)
    for (const d of DUNGEON_CATALOG) {
      if (d.entryX < vl || d.entryX > vr || d.entryY < vt || d.entryY > vb) continue;
      this.drawDungeonEntrance(ctx, d.entryX, d.entryY, d.name, state.time);
    }

    // 7. Zone effects, telegraphs & Choice-Sight branching paths
    this.drawZones(ctx, state.zones, state.time, q);

    // 8. Afterimages
    for (let i = 0; i < state.afterimages.length; i++) {
      const a = state.afterimages[i];
      ctx.globalAlpha = (a.life / a.maxLife) * 0.34;
      ctx.fillStyle = a.color;
      ctx.beginPath();
      ctx.moveTo(a.x + a.offsetX - 10, a.y);
      ctx.lineTo(a.x + a.offsetX - 11, a.y - 34);
      ctx.lineTo(a.x + a.offsetX, a.y - 47);
      ctx.lineTo(a.x + a.offsetX + 11, a.y - 34);
      ctx.lineTo(a.x + a.offsetX + 10, a.y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 9. Zero-allocation Y-sorted 2.5D scene list
    this.drawCount = 0;

    if (2400 > vl && 2400 < vr && 2400 > vt && 2400 < vb) {
      this.pushDraw(2400, DrawKind.Marker, 0);
    }

    const cf = state.world.confluence;
    if (cf.x > vl && cf.x < vr && cf.y > vt && cf.y < vb) {
      this.pushDraw(cf.y, DrawKind.Confluence, 0);
    }

    const seals = state.world.seals;
    for (let i = 0; i < seals.length; i++) {
      const s = seals[i];
      if (s.opened) continue;
      if (s.x + s.w < vl || s.x > vr || s.y + s.h < vt || s.y > vb) continue;
      this.pushDraw(s.y + s.h * 0.75, DrawKind.Seal, i);
    }

    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      if (p.floorOnly) continue;
      if (p.x < vl || p.x > vr || p.y < vt || p.y > vb) continue;
      this.pushDraw(p.y, DrawKind.Prop, i);
    }

    const wsList = state.world.waystones;
    for (let i = 0; i < wsList.length; i++) {
      const ws = wsList[i];
      if (ws.x < vl || ws.x > vr || ws.y < vt || ws.y > vb) continue;
      this.pushDraw(ws.y, DrawKind.Waystone, i);
    }

    const puzList = state.world.puzzles;
    for (let i = 0; i < puzList.length; i++) {
      const pn = puzList[i];
      if (pn.x < vl || pn.x > vr || pn.y < vt || pn.y > vb) continue;
      this.pushDraw(pn.y, DrawKind.Puzzle, i);
    }

    const recs = state.world.records;
    for (let i = 0; i < recs.length; i++) {
      const rec = recs[i];
      if (rec.x < vl || rec.x > vr || rec.y < vt || rec.y > vb) continue;
      // Lens-gated records are not drawn at all to other characters (no giveaway marker).
      if (rec.requiresCharacter && rec.requiresCharacter !== state.activeChar) continue;
      const vis = rec.revealed || !rec.hiddenForVivian || state.activeChar === 'vivian';
      this.pushDraw(rec.y, vis ? DrawKind.Record : DrawKind.RecordHidden, i);
    }

    const secretList = state.world.secrets;
    for (let i = 0; i < secretList.length; i++) {
      const sec = secretList[i];
      if (!sec.discovered || sec.opened) continue;
      if (sec.x < vl || sec.x > vr || sec.y < vt || sec.y > vb) continue;
      this.pushDraw(sec.y, DrawKind.Secret, i);
    }

    const trs = state.world.treasures;
    for (let i = 0; i < trs.length; i++) {
      const tr = trs[i];
      if (tr.collected) continue;
      if (tr.id === 'tr_settle_puz' && !state.world.solvedPuzzles.has('puz_settlement_sun')) continue;
      if (tr.x < vl || tr.x > vr || tr.y < vt || tr.y > vb) continue;
      const vis = tr.revealed || !tr.hiddenForVivian || state.activeChar === 'vivian';
      this.pushDraw(tr.y, vis ? DrawKind.Treasure : DrawKind.TreasureHidden, i);
    }

    const clues = state.world.clues;
    for (let i = 0; i < clues.length; i++) {
      const cl = clues[i];
      if (state.flags[cl.flagKey]) continue;
      if (cl.x < vl || cl.x > vr || cl.y < vt || cl.y > vb) continue;
      this.pushDraw(cl.y, DrawKind.Clue, i);
    }

    const sites = state.world.sites;
    for (let i = 0; i < sites.length; i++) {
      const st = sites[i];
      if (st.x < vl || st.x > vr || st.y < vt || st.y > vb) continue;
      this.pushDraw(st.y, DrawKind.Site, i);
    }

    const npcs = state.world.npcs;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (n.hiddenWhenUnlocked && state.unlockedChars.has(n.hiddenWhenUnlocked)) continue;
      if (n.hidden) continue;
      if (n.x < vl || n.x > vr || n.y < vt || n.y > vb) continue;
      this.pushDraw(n.y, DrawKind.Npc, i);
    }

    const enemies = state.world.enemies;
    for (let i = 0; i < enemies.length; i++) {
      const en = enemies[i];
      if (en.dead) continue;
      if (en.x < vl || en.x > vr || en.y < vt || en.y > vb) continue;
      this.pushDraw(en.y, DrawKind.Enemy, i);
    }

    this.pushDraw(state.playerY, DrawKind.Player, 0);

    // Insertion sort on pooled entries (zero GC)
    const pool = this.drawPool;
    for (let i = 1; i < this.drawCount; i++) {
      const cy = pool[i].y;
      const ck = pool[i].kind;
      const ci = pool[i].idx;
      let j = i - 1;
      while (j >= 0 && pool[j].y > cy) {
        pool[j + 1].y = pool[j].y;
        pool[j + 1].kind = pool[j].kind;
        pool[j + 1].idx = pool[j].idx;
        j--;
      }
      pool[j + 1].y = cy;
      pool[j + 1].kind = ck;
      pool[j + 1].idx = ci;
    }

    const vivianHint = state.activeChar === 'vivian';
    const playerSpeed = Math.hypot(state.playerVx, state.playerVy);

    for (let i = 0; i < this.drawCount; i++) {
      const d = pool[i];
      switch (d.kind) {
        case DrawKind.Marker:
          this.drawCentralMarker(ctx, state.time, state.stabilizedCount, isLow);
          break;
        case DrawKind.Confluence:
          this.drawConfluenceArch(ctx, cf.x, cf.y, state.stabilizedCount, state.time, isLow);
          break;
        case DrawKind.Seal:
          this.drawSeal(ctx, seals[d.idx], state.activeChar, state.time);
          break;
        case DrawKind.Prop: {
          // Distance LOD: distant props drop shadows/glows/sway detail (Low profile), silhouette remains readable.
          const pp = props[d.idx];
          const pdx = pp.x - camX;
          const pdy = pp.y - camY;
          const propQuality = pdx * pdx + pdy * pdy > 620 * 620 ? 'low' : q;
          this.env.drawProp(ctx, pp, state.time, propQuality, shadowSlip);
          break;
        }
        case DrawKind.Waystone:
          this.drawWaystone(ctx, wsList[d.idx], isLow);
          break;
        case DrawKind.Puzzle:
          this.env.drawPuzzleNode(ctx, puzList[d.idx], state.world.solvedPuzzles.has(puzList[d.idx].puzzleId), vivianHint, state.time);
          break;
        case DrawKind.Record:
          this.drawRecord(ctx, recs[d.idx], state.time);
          break;
        case DrawKind.RecordHidden:
          this.drawShimmer(ctx, recs[d.idx].x, recs[d.idx].y, state.time, '#6ad9cf');
          break;
        case DrawKind.Secret:
          this.drawSecretCue(ctx, secretList[d.idx], state.time, isLow);
          break;
        case DrawKind.Treasure:
          this.drawTreasure(ctx, trs[d.idx], state.time, isLow);
          break;
        case DrawKind.TreasureHidden:
          this.drawShimmer(ctx, trs[d.idx].x, trs[d.idx].y, state.time, '#6ad9cf');
          break;
        case DrawKind.Clue:
          this.drawClueMarker(ctx, clues[d.idx].x, clues[d.idx].y, clues[d.idx].color, state.time);
          break;
        case DrawKind.Site:
          this.drawAnomalySite(ctx, sites[d.idx], state.time, isLow);
          break;
        case DrawKind.Npc: {
          const n = npcs[d.idx];
          // Catalogue characters in the world (Julian, Milo, Tessa) use the same
          // approved model as the roster preview so their look never drifts.
          if (n.characterId === 'julian' || n.characterId === 'milo' || n.characterId === 'tessa') {
            drawCatalogueCharacter(ctx, {
              id: n.characterId,
              x: n.x,
              y: n.y,
              facing: n.facing,
              time: state.time,
              anim: 'idle',
              animProgress: 0,
              expression: 'observant',
              quality: q,
            });
            if (!labelState.suppressInWorld) drawNpcLabel(ctx, n, state.time, state.phase !== 'title');
          } else {
            drawNpc(ctx, n, state.time, q, shadowSlip, state.phase !== 'title');
          }
          break;
        }
        case DrawKind.Enemy: {
          const en = enemies[d.idx];
          const lodFar = Math.hypot(en.x - camX, en.y - camY) > 560;
          drawEnemy(ctx, en, state.time, q, lodFar);
          break;
        }
        case DrawKind.Player: {
          const def = PLAYABLE_CHARACTERS[state.activeChar];
          // Yu Van Goh's delicate hairline filaments linking his empty hands to nearby world anchors
          if (state.activeChar === 'yu' && !isLow && state.yuLinkTargets.length > 0 && state.phase === 'playing') {
            drawYuConnectionFilaments(
              ctx,
              state.playerX,
              state.playerY,
              state.yuLinkTargets,
              state.time,
              state.playerAnim === 'ability'
            );
          }
          if (state.phase !== 'title') {
            ctx.strokeStyle = def.accentColor;
            ctx.globalAlpha = 0.56;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(state.playerX, state.playerY + 3, 21, 10, 0, 0, Math.PI * 2);
            ctx.stroke();
            if (state.dashCooldown > 0) {
              const pct = 1 - state.dashCooldown / state.dashMaxCooldown;
              ctx.globalAlpha = 0.78;
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.ellipse(state.playerX, state.playerY + 3, 25, 12, 0, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
          }

          const tr = state.shiftTransition;
          if (tr && tr.active && tr.timer > 0) {
            const t = 1 - Math.max(0, tr.timer / tr.duration); // 0 -> 1
            const easeOut = 1 - Math.pow(1 - t, 3);
            const outAlpha = Math.max(0, (1 - t * 1.2) * 0.85);
            const outShiftX = -Math.cos(tr.fromFacing) * t * 10 - t * 4;
            // Outgoing form trails from the switch point toward the player's current position,
            // so rapid movement/dashing during a switch never leaves a detached static ghost.
            const outFollowX = tr.fromX + (state.playerX - tr.fromX) * easeOut;
            const outFollowY = tr.fromY + (state.playerY - tr.fromY) * easeOut;
            const outAnim = tr.fromAnim === state.playerAnim ? state.playerAnim : tr.fromAnim;
            const outProgress = tr.fromAnim === state.playerAnim ? state.playerAnimProgress : 0.5;
            if (outAlpha > 0.03) {
              drawPlayableCharacter(ctx, {
                id: tr.fromChar,
                x: outFollowX + outShiftX,
                y: outFollowY,
                facing: tr.fromFacing,
                speed: playerSpeed,
                time: state.time,
                anim: outAnim,
                animProgress: outProgress,
                comboStep: state.playerCombo,
                expression: 'neutral',
                hitFlash: 0,
                pressure: tr.fromPressure,
                flicker: false,
                shadowSlip,
                quality: q,
                idleLookOffset: 0,
                idleAdjust: 0,
                deathProgress: 0,
                scarfTrail: [],
                equipped: tr.fromEquipped,
                alphaOverride: outAlpha,
                scaleXOverride: 1 - t * 0.14,
                scaleYOverride: 1 + t * 0.06,
                skipShadow: true,
                skipAura: true,
              });
            }

            // Character-specific switching seam between outgoing & incoming forms
            drawShiftLocusVfx(ctx, tr, state.playerX, state.playerY);

            // Incoming character smoothly settles in with subtle arrival ease
            const inAlpha = Math.min(1, 0.18 + easeOut * 0.9);
            const settleY = -(1 - easeOut) * 6;
            drawPlayableCharacter(ctx, {
              id: state.activeChar,
              x: state.playerX,
              y: state.playerY + settleY,
              facing: state.playerFacing,
              speed: playerSpeed,
              time: state.time,
              anim: state.playerAnim,
              animProgress: state.playerAnimProgress,
              comboStep: state.playerCombo,
              expression: state.playerExpr,
              hitFlash: state.playerHitFlash,
              hitDirX: state.playerHitDirX,
              pressure: state.playerPressure,
              flicker: false,
              shadowSlip,
              quality: q,
              idleLookOffset: state.idleLookOffset,
              idleAdjust: state.idleAdjust,
              deathProgress: state.playerDeathProgress,
              scarfTrail: state.scarfTrail,
              equipped: state.playerEquipped,
              alphaOverride: inAlpha,
              scaleXOverride: 0.88 + easeOut * 0.12,
              scaleYOverride: 1.09 - easeOut * 0.09,
            });
          } else {
            drawPlayableCharacter(ctx, {
              id: state.activeChar,
              x: state.playerX,
              y: state.playerY,
              facing: state.playerFacing,
              speed: playerSpeed,
              time: state.time,
              anim: state.playerAnim,
              animProgress: state.playerAnimProgress,
              comboStep: state.playerCombo,
              expression: state.playerExpr,
              hitFlash: state.playerHitFlash,
              hitDirX: state.playerHitDirX,
              pressure: state.playerPressure,
              flicker: state.playerInvuln > 0 && state.dashTimer <= 0,
              shadowSlip,
              quality: q,
              idleLookOffset: state.idleLookOffset,
              idleAdjust: state.idleAdjust,
              deathProgress: state.playerDeathProgress,
              scarfTrail: state.scarfTrail,
              equipped: state.playerEquipped,
            });
            // Braced block arc in the facing direction
            if (state.playerBlocking && state.phase === 'playing') {
              ctx.save();
              ctx.translate(state.playerX, state.playerY - 24);
              ctx.rotate(state.playerFacing);
              ctx.strokeStyle = def.accentColor;
              ctx.globalAlpha = 0.85;
              ctx.lineWidth = 2.6;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.arc(0, 0, 26, -1.05, 1.05);
              ctx.stroke();
              ctx.strokeStyle = '#e8e2d5';
              ctx.globalAlpha = 0.5;
              ctx.lineWidth = 1.3;
              ctx.beginPath();
              ctx.arc(0, 0, 21, -0.9, 0.9);
              ctx.stroke();
              ctx.restore();
            }
          }
          break;
        }
      }
    }

    // 10. Slashes, Projectiles & Pooled Particles
    this.drawSlashes(ctx, state.slashes);
    this.drawProjectiles(ctx, state.projectiles);
    this.drawParticles(ctx, state.particles);

    // 11. Wildlife (Medium & High only)
    if (!isLow) {
      this.drawWildlife(ctx, state.world, state.time, q === 'medium', vl, vr, vt, vb);
    }

    // 12. Floating Combat Texts
    this.drawFloatingTexts(ctx, state.floatingTexts);

    // 13. Interior exit beacon (when inside a dungeon)
    if (this.interactiveInteriorExitActive(state) && state.phase === 'playing') {
      ctx.save();
      ctx.strokeStyle = '#e8d49c';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(state.playerX, state.playerY - 18);
      ctx.lineTo(state.playerX, state.playerY - 58);
      ctx.stroke();
      ctx.restore();
    }

    // 13. Diegetic Interact Prompt & Objective Chevron
    if (state.phase === 'playing' && state.interactPrompt) {
      this.drawWorldPrompt(ctx, state.interactPrompt, state.time);
    }
    if (state.phase === 'playing' && state.objectiveTarget) {
      this.drawChevron(ctx, state.playerX, state.playerY, state.objectiveTarget, state.time);
    }

    // 14. Drifting Cloud Shadows (High only)
    if (q === 'high') {
      this.drawCloudShadows(ctx, camX, camY, w, h, state.time);
    }

    // 15. Subtle Ambient Event visual particles (e.g. upward-drifting dust during reverse_drift)
    if (state.ambientEvent && !isLow) {
      this.drawAmbientEventOverlay(ctx, state.ambientEvent, camX, camY, w, h, state.time);
    }

    ctx.restore();

    // 16. Screen-space region tone, day phase, weather & shift ripple
    ctx.fillStyle = REGIONS[state.region].ambientTint;
    ctx.fillRect(0, 0, w, h);
    this.drawDayPhaseTint(ctx, w, h, state.dayPhase);
    this.drawWeatherOverlay(ctx, w, h, state.weather, state.time, q);

    if (!isLow) {
      const tr = state.shiftTransition;
      if (tr && tr.active && tr.timer > 0) {
        const t = 1 - Math.max(0, tr.timer / tr.duration);
        ctx.globalAlpha = 1 - t;
        ctx.drawImage(this.getVignette(w, h, tr.fromChar), 0, 0, w, h);
        ctx.globalAlpha = t;
        ctx.drawImage(this.getVignette(w, h, tr.toChar), 0, 0, w, h);
        ctx.globalAlpha = 1;
      } else {
        ctx.drawImage(this.getVignette(w, h, state.activeChar), 0, 0, w, h);
      }
    }

    if (state.shiftFlash > 0) {
      drawScreenShiftVfx(ctx, w, h, state.shiftFlash, state.shiftFlashColor, state.activeChar, q);
    }
  }

  /** Entry room of a dungeon; the exit beacon and the EXIT label both sit at its centre. */
  private getEntryRoom(dungeon: DungeonDef): DungeonDef['rooms'][number] {
    return dungeon.rooms.find((r) => r.id.includes('entry')) ?? dungeon.rooms[0];
  }

  /**
   * Full-resolution text and prompt layer drawn after the pixel pass has been
   * upscaled, so labels stay crisp while the world underneath keeps its chunky pixels.
   */
  public renderOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, state: RenderState): void {
    this.pixelMode = false;
    labelState.suppressInWorld = false;
    const camX = state.cameraX + state.shakeX;
    const camY = state.cameraY + state.shakeY;
    const hw = w * 0.5;
    const hh = h * 0.5;

    ctx.save();
    ctx.translate(Math.round(hw - camX), Math.round(hh - camY));

    if (state.inInterior && state.dungeon) {
      const entry = this.getEntryRoom(state.dungeon);
      ctx.save();
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#e8d49c';
      ctx.textAlign = 'center';
      ctx.fillText('EXIT', entry.x + entry.w * 0.5, entry.y + entry.h * 0.5 - 20);
      ctx.restore();
    } else {
      const vl = camX - hw - 130;
      const vr = camX + hw + 130;
      const vt = camY - hh - 140;
      const vb = camY + hh + 140;

      if (2400 + 280 >= vl && 2400 - 280 <= vr && 2400 + 280 >= vt && 2400 - 280 <= vb) {
        ctx.save();
        ctx.translate(2400, 2400);
        this.drawSettlementPlazaLabels(ctx);
        ctx.restore();
      }
      for (const d of DUNGEON_CATALOG) {
        if (d.entryX < vl || d.entryX > vr || d.entryY < vt || d.entryY > vb || !d.name) continue;
        ctx.save();
        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(232, 223, 200, 0.82)';
        ctx.textAlign = 'center';
        ctx.fillText(d.name, d.entryX, d.entryY + 24);
        ctx.restore();
      }
      const showTags = state.phase !== 'title';
      for (const n of state.world.npcs) {
        if (n.hiddenWhenUnlocked && state.unlockedChars.has(n.hiddenWhenUnlocked)) continue;
        if (n.hidden) continue;
        if (n.x < vl || n.x > vr || n.y < vt || n.y > vb) continue;
        drawNpcLabel(ctx, n, state.time, showTags);
      }
    }

    this.drawFloatingTexts(ctx, state.floatingTexts);
    if (state.phase === 'playing' && state.interactPrompt) this.drawWorldPrompt(ctx, state.interactPrompt, state.time);
    ctx.restore();
  }

  private drawDayPhaseTint(ctx: CanvasRenderingContext2D, w: number, h: number, phase: DayPhase): void {
    if (phase === 'dawn') {
      ctx.fillStyle = 'rgba(255, 190, 140, 0.12)';
      ctx.fillRect(0, 0, w, h);
    } else if (phase === 'dusk') {
      ctx.fillStyle = 'rgba(104, 78, 142, 0.17)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255, 160, 110, 0.05)';
      ctx.fillRect(0, 0, w, h * 0.34);
    } else if (phase === 'night') {
      ctx.fillStyle = 'rgba(10, 18, 42, 0.25)';
      ctx.fillRect(0, 0, w, h);
    }
  }

  private drawWeatherOverlay(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    weather: WeatherKind,
    time: number,
    quality: GraphicsQuality
  ): void {
    if (weather === 'clear') return;

    if (weather === 'drizzle') {
      const count = quality === 'low' ? 14 : quality === 'medium' ? 26 : 40;
      ctx.strokeStyle = 'rgba(190, 225, 235, 0.26)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const x = ((i * 173 + time * 430) % (w + 80)) - 40;
        const y = ((i * 97 + time * 780) % (h + 40)) - 20;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 4, y + 12);
      }
      ctx.stroke();
      return;
    }

    // Mist / haze: three soft drifting ellipses (2 on Low), no gradients or blur.
    const col =
      weather === 'desert_haze' ? 'rgba(232, 204, 156,' : weather === 'canopy_mist' ? 'rgba(168, 232, 196,' : 'rgba(196, 226, 232,';
    const bands = quality === 'low' ? 2 : 3;
    // Keep mist subtle so palette snapping does not turn a drifting band into a flat patch.
    const alpha = weather === 'desert_haze' ? 0.03 : 0.035;
    ctx.fillStyle = `${col}${alpha})`;
    for (let i = 0; i < bands; i++) {
      const yy = h * (0.24 + i * 0.26) + Math.sin(time * 0.24 + i * 1.7) * 14;
      const xx = w * 0.5 + Math.sin(time * 0.11 + i * 2.1) * w * 0.08;
      ctx.beginPath();
      ctx.ellipse(xx, yy, w * 0.66, h * (weather === 'desert_haze' ? 0.1 : 0.13), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawRoads(
    ctx: CanvasRenderingContext2D,
    world: WorldData,
    isLow: boolean,
    vl: number,
    vr: number,
    vt: number,
    vb: number
  ): void {
    const pal = {
      cobble: { edge: '#4a4c46', fill: '#8a8577' },
      sand_trail: { edge: '#7c5f3c', fill: '#c9ab78' },
      forest_path: { edge: '#1f3427', fill: '#5a4c38' },
      broken_slate: { edge: '#2f2938', fill: '#76687f' },
      coastal_stone: { edge: '#2f4549', fill: '#8a9c9c' },
    };
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < world.roads.length; i++) {
      const r = world.roads[i];
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const pt of r.points) {
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.y > maxY) maxY = pt.y;
      }
      if (maxX + r.width < vl || minX - r.width > vr || maxY + r.width < vt || minY - r.width > vb) continue;
      const p = pal[r.style];
      ctx.beginPath();
      r.points.forEach((pt, k) => (k === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.strokeStyle = p.edge;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = r.width + 14;
      ctx.stroke();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = p.fill;
      ctx.lineWidth = r.width;
      if (!isLow && r.style === 'broken_slate') ctx.setLineDash([44, 10]);
      ctx.stroke();
      if (!isLow && r.style === 'broken_slate') ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
  }

  private drawSettlementPlaza(ctx: CanvasRenderingContext2D, _time: number, vl: number, vr: number, vt: number, vb: number): void {
    if (2400 + 280 < vl || 2400 - 280 > vr || 2400 + 280 < vt || 2400 - 280 > vb) return;
    // Octagonal stylized low-poly plaza flagstones
    ctx.save();
    ctx.translate(2400, 2400);
    ctx.fillStyle = '#9e9788';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(a) * 238;
      const y = Math.sin(a) * 238;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6d675c';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner worn flagstone rings and radial wear spokes (batched, settlement-only detail)
    ctx.strokeStyle = 'rgba(92, 86, 72, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const rad of [92, 158, 205]) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const x = Math.cos(a) * rad;
        const y = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      ctx.moveTo(Math.cos(a) * 58, Math.sin(a) * 58);
      ctx.lineTo(Math.cos(a) * 232, Math.sin(a) * 232);
    }
    ctx.stroke();

    if (!this.pixelMode) this.drawSettlementPlazaLabels(ctx);
    ctx.restore();
  }

  /** Cardinal road labels carved into the plaza flagstones. */
  private drawSettlementPlazaLabels(ctx: CanvasRenderingContext2D): void {
    // Subtle cardinal markings leading out to the 4 regions
    ctx.save();
    ctx.font = '600 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(40, 38, 34, 0.72)';
    ctx.fillText('W • DESERT', -182, 3);
    ctx.fillText('N • CANOPY', 0, -196);
    ctx.fillText('E • MESA', 182, 3);
    ctx.fillText('S • COAST', 0, 202);
    ctx.restore();
  }

  /** Shallow wake around the player while wading. Cheap rings, no particles. */
  private drawWadeRings(ctx: CanvasRenderingContext2D, state: RenderState, isLow: boolean): void {
    if (state.phase !== 'playing') return;
    const zone = waterAt(state.playerX, state.playerY, state.world.water);
    if (!zone || zone.kind === 'chasm') return;
    const moving = Math.hypot(state.playerVx, state.playerVy) > 30;
    const t = state.time;
    ctx.save();
    ctx.strokeStyle = 'rgba(214, 246, 248, 0.34)';
    ctx.lineWidth = 1.4;
    const rings = isLow ? 1 : 3;
    for (let i = 0; i < rings; i++) {
      const ph = (t * (moving ? 0.9 : 0.35) + i / rings) % 1;
      ctx.globalAlpha = (1 - ph) * (moving ? 0.5 : 0.28);
      ctx.beginPath();
      ctx.ellipse(state.playerX, state.playerY + 4, 11 + ph * 22, 5 + ph * 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Waterline band at the feet
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = 'rgba(190, 236, 240, 0.55)';
    ctx.beginPath();
    ctx.ellipse(state.playerX, state.playerY + 3, 12, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (moving && !isLow) {
      const dir = Math.atan2(state.playerVy, state.playerVx);
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      for (const side of [-0.7, 0.7]) {
        ctx.moveTo(state.playerX + Math.cos(dir + side) * 12, state.playerY + 4 + Math.sin(dir + side) * 5);
        ctx.lineTo(state.playerX + Math.cos(dir + side) * 20, state.playerY + 4 + Math.sin(dir + side) * 8);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawWater(
    ctx: CanvasRenderingContext2D,
    world: WorldData,
    time: number,
    quality: GraphicsQuality,
    vl: number,
    vr: number,
    vt: number,
    vb: number
  ): void {
    const step = quality === 'low' ? 120 : quality === 'medium' ? 85 : 64;
    for (let i = 0; i < world.water.length; i++) {
      const w = world.water[i];
      if (w.x + w.w < vl || w.x > vr || w.y + w.h < vt || w.y > vb) continue;

      // Bank edge
      ctx.fillStyle =
        w.kind === 'chasm'
          ? '#2c242e'
          : w.kind === 'oasis'
          ? '#8fa368'
          : w.kind === 'wetland'
          ? '#52695c'
          : '#a89f88';
      ctx.fillRect(w.x - 8, w.y - 8, w.w + 16, w.h + 16);

      // Outer & inner flat low-poly depth bands
      ctx.fillStyle =
        w.kind === 'chasm'
          ? '#14111a'
          : w.kind === 'sea'
          ? '#1e4e63'
          : w.kind === 'wetland'
          ? '#2e5d5e'
          : '#266d7a';
      ctx.fillRect(w.x, w.y, w.w, w.h);

      ctx.fillStyle =
        w.kind === 'chasm'
          ? '#1d1826'
          : w.kind === 'sea'
          ? '#27627a'
          : w.kind === 'wetland'
          ? '#3a7070'
          : '#348896';
      ctx.fillRect(w.x + 12, w.y + 12, Math.max(4, w.w - 24), Math.max(4, w.h - 24));

      if (w.kind !== 'chasm') {
        // Dark wet shoreline band just inside the bank
        ctx.strokeStyle = 'rgba(10, 30, 36, 0.20)';
        ctx.lineWidth = 5;
        ctx.strokeRect(w.x + 3, w.y + 3, w.w - 6, w.h - 6);

        // Gently breathing foam edge (offset by time; skipped on Low)
        if (quality !== 'low') {
          const foamInset = 8 + Math.sin(time * 1.5 + w.x * 0.01) * 1.6;
          ctx.strokeStyle = 'rgba(238, 252, 252, 0.30)';
          ctx.lineWidth = 2;
          ctx.strokeRect(w.x + foamInset, w.y + foamInset, w.w - foamInset * 2, w.h - foamInset * 2);

          // Sea-specific breaking foam ticks along the northern shoreline
          if (w.kind === 'sea') {
            ctx.strokeStyle = 'rgba(245, 253, 253, 0.5)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            const xs = Math.max(w.x + 30, Math.floor(vl / 95) * 95);
            const xe = Math.min(w.x + w.w - 30, vr);
            for (let x = xs; x < xe; x += 95) {
              const yy = w.y + 18 + Math.sin(time * 1.8 + x * 0.03) * 3;
              ctx.moveTo(x, yy);
              ctx.lineTo(x + 26, yy + 1.5);
            }
            ctx.stroke();
          }
        }
      }

      if (w.kind !== 'chasm') {
        ctx.strokeStyle = 'rgba(215, 245, 250, 0.28)';
        ctx.lineWidth = 2;
        const ys = Math.max(w.y + 22, Math.floor(vt / step) * step);
        const ye = Math.min(w.y + w.h - 18, vb);
        const xs = Math.max(w.x + 28, Math.floor(vl / 110) * 110);
        const xe = Math.min(w.x + w.w - 28, vr);
        ctx.beginPath();
        for (let y = ys; y < ye; y += step) {
          for (let x = xs; x < xe; x += 110) {
            const ox = Math.sin(time * 1.4 + y * 0.03 + x * 0.02) * 8;
            ctx.moveTo(x + ox - 12, y);
            ctx.lineTo(x + ox + 12, y);
          }
        }
        ctx.stroke();
      }
    }
  }

  private drawBridges(ctx: CanvasRenderingContext2D, state: RenderState, vl: number, vr: number, vt: number, vb: number): void {
    for (const b of state.world.bridges) {
      if (b.x + b.w < vl || b.x > vr || b.y + b.h < vt || b.y > vb) continue;
      const solid =
        b.kind === 'wood' ||
        b.kind === 'stone' ||
        (b.kind === 'overlap' && state.activeChar === 'jon') ||
        (b.kind === 'auroral' && state.activeChar === 'vivian') ||
        (b.kind === 'sluice' && !!b.puzzleId && state.world.solvedPuzzles.has(b.puzzleId)) ||
        b.lingerTimer > 0;

      if (solid) {
        // Ink-outlined bridge deck: planks or stone slabs, a shaded far edge
        // and four capped corner posts, so each crossing reads as built structure.
        const ink = '#12141a';
        const fill =
          b.kind === 'wood'
            ? '#7a4c2d'
            : b.kind === 'overlap'
              ? '#5d6878'
              : b.kind === 'auroral'
                ? 'rgba(82, 185, 184, 0.85)'
                : b.kind === 'sluice'
                  ? '#6f6557'
                  : '#9b917f';
        ctx.fillStyle = ink;
        ctx.fillRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
        ctx.fillStyle = fill;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        // Shaded far edge for depth.
        ctx.fillStyle = 'rgba(10, 12, 18, 0.28)';
        if (b.orientation === 'horizontal') ctx.fillRect(b.x, b.y + b.h - 12, b.w, 12);
        else ctx.fillRect(b.x + b.w - 12, b.y, 12, b.h);
        // Alternating plank or slab bands.
        if (b.orientation === 'horizontal') {
          let k = 0;
          for (let x = b.x + 14; x < b.x + b.w - 10; x += 22, k++) {
            ctx.fillStyle = k % 2 === 0 ? 'rgba(255, 249, 234, 0.17)' : 'rgba(18, 20, 28, 0.2)';
            ctx.fillRect(x, b.y + 5, 14, b.h - 18);
          }
        } else {
          let k = 0;
          for (let y = b.y + 14; y < b.y + b.h - 10; y += 22, k++) {
            ctx.fillStyle = k % 2 === 0 ? 'rgba(255, 249, 234, 0.17)' : 'rgba(18, 20, 28, 0.2)';
            ctx.fillRect(b.x + 5, y, b.w - 18, 14);
          }
        }
        ctx.strokeStyle = b.kind === 'overlap' ? '#e07a68' : b.kind === 'auroral' ? '#b6e3fb' : ink;
        ctx.lineWidth = b.kind === 'overlap' ? 5 : 3;
        ctx.strokeRect(b.x + 2.5, b.y + 2.5, b.w - 5, b.h - 5);
        // Capped corner posts.
        const postCap =
          b.kind === 'stone' || b.kind === 'sluice' ? '#c4b8a0' : b.kind === 'auroral' ? '#8cdcd4' : '#c1884c';
        const postShade =
          b.kind === 'stone' || b.kind === 'sluice' ? '#6f6557' : b.kind === 'auroral' ? '#2d979c' : '#7a4c2d';
        for (const [px, py] of [
          [b.x + 8, b.y + 8],
          [b.x + b.w - 18, b.y + 8],
          [b.x + 8, b.y + b.h - 22],
          [b.x + b.w - 18, b.y + b.h - 22],
        ]) {
          ctx.fillStyle = ink;
          ctx.fillRect(px - 2, py - 2, 14, 18);
          ctx.fillStyle = postCap;
          ctx.fillRect(px, py, 10, 14);
          ctx.fillStyle = postShade;
          ctx.fillRect(px + 5, py, 5, 14);
        }
      } else {
        const col = b.kind === 'overlap' ? '#e07a68' : b.kind === 'auroral' ? '#6ad9cf' : '#c8c0b0';
        ctx.save();
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.45 + Math.sin(state.time * 3) * 0.15;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.strokeRect(b.x + 6, b.y + 6, b.w - 12, b.h - 12);
        ctx.setLineDash([]);
        ctx.restore();

        const cx = b.x + b.w * 0.5;
        const cy = b.y + b.h * 0.5;
        if (Math.hypot(state.playerX - cx, state.playerY - cy) < 260) {
          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(12, 15, 20, 0.86)';
          ctx.fillRect(cx - 54, cy - 12, 108, 20);
          ctx.fillStyle = col;
          ctx.fillText(
            b.kind === 'overlap' ? '[1] JON' : b.kind === 'auroral' ? '[2] VIVIAN' : 'SLUICE WHEEL',
            cx,
            cy + 2
          );
        }
      }
    }
  }

  private drawGrass(
    ctx: CanvasRenderingContext2D,
    tufts: GrassTuft[],
    time: number,
    quality: GraphicsQuality,
    vl: number,
    vr: number,
    vt: number,
    vb: number
  ): void {
    for (const r of REGION_LIST) this.grassBuckets[r].length = 0;
    const step = quality === 'low' ? 3 : quality === 'medium' ? 2 : 1;
    for (let i = 0; i < tufts.length; i += step) {
      const g = tufts[i];
      if (g.x < vl || g.x > vr || g.y < vt || g.y > vb) continue;
      this.grassBuckets[g.region].push(g);
    }
    ctx.lineCap = 'round';
    ctx.lineWidth = 2;
    const t2 = time * 1.9;
    for (const r of REGION_LIST) {
      const b = this.grassBuckets[r];
      if (b.length === 0) continue;
      ctx.strokeStyle = REGIONS[r].grassColor;
      ctx.beginPath();
      for (let i = 0; i < b.length; i++) {
        const g = b[i];
        const sw = quality === 'low' ? 0 : Math.sin(t2 + g.x * 0.01 + g.seed) * 3.8 * g.scale;
        ctx.moveTo(g.x - 3, g.y);
        ctx.lineTo(g.x - 5 + sw, g.y - 10 * g.scale);
        ctx.moveTo(g.x + 2, g.y);
        ctx.lineTo(g.x + 5 + sw, g.y - 11 * g.scale);
      }
      ctx.stroke();
    }
  }

  private drawCentralMarker(ctx: CanvasRenderingContext2D, time: number, stabilized: number, isLow: boolean): void {
    ctx.save();
    ctx.translate(2400, 2400);
    // Uncanny signature detail: shadow points UP-LEFT toward the sun instead of away!
    ctx.fillStyle = 'rgba(14, 16, 20, 0.34)';
    ctx.beginPath();
    ctx.moveTo(-14, 4);
    ctx.lineTo(-68, -28);
    ctx.lineTo(-42, -38);
    ctx.lineTo(14, 0);
    ctx.closePath();
    ctx.fill();

    // Base plinth
    ctx.fillStyle = '#5c5850';
    ctx.beginPath();
    ctx.moveTo(-36, 12);
    ctx.lineTo(-28, -10);
    ctx.lineTo(28, -10);
    ctx.lineTo(36, 12);
    ctx.closePath();
    ctx.fill();

    // Split low-poly stone monolith with subtle reality seam between halves
    const gap = 3.5 + Math.sin(time * 1.8) * 1.6;
    if (!isLow) this.env.drawGlow(ctx, 0, -42, 52, '#e8dfc8', 0.25 + stabilized * 0.08);
    ctx.fillStyle = '#c4bcb0';
    ctx.beginPath();
    ctx.moveTo(-20, -10);
    ctx.lineTo(-gap, -78);
    ctx.lineTo(-gap, -10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#474c54';
    ctx.beginPath();
    ctx.moveTo(20, -10);
    ctx.lineTo(gap, -74);
    ctx.lineTo(gap, -10);
    ctx.closePath();
    ctx.fill();

    // Three subtle alignment nodes on plinth
    const cols = ['#e0b263', '#6ad9a8', '#d8d6cf'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < stabilized ? cols[i] : '#292826';
      ctx.fillRect(-19 + i * 16, -2, 6, 6);
    }
    ctx.restore();
  }

  private drawConfluenceArch(ctx: CanvasRenderingContext2D, x: number, y: number, stabilized: number, time: number, isLow: boolean): void {
    const open = stabilized >= 3;
    ctx.save();
    ctx.translate(x, y);
    if (!isLow) this.env.drawGlow(ctx, 0, -40, 72, open ? '#e8e2d5' : '#8a8299', open ? 0.42 : 0.22);
    ctx.fillStyle = '#4a4d54';
    ctx.fillRect(-46, -82, 18, 86);
    ctx.fillRect(28, -82, 18, 86);
    ctx.fillStyle = '#6f737d';
    ctx.fillRect(-52, -92, 104, 16);
    if (open) {
      ctx.fillStyle = `rgba(224, 232, 238, ${0.22 + Math.sin(time * 2) * 0.08})`;
      ctx.fillRect(-28, -76, 56, 78);
    } else {
      ctx.strokeStyle = 'rgba(220, 210, 190, 0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-26, -72, 52, 70);
    }
    ctx.restore();
  }

  private drawSeal(ctx: CanvasRenderingContext2D, s: WorldData['seals'][number], activeChar: PlayableCharacterId, time: number): void {
    const isYu = activeChar === 'yu';
    ctx.save();
    ctx.fillStyle = s.hitFlash > 0 ? '#ffffff' : 'rgba(26, 28, 34, 0.86)';
    ctx.fillRect(s.x, s.y - 34, s.w, s.h + 34);
    ctx.strokeStyle = isYu ? '#ffffff' : '#b8b5ad';
    ctx.lineWidth = isYu ? 3 : 2;
    ctx.strokeRect(s.x, s.y - 34, s.w, s.h + 34);
    // Minimalist negative-space keyhole absence (empty circle, no teeth)
    const cx = s.x + s.w * 0.5;
    const cy = s.y + s.h * 0.5 - 16;
    ctx.strokeStyle = `rgba(232, 230, 223, ${0.45 + Math.sin(time * 3) * 0.25})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, isYu ? 12 : 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawWaystone(ctx: CanvasRenderingContext2D, ws: WorldData['waystones'][number], isLow: boolean): void {
    ctx.save();
    ctx.translate(ws.x, ws.y);
    if (ws.discovered && !isLow) this.env.drawGlow(ctx, 0, -24, 40, '#9bd9d6', 0.35);
    ctx.fillStyle = ws.discovered ? '#cfd4d6' : '#6e706d';
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(11, -10);
    ctx.lineTo(9, 4);
    ctx.lineTo(-9, 4);
    ctx.lineTo(-11, -10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#252b2e';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = ws.discovered ? '#6ad9cf' : '#3a3d3c';
    ctx.fillRect(-3, -28, 6, 12);
    ctx.restore();
  }

  private drawRecord(ctx: CanvasRenderingContext2D, rec: WorldData['records'][number], time: number): void {
    ctx.save();
    ctx.translate(rec.x, rec.y);
    ctx.fillStyle = rec.discovered ? '#9c9689' : '#dfd7c6';
    ctx.strokeStyle = rec.discovered ? '#5c5850' : '#d6b984';
    ctx.lineWidth = 2;
    ctx.fillRect(-12, -32, 24, 34);
    ctx.strokeRect(-12, -32, 24, 34);
    ctx.fillStyle = '#5a5347';
    ctx.fillRect(-7, -24, 14, 2);
    ctx.fillRect(-7, -17, 14, 2);
    ctx.fillRect(-7, -10, 10, 2);
    if (!rec.discovered) {
      ctx.fillStyle = '#e8d49c';
      ctx.beginPath();
      ctx.arc(0, -41 + Math.sin(time * 3.5) * 2.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawTreasure(ctx: CanvasRenderingContext2D, tr: WorldData['treasures'][number], time: number, isLow: boolean): void {
    const bob = Math.sin(time * 3 + tr.x * 0.01) * 3.5;
    if (!isLow) this.env.drawGlow(ctx, tr.x, tr.y - 12 + bob, 26, tr.grantEquipmentId ? '#e0b263' : '#d8e6e2', 0.42);
    ctx.fillStyle = tr.grantEquipmentId ? '#e8c47a' : '#d6e3df';
    ctx.strokeStyle = '#1d2024';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tr.x, tr.y - 24 + bob);
    ctx.lineTo(tr.x + 9, tr.y - 13 + bob);
    ctx.lineTo(tr.x, tr.y - 2 + bob);
    ctx.lineTo(tr.x - 9, tr.y - 13 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  private drawClueMarker(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, time: number): void {
    const p = Math.sin(time * 3.5) * 3;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x, y - 18 + p, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillRect(x - 1.5, y - 22 + p, 3, 5);
    ctx.fillRect(x - 1.5, y - 15 + p, 3, 2);
  }

  /** Subtle in-world cue for a found (not yet opened) passage. Deliberately not a quest marker. */
  private drawSecretCue(
    ctx: CanvasRenderingContext2D,
    sec: WorldData['secrets'][number],
    time: number,
    isLow: boolean
  ): void {
    const pulse = 0.35 + Math.sin(time * 1.8 + sec.x * 0.01) * 0.12;
    ctx.save();
    ctx.translate(sec.x, sec.y);
    ctx.globalAlpha = pulse;
    if (sec.revealMode === 'tessa_shadow') {
      // A dark seam where a shadow crosses the wall
      ctx.strokeStyle = 'rgba(20, 22, 30, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-9, 2);
      ctx.lineTo(-4, -30);
      ctx.lineTo(6, -33);
      ctx.stroke();
      if (!isLow) {
        ctx.strokeStyle = 'rgba(201, 123, 99, 0.55)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-6, -4);
        ctx.lineTo(4, -26);
        ctx.stroke();
      }
    } else if (sec.revealMode === 'vivian_sight') {
      // Faint forked auroral crack in wet stone (a possibility, not an arrow)
      ctx.strokeStyle = '#6ad9cf';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-7, 3);
      ctx.lineTo(-2, -14);
      ctx.lineTo(-6, -27);
      ctx.moveTo(-2, -14);
      ctx.lineTo(6, -26);
      ctx.stroke();
    } else if (sec.revealMode === 'yu_absence') {
      // Hairline seam with nothing behind it
      ctx.strokeStyle = '#e8e5dd';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.lineTo(1, -30);
      ctx.stroke();
      if (!isLow) {
        ctx.globalAlpha = pulse * 0.5;
        ctx.strokeRect(-9, -32, 18, 34);
      }
    } else {
      // Observation: dry dust-free patch against the surrounding surface
      ctx.fillStyle = 'rgba(232, 223, 200, 0.5)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(232, 223, 200, 0.6)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-8, -8);
      ctx.lineTo(8, -8);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawShimmer(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, color: string): void {
    ctx.save();
    ctx.globalAlpha = 0.26 + Math.sin(time * 3.2 + x) * 0.14;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(x, y - 12, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  private drawAnomalySite(ctx: CanvasRenderingContext2D, st: WorldData['sites'][number], time: number, isLow: boolean): void {
    ctx.save();
    ctx.translate(st.x, st.y);
    if (!isLow) this.env.drawGlow(ctx, 0, -36, st.stabilized ? 42 : 68, st.color, st.stabilized ? 0.3 : 0.5);
    if (st.stabilized) {
      ctx.strokeStyle = st.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -32, 16, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.save();
      ctx.translate(0, -38);
      ctx.rotate(time * 0.9);
      ctx.strokeStyle = st.color;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-26, -26, 52, 52);
      ctx.rotate(-time * 1.9);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-18, -18, 36, 36);
      ctx.restore();
      ctx.fillStyle = '#111018';
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.lineTo(13, -38);
      ctx.lineTo(0, -8);
      ctx.lineTo(-13, -38);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawSlashes(ctx: CanvasRenderingContext2D, list: SlashEffect[]): void {
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (!s.active) continue;
      const t = 1 - s.life / s.maxLife;
      const a = Math.max(0, 1 - t);
      ctx.save();
      ctx.translate(s.x, s.y - 18);
      ctx.rotate(s.angle);
      if (s.flip) ctx.scale(1, -1);
      const start = -s.arc * 0.5;
      const end = start + s.arc * Math.min(1, t * 2.2 + 0.25);

      if (s.style === 'duality') {
        const isBlade = s.weaponId === 'eq_jon_blade';
        ctx.lineCap = isBlade ? 'butt' : 'round';
        // Jon's dual overlapping arcs (razor doubled edge for Shortblade, heavy twin impact for Knuckles)
        ctx.strokeStyle = s.secondary;
        ctx.globalAlpha = a * (isBlade ? 0.68 : 0.52);
        ctx.lineWidth = (isBlade ? (s.heavy ? 9 : 6) : s.heavy ? 19 : 12) * (1 - t * 0.4);
        ctx.beginPath();
        ctx.arc(-5, -3, s.radius + (isBlade ? 7 : 5), start, end);
        ctx.stroke();

        ctx.strokeStyle = isBlade ? '#f2f5f8' : s.color;
        ctx.globalAlpha = a * 0.96;
        ctx.lineWidth = (isBlade ? (s.heavy ? 6 : 4) : s.heavy ? 10.5 : 7) * (1 - t * 0.45);
        ctx.beginPath();
        ctx.arc(0, 0, s.radius, start, end);
        ctx.stroke();
      } else {
        // Yu Van Goh's restrained negative-space erasure crescent
        const hasRing = s.weaponId === 'eq_yu_ring';
        ctx.strokeStyle = '#101216';
        ctx.globalAlpha = a * 0.78;
        ctx.lineWidth = (s.heavy ? 16 : 11) * (1 - t * 0.35);
        ctx.beginPath();
        ctx.arc(0, 0, s.radius, start, end);
        ctx.stroke();

        ctx.strokeStyle = hasRing ? '#ffffff' : '#e8e5dd';
        ctx.globalAlpha = a * 0.86;
        ctx.lineWidth = hasRing ? 2.4 : 1.7;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius + 4, start, end);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D, list: Projectile[]): void {
    for (let i = 0; i < list.length; i++) {
      const pr = list[i];
      if (!pr.active) continue;
      if (pr.owner === 'player' && pr.character === 'vivian' && !pr.fading) {
        // Equipment-specific auroral projectile: sleek stylus dart OR split-prong caliper prism bolt
        const ang = Math.atan2(pr.vy, pr.vx);
        ctx.save();
        ctx.translate(pr.x, pr.y - 18);
        ctx.rotate(ang);

        if (pr.weaponId === 'eq_viv_compass_rod') {
          // Twin brass prongs framing a suspended prism (Refracted Brass Caliper)
          ctx.strokeStyle = '#d8bc7e';
          ctx.lineWidth = 1.55;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-11, -4.6);
          ctx.lineTo(8, -2.4);
          ctx.lineTo(13, -3.4);
          ctx.moveTo(-11, 4.6);
          ctx.lineTo(8, 2.4);
          ctx.lineTo(13, 3.4);
          ctx.moveTo(-11, 0);
          ctx.lineTo(-4, 0);
          ctx.stroke();

          // Faint violet alternate-path wake
          ctx.strokeStyle = 'rgba(183, 169, 242, 0.55)';
          ctx.lineWidth = 1.05;
          ctx.beginPath();
          ctx.moveTo(-8, 0);
          ctx.lineTo(-19, -5.5);
          ctx.moveTo(-8, 0);
          ctx.lineTo(-19, 5.5);
          ctx.stroke();

          // Suspended central prism diamond
          ctx.fillStyle = '#e8fffc';
          ctx.beginPath();
          ctx.moveTo(11, 0);
          ctx.lineTo(5, -3.2);
          ctx.lineTo(-2, 0);
          ctx.lineTo(5, 3.2);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#6ad9cf';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        } else {
          // Single faceted crystal dart (Glass Surveyor's Stylus)
          ctx.strokeStyle = 'rgba(183, 169, 242, 0.55)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-4, 0);
          ctx.lineTo(-17, -4.5);
          ctx.moveTo(-4, 0);
          ctx.lineTo(-17, 4.5);
          ctx.stroke();
          ctx.fillStyle = '#9bf7ec';
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.lineTo(-4, -3.6);
          ctx.lineTo(-9, 0);
          ctx.lineTo(-4, 3.6);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        continue;
      }

      ctx.globalAlpha = pr.fading ? Math.max(0, pr.life * 2.4) : 0.92;
      ctx.strokeStyle = pr.fading ? '#8c9096' : pr.color;
      ctx.lineWidth = pr.radius * 0.8;
      ctx.beginPath();
      ctx.moveTo(pr.prevX, pr.prevY - 18);
      ctx.lineTo(pr.x, pr.y - 18);
      ctx.stroke();

      ctx.fillStyle = pr.fading ? '#a4a8ad' : pr.color;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y - 18, pr.fading ? pr.radius * 0.7 : pr.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawZones(ctx: CanvasRenderingContext2D, zones: ZoneEffect[], time: number, quality: GraphicsQuality): void {
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      if (z.kind === 'choice_sight') {
        drawChoiceSightZone(ctx, z, time, quality);
        continue;
      }
      if (z.kind === 'unmake') {
        drawUnmakeZone(ctx, z, quality);
        continue;
      }
      if (z.kind === 'overlap' || z.kind === 'delayed_strike') {
        drawOverlapZone(ctx, z, z.kind === 'delayed_strike');
        continue;
      }

      const t = 1 - z.life / z.maxLife;
      ctx.save();
      ctx.translate(z.x, z.y);

      if (z.kind === 'telegraph_circle') {
        ctx.fillStyle = 'rgba(224, 92, 82, 0.16)';
        ctx.beginPath();
        ctx.arc(0, 0, z.maxRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(224, 92, 82, 0.28)';
        ctx.beginPath();
        ctx.arc(0, 0, z.maxRadius * Math.min(1, t), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(240, 118, 108, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, z.maxRadius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (z.kind === 'telegraph_line') {
        const len = z.length ?? 220;
        ctx.rotate(z.angle ?? 0);
        ctx.fillStyle = `rgba(224, 92, 82, ${0.14 + t * 0.22})`;
        ctx.fillRect(0, -14, len, 28);
        ctx.strokeStyle = 'rgba(245, 132, 120, 0.9)';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(0, -14, len, 28);
      } else {
        const r = z.maxRadius * (0.2 + 0.8 * Math.pow(t, 0.6));
        ctx.globalAlpha = Math.max(0, 1 - t) * 0.8;
        ctx.strokeStyle = z.color;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, list: Particle[]): void {
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, (p.life / p.maxLife) * p.alpha);
      ctx.fillStyle = p.color;
      const py = p.y - p.z;
      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(p.x, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'poly') {
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, py - s);
        ctx.lineTo(p.x + s * 0.85, py + s * 0.6);
        ctx.lineTo(p.x - s * 0.85, py + s * 0.6);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(p.x - p.size, py - p.size * 0.45, p.size * 2, p.size * 0.9);
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawWildlife(
    ctx: CanvasRenderingContext2D,
    world: WorldData,
    time: number,
    half: boolean,
    vl: number,
    vr: number,
    vt: number,
    vb: number
  ): void {
    const step = half ? 2 : 1;
    for (let i = 0; i < world.activeWildlife.length; i += step) {
      const wf = world.activeWildlife[i];
      if (wf.homeX < vl - 120 || wf.homeX > vr + 120 || wf.homeY < vt - 120 || wf.homeY > vb + 120) continue;
      const p = time * (wf.kind === 'bird' ? 0.65 : 1.0) + wf.phase;
      const wx = wf.homeX + Math.cos(p) * (wf.kind === 'bird' ? 85 : 38);
      const wy = wf.homeY + Math.sin(p * 1.3) * (wf.kind === 'bird' ? 52 : 22) - 34;
      const flap = Math.sin(time * (wf.kind === 'bird' ? 9 : 14) + wf.phase) * 4;
      ctx.strokeStyle = wf.color;
      ctx.lineWidth = wf.kind === 'bird' ? 2.2 : 1.6;
      ctx.beginPath();
      ctx.moveTo(wx - 6, wy + flap);
      ctx.lineTo(wx, wy);
      ctx.lineTo(wx + 6, wy + flap);
      ctx.stroke();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, list: FloatingText[]): void {
    if (this.pixelMode) return;
    ctx.textAlign = 'center';
    for (let i = 0; i < list.length; i++) {
      const ft = list[i];
      if (!ft.active) continue;
      ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.font = `700 ${Math.round(13 * ft.scale)}px "Inter", sans-serif`;
      ctx.fillStyle = 'rgba(10, 12, 16, 0.8)';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1.5);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
  }

  private drawWorldPrompt(ctx: CanvasRenderingContext2D, prompt: InteractPrompt, time: number): void {
    if (this.pixelMode) return;
    const bob = Math.sin(time * 3.8) * 2.5;
    const text = `[${prompt.key}] ${prompt.label}`;
    ctx.font = '600 11px "Inter", sans-serif';
    const tw = ctx.measureText(text).width + 20;
    const px = prompt.x - tw * 0.5;
    const py = prompt.y - 84 + bob;
    ctx.fillStyle = 'rgba(12, 15, 20, 0.9)';
    ctx.fillRect(px, py, tw, 22);
    ctx.strokeStyle = prompt.suggestedChar ? PLAYABLE_CHARACTERS[prompt.suggestedChar].accentColor : '#d9ccb2';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(px, py, tw, 22);
    ctx.fillStyle = '#f5f0e6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, prompt.x, py + 11);
  }

  private drawChevron(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    target: { x: number; y: number; color: string },
    time: number
  ): void {
    const dx = target.x - px;
    const dy = target.y - py;
    if (dx * dx + dy * dy < 240 * 240) return;
    const a = Math.atan2(dy, dx);
    const r = 56 + Math.sin(time * 3) * 2.5;
    ctx.save();
    ctx.translate(px + Math.cos(a) * r, py - 16 + Math.sin(a) * r);
    ctx.rotate(a);
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = target.color;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-4, -5);
    ctx.lineTo(-1.5, 0);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawCloudShadows(ctx: CanvasRenderingContext2D, camX: number, camY: number, w: number, h: number, time: number): void {
    ctx.fillStyle = 'rgba(12, 16, 22, 0.065)';
    const drift = (time * 18) % 900;
    const bx = Math.floor((camX - w * 0.7) / 900) * 900;
    const by = Math.floor((camY - h * 0.7) / 700) * 700;
    ctx.beginPath();
    for (let x = bx - 900; x < camX + w * 0.8 + 450; x += 900) {
      for (let y = by; y < camY + h * 0.8 + 350; y += 700) {
        const cx = x + drift;
        const cy = y + 110;
        ctx.moveTo(cx + 230, cy);
        ctx.ellipse(cx, cy, 230, 96, -0.18, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  }

  private drawAmbientEventOverlay(
    ctx: CanvasRenderingContext2D,
    ev: AmbientEvent,
    camX: number,
    camY: number,
    w: number,
    h: number,
    time: number
  ): void {
    const fade = Math.sin((ev.timer / ev.maxTimer) * Math.PI);
    ctx.globalAlpha = fade * 0.5;
    if (ev.kind === 'reverse_drift') {
      ctx.fillStyle = '#e8dfc8';
      for (let i = 0; i < 16; i++) {
        const px = camX - w * 0.45 + ((i * 197) % Math.max(100, w * 0.9));
        const py = camY + h * 0.45 - (((time * 68 + i * 73) % Math.max(100, h * 0.9)));
        ctx.fillRect(px, py, 2.5, 6);
      }
    } else if (ev.kind === 'auroral_whisper') {
      ctx.strokeStyle = '#6ad9cf';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(camX - 240, camY - 140);
      ctx.quadraticCurveTo(camX, camY - 190 + Math.sin(time * 2) * 20, camX + 240, camY - 130);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** Overworld marker for a dungeon mouth (always drawn so entrances are discoverable). */
  private drawDungeonEntrance(ctx: CanvasRenderingContext2D, x: number, y: number, name: string, time: number): void {
    const pulse = 0.6 + Math.sin(time * 2.2 + x * 0.01) * 0.18;
    ctx.save();
    ctx.globalAlpha = pulse;
    // Stacked stone arch
    ctx.fillStyle = '#3b352c';
    ctx.fillRect(x - 26, y - 6, 52, 12);
    ctx.fillStyle = '#2a2520';
    ctx.fillRect(x - 18, y - 44, 36, 42);
    ctx.fillStyle = '#0e0c0a';
    ctx.fillRect(x - 12, y - 34, 24, 32);
    ctx.strokeStyle = '#e8d49c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y - 54);
    ctx.lineTo(x + 7, y - 46);
    ctx.lineTo(x, y - 38);
    ctx.lineTo(x - 7, y - 46);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    if (name && !this.pixelMode) {
      ctx.save();
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(232, 223, 200, 0.82)';
      ctx.textAlign = 'center';
      ctx.fillText(name, x, y + 24);
      ctx.restore();
    }
  }

  /** Full interior scene for an active dungeon. */
  private renderInterior(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    state: RenderState,
    dungeon: DungeonDef
  ): void {
    const q = state.quality;
    const isLow = q === 'low';
    const camX = state.cameraX + state.shakeX;
    const camY = state.cameraY + state.shakeY;
    const hw = w * 0.5;
    const hh = h * 0.5;
    const vl = camX - hw - 130;
    const vr = camX + hw + 130;
    const vt = camY - hh - 140;
    const vb = camY + hh + 140;
    const playerSpeed = Math.hypot(state.playerVx, state.playerVy);

    ctx.save();
    ctx.fillStyle = '#14161a';
    ctx.fillRect(0, 0, w, h);
    ctx.translate(Math.round(hw - camX), Math.round(hh - camY));

    this.dungeonRenderer.drawInterior(ctx, dungeon, state.time, q, vl, vr, vt, vb);

    for (const trap of dungeon.traps) this.dungeonRenderer.drawFloorTrap(ctx, trap, state.time, q);
    for (const door of dungeon.doors) {
      const puzzleSolved = !!door.requiredPuzzle && !!state.flags[`puzzleSolved_${door.requiredPuzzle}`];
      this.dungeonRenderer.drawDoor(ctx, door, puzzleSolved, true);
    }
    for (const node of dungeon.puzzles) {
      const solved = !!state.flags[`puzzleSolved_${node.puzzleId}`];
      this.dungeonRenderer.drawPuzzleDevice(ctx, node, solved, state.activeChar === 'vivian', state.time);
    }

    // Collectible glints
    for (const col of dungeon.collectibles) {
      if (col.collected) continue;
      const col2 = col.kind === 'record' ? '#e8d49c' : col.kind === 'equipment' ? '#6ad9cf' : '#a8f0c8';
      ctx.save();
      ctx.globalAlpha = 0.7 + Math.sin(state.time * 3 + col.x * 0.1) * 0.2;
      ctx.fillStyle = col2;
      ctx.beginPath();
      ctx.moveTo(col.x, col.y - 12);
      ctx.lineTo(col.x + 7, col.y - 2);
      ctx.lineTo(col.x, col.y + 8);
      ctx.lineTo(col.x - 7, col.y - 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    const b = getDungeonBounds(dungeon);
    for (const en of state.world.enemies) {
      if (en.dead) continue;
      if (en.x < b.minX - 40 || en.x > b.maxX + 40 || en.y < b.minY - 40 || en.y > b.maxY + 40) continue;
      drawEnemy(ctx, en, state.time, q, false);
    }

    // Exit beacon in the entry room
    const entry = this.getEntryRoom(dungeon);
    const ex = entry.x + entry.w * 0.5;
    const ey = entry.y + entry.h * 0.5;
    ctx.save();
    ctx.strokeStyle = '#e8d49c';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ex, ey + 4, 26, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (!this.pixelMode) {
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#e8d49c';
      ctx.textAlign = 'center';
      ctx.fillText('EXIT', ex, ey - 20);
    }
    ctx.restore();

    this.drawSlashes(ctx, state.slashes);
    this.drawProjectiles(ctx, state.projectiles);
    this.drawParticles(ctx, state.particles);
    this.drawFloatingTexts(ctx, state.floatingTexts);

    drawPlayableCharacter(ctx, {
      id: state.activeChar,
      x: state.playerX,
      y: state.playerY,
      facing: state.playerFacing,
      speed: playerSpeed,
      time: state.time,
      anim: state.playerAnim,
      animProgress: state.playerAnimProgress,
      comboStep: state.playerCombo,
      expression: state.playerExpr,
      hitFlash: state.playerHitFlash,
      hitDirX: state.playerHitDirX,
      pressure: state.playerPressure,
      flicker: state.playerInvuln > 0 && state.dashTimer <= 0,
      shadowSlip: 0,
      quality: q,
      idleLookOffset: state.idleLookOffset,
      idleAdjust: state.idleAdjust,
      deathProgress: state.playerDeathProgress,
      scarfTrail: state.scarfTrail,
      equipped: state.playerEquipped,
    });

    if (state.phase === 'playing' && state.interactPrompt) this.drawWorldPrompt(ctx, state.interactPrompt, state.time);

    // Reference-style dungeon lighting: cool blue stone shadow, a warm ember
    // pool around the player and the entry beacon, and cold crystal glints on
    // nearby uncollected objects. The pixel pass bands these gradients into
    // flat palette shades.
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgb(108, 122, 176)';
    ctx.fillRect(camX - hw - 8, camY - hh - 8, w + 16, h + 16);
    ctx.restore();

    // Overlay lifts lit stone toward ember orange without painting glow into the
    // black void outside the dungeon rooms, so light stays inside the halls.
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    const pg = ctx.createRadialGradient(state.playerX, state.playerY - 6, 8, state.playerX, state.playerY - 6, 250);
    pg.addColorStop(0, 'rgba(255, 190, 96, 0.95)');
    pg.addColorStop(0.45, 'rgba(244, 146, 70, 0.72)');
    pg.addColorStop(1, 'rgba(214, 104, 66, 0)');
    ctx.fillStyle = pg;
    ctx.fillRect(state.playerX - 250, state.playerY - 256, 500, 500);
    const eg = ctx.createRadialGradient(ex, ey, 4, ex, ey, 84);
    eg.addColorStop(0, 'rgba(255, 206, 124, 0.9)');
    eg.addColorStop(1, 'rgba(240, 160, 80, 0)');
    ctx.fillStyle = eg;
    ctx.fillRect(ex - 84, ey - 84, 168, 168);
    ctx.restore();

    // Cold crystal glints on nearby uncollected objects (screen blend, tight radius).
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const col of dungeon.collectibles) {
      if (col.collected) continue;
      if (col.x < vl - 40 || col.x > vr + 40 || col.y < vt - 40 || col.y > vb + 40) continue;
      const cg = ctx.createRadialGradient(col.x, col.y - 2, 2, col.x, col.y - 2, 42);
      cg.addColorStop(0, 'rgba(130, 200, 255, 0.75)');
      cg.addColorStop(0.5, 'rgba(70, 120, 235, 0.3)');
      cg.addColorStop(1, 'rgba(30, 60, 180, 0)');
      ctx.fillStyle = cg;
      ctx.fillRect(col.x - 42, col.y - 44, 84, 84);
    }
    ctx.restore();

    ctx.restore();

    if (!isLow) {
      ctx.fillStyle = 'rgba(8, 10, 14, 0.16)';
      ctx.fillRect(0, 0, w, h);
    }
  }

  private interactiveInteriorExitActive(state: RenderState): boolean {
    return !!(state as unknown as { inInterior?: boolean }).inInterior;
  }

  private getVignette(w: number, h: number, char: PlayableCharacterId): HTMLCanvasElement {
    const cw = Math.max(64, Math.round(w * 0.25));
    const ch = Math.max(64, Math.round(h * 0.25));
    const dims = `${cw}x${ch}`;
    if (this.vignetteDims !== dims) {
      this.vignetteCache.clear();
      this.vignetteDims = dims;
    }
    const existing = this.vignetteCache.get(char);
    if (existing) return existing;
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const g = c.getContext('2d');
    if (g) {
      const vig = g.createRadialGradient(cw * 0.5, ch * 0.5, Math.min(cw, ch) * 0.32, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.78);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(
        1,
        char === 'vivian'
          ? 'rgba(10, 26, 30, 0.36)'
          : char === 'yu'
          ? 'rgba(14, 15, 18, 0.42)'
          : 'rgba(16, 15, 18, 0.38)'
      );
      g.fillStyle = vig;
      g.fillRect(0, 0, cw, ch);
    }
    this.vignetteCache.set(char, c);
    return c;
  }

  private ensureMinimapBase(size: number, world: WorldData): HTMLCanvasElement {
    if (this.minimapBase && this.minimapSize === size) return this.minimapBase;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    if (g) {
      const s = size / WORLD_SIZE;
      g.drawImage(this.env.getTerrainCache(), 0, 0, size, size);
      for (const w of world.water) {
        g.fillStyle = w.kind === 'chasm' ? '#14111a' : '#256678';
        g.fillRect(w.x * s, w.y * s, Math.max(2, w.w * s), Math.max(2, w.h * s));
      }
      g.strokeStyle = 'rgba(232, 224, 202, 0.65)';
      g.lineWidth = 1.6;
      for (const r of world.roads) {
        g.beginPath();
        r.points.forEach((p, i) => (i === 0 ? g.moveTo(p.x * s, p.y * s) : g.lineTo(p.x * s, p.y * s)));
        g.stroke();
      }
    }
    this.minimapBase = c;
    this.minimapSize = size;
    return c;
  }

  public renderMinimap(
    ctx: CanvasRenderingContext2D,
    size: number,
    world: WorldData,
    playerX: number,
    playerY: number,
    activeChar: PlayableCharacterId
  ): void {
    const s = size / WORLD_SIZE;
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(this.ensureMinimapBase(size, world), 0, 0);

    // Progressive fog-of-war cells over unexplored terrain
    const cell = size / FOG_RES;
    ctx.fillStyle = 'rgba(12, 15, 20, 0.76)';
    for (let gy = 0; gy < FOG_RES; gy++) {
      for (let gx = 0; gx < FOG_RES; gx++) {
        if (!world.fog[gy * FOG_RES + gx]) {
          ctx.fillRect(gx * cell, gy * cell, cell + 0.5, cell + 0.5);
        }
      }
    }

    // Discovered waystones
    for (const ws of world.waystones) {
      if (!ws.discovered) continue;
      ctx.fillStyle = '#6ad9cf';
      ctx.fillRect(ws.x * s - 2, ws.y * s - 2, 4, 4);
    }

    // Regional anomaly sites
    for (const st of world.sites) {
      ctx.fillStyle = st.stabilized ? '#7ee6b2' : st.color;
      ctx.beginPath();
      ctx.arc(st.x * s, st.y * s, st.stabilized ? 2.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(playerX * s, playerY * s, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PLAYABLE_CHARACTERS[activeChar].accentColor;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
}
