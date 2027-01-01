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
} finally {
  await server.close();
}
