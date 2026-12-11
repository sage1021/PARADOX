import './style.css';
import * as THREE from 'three';
import { applyEnvironment, buildWorld, createEnvironment, QUALITY_SETTINGS, Quality } from './world';
import { CHAR_STATS, SliceGame } from './game';
import type { CharId } from './models';

const canvas = document.getElementById('scene') as HTMLCanvasElement;
const hud = document.getElementById('hud') as HTMLDivElement;
const menu = document.getElementById('menu') as HTMLDivElement;
const menuRows = document.getElementById('menu-rows') as HTMLDivElement;
const panel = document.getElementById('panel') as HTMLDivElement;
const panelTitle = document.getElementById('panel-title') as HTMLHeadingElement;
const panelBody = document.getElementById('panel-body') as HTMLDivElement;
const fade = document.getElementById('fade') as HTMLDivElement;
const toastEl = document.getElementById('toast') as HTMLDivElement;
const floaters = document.getElementById('floaters') as HTMLDivElement;
const hpFill = document.getElementById('hp-fill') as HTMLElement;
const dodgeFill = document.getElementById('dodge-fill') as HTMLElement;
const charName = document.getElementById('char-name') as HTMLElement;
const charStats = document.getElementById('char-stats') as HTMLElement;
const charMode = document.getElementById('char-mode') as HTMLElement;
const charPortrait = document.getElementById('char-portrait') as HTMLElement;
const bossBar = document.getElementById('boss-bar') as HTMLDivElement;
const bossLabel = document.getElementById('boss-label') as HTMLElement;
const bossPhase = document.getElementById('boss-phase') as HTMLElement;
const bossFill = document.getElementById('boss-fill') as HTMLElement;
const promptEl = document.getElementById('prompt') as HTMLDivElement;
const perfEl = document.getElementById('perf') as HTMLElement;
const qualityLabel = document.getElementById('quality-label') as HTMLElement;

let quality: Quality = 'medium';
let renderer: THREE.WebGLRenderer;
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let world: ReturnType<typeof buildWorld>;
let game: SliceGame;

let fps = 0;
let updateMs = 0;
let renderMs = 0;
let frames = 0;
let fpsClock = 0;
let fpsSampleStart = performance.now();
let started = false;
let uiClock = 0;

const floatersList: Array<{ el: HTMLDivElement; pos: THREE.Vector3; life: number }> = [];

function showToast(text: string): void {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  window.clearTimeout(showToastTimer);
  showToastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 2100);
}
let showToastTimer = 0;

function addFloater(worldPos: THREE.Vector3, text: string, kind: 'normal' | 'heal' | 'boss' = 'normal'): void {
  const el = document.createElement('div');
  el.className = 'floater' + (kind === 'boss' ? ' boss' : '');
  el.textContent = text;
  floaters.appendChild(el);
  floatersList.push({ el, pos: worldPos.clone(), life: 0.85 });
}

/* ---------- world ---------- */

function applyQuality(q: Quality): void {
  quality = q;
  const settings = QUALITY_SETTINGS[q];
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, settings.dpr));
  renderer.shadowMap.enabled = settings.shadows;
  world.applyQuality(settings);
  game.setQuality(settings);
  qualityLabel.textContent = 'GRAPHICS: ' + settings.label;
  refreshMenuRows();
}

function initScene(): void {
  const settings = QUALITY_SETTINGS[quality];
  renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'low', powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, settings.dpr));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = settings.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 400);
  camera.position.set(-10, 8, 8);

  world = buildWorld(settings, scene);
  createEnvironment(renderer);

  game = new SliceGame(scene, camera, world, settings, {
    onToast: showToast,
    onFloater: addFloater,
    onPlayerDamaged: () => {
      document.body.animate(
        [{ filter: 'brightness(1.35) saturate(1.4)' }, { filter: 'none' }],
        { duration: 220, easing: 'ease-out' }
      );
    },
    onBossChange: () => updateHud(true),
  });

  applyEnvironment(scene);
}

/* ---------- menu ---------- */

const menuState = {
  character: 'jon' as CharId,
  rowEls: [] as HTMLButtonElement[],
  charLabel: null as HTMLElement | null,
  qualityLabel: null as HTMLElement | null,
};

function row(num: string, label: string, sub: string, onClick: () => void): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.className = 'menu-row';
  btn.innerHTML = `<span class="num">${num}</span><span class="label">${label}</span><span class="sub">${sub}</span>`;
  btn.addEventListener('click', onClick);
  return btn;
}

