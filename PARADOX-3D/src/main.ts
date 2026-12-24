import './style.css';
import * as THREE from 'three';
import { applyEnvironment, buildRegion, createEnvironment, QUALITY_SETTINGS, Quality } from './world';
import { PixelArtRenderer } from './pixel';
import { CHAR_STATS, SliceGame } from './game';
import type { CharId } from './models';
import { loadBenchmarkCharacter } from './gltfCharacter';
import { GameState, defaultState } from './state';
import { EventBus } from './events';
import { loadGame, saveGame, hasSave } from './save';
import { dialogueFor } from './dialogue';
import { SHARED_ITEM_DEFS, EQUIPMENT_CATALOG, QUEST_DEFS } from './content';
import { deleteSave } from './save';
import { effectiveStats } from './stats';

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
let pixelRenderer: PixelArtRenderer;
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let world: ReturnType<typeof buildRegion>;
let game: SliceGame;
let gameState: GameState = defaultState();
let events: EventBus = new EventBus();

let fps = 0;
let updateMs = 0;
let renderMs = 0;
let frames = 0;
let fpsClock = 0;
let fpsSampleStart = performance.now();
let started = false;
let uiClock = 0;
let saveClock = 0;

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
  renderer.shadowMap.enabled = settings.shadows;
  world.applyQuality(settings);
  game.setQuality(settings);
  pixelRenderer.setPixelHeight(settings.pixelHeight);
  pixelRenderer.resize(window.innerWidth, window.innerHeight);
  camera.aspect = pixelRenderer.aspect;
  camera.updateProjectionMatrix();
  qualityLabel.textContent = 'GRAPHICS: ' + settings.label;
  refreshMenuRows();
}

function initScene(): void {
  const settings = QUALITY_SETTINGS[quality];
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Tone mapping and the palette live in the pixel pass, so the scene render
  // target holds linear colour and both passes are counted in renderer.info.
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.info.autoReset = false;
  pixelRenderer = new PixelArtRenderer(renderer, settings.pixelHeight);
  pixelRenderer.resize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = settings.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(55, pixelRenderer.aspect, 0.1, 400);
  camera.position.set(-10, 8, 8);

  world = buildRegion((gameState.currentRegion as any) || 'ash_silt_reach', settings, scene);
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
  }, gameState, events);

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
    if (hasSave()) {
      const cont = row('01', 'CONTINUE', 'Load saved progress', () => continueGame());
      menuRows.appendChild(cont);
    }
    const enter = row(hasSave() ? '02' : '01', 'NEW GAME', 'Begin a fresh run', () => beginGame());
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
  <b>WASD</b> move (relative to camera) · <b>SHIFT</b> run · <b>MOUSE</b> look/camera (click canvas to capture; move mouse to orbit and look up/down) · <b>RIGHT DRAG</b> orbit · <b>WHEEL</b> zoom<br>
  Mouse capture releases automatically on menus, panels and pause; click the canvas or press Resume to capture again. Free-look mouse-follow is disabled to avoid unwanted spinning; use pointer lock or right-drag to orbit.<br>
  Mouse sensitivity: <button onclick="window.__slice.setSensitivity(0.5)">0.5</button> <button onclick="window.__slice.setSensitivity(1)">1</button> <button onclick="window.__slice.setSensitivity(1.5)">1.5</button> <button onclick="window.__slice.setSensitivity(2)">2</button><br>
  <b>LMB / J</b> attack · <b>SPACE</b> dodge · <b>Q</b> ability<br>
  <b>E</b> talk, touch the rift, enter a door, or open a locked gate<br>
  <b>M</b> world map · <b>I</b> inventory/shop · <b>K</b> quests · <b>C</b> character · <b>R</b> tonic<br>
  <b>1 2 3</b> switch Jon, Vivian, Yu · <b>ESC</b> pause<br>
  No lock-on targeting exists in this build; the mouse camera and movement work independently.
