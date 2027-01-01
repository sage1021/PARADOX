import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null } });
try {
  const { ParadoxEngine } = await server.ssrLoadModule('/src/game/engine.ts');
  const data = new Map();
  globalThis.localStorage = { getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,v), removeItem: k => data.delete(k) };
  globalThis.window = { innerWidth: 1280, innerHeight: 720, addEventListener() {} };
  const e = new ParadoxEngine({ style: {}, getContext: () => ({ setTransform() {} }), addEventListener() {} }, () => {});
  function fresh() {
    e.startNewGame(false);
    e.setPhase('playing');
  }
  fresh();
  e.enterDungeon('dungeon_sanctum');
  const before = e.getDebugPosition();
  assert.ok(before.inDungeon);
  e.setPhase('map');
  e.fastTravel('ws_settlement');
  assert.deepEqual(e.getDebugPosition(), before);
  e.setPhase('playing');
  const d = e.getActiveDungeon();
  const item = d.collectibles[0];
  e.collectDungeonItem(d, item.id);
  assert.ok(item.collected);
  const saved = new Map(data);
  fresh();
  e.enterDungeon(d.id);
  assert.equal(e.getActiveDungeon().collectibles[0].collected, false);
  data.clear();
  for (const [k,v] of saved) data.set(k,v);
  e.continueGame();
  assert.equal(e.getDebugPosition().inDungeon, false);
  e.enterDungeon(d.id);
  assert.ok(e.getActiveDungeon().collectibles[0].collected);
  const elites = () => e.getInteriorEnemies().filter(x => x.isElite).length;
  function solve() {
    for (const p of e.getActiveDungeon().puzzles) {
      for (let i=0; i<p.maxStates && p.state!==p.targetState; i++) {
        e.interactPrompt = { kind:'dungeon_puzzle', id:p.id };
        e.triggerInteract();
      }
    }
    assert.equal(elites(), 1);
    assert.equal(elites(), 1);
  }
  assert.equal(elites(), 0);
  solve();
  e.exitDungeon();
  e.world.solvedPuzzles.add('puz_desert_chamber');
  e.enterDungeon('dungeon_temple');
  assert.equal(elites(), 0);
  solve();
  e.exitDungeon();
  e.fastTravel('ws_settlement');
  assert.deepEqual(e.getDebugPosition(), {x:2255,y:2327,inDungeon:false});
  console.log('PASS: travel, new game, Continue, Sanctum and Temple encounter gates');
  fresh();
  function at(x,y,id) {
    e.playerX=x; e.playerY=y;
    e.updatePrompts();
    assert.equal(e.interactPrompt?.id,id);
    e.triggerInteract();
  }
  at(2185,2010,'dungeon_sanctum');
  const sanctum=e.getActiveDungeon();
  const pos=(x,y)=>e.resolveCollisions(x,y,15,true);
  assert.deepEqual(pos(560,205),{x:560,y:205});
  assert.notDeepEqual(pos(560,300),{x:560,y:300});
  assert.equal(pos(850,410).y,396);
  assert.equal(e.hasLineOfSight(850,310,850,510),false);
  at(850,390,'door_sanctum_north');
  assert.equal(sanctum.doors[0].opened,false);
  at(1290,280,'col_sanctum_half_map');
  at(1380,190,'puz_sanctum_obs_1');
  at(1380,190,'puz_sanctum_obs_1');
  at(1450,190,'puz_sanctum_obs_2');
  at(850,390,'door_sanctum_north');
  assert.equal(pos(850,410).y,410);
  assert.equal(e.hasLineOfSight(850,310,850,510),true);
  at(324,400,'door_secret_hidden');
  at(410,620,'col_sanctum_token');
  e.playerX=860; e.playerY=670;
  e.updateDungeonTraps(.05);
  assert.ok(sanctum.traps[0].cooldown>0);
  at(1140,580,'door_sanctum_west');
  assert.equal(sanctum.doors[1].opened,false);
  at(1000,560,'col_sanctum_key');
  at(1140,580,'door_sanctum_west');
  assert.equal(sanctum.doors[1].opened,true);
  at(1030,752,'col_sanctum_prayer');
  at(1400,620,'col_sanctum_equipment');
  at(1370,820,'door_secret_vault');
  assert.ok(sanctum.doors.every(d=>d.opened));
  const guardian=e.getInteriorEnemies().find(en=>en.isElite);
  const drop=sanctum.collectibles.at(-1);
  e.collectDungeonItem(sanctum,drop.id);
  assert.equal(drop.collected,false);
  e.playerX=1400; e.playerY=1090;
  for(let i=0;i<5;i++) e.damageEnemy(guardian,5000,'jon',true,1400,1090);
  assert.equal(guardian.hp,0);
  at(1405,1050,drop.id);
  assert.ok(e.flags.dungeonCleared_dungeon_sanctum);
  const shards=e.shards;
  e.collectDungeonItem(sanctum,drop.id);
  assert.equal(e.shards,shards);
  at(290,210,'dungeon_sanctum_exit');
  assert.deepEqual(e.getDebugPosition(),{x:2185,y:2010,inDungeon:false});
  e.continueGame();
  e.enterDungeon(sanctum.id);
  assert.ok(e.getActiveDungeon().doors.every(d=>d.opened));
  assert.equal(elites(),0);
  console.log('PASS: Sanctum bridges, doors, trap, vault guardian, rewards, return and reload');
  // Walk all six bridges after reload using the movement system.
  function walk(axis,target) {
    const key = axis === 'X' ? ['KeyA','KeyD'] : ['KeyW','KeyS'];
    const coord = 'player'+axis;
    e.keys.add(key[Number(e[coord]<target)]);
    for(let i=0;i<650 && Math.abs(e[coord]-target)>2;i++) e.updatePlayerMovement(1/90);
    e.keys.clear();
    assert.ok(Math.abs(e[coord]-target)<=2, coord+' stopped at '+e[coord]+' before '+target);
    e.playerVx=e.playerVy=0;
  }
  const x=n=>walk('X',n), y=n=>walk('Y',n);
  x(324); y(620); x(410); x(324); y(210);
  x(850); y(220); x(1380); x(850); y(580);
  x(1370); y(1050); y(580); x(850); y(205); x(290);
  e.updatePrompts();
  assert.equal(e.interactPrompt.kind,'dungeon_exit');
  console.log('PASS: movement across all six bridges and back to exit');
} finally {
  await server.close();
}