function refreshMenuRows(): void {
  menuRows.innerHTML = '';
  menuState.rowEls = [];

  if (!started) {
    const enter = row('01', 'ENTER THE REACH', 'Walk the 3D slice', () => beginGame());
    menuRows.appendChild(enter);
  } else {
    const resume = row('01', 'RESUME', 'Return to the Reach', () => resumeGame());
    menuRows.appendChild(resume);
  }

  const charRow = row('02', 'CHARACTER', CHAR_STATS[menuState.character].name, () => {
    const order: CharId[] = ['jon', 'vivian', 'yu'];
    const next = order[(order.indexOf(menuState.character) + 1) % order.length];
    menuState.character = next;
    refreshMenuRows();
    updateMenuPreview();
  });
  menuState.charLabel = charRow.querySelector('.sub');
  menuRows.appendChild(charRow);

  const gfx = row('03', 'GRAPHICS', QUALITY_SETTINGS[quality].label, () => {
    const order: Quality[] = ['low', 'medium', 'high'];
    const next = order[(order.indexOf(quality) + 1) % order.length];
    applyQuality(next);
  });
  menuState.qualityLabel = gfx.querySelector('.sub');
  menuRows.appendChild(gfx);

  const controls = row('04', 'CONTROLS', 'Keys and camera', () => openPanel('CONTROLS', controlsText));
  menuRows.appendChild(controls);

  const credits = row('05', 'CREDITS', 'Stack and scope', () => openPanel('CREDITS', creditsText));
  menuRows.appendChild(credits);
}

function updateMenuPreview(): void {
  const rowEl = menuState.rowEls[1];
  if (rowEl) {
    const sub = rowEl.querySelector('.sub');
    if (sub) sub.textContent = CHAR_STATS[menuState.character].name;
  }
}

const controlsText = `
  <b>WASD</b> move · <b>SHIFT</b> run · <b>MOUSE RIGHT DRAG</b> orbit · <b>WHEEL</b> zoom<br>
  <b>LMB / J</b> attack · <b>SPACE</b> dodge · <b>Q</b> ability<br>
  <b>E</b> talk to a villager, or touch the rift at the arena<br>
  <b>1 2 3</b> switch Jon, Vivian, Yu · <b>ESC</b> pause
`;

const creditsText = `
  <b>PARADOX 3D</b> is the game build. The 2D web build in PARADOX/ is a test harness
  that stays in the repo for fast checks of rules and content.<br><br>
  Engine: Three.js r180 over WebGL, TypeScript and Vite. No model files yet: every mesh
  is built from primitives in code, and animations are procedural.<br><br>
  Art direction follows the design notes for the Still Quarter and Ash-Silt Reach.
`;

function openPanel(title: string, html: string): void {
  panelTitle.textContent = title;
  panelBody.innerHTML = html;
  panel.classList.remove('hidden');
}

(document.getElementById('panel-close') as HTMLButtonElement).addEventListener('click', () => {
  panel.classList.add('hidden');
});

function beginGame(): void {
  started = true;
  fade.classList.add('on');
  window.setTimeout(() => {
    menu.classList.add('leaving');
    window.setTimeout(() => menu.classList.add('hidden'), 620);
    hud.classList.remove('hidden');
    game.startGame();
    fade.classList.remove('on');
    refreshMenuRows();
    showToast('ASH-SILT REACH\nWALK TO THE RIFT');
  }, 420);
}

function resumeGame(): void {
  game.paused = false;
  menu.classList.add('hidden');
  menu.classList.remove('leaving');
  hud.classList.remove('hidden');
}

function pauseGame(): void {
  game.paused = true;
  menu.classList.remove('hidden');
  menu.classList.remove('leaving');
  hud.classList.add('hidden');
  refreshMenuRows();
}

/* ---------- hud ---------- */

let lastBossPhase = false;