`;

const creditsText = `
  <b>PARADOX 3D</b> is the game build. The 2D web build in PARADOX/ is a test harness
  that stays in the repo for fast checks of rules and content.<br><br>
  Engine: Three.js r180 over WebGL, TypeScript and Vite. A CC0 GLTF benchmark character
  (Vuena free-low-poly-characters-cc0, hero) is integrated with skeletal animation via
  AnimationMixer. Other meshes are still built from primitives in code.<br><br>
  Art direction follows the design notes for the Still Quarter and Ash-Silt Reach.
`;

function openPanel(title: string, html: string): void {
  releasePointerLock();
  panelTitle.textContent = title;
  panelBody.innerHTML = html;
  panel.classList.remove('hidden');
}

let dialogueOpen = false;

function closeDialogue(): void {
  game.dialogueNpc = null;
  game.dialogueIndex = 0;
  dialogueOpen = false;
  panel.classList.add('hidden');
  if (started && !game.paused) requestPointerLock();
}

function renderDialogue(): void {
  releasePointerLock();
  const npc = game.dialogueNpc;
  if (!npc) { dialogueOpen = false; return; }
  const dlg = dialogueFor(npc);
  if (!dlg) { closeDialogue(); return; }
  const idx = Math.min(game.dialogueIndex, dlg.lines.length - 1);
  const line = dlg.lines[idx];
  panelTitle.textContent = npc;
  panelBody.innerHTML = `<div class="dlg"><p>${line.text}</p><div style="margin-top:8px;"><button id="dlg-next">NEXT</button> <button id="dlg-close">CLOSE</button> <button id="dlg-talk">TALK (E)</button></div></div>`;
  panel.classList.remove('hidden');
  const nextBtn = document.getElementById('dlg-next') as HTMLButtonElement;
  const closeBtn = document.getElementById('dlg-close') as HTMLButtonElement;
  nextBtn.addEventListener('click', () => {
    game.dialogueIndex++;
    if (game.dialogueIndex >= dlg.lines.length) closeDialogue();
    else renderDialogue();
  });
  closeBtn.addEventListener('click', closeDialogue);
}

function worldMapHtml(): string {
  let html = '<div class="map">';
  html += `<div>Current: ${gameState.currentRegion}</div>`;
  html += '<h3>Regions</h3>';
  const regions = ['ash_silt_reach','emerald_canopy','split_mesa','tideglass_coast','still_quarter','dungeon_buried_archive','interior_camp_hut','interior_archive_reading_room','dungeon_archive_vault'];
  for (const r of regions) {
    const discovered = gameState.discoveredRegions.includes(r);
    const cur = gameState.currentRegion === r;
    html += `<div>${cur ? '► ' : ''}${discovered ? r : '???'} ${discovered ? '' : '(undiscovered)'}</div>`;
  }
  html += '<h3>Landmarks</h3>';
  for (const l of gameState.discoveredLandmarks) html += `<div>• ${l}</div>`;
  if (gameState.discoveredLandmarks.length === 0) html += '<div>none yet</div>';
  html += '<h3>Dungeons cleared</h3>';
  html += `<div>${gameState.clearedDungeons.join(', ') || 'none'}</div>`;
  html += '</div>';
  return html;
}

function inventoryHtml(): string {
  let html = '<div class="inv">';
  html += '<h3>Shared items</h3>';
  for (const si of gameState.sharedItems) {
    const def = SHARED_ITEM_DEFS[si.id];
    if (!def) continue;
    html += `<div>${def.name} ×${si.quantity} — ${def.description}</div>`;
  }
  html += `<h3>Shards: ${gameState.shards} · XP: ${gameState.xp} · Level ${gameState.level}</h3>`;
  html += '<h3>Equipment (active)</h3>';
  const char = gameState.characters[game.activeChar];
  for (const slot of ['weapon', 'garment', 'keepsake']) {
    const itemId = char.equipped[slot as 'weapon' | 'garment' | 'keepsake'];
    const item = EQUIPMENT_CATALOG[itemId];
    html += `<div>${slot}: ${item ? item.name : 'none'}</div>`;
  }
  html += '<h3>Owned equipment</h3>';
  for (const id of char.ownedEquipment) {
    const item = EQUIPMENT_CATALOG[id];
    if (!item) continue;
    const equipped = Object.values(char.equipped).includes(id);
    html += `<div>${item.name}${equipped ? ' (equipped)' : ''} <button onclick="window.__slice.equip('${id}')">Equip</button></div>`;
  }
  html += '<h3>Shop</h3>';
  const offers = [
    { id: 'eq_jon_blade', price: 120, owner: 'jon', name: 'Split-Edge Shortblade' },
    { id: 'eq_jon_coat_heavy', price: 150, owner: 'jon', name: 'Mended Traveller’s Greatcoat' },
    { id: 'eq_viv_compass_rod', price: 130, owner: 'vivian', name: 'Refracted Brass Caliper' },
    { id: 'eq_viv_lens', price: 140, owner: 'vivian', name: 'Cracked Horizon Lens' },
    { id: 'eq_yu_ring', price: 125, owner: 'yu', name: 'Unmarked Silver Band' },
    { id: 'item_tonic', price: 20, owner: '', name: 'Quiet Salt Tonic' },
  ];
  for (const o of offers) {
    const ownerOk = !o.owner || o.owner === game.activeChar;
    html += `<div>${o.name} — ${o.price} shards ${ownerOk ? '' : '(wrong character)'} <button onclick="window.__slice.buy('${o.id}',${o.price},'${o.owner}')">Buy</button></div>`;
  }
  html += '<h3>Use</h3>';
  html += '<button onclick="window.__slice.useTonic()">Use Tonic (R)</button>';
  html += '</div>';
  return html;
}

function questsHtml(): string {
  let html = '<div>';
  for (const qp of gameState.quests) {
    const def = QUEST_DEFS.find((q) => q.id === qp.id);
    if (!def) continue;
    html += `<div><b>${def.title}</b> [${qp.status}] — ${def.summary}</div>`;
  }
  html += `<div style="margin-top:8px;">Tracked: ${gameState.trackedQuestId}</div>`;
  html += `<div>Landmarks: ${gameState.discoveredLandmarks.join(', ') || 'none'}</div>`;
  html += `<div>Flags: ${Object.keys(gameState.flags).join(', ') || 'none'}</div>`;
  html += `<div>Talked: ${Object.keys(gameState.talkedNpcs).join(', ') || 'none'}</div>`;
  html += '</div>';
  return html;
}

function characterHtml(): string {
  const id = game.activeChar;
  const stats = effectiveStats(id, gameState);
  let html = '<div>';
  html += `<div>${stats.name} — ${stats.domain}</div>`;
  html += `<div>HP ${Math.ceil(game.playerHp)}/${stats.maxHp} · DMG ${stats.damage} · RUN ${stats.run.toFixed(1)}</div>`;
  html += `<div>Unlocked: ${Object.entries(gameState.characters).filter(([, c]) => c.unlocked).map(([k]) => k).join(', ')}</div>`;
  html += '<div>Switch: 1 Jon · 2 Vivian · 3 Yu</div>';
  html += '</div>';
  return html;
}

(document.getElementById('panel-close') as HTMLButtonElement).addEventListener('click', () => {
  panel.classList.add('hidden');
  if (started && !game.paused) requestPointerLock();
});

function continueGame(): void {
  const loaded = loadGame();
  if (loaded) gameState = loaded;
  // rebuild game with loaded state
  beginGame(true);
}

function beginGame(keepState = false): void {
  if (!keepState) {
    gameState = defaultState();
    deleteSave();
  }
  started = true;
  fade.classList.add('on');
  window.setTimeout(() => {
    menu.classList.add('leaving');
    window.setTimeout(() => menu.classList.add('hidden'), 620);
    hud.classList.remove('hidden');
    game.loadState(gameState);
    game.startGame();
    requestPointerLock();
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
  requestPointerLock();
}

function pauseGame(): void {
  releasePointerLock();
  saveGame(gameState, 0);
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
  // (overwritten below with effective stats)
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

  // Dialogue trigger
  if (game.dialogueNpc && !dialogueOpen) { dialogueOpen = true; renderDialogue(); }
  if (!game.dialogueNpc && dialogueOpen) { dialogueOpen = false; panel.classList.add('hidden'); }

  // Update shards/xp in stats line
  const est = effectiveStats(game.activeChar, gameState);
  charStats.textContent = `HP ${Math.ceil(game.playerHp)}/${game.playerMaxHp} · DMG ${est.damage} · ${gameState.shards} shards · ${gameState.xp} xp`;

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
  pixelRenderer.render(scene, camera);
  const t2 = performance.now();
  updateMs = updateMs * 0.9 + (t1 - t0) * 0.1;
  renderMs = renderMs * 0.9 + (t2 - t1) * 0.1;

  uiClock += dt;
  if (uiClock > 0.1) {
    uiClock = 0;
    updateHud();
  }

  saveClock += dt;
  if (started && !game.paused && saveClock > 15) {
    saveClock = 0;
    saveGame(gameState, 0);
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
  if (started && !game.paused && !e.repeat) {
    if (e.code === 'KeyI') { openPanel('INVENTORY', inventoryHtml()); return; }
    if (e.code === 'KeyK') { openPanel('QUESTS', questsHtml()); return; }
    if (e.code === 'KeyC') { openPanel('CHARACTER', characterHtml()); return; }
    if (e.code === 'KeyM') { openPanel('WORLD MAP', worldMapHtml()); return; }
    if (e.code === 'KeyR') { window.__slice.useTonic(); showToast('USED TONIC'); return; }
  }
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

let pointerLocked = false;
let mouseSensitivity = 1.0;

function requestPointerLock(): void {
  if (!started || game.paused || pointerLocked) return;
  try {
    canvas.requestPointerLock();
  } catch {
    // ignore
  }
}

function releasePointerLock(): void {
  if (document.pointerLockElement) {
    try {
      document.exitPointerLock();
    } catch {
      // ignore
    }
  }
}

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
  } else if (e.button === 0) {
    if (started && !game.paused && !uiOpen()) {
      requestPointerLock();
      game.pointerAttack();
    }
  }
});
function uiOpen(): boolean {
  return !panel.classList.contains('hidden') || !menu.classList.contains('hidden');
}

canvas.addEventListener('pointermove', (e) => {
  if (pointerLocked) return;
  if (dragging) {
    game.orbit(e.clientX - lastX, e.clientY - lastY);
    lastX = e.clientX;
    lastY = e.clientY;
    return;
  }
});


document.addEventListener('pointerlockchange', () => {
  pointerLocked = document.pointerLockElement === canvas;
});
document.addEventListener('mousemove', (e) => {
  if (!pointerLocked) return;
  if (!started || game.paused) return;
  game.orbit(e.movementX * mouseSensitivity, e.movementY * mouseSensitivity);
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
  pixelRenderer.resize(window.innerWidth, window.innerHeight);
  camera.aspect = pixelRenderer.aspect;
  camera.updateProjectionMatrix();
});

/* ---------- boot ---------- */

const loaded = loadGame();
if (loaded) gameState = loaded;
// sync active state to game later in initScene
initScene();
applyQuality(quality);
refreshMenuRows();
requestAnimationFrame(frame);

// Load the CC0 benchmark character (GLTF + skeletal animation) asynchronously.
loadBenchmarkCharacter('/assets/models/char_hero_benchmark_lod0.glb')
  .then((char) => {
    game.setBenchmarkCharacter(char);
    // eslint-disable-next-line no-console
    console.log('[benchmark] CC0 GLTF character loaded:', Object.keys(char.clips));
  })
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error('[benchmark] failed to load CC0 character:', err);
  });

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
  pixel: () => ({
    width: pixelRenderer.lowWidth,
    height: pixelRenderer.lowHeight,
    pixelSize: pixelRenderer.pixelSize,
    outputWidth: pixelRenderer.outputWidth,
    outputHeight: pixelRenderer.outputHeight,
    palette: 'continent-32',
  }),
  setQuality: (q: Quality) => applyQuality(q),
  setSensitivity: (n: number) => { mouseSensitivity = Math.max(0.1, Math.min(5, n)); },
  getSensitivity: () => mouseSensitivity,
  orbit: (dx: number, dy: number) => game.orbit(dx, dy),
  cameraInfo: () => ({ yaw: game.camYaw, pitch: game.camPitch, dist: game.camDist, pos: game.camera.position.toArray() }),
  requestPointerLock: () => requestPointerLock(),
  exitPointerLock: () => releasePointerLock(),
  get pointerLocked() {
    return pointerLocked;
  },
  save: () => saveGame(gameState, 0),
  start: () => {
    if (!started) beginGame();
  },
  setCharacter: (id: CharId) => game.setCharacter(id),
  useBenchmarkCharacter: (on: boolean) => game.enableBenchmarkPlayer(on),
  benchmarkStatus: () => ({ loaded: !!game.benchmarkChar, active: game.benchmarkActive, activeClip: game.benchmarkChar ? game.benchmarkChar.activeClip : null, clips: game.benchmarkChar ? Object.keys(game.benchmarkChar.clips) : [] }),
  keysDown: () => game.keysDownCount,
  equip: (itemId: string) => {
    const char = gameState.characters[game.activeChar];
    const item = EQUIPMENT_CATALOG[itemId];
    if (!item || item.owner !== game.activeChar) return;
    if (!char.ownedEquipment.includes(itemId)) return;
    char.equipped[item.slot] = itemId;
    events.emit({ type: 'equipmentChanged', charId: game.activeChar, slot: item.slot, itemId });
    saveGame(gameState, 0);
  },
  buy: (itemId: string, price: number, owner: string) => {
    if (gameState.shards < price) return;
    if (itemId.startsWith('item_')) {
      gameState.shards -= price;
      const def = SHARED_ITEM_DEFS[itemId];
      if (def) {
        const ex = gameState.sharedItems.find((i) => i.id === itemId);
        if (ex) ex.quantity += 1;
        else gameState.sharedItems.push({ id: itemId, quantity: 1 });
      }
      events.emit({ type: 'itemAcquired', id: itemId, qty: 1 });
      saveGame(gameState, 0);
      return;
    }
    const item = EQUIPMENT_CATALOG[itemId];
    if (!item) return;
    if (owner && owner !== game.activeChar) return;
    const char = gameState.characters[item.owner];
    if (char.ownedEquipment.includes(itemId)) return;
    gameState.shards -= price;
    char.ownedEquipment.push(itemId);
    events.emit({ type: 'itemAcquired', id: itemId, qty: 1 });
    saveGame(gameState, 0);
  },
  useTonic: () => {
    const idx = gameState.sharedItems.findIndex((i) => i.id === 'item_tonic');
    if (idx < 0 || gameState.sharedItems[idx].quantity <= 0) return;
    gameState.sharedItems[idx].quantity -= 1;
    if (gameState.sharedItems[idx].quantity <= 0) gameState.sharedItems.splice(idx, 1);
    game.healPlayer(55);
  },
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
window.addEventListener('beforeunload', () => saveGame(gameState, 0));

window.__slice = debugApi;
