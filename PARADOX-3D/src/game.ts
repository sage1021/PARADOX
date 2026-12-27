import * as THREE from 'three';
import { applyEnvironment, DayPhase, DAY_PHASES, WATER_LEVEL, RIFT, OASIS, World, QualitySettings, Obstacle, buildRegion } from './world';
import { RegionId, regionDef } from './regions';
import { buildCamp, buildIdleGroup, REGION_VILLAGER_SPECS, Villager } from './npcs';
import {
  animateCharacter,
  animateEnemy,
  buildCharacter,
  buildEnemy,
  CharId,
  CharacterRig,
  EnemyKind,
  EnemyRig,
} from './models';
import { CHAR_STATS } from './stats';
import { EventBus } from './events';
import { GameState } from './state';
import { effectiveStats } from './stats';
import { saveGame } from './save';
import { BenchmarkCharacter } from './gltfCharacter';

export type Mode = 'menu' | 'play';

export { CHAR_STATS };

interface Enemy {
  kind: EnemyKind;
  rig: EnemyRig;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  baseSpeed: number;
  baseCooldown: number;
  radius: number;
  range: number;
  windupTime: number;
  cooldownTime: number;
  state: 'idle' | 'chase' | 'windup' | 'recover' | 'dead';
  timer: number;
  cooldown: number;
  hit: number;
  knock: THREE.Vector3;
  isBoss: boolean;
  phase2: boolean;
  deadTime: number;
}

interface Projectile {
  mesh: THREE.Mesh;
  dir: THREE.Vector3;
  life: number;
  damage: number;
  owner: 'player';
}

interface Vfx {
  obj: THREE.Object3D;
  life: number;
  maxLife: number;
  grow: number;
  spin: number;
}

interface Telegraph {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

export interface GameCallbacks {
  onToast(text: string): void;
  onFloater(world: THREE.Vector3, text: string, kind?: 'normal' | 'heal' | 'boss'): void;
  onPlayerDamaged(): void;
  onBossChange(): void;
}

export class SliceGame {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  world: World;

  mode: Mode = 'menu';
  paused = false;

  private callbacks: GameCallbacks;
  private qualitySettings: QualitySettings;

  private playerRig: CharacterRig;
  private playerGroup: THREE.Group;
  private playerLight: THREE.PointLight;
  benchmarkChar: BenchmarkCharacter | null = null;
  benchmarkActive = false;
  private lastDt = 0.016;
  private pos = new THREE.Vector3(0, 0, -6);
  private facing = 0;
  private hp: Record<CharId, number>;
  private active: CharId = 'jon';

  private keys = new Set<string>();
  private attackTimer = 0;
  private attackCooldown = 0;
  private comboStep = 0;
  private comboWindow = 0;
  private dodgeTimer = 0;
  private dodgeCooldown = 0;
  private invuln = 0;
  private hitTimer = 0;
  private abilityCooldown = 0;


  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private vfx: Vfx[] = [];
  private telegraphs: Telegraph[] = [];
  private bursts: { meshes: THREE.Mesh[]; velocities: THREE.Vector3[]; life: number; maxLife: number }[] = [];
  private boss: Enemy | null = null;
  riftActive = false;

  dialogueNpc: string | null = null;
  dialogueIndex = 0;

  private menuCamReady = false;

  camYaw = Math.PI * 0.15;
  camPitch = 0.24;
  camDist = 5.6;
  private camTarget = new THREE.Vector3();

  private displayChars: CharacterRig[] = [];
  private obstacleList: Obstacle[];
  private villagers: Villager[] = [];
  private campGroup: THREE.Group | null = null;
  private idleGroup: THREE.Group | null = null;
  phase: DayPhase = 'day';
  private phaseClock = 0;
  currentRegion: RegionId = 'ash_silt_reach';

  readonly events: EventBus;
  state: GameState;

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera, world: World, quality: QualitySettings, callbacks: GameCallbacks, state: GameState, events: EventBus) {
    this.scene = scene;
    this.camera = camera;
    this.world = world;
    this.qualitySettings = quality;
    this.callbacks = callbacks;
    this.state = state;
    this.events = events;
    this.obstacleList = [...world.obstacles];
    this.currentRegion = world.regionId;
    // Start at the spawn of the region the world was built for. The boot
    // world is always Ash-Silt Reach (for the menu backdrop); Continue
    // enters the saved region through loadState(), which moves the player
    // to that region's spawn.
    const bootSpawn = regionDef(world.regionId).spawn;
    this.pos.set(bootSpawn.x, world.terrainHeight(bootSpawn.x, bootSpawn.z), bootSpawn.z);

    // Sync hp from state (or defaults).
    for (const c of ['jon', 'vivian', 'yu'] as CharId[]) {
      if (!state.characters[c].hp) state.characters[c].hp = CHAR_STATS[c].maxHp;
    }
    this.hp = { jon: state.characters.jon.hp, vivian: state.characters.vivian.hp, yu: state.characters.yu.hp };
    this.active = state.activeChar;

    this.playerRig = buildCharacter('jon');
    this.playerGroup = new THREE.Group();
    this.playerGroup.add(this.playerRig.root);
    this.playerLight = new THREE.PointLight(0xfff2d6, 2.6, 9, 1.6);
    this.playerLight.position.set(0, 1.8, 0);
    this.playerGroup.add(this.playerLight);
    this.playerGroup.visible = false;
    this.scene.add(this.playerGroup);

    this.buildMenuCharacters();

    if (world.regionId === 'ash_silt_reach') {
      this.campGroup = buildCamp(this.scene);
    } else {
      this.idleGroup = buildIdleGroup(this.scene, world.regionId, (x, z) => world.terrainHeight(x, z));
    }
    this.spawnRegionVillagers(world.regionId);
    this.world.setPhase(this.phase);
  }

  /* ---------- menu ---------- */

  private buildMenuCharacters(): void {
    const ids: CharId[] = ['jon', 'vivian', 'yu'];
    ids.forEach((id, i) => {
      const rig = buildCharacter(id);
      rig.root.position.set(OASIS.x + (i - 1) * 1.5, 0, OASIS.z + OASIS.r + 0.9);
      rig.root.position.y = this.terrain(rig.root.position.x, rig.root.position.z);
      rig.root.rotation.y = Math.PI + (i - 1) * 0.18;
      this.scene.add(rig.root);
      this.displayChars.push(rig);
    });
  }