function updateHud(force = false): void {
  if (!started) return;
  const stats = CHAR_STATS[game.activeChar];
  charName.textContent = stats.name;
  charStats.textContent = `HP ${Math.ceil(game.playerHp)}/${game.playerMaxHp} · DMG ${stats.damage}`;
  charMode.textContent = stats.domain;
  charPortrait.textContent = stats.name[0];
  charPortrait.style.background = stats.accent;
  hpFill.style.width = `${Math.max(0, (game.playerHp / game.playerMaxHp) * 100)}%`;
  dodgeFill.style.width = `${Math.max(0, game.dodgeReady) * 100}%`;

  const boss = game.bossState;
  if (boss) {
    bossBar.classList.remove('hidden');
    bossLabel.textContent = boss.name;
    bossPhase.textContent = boss.phase2 ? 'PHASE 2' : 'PHASE 1';
    bossFill.style.width = `${(boss.hp / boss.maxHp) * 100}%`;
    if (force || lastBossPhase !== boss.phase2) lastBossPhase = boss.phase2;
  } else {
    bossBar.classList.add('hidden');
  }

  const prompt = game.promptText;
  if (prompt) {
    promptEl.textContent = prompt;
    promptEl.classList.remove('hidden');
  } else {
    promptEl.classList.add('hidden');
  }

  perfEl.textContent = `${fps.toFixed(0)} fps · ${(renderer.info.render.triangles / 1000).toFixed(1)}k tris`;
}

/* ---------- loop ---------- */

const clock = new THREE.Clock();
let elapsed = 0;

function frame(): void {
  const dt = Math.min(0.05, clock.getDelta());
  elapsed += dt;
  frames++;
  const now = performance.now();
  fpsClock = now - fpsSampleStart;
  if (fpsClock >= 500) {
    fps = (frames * 1000) / fpsClock;
    frames = 0;
    fpsSampleStart = now;
  }

  const t0 = performance.now();
  game.update(dt, elapsed);
  const t1 = performance.now();
  renderer.render(scene, camera);
  const t2 = performance.now();
  updateMs = updateMs * 0.9 + (t1 - t0) * 0.1;
  renderMs = renderMs * 0.9 + (t2 - t1) * 0.1;

  uiClock += dt;
  if (uiClock > 0.1) {
    uiClock = 0;
    updateHud();
  }

  for (let i = floatersList.length - 1; i >= 0; i--) {
    const f = floatersList[i];
    f.life -= dt;
    const v = f.pos.clone().project(camera);
    const x = (v.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
    f.el.style.left = `${x}px`;
    f.el.style.top = `${y}px`;
    if (f.life <= 0 || v.z > 1) {
      f.el.remove();
      floatersList.splice(i, 1);
    }
  }

  requestAnimationFrame(frame);
}

/* ---------- input ---------- */

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    if (!started) return;
    if (panel.classList.contains('hidden')) {
      if (game.paused) resumeGame();
      else pauseGame();
    } else {
      panel.classList.add('hidden');
    }
    return;
  }
  if (e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD' || e.code === 'Space') {
    e.preventDefault();
  }
  game.keyDown(e.code);
});

window.addEventListener('keyup', (e) => game.keyUp(e.code));

let dragging = false;
let lastX = 0;
let lastY = 0;

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  if (e.button === 2) {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  } else if (e.button === 0 && started && !game.paused) {
    game.pointerAttack();
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  game.orbit(e.clientX - lastX, e.clientY - lastY);
  lastX = e.clientX;
  lastY = e.clientY;
});
canvas.addEventListener('pointerup', (e) => {
  if (e.button === 2) dragging = false;
});
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    game.zoom(e.deltaY);
  },
  { passive: false }
);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ---------- boot ---------- */

initScene();
applyQuality(quality);
refreshMenuRows();
requestAnimationFrame(frame);

const debugApi = {
  get fps() {
    return fps;
  },
  get triangles() {
    return renderer.info.render.triangles;
  },
  get drawCalls() {
    return renderer.info.render.calls;
  },
  get quality() {
    return quality;
  },
  setQuality: (q: Quality) => applyQuality(q),
  start: () => {
    if (!started) beginGame();
  },
  setCharacter: (id: CharId) => game.setCharacter(id),
  spawnBoss: () => {
    game.teleport(0, 14);
    game.spawnBoss();
  },
  teleport: (x: number, z: number) => game.teleport(x, z),
  menu,
  renderer: renderer!,
  game: game!,
  scene: scene!,
  state: () => ({
    fps,
    triangles: renderer.info.render.triangles,
    calls: renderer.info.render.calls,
    quality,
    hp: game.playerHp,
    maxHp: game.playerMaxHp,
    enemies: game.drawInfo.enemies,
    boss: game.bossState,
    updateMs: Math.round(updateMs * 100) / 100,
    renderMs: Math.round(renderMs * 100) / 100,
    position: game.position.toArray().map((n) => Math.round(n * 100) / 100),
    phase: game.phase,
    villagers: game.villagerInfo,
  }),
};

declare global {
  interface Window {
    __slice: typeof debugApi;
  }
}
window.__slice = debugApi;