  setBenchmarkCharacter(char: BenchmarkCharacter): void {
    this.benchmarkChar = char;
    // Attach a simple weapon socket to the right hand bone.
    const w = new THREE.Group();
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.7, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xcfd8d4, metalness: 0.8, roughness: 0.25 })
    );
    blade.position.y = -0.35;
    w.add(blade);
    char.attachWeapon(w);

    if (this.mode === 'play') {
      if (this.benchmarkActive) {
        this.playerRig.root.visible = false;
        if (!this.playerGroup.children.includes(char.root)) {
          this.playerGroup.add(char.root);
        }
        char.root.position.set(0, 0, 0);
        char.root.rotation.set(0, 0, 0);
      } else {
        this.scene.add(char.root);
        char.root.position.copy(this.playerGroup.position);
      }
    } else {
      // Keep the CC0 benchmark character out of the menu scene.
    }
  }

  enableBenchmarkPlayer(on: boolean): void {
    this.benchmarkActive = on && this.benchmarkChar !== null;
    if (this.mode === 'play' && this.benchmarkChar) {
      if (this.benchmarkActive) {
        this.playerRig.root.visible = false;
        if (!this.playerGroup.children.includes(this.benchmarkChar.root)) {
          this.playerGroup.add(this.benchmarkChar.root);
        }
        this.benchmarkChar.root.position.set(0, 0, 0);
        this.benchmarkChar.root.rotation.set(0, 0, 0);
      } else {
        this.playerRig.root.visible = true;
        if (this.playerGroup.children.includes(this.benchmarkChar.root)) {
          this.playerGroup.remove(this.benchmarkChar.root);
        }
      }
    }
  }

  startGame(): void {
    this.mode = 'play';
    this.displayChars.forEach((rig) => this.scene.remove(rig.root));
    this.displayChars = [];
    this.playerGroup.visible = true;
    this.playerGroup.position.copy(this.pos);
    this.playerGroup.position.y = this.terrain(this.pos.x, this.pos.z);
    this.camYaw = Math.PI * 0.15;
    if (this.benchmarkActive && this.benchmarkChar) {
      this.playerRig.root.visible = false;
      if (!this.playerGroup.children.includes(this.benchmarkChar.root)) {
        this.playerGroup.add(this.benchmarkChar.root);
      }
      this.benchmarkChar.root.position.set(0, 0, 0);
      this.benchmarkChar.root.rotation.set(0, 0, 0);
    } else if (this.playerRig.root.visible === false) {
      this.playerRig.root.visible = true;
    }
    this.spawnStarterEnemies();
  }

  private spawnStarterEnemies(): void {
    this.spawnRegionEnemies(this.currentRegion);
  }

  private spawnRegionEnemies(regionId: RegionId): void {
    // Remove existing enemies from scene.
    for (const en of this.enemies) this.scene.remove(en.rig.root);
    this.enemies = [];
    this.boss = null;
    this.riftActive = false;
    const def = regionDef(regionId);
    for (const e of def.enemies) this.spawn(e.kind, e.x, e.z);
  }

  /* ---------- input ---------- */

  keyDown(code: string): void {
    this.keys.add(code);
    if (this.mode !== 'play' || this.paused) return;
    if (code === 'Space') this.dodge();
    if (code === 'KeyJ') this.attack();
    if (code === 'KeyQ') this.useAbility();
    if (code === 'KeyE') this.interact();
    if (code === 'Digit1') this.setCharacter('jon');
    if (code === 'Digit2') this.setCharacter('vivian');
    if (code === 'Digit3') this.setCharacter('yu');
  }

  keyUp(code: string): void {
    this.keys.delete(code);
  }

  pointerAttack(): void {
    if (this.mode === 'play' && !this.paused) this.attack();
  }

  orbit(dx: number, dy: number): void {
    this.camYaw -= dx * 0.0032;
    // Sensible vertical look: a little below the horizon up to a high angle,
    // without flipping upside down or staring into the ground.
    this.camPitch = Math.min(1.2, Math.max(-0.7, this.camPitch + dy * 0.0026));
  }

  zoom(delta: number): void {
    this.camDist = Math.min(12, Math.max(3.5, this.camDist + delta * 0.002));
  }

  setCharacter(id: CharId): void {
    if (id === this.active) return;
    this.active = id;
    this.playerGroup.remove(this.playerRig.root);
    this.playerRig = buildCharacter(id);
    this.playerGroup.add(this.playerRig.root);
    applyEnvironment(this.playerRig.root);
    this.attackCooldown = 0;
    this.attackTimer = 0;
    this.callbacks.onToast(CHAR_STATS[id].name + '\n' + CHAR_STATS[id].domain);
    this.active = id;
    this.state.activeChar = id;
    this.state.characters[id].unlocked = true;
    this.callbacks.onBossChange();
  }

  /* ---------- combat ---------- */

  private attack(): void {
    if (this.attackCooldown > 0 || this.dodgeTimer > 0) return;
    const stats = effectiveStats(this.active, this.state);
    this.attackCooldown = stats.cooldown;
    this.attackTimer = stats.cooldown * 0.9;
    this.comboStep = this.comboWindow > 0 ? (this.comboStep + 1) % 3 : 0;
    this.comboWindow = 0.55;
    const dmg = Math.round(stats.damage * (1 + this.comboStep * 0.12));

    if (stats.ranged) {
      this.shoot(dmg);
      return;
    }

    const origin = this.playerGroup.position.clone();
    origin.y += 1.1;
    const forward = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
    this.spawnSlash(origin, forward, stats.accent);

    for (const en of this.enemies) {
      if (en.state === 'dead') continue;
      const to = new THREE.Vector3().subVectors(en.rig.root.position, origin);
      to.y = 0;
      const dist = to.length();
      if (dist > stats.range + en.radius) continue;
      to.normalize();
      if (to.dot(forward) < 0.25) continue;
      this.damageEnemy(en, dmg);
    }
  }

  private shoot(dmg: number): void {
    const origin = this.playerGroup.position.clone();
    origin.y += 1.25;
    const dir = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.09),
      new THREE.MeshBasicMaterial({ color: 0x6ad9cf })
    );
    mesh.position.copy(origin);
    this.scene.add(mesh);
    this.projectiles.push({ mesh, dir, life: 0.9, damage: dmg, owner: 'player' });
  }

  private damageEnemy(en: Enemy, dmg: number): void {
    en.hp -= dmg;
    en.hit = 0.32;
    en.knock.set(Math.sin(this.facing), 0, Math.cos(this.facing)).multiplyScalar(en.isBoss ? 0.12 : 0.5);
    this.callbacks.onFloater(en.rig.root.position.clone().add(new THREE.Vector3(0, en.rig.height, 0)), String(dmg), en.isBoss ? 'boss' : 'normal');
    this.spawnBurst(en.rig.root.position.clone(), en.isBoss ? 0xf0c473 : 0xe0664f, en.isBoss ? 18 : 8);
    if (en.isBoss && !en.phase2 && en.hp <= en.maxHp * 0.5) {
      en.phase2 = true;
      en.speed *= 1.35;
      en.cooldownTime *= 0.72;
      this.callbacks.onToast('PHASE 2\nTHE WARDEN UNBINDS THE RIFT');
      this.callbacks.onBossChange();
      this.spawnVfx(en.rig.root.position.clone(), 0xf0c473, 3.4, 0.7);
    }
    if (en.hp <= 0) this.killEnemy(en);
  }

  private killEnemy(en: Enemy): void {
    en.hp = 0;
    en.state = 'dead';
    en.deadTime = 0;
    this.spawnVfx(en.rig.root.position.clone(), en.rig.accent.getHex(), en.isBoss ? 4.2 : 1.6, 0.8);
    this.spawnBurst(en.rig.root.position.clone(), en.rig.accent.getHex(), en.isBoss ? 24 : 12);
    // Rewards.
    const shards = en.isBoss ? 25 : 3;
    const xp = en.isBoss ? 60 : 8;
    this.state.shards += shards;
    this.state.xp += xp;
    if (en.isBoss) {
      this.state.stabilizedSites.push('rift');
      this.completeQuest('q_defeat_warden');
    }
    this.events.emit({ type: 'enemyKilled', kind: en.kind, isBoss: en.isBoss, x: en.rig.root.position.x, z: en.rig.root.position.z });
    if (en.isBoss) {
      this.boss = null;
      this.riftActive = false;
      this.world.setRiftActive(false);
      this.callbacks.onToast('ANOMALY STABILISED\n' + en.rig.kind.toUpperCase() + ' RETURNED TO THE RECORD');
      this.callbacks.onBossChange();
      this.events.emit({ type: 'bossDefeated' });
    }
    this.callbacks.onBossChange();
  }

  private dodge(): void {
    if (this.dodgeCooldown > 0 || this.dodgeTimer > 0) return;
    this.dodgeTimer = 0.22;
    this.dodgeCooldown = 0.9;
    this.invuln = 0.3;
  }

  private useAbility(): void {
    if (this.abilityCooldown > 0) return;
    this.abilityCooldown = 5.2;
    const stats = effectiveStats(this.active, this.state);
    this.spawnVfx(this.playerGroup.position.clone(), Number('0x' + stats.accent.slice(1)), 4.5, 0.55);
    for (const en of this.enemies) {
      if (en.state === 'dead') continue;
      const d = en.rig.root.position.distanceTo(this.playerGroup.position);
      if (d < 5.2) this.damageEnemy(en, Math.round(stats.damage * 1.7));
    }
    this.callbacks.onToast('ABILITY · ' + stats.domain);
  }

  terrain(x: number, z: number): number {
    return this.world.terrainHeight(x, z);
  }

  enterRegion(id: RegionId, spawnX?: number, spawnZ?: number): void {
    if (id === this.currentRegion) return;
    // remove current world
    this.scene.remove(this.world.root);
    // clear enemies/projectiles/vfx/telegraphs
    for (const en of this.enemies) this.scene.remove(en.rig.root);
    this.enemies = [];
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    this.projectiles = [];
    for (const v of this.vfx) this.scene.remove(v.obj);
    this.vfx = [];
    for (const t of this.telegraphs) this.scene.remove(t.mesh);
    this.telegraphs = [];
    // remove villagers and their props
    for (const v of this.villagers) this.scene.remove(v.rig.root);
    this.villagers = [];
    if (this.campGroup) { this.scene.remove(this.campGroup); this.campGroup = null; }
    if (this.idleGroup) { this.scene.remove(this.idleGroup); this.idleGroup = null; }
    // rebuild world
    const newWorld = buildRegion(id, this.qualitySettings, this.scene);
    applyEnvironment(newWorld.root);
    this.world = newWorld;
    this.obstacleList = [...newWorld.obstacles];
    this.currentRegion = id;
    if (id === 'ash_silt_reach') {
      this.campGroup = buildCamp(this.scene);
    } else {
      this.idleGroup = buildIdleGroup(this.scene, id, (x, z) => newWorld.terrainHeight(x, z));
    }
    this.spawnRegionVillagers(id);
    // spawn region enemies
    this.spawnRegionEnemies(id);
    // teleport to spawn
    const def = regionDef(id);
    const sx = spawnX ?? def.spawn.x;
    const sz = spawnZ ?? def.spawn.z;
    this.pos.set(sx, this.terrain(sx, sz), sz);
    this.playerGroup.position.copy(this.pos);
    this.playerGroup.position.y = this.pos.y;
    // state
    this.state.currentRegion = id;
    if (!this.state.discoveredRegions.includes(id)) this.state.discoveredRegions.push(id);
    this.state.flags[id + '_discovered'] = true;
    // phase sync
    this.world.setPhase(this.phase);
    this.callbacks.onToast(def.name + '\n' + def.subtitle);
    this.events.emit({ type: 'regionChanged', regionId: id });
    // discover landmark? no, proximity later
  }

  /** Create the daily-activity villagers for a region, on that region's ground. */
  private spawnRegionVillagers(regionId: RegionId): void {
    const specs = REGION_VILLAGER_SPECS[regionId] ?? [];
    const ground = (x: number, z: number) => this.world.terrainHeight(x, z);
    this.villagers = specs.map((spec, i) => new Villager(spec, this.scene, this.phase, i, ground));
  }

  interact(): void {
    if (this.mode !== 'play') return;
    const it = this.nearInteractable();
    if (it) { this.enterRegion(it.target, it.spawnX, it.spawnZ); return; }
    if (this.currentRegion === 'dungeon_buried_archive') {
      if (this.nearKeyPickup()) {
        this.state.sharedItems.push({ id: 'item_archive_key', quantity: 1 });
        this.state.flags.key_archive_taken = true;
        this.callbacks.onToast('ARCHIVE KEY\nTAKEN — VAULT GATE IS AT THE CHEST (0,10)');
        saveGame(this.state, 0);
        return;
      }
      if (this.nearVaultGate()) {
        if (this.hasVaultKey() || this.vaultGateReady()) {
          this.state.flags.archive_vault_unlocked = true;
          saveGame(this.state, 0);
          this.enterRegion('dungeon_archive_vault', 0, -6);
        } else this.callbacks.onToast('LOCKED\nTHE GATE NEEDS THE ARCHIVE KEY');
        return;
      }
    }
    // Gateway transition.
    const gw = this.nearGateway();
    if (gw) {
      this.enterRegion(gw.target);
      // teleport to target spawn
      this.pos.set(gw.spawnX, this.terrain(gw.spawnX, gw.spawnZ), gw.spawnZ);
      this.playerGroup.position.copy(this.pos);
      return;
    }
    const villager = this.nearVillager();
    if (villager) {
      villager.faceTowards(this.playerGroup.position);
      this.callbacks.onToast(villager.spec.name + '\n' + villager.spec.line);
      this.dialogueNpc = villager.spec.name;
      this.dialogueIndex = 0;
      const key = villager.spec.name;
      this.state.talkedNpcs[key] = (this.state.talkedNpcs[key] ?? 0) + 1;
      this.events.emit({ type: 'npcTalked', npcId: key });
      // Quest progress: visit camp + talk all.
      if (!this.state.flags['camp_visited']) {
        this.state.flags['camp_visited'] = true;
        this.state.shards += 5;
        this.state.xp += 15;
        this.completeQuest('q_visit_camp');
        this.events.emit({ type: 'flagSet', flag: 'camp_visited' });
      }
      if (Object.keys(this.state.talkedNpcs).length >= 6) {
        if (!this.state.flags['all_villagers_talked']) {
          this.state.flags['all_villagers_talked'] = true;
          this.state.shards += 10;
          this.state.xp += 25;
          this.completeQuest('q_talk_all_villagers');
        }
      }
      return;
    }
    const d = Math.hypot(this.pos.x - RIFT.x, this.pos.z - RIFT.z);
    if (d > 7 || this.riftActive) return;
    this.completeQuest('q_reach_rift');
    this.spawnBoss();
  }

  private nearGateway(): { target: RegionId; spawnX: number; spawnZ: number; label: string } | null {
    for (const gw of this.world.gateways) {
      const d = Math.hypot(gw.x - this.pos.x, gw.z - this.pos.z);
      if (d < gw.r + 1.2) return gw as any;
    }
    return null;
  }

  private nearVillager(): Villager | null {
    let best: Villager | null = null;
    let bestDist = 2.9;
    for (const v of this.villagers) {
      const d = Math.hypot(v.position.x - this.pos.x, v.position.z - this.pos.z);
      if (d < bestDist) {
        best = v;
        bestDist = d;
      }
    }
    return best;
  }

  completeQuest(id: string): void {
    const q = this.state.quests.find((q) => q.id === id);
    if (!q || q.status === 'completed') return;
    q.status = 'completed';
    this.events.emit({ type: 'questCompleted', questId: id });
    const titles: Record<string, string> = {
      q_reach_rift: 'Touch the Buried Meridian Rift',
      q_defeat_warden: 'Stabilise the Anomaly',
      q_visit_camp: 'Visit the Camp',
      q_talk_all_villagers: 'Meet the Camp',
    };
    this.callbacks.onToast('QUEST COMPLETE\n' + (titles[id] ?? id));
  }

  private setPhase(phase: DayPhase): void {
    this.phase = phase;
    this.world.setPhase(phase);
    this.villagers.forEach((v) => v.setPhase(phase));
    const notes: Record<DayPhase, string> = {
      dawn: 'DAWN\nTHE CAMP WAKES',
      day: 'DAY\nWORK IN THE REACH',
      dusk: 'DUSK\nTHE LAMPS ARE LIT',
      night: 'NIGHT\nTHE WARDEN STIRS',
    };
    this.callbacks.onToast(notes[phase]);
  }

  private updateDay(dt: number): void {
    this.phaseClock += dt;
    if (this.phaseClock < 120) return;
    this.phaseClock = 0;
    const next = DAY_PHASES[(DAY_PHASES.indexOf(this.phase) + 1) % DAY_PHASES.length];
    this.setPhase(next);
  }

  spawnBoss(): void {
    if (this.riftActive) return;
    this.riftActive = true;
    this.world.setRiftActive(true);
    const boss = this.spawn('warden', RIFT.x, RIFT.z + 3.2);
    boss.isBoss = true;
    this.boss = boss;
    this.callbacks.onToast('SAND-BOUND WARDEN\nELITE ANOMALY ENCOUNTER');
    this.callbacks.onBossChange();
  }

  private spawn(kind: EnemyKind, x: number, z: number): Enemy {
    const rig = buildEnemy(kind);
    const y = this.terrain(x, z);
    rig.root.position.set(x, y, z);
    this.scene.add(rig.root);
    applyEnvironment(rig.root);
    const spec =
      kind === 'warden'
        ? { hp: 460, dmg: 22, speed: 2.25, radius: 1.25, range: 3.5, windup: 0.95, cd: 2.9 }
        : kind === 'hunter'
        ? { hp: 120, dmg: 14, speed: 4.15, radius: 0.65, range: 2.2, windup: 0.7, cd: 2.2 }
        : { hp: 58, dmg: 7, speed: 3.3, radius: 0.5, range: 1.7, windup: 0.45, cd: 1.7 };

    const enemy: Enemy = {
      kind,
      rig,
      hp: spec.hp,
      maxHp: spec.hp,
      damage: spec.dmg,
      speed: spec.speed,
      baseSpeed: spec.speed,
      baseCooldown: spec.cd,
      radius: spec.radius,
      range: spec.range,
      windupTime: spec.windup,
      cooldownTime: spec.cd,
      state: 'idle',
      timer: 0,
      cooldown: 0.5,
      hit: 0,
      knock: new THREE.Vector3(),
      isBoss: kind === 'warden',
      phase2: false,
      deadTime: 0,
    };
    this.enemies.push(enemy);
    return enemy;
  }

  /* ---------- vfx ---------- */

  private spawnVfx(at: THREE.Vector3, color: number, radius: number, life: number): void {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 1, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.copy(at);
    mesh.position.y += 0.12;
    this.scene.add(mesh);
    this.vfx.push({ obj: mesh, life, maxLife: life, grow: radius, spin: 2 });
  }

  private spawnSlash(at: THREE.Vector3, dir: THREE.Vector3, accent: string): void {
    const arc = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 2.2, 24, 1, -0.9, 1.8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(accent), transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
    );
    arc.rotation.x = -Math.PI / 2;
    arc.rotation.z = Math.atan2(dir.x, dir.z);
    arc.position.copy(at);
    arc.position.y += 0.25;
    this.scene.add(arc);
    this.vfx.push({ obj: arc, life: 0.22, maxLife: 0.22, grow: 1.15, spin: 5 });
  }

  private spawnBurst(at: THREE.Vector3, color: number, count = 10): void {
    const meshes: THREE.Mesh[] = [];
    const velocities: THREE.Vector3[] = [];
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), mat);
      m.position.copy(at);
      m.position.y += 0.6;
      this.scene.add(m);
      meshes.push(m);
      const v = new THREE.Vector3((Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4);
      velocities.push(v);
    }
    this.bursts.push({ meshes, velocities, life: 0.55, maxLife: 0.55 });
  }

  /* ---------- update ---------- */

  update(dt: number, time: number): void {
    this.lastDt = dt;
    if (this.mode === 'menu') {
      this.updateMenuCamera(time);
      this.animateDisplay(time);
      if (this.benchmarkChar) {
        this.benchmarkChar.applyPose({ moving: false, running: false, attacking: 0, dodge: 0, hit: 0, dead: false });
        this.benchmarkChar.update(dt);
      }
      this.updateVfx(dt);
      return;
    }
    if (this.paused) return;

    this.updateDay(dt);
    let nearest = -1;
    let nearestDist = 10;
    this.villagers.forEach((v, i) => {
      const d = Math.hypot(v.position.x - this.pos.x, v.position.z - this.pos.z);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = i;
      }
    });
    this.villagers.forEach((v, i) => {
      const vd = Math.hypot(v.position.x - this.pos.x, v.position.z - this.pos.z);
      const vis = vd < 42;
      if (v.rig.root.visible !== vis) v.rig.root.visible = vis;
      if (vis) v.update(dt, time, this.playerGroup.position, i === nearest);
    });

    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.comboWindow = Math.max(0, this.comboWindow - dt);
    this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.hitTimer = Math.max(0, this.hitTimer - dt);
    this.abilityCooldown = Math.max(0, this.abilityCooldown - dt);

    this.updateMovement(dt);
    this.checkDiscoveries();
    this.updateEnemies(dt, time);
    this.updateProjectiles(dt);
    this.updateVfx(dt);
    this.updateCamera(dt);
    this.animatePlayer(time);
    this.world.update(time, this.camera);
  }

  private updateMenuCamera(time: number): void {
    const focusZ = OASIS.z + OASIS.r + 0.9;
    const r = 7.4 + Math.sin(time * 0.16) * 0.5;
    // Sit on the sun side of the group so the characters are front lit.
    const a = -0.62 + Math.sin(time * 0.09) * 0.32;
    const cx = OASIS.x + Math.cos(a) * r;
    const cz = focusZ + Math.sin(a) * r;
    const groundY = this.terrain(OASIS.x, focusZ);
    const cy = groundY + 2.1 + Math.sin(time * 0.2) * 0.08;
    const camPos = new THREE.Vector3(cx, cy, cz);
    if (!this.menuCamReady) {
      this.camera.position.copy(camPos);
      this.menuCamReady = true;
    } else {
      this.camera.position.lerp(camPos, 0.04);
    }
    // Aim left of the group, in screen space, so the characters sit clear of the menu text.
    const rightX = Math.sin(a);
    const rightZ = -Math.cos(a);
    const look = new THREE.Vector3(
      OASIS.x - rightX * 3.1,
      groundY + 1.42,
      focusZ - rightZ * 3.1
    );
    if (this.camTarget.lengthSq() === 0) this.camTarget.copy(look);
    else this.camTarget.lerp(look, 0.06);
    this.camera.lookAt(this.camTarget);
    this.world.update(time, this.camera);
  }

  private animateDisplay(time: number): void {
    this.displayChars.forEach((rig, i) => {
      // Face the camera so the menu shows the front of each character.
      rig.root.rotation.y = Math.atan2(
        this.camera.position.x - rig.root.position.x,
        this.camera.position.z - rig.root.position.z
      );
      animateCharacter(rig, {
        time: time + i * 1.3,
        speed: 0,
        moving: false,
        running: false,
        attacking: 0,
        dodge: 0,
        hit: 0,
      });
    });
  }

  private updateMovement(dt: number): void {
    const stats = effectiveStats(this.active, this.state);
    let ix = 0;
    let iz = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iz += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

    const run = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const speed = this.dodgeTimer > 0 ? 13 : run ? stats.run : stats.walk;

    let wx = 0;
    let wz = 0;
    if (ix !== 0 || iz !== 0) {
      const len = Math.hypot(ix, iz);
      ix /= len;
      iz /= len;
      // Camera-relative basis. The camera sits at pos - (sin yaw, cos yaw) * dist
      // and looks at the player, so screen-forward on the ground is
      // (sin yaw, cos yaw) and screen-right is (-cos yaw, sin yaw).
      // Verified by test: applying these signs makes W/LMB-forward, S/back,
      // A/screen-left and D/screen-right at yaw 0, 90, 180 and 270 degrees.
      // The old code used +cos on x for strafe, which mirrored A/D on screen.
      const cos = Math.cos(this.camYaw);
      const sin = Math.sin(this.camYaw);
      wx = iz * sin - ix * cos;
      wz = iz * cos + ix * sin;
      this.facing = Math.atan2(wx, wz);
    } else if (this.dodgeTimer > 0) {
      // Dodge always carries the character forward, even with no key held.
      wx = Math.sin(this.facing);
      wz = Math.cos(this.facing);
    }
    if (wx !== 0 || wz !== 0) {
      this.pos.x += wx * speed * dt;
      this.pos.z += wz * speed * dt;
    }

    this.collide();

    // Stand on the ground, or wade at the water surface inside the oasis.
    const ground = this.terrain(this.pos.x, this.pos.z);
    const inWater = Math.hypot(this.pos.x - OASIS.x, this.pos.z - OASIS.z) < OASIS.r - 0.3;
    this.pos.y = inWater ? Math.max(ground, WATER_LEVEL - 0.3) : ground;
    this.playerGroup.position.set(this.pos.x, this.pos.y, this.pos.z);
    // Turn the character smoothly toward the direction of travel instead of
    // snapping instantly, so movement feels natural and avoids sudden flips.
    let rot = this.playerGroup.rotation.y;
    let diff = this.facing - rot;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.playerGroup.rotation.y = rot + diff * Math.min(1, dt * 10);
  }

  private collide(): void {
    for (const o of this.obstacleList) {
      const dx = this.pos.x - o.x;
      const dz = this.pos.z - o.z;
      const d = Math.hypot(dx, dz);
      const min = o.r + 0.35;
      if (d < min && d > 0.0001) {
        this.pos.x = o.x + (dx / d) * min;
        this.pos.z = o.z + (dz / d) * min;
      }
    }
    const r = Math.hypot(this.pos.x, this.pos.z);
    if (r > 74) {
      this.pos.x = (this.pos.x / r) * 74;
      this.pos.z = (this.pos.z / r) * 74;
    }
  }

  private animatePlayer(time: number): void {
    const moving = this.keys.size > 0 && (this.keys.has('KeyW') || this.keys.has('KeyA') || this.keys.has('KeyS') || this.keys.has('KeyD'));
    const running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const stats = effectiveStats(this.active, this.state);
    const speed = Math.hypot((this.playerGroup.position.x - this.lastPos.x) / 0.016, 0);
    this.lastPos.copy(this.playerGroup.position);
    if (this.benchmarkActive && this.benchmarkChar) {
      this.benchmarkChar.applyPose({
        moving,
        running,
        attacking: this.attackTimer / Math.max(0.01, stats.cooldown * 0.9),
        dodge: this.dodgeTimer / 0.22,
        hit: this.hitTimer / 0.35,
        dead: false,
      });
      this.benchmarkChar.update(this.lastDt);
      return;
    }
    animateCharacter(this.playerRig, {
      time,
      speed: Math.min(speed, 10),
      moving,
      running,
      attacking: this.attackTimer / Math.max(0.01, stats.cooldown * 0.9),
      dodge: this.dodgeTimer / 0.22,
      hit: this.hitTimer / 0.35,
    });
  }

  private lastPos = new THREE.Vector3();

  private checkDiscoveries(): void {
    // Region landmarks.
    for (const lm of this.world.landmarks) {
      const d = Math.hypot(this.pos.x - lm.x, this.pos.z - lm.z);
      if (d < lm.r && !this.state.flags[lm.id + '_discovered']) {
        this.state.flags[lm.id + '_discovered'] = true;
        if (!this.state.discoveredLandmarks.includes(lm.id)) this.state.discoveredLandmarks.push(lm.id);
        this.state.shards += 2;
        this.state.xp += 5;
        this.callbacks.onToast('DISCOVERED\n' + lm.name.toUpperCase());
        this.events.emit({ type: 'discovery', id: lm.id });
      }
    }
    // Legacy ash-silt landmarks (kept for compatibility).
    if (this.currentRegion === 'ash_silt_reach') {
      const dOasis = Math.hypot(this.pos.x - OASIS.x, this.pos.z - OASIS.z);
      if (dOasis < 6 && !this.state.flags['oasis_discovered']) {
        this.state.flags['oasis_discovered'] = true;
        if (!this.state.discoveredLandmarks.includes('oasis')) this.state.discoveredLandmarks.push('oasis');
        this.state.shards += 2;
        this.callbacks.onToast('DISCOVERED\nTHE OASIS');
        this.events.emit({ type: 'discovery', id: 'oasis' });
      }
      const dRift = Math.hypot(this.pos.x - RIFT.x, this.pos.z - RIFT.z);
      if (dRift < 6 && !this.state.flags['rift_discovered']) {
        this.state.flags['rift_discovered'] = true;
        if (!this.state.discoveredLandmarks.includes('rift')) this.state.discoveredLandmarks.push('rift');
        this.events.emit({ type: 'discovery', id: 'rift' });
      }
    }
  }

  private updateEnemies(dt: number, time: number): void {
    for (const en of this.enemies) {
      if (en.state === 'dead') {
        en.deadTime += dt;
        const fall = Math.min(1, en.deadTime * 2.4);
        en.rig.root.rotation.z = fall * (en.isBoss ? 1.2 : 1.5);
        en.rig.root.position.y -= dt * (en.isBoss ? 0.4 : 0.8);
        if (en.deadTime > 2.6) en.rig.root.visible = false;
        continue;
      }

      // perf culling: far non-boss enemies hide and skip AI
      if (!en.isBoss) {
        const fd = Math.hypot(en.rig.root.position.x - this.pos.x, en.rig.root.position.z - this.pos.z);
        if (fd > 46) { en.rig.root.visible = false; continue; }
        en.rig.root.visible = true;
      }
      en.hit = Math.max(0, en.hit - dt);
      en.cooldown = Math.max(0, en.cooldown - dt);
      en.rig.root.position.addScaledVector(en.knock, dt * 6);
      en.knock.multiplyScalar(1 - Math.min(1, dt * 8));

      const toPlayer = new THREE.Vector3().subVectors(this.playerGroup.position, en.rig.root.position);
      toPlayer.y = 0;
      const dist = toPlayer.length();
      toPlayer.normalize();
      const aggro = en.isBoss ? 34 : 19;

      let moveSpeed = 0;
      if (dist < aggro) {
        if (en.state === 'idle') en.state = 'chase';

        if (en.state === 'chase') {
          if (dist > en.range) {
            en.rig.root.position.addScaledVector(toPlayer, en.speed * dt);
            moveSpeed = en.speed;
            en.rig.root.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
          } else if (en.cooldown <= 0) {
            en.state = 'windup';
            en.timer = en.windupTime;
            this.addTelegraph(en, en.range + 0.6, en.isBoss ? 0xf0c473 : 0xe0664f);
          }
        } else if (en.state === 'windup') {
          en.timer -= dt;
          en.rig.root.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
          if (en.timer <= 0) {
            en.state = 'recover';
            en.timer = 0.45;
            en.cooldown = en.cooldownTime;
            if (dist < en.range + 0.8) this.hurtPlayer(en.damage);
            this.spawnVfx(en.rig.root.position.clone().addScaledVector(toPlayer, 1.1), en.isBoss ? 0xf0c473 : 0xe0664f, 1.6, 0.3);
          }
        } else if (en.state === 'recover') {
          en.timer -= dt;
          if (en.timer <= 0) en.state = 'chase';
        }
      } else if (en.state !== 'idle') {
        en.state = 'idle';
      }

      en.rig.root.position.y = this.terrain(en.rig.root.position.x, en.rig.root.position.z);
      en.rig.root.rotation.y += (Math.atan2(toPlayer.x, toPlayer.z) - en.rig.root.rotation.y) * 0.05;

      const windup = en.state === 'windup' ? 1 - en.timer / en.windupTime : 0;
      const strike = en.state === 'recover' ? Math.max(0, en.timer / 0.45) : 0;
      animateEnemy(en.rig, {
        time,
        moveSpeed,
        windup,
        strike,
        hit: en.hit / 0.32,
        phase2: en.phase2,
      });
    }

    this.enemies = this.enemies.filter((en) => !(en.state === 'dead' && en.deadTime > 2.7));
    this.telegraphs = this.telegraphs.filter((t) => {
      t.life -= dt;
      const p = 1 - t.life / t.maxLife;
      t.mesh.scale.setScalar(0.4 + p * 0.9);
      (t.mesh.material as THREE.MeshBasicMaterial).opacity = 0.35 * (1 - p) + 0.12;
      if (t.life <= 0) {
        this.scene.remove(t.mesh);
        t.mesh.geometry.dispose();
        (t.mesh.material as THREE.Material).dispose();
        return false;
      }
      return true;
    });
  }

  private addTelegraph(en: Enemy, radius: number, color: number): void {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.72, radius, 28),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(en.rig.root.position.x, en.rig.root.position.y + 0.1, en.rig.root.position.z);
    this.scene.add(mesh);
    this.telegraphs.push({ mesh, life: en.windupTime, maxLife: en.windupTime });
  }

  private hurtPlayer(dmg: number): void {
    if (this.invuln > 0) return;
    this.invuln = 0.45;
    this.hitTimer = 0.35;
    this.hp[this.active] = Math.max(0, this.hp[this.active] - dmg);
    this.state.characters[this.active].hp = this.hp[this.active];
    this.callbacks.onPlayerDamaged();
    this.callbacks.onFloater(this.playerGroup.position.clone().add(new THREE.Vector3(0, 1.9, 0)), '-' + dmg, 'normal');
    if (this.hp[this.active] <= 0) this.respawn();
  }

  private respawn(): void {
    this.hp[this.active] = effectiveStats(this.active, this.state).maxHp;
    this.state.characters[this.active].hp = this.hp[this.active];
    this.pos.set(0, this.terrain(0, -6), -6);
    this.invuln = 1.6;
    this.callbacks.onToast('PERSPECTIVE LOST\nRETURNED TO THE WAYSTONE');
    if (this.boss) {
      this.boss.hp = this.boss.maxHp;
      this.boss.phase2 = false;
      this.boss.speed = this.boss.baseSpeed;
      this.boss.cooldownTime = this.boss.baseCooldown;
      this.boss.state = 'idle';
      this.boss.rig.root.position.set(RIFT.x, this.terrain(RIFT.x, RIFT.z + 3.2), RIFT.z + 3.2);
      this.callbacks.onBossChange();
    }
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      p.life -= dt;
      p.mesh.position.addScaledVector(p.dir, 16 * dt);
      p.mesh.rotation.y += dt * 8;
      for (const en of this.enemies) {
        if (en.state === 'dead') continue;
        if (p.mesh.position.distanceTo(en.rig.root.position.clone().add(new THREE.Vector3(0, en.rig.height * 0.5, 0))) < en.radius + 0.5) {
          this.damageEnemy(en, p.damage);
          p.life = 0;
          break;
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => {
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        return false;
      }
      return true;
    });
  }

  private updateVfx(dt: number): void {
    this.vfx = this.vfx.filter((v) => {
      v.life -= dt;
      const p = 1 - Math.max(0, v.life) / v.maxLife;
      v.obj.scale.setScalar(0.4 + p * v.grow);
      v.obj.rotation.z += dt * v.spin;
      const material = (v.obj as THREE.Mesh).material as THREE.MeshBasicMaterial;
      material.opacity = Math.max(0, 0.8 * (1 - p));
      if (v.life <= 0) {
        this.scene.remove(v.obj);
        (v.obj as THREE.Mesh).geometry.dispose();
        material.dispose();
        return false;
      }
      return true;
    });
    // Particle bursts.
    this.bursts = this.bursts.filter((b) => {
      b.life -= dt;
      const p = 1 - Math.max(0, b.life) / b.maxLife;
      b.meshes.forEach((m, i) => {
        const v = b.velocities[i];
        m.position.x += v.x * dt;
        m.position.y += v.y * dt;
        m.position.z += v.z * dt;
        v.y -= 9.8 * dt;
        const mat = m.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, 0.9 * (1 - p));
        m.scale.setScalar(Math.max(0.01, 1 - p * 0.6));
      });
      if (b.life <= 0) {
        b.meshes.forEach((m) => {
          this.scene.remove(m);
          m.geometry.dispose();
        });
        (b.meshes[0]?.material as THREE.Material)?.dispose();
        return false;
      }
      return true;
    });
  }

  private updateCamera(dt: number): void {
    // interiors: pull the camera in and up so walls do not block the view
    const isInterior =
      this.currentRegion.startsWith('interior_') || this.currentRegion === 'dungeon_archive_vault';
    if (isInterior) {
      const desired = new THREE.Vector3(this.pos.x - 3.5, this.pos.y + 7, this.pos.z - 5.5);
      this.camera.position.lerp(desired, Math.min(1, dt * 6));
      this.camera.lookAt(this.pos.x, this.pos.y + 1, this.pos.z);
      return;
    }
    const combat = this.enemies.some((e) => e.state !== 'dead' && e.rig.root.position.distanceTo(this.playerGroup.position) < 12);
    const targetDist = this.boss ? this.camDist + 1.6 : combat ? this.camDist + 0.6 : this.camDist;
    const cosPitch = Math.cos(this.camPitch);
    const desired = new THREE.Vector3(
      this.pos.x - Math.sin(this.camYaw) * targetDist * cosPitch,
      this.pos.y + 1.7 + Math.sin(this.camPitch) * targetDist,
      this.pos.z - Math.cos(this.camYaw) * targetDist * cosPitch
    );

    // Camera collision: keep walls, rocks and terrain from blocking the view
    // by pulling the camera toward the player when something is in the way.
    const camTarget = new THREE.Vector3(this.pos.x, this.pos.y + 1.45, this.pos.z);
    const toDesired = desired.clone().sub(camTarget);
    let dist = toDesired.length();
    if (dist > 0.001) {
      const dir = toDesired.clone().divideScalar(dist);
      let minDist = dist;
      // Terrain along the ray.
      for (let i = 1; i <= 10; i++) {
        const t = i / 10;
        const px = camTarget.x + dir.x * dist * t;
        const pz = camTarget.z + dir.z * dist * t;
        const py = camTarget.y + dir.y * dist * t;
        const h = this.terrain(px, pz) + 0.5;
        if (py < h) minDist = Math.min(minDist, dist * (t - 0.1));
      }
      // Obstacles (rocks, walls) along the ray.
      for (const o of this.obstacleList) {
        const ox = o.x - camTarget.x;
        const oz = o.z - camTarget.z;
        const a = dir.x * dir.x + dir.z * dir.z;
        const b = 2 * (dir.x * ox + dir.z * oz);
        const c = ox * ox + oz * oz - (o.r + 0.6) * (o.r + 0.6);
        const disc = b * b - 4 * a * c;
        if (disc >= 0 && a > 0) {
          const sq = Math.sqrt(disc);
          const t1 = (-b - sq) / (2 * a);
          const t2 = (-b + sq) / (2 * a);
          let tHit = -1;
          if (t1 >= 0 && t1 <= 1) tHit = t1;
          else if (t2 >= 0 && t2 <= 1) tHit = t2;
          if (tHit >= 0) {
            const hitDist = tHit * dist;
            if (hitDist < minDist) minDist = Math.max(1.2, hitDist - 0.4);
          }
        }
      }
      if (minDist < dist) {
        dist = minDist;
        desired.copy(camTarget).addScaledVector(dir, dist);
      }
    }
    const ground = this.terrain(desired.x, desired.z) + 0.9;
    if (desired.y < ground) desired.y = ground;
    this.camera.position.lerp(desired, Math.min(1, dt * 6.5));
    this.camTarget.lerp(new THREE.Vector3(this.pos.x, this.pos.y + 1.45, this.pos.z), Math.min(1, dt * 8));
    this.camera.lookAt(this.camTarget);
  }

  /* ---------- ui data ---------- */

  healPlayer(amount: number): void {
    this.hp[this.active] = Math.min(this.playerMaxHp, this.hp[this.active] + amount);
    this.state.characters[this.active].hp = this.hp[this.active];
  }

  get playerHp(): number {
    return this.hp[this.active];
  }

  get playerMaxHp(): number {
    return effectiveStats(this.active, this.state).maxHp;
  }

  get abilityReady(): number {
    return 1 - this.abilityCooldown / 5.2;
  }

  get dodgeReady(): number {
    return 1 - this.dodgeCooldown / 0.9;
  }

  get bossState(): { name: string; hp: number; maxHp: number; phase2: boolean } | null {
    const b = this.boss;
    if (!b || b.state === 'dead') return null;
    return { name: 'SAND-BOUND WARDEN', hp: b.hp, maxHp: b.maxHp, phase2: b.phase2 };
  }

  private nearInteractable(): any | null {
    const list = (this.world as any).interactables as any[] | undefined;
    if (!list) return null;
    for (const it of list) {
      const d = Math.hypot(it.x - this.pos.x, it.z - this.pos.z);
      if (d < it.r + 1.6) return it;
    }
    return null;
  }
  vaultGateReady(): boolean { return !!this.state?.flags?.archive_vault_unlocked; }
  private nearVaultGate(): boolean {
    if (this.currentRegion !== 'dungeon_buried_archive') return false;
    return Math.hypot(0 - this.pos.x, 10 - this.pos.z) <= 3.2;
  }
  hasVaultKey(): boolean {
    return !!this.state?.sharedItems.find((i) => i.id === 'item_archive_key' && i.quantity > 0);
  }
  private nearKeyPickup(): boolean {
    if (this.currentRegion !== 'dungeon_buried_archive') return false;
    if (this.hasVaultKey() || this.vaultGateReady()) return false;
    return Math.hypot(10 - this.pos.x, 10 - this.pos.z) <= 3;
  }

  get promptText(): string | null {
    if (this.mode !== 'play') return null;
    const gw = this.nearGateway();
    if (gw) return 'E — ' + gw.label;
    const it = this.nearInteractable();
    if (it) return 'E — ' + it.label;
    if (this.currentRegion === 'dungeon_buried_archive') {
      if (this.nearVaultGate()) return this.hasVaultKey() || this.vaultGateReady() ? 'E — OPEN VAULT GATE' : 'LOCKED — FIND THE ARCHIVE KEY (southeast corner)';
      if (this.nearKeyPickup()) return 'E — TAKE ARCHIVE KEY';
    }
    const villager = this.nearVillager();
    if (villager) return 'E — TALK TO ' + villager.spec.name.toUpperCase();
    const d = Math.hypot(this.pos.x - RIFT.x, this.pos.z - RIFT.z);
    if (d < 7 && !this.riftActive) return 'E — TOUCH THE BURIED MERIDIAN RIFT';
    if (this.riftActive) return 'THE WARDEN HOLDS THE RIFT';
    return null;
  }

  get activeChar(): CharId {
    return this.active;
  }
  get keysDownCount(): number { return this.keys.size; }

  get enemyList(): Enemy[] {
    return this.enemies;
  }

  setQuality(q: QualitySettings): void {
    this.qualitySettings = q;
  }

  get quality(): QualitySettings {
    return this.qualitySettings;
  }

  loadState(state: GameState): void {
    this.state = state;
    this.active = state.activeChar;
    if (state.currentRegion && state.currentRegion !== this.currentRegion) {
      this.enterRegion(state.currentRegion as RegionId);
    } else if (this.mode === 'menu') {
      // Same region as the boot world (Ash-Silt Reach): still place the
      // player at the region spawn, so Continue and New Game start in
      // the right place instead of wherever the menu camera left them.
      const spawn = regionDef(this.currentRegion).spawn;
      this.pos.set(spawn.x, this.terrain(spawn.x, spawn.z), spawn.z);
      this.playerGroup.position.copy(this.pos);
    }
    for (const c of ['jon', 'vivian', 'yu'] as CharId[]) {
      if (!state.characters[c].hp) state.characters[c].hp = CHAR_STATS[c].maxHp;
    }
    this.hp = { jon: state.characters.jon.hp, vivian: state.characters.vivian.hp, yu: state.characters.yu.hp };
  }

  teleport(x: number, z: number): void {
    this.pos.set(x, this.terrain(x, z), z);
    this.playerGroup.position.copy(this.pos);
  }

  get position(): THREE.Vector3 {
    return this.pos;
  }

  get drawInfo(): { enemies: number; active: string } {
    return { enemies: this.enemies.filter((e) => e.state !== 'dead').length, active: this.active };
  }

  get villagerInfo(): Array<{ name: string; activity: string; x: number; z: number; moving: boolean }> {
    return this.villagers.map((v) => ({
      name: v.spec.name,
      activity: v.activity,
      x: Math.round(v.position.x * 100) / 100,
      z: Math.round(v.position.z * 100) / 100,
      moving: v.isMoving,
    }));
  }
}
