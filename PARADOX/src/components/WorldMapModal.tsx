import React from 'react';
import { Compass, Lock, MapPin, X } from 'lucide-react';
import { REGIONS, WORLD_SIZE } from '../game/narrative';
import { HudSnapshot, RegionId } from '../game/types';
import { FOG_RES } from '../game/world';

interface Props {
  snap: HudSnapshot;
  onClose: () => void;
  onFastTravel: (wsId: string) => void;
}

const REGION_ORDER: RegionId[] = ['rainforest', 'desert', 'settlement', 'fractured', 'coast'];

const REGION_BIOME: Record<RegionId, string> = {
  settlement: 'Plaza, lanes & townsfolk',
  desert: 'Dunes, oasis & buried ruins',
  rainforest: 'Canopy, river & waterfall',
  fractured: 'Chasms, vault & mirrors',
  coast: 'Wetlands, harbor & sea',
};

const REGION_SHORT: Record<RegionId, string> = {
  settlement: 'The Still Quarter',
  desert: 'Ash-Silt Reach',
  rainforest: 'Emerald Canopy',
  fractured: 'The Split Mesa',
  coast: 'Tideglass Coast',
};

const REGION_BADGES: Array<{
  id: RegionId;
  pos: string;
  align: string;
  color: string;
  tag: string;
}> = [
  { id: 'rainforest', pos: 'top-[3%] left-1/2', align: '-translate-x-1/2', color: '#a8f0c8', tag: 'NORTH · RAINFOREST' },
  { id: 'desert', pos: 'top-[42%] left-[2%]', align: '', color: '#f2d79b', tag: 'WEST · DESERT' },
  { id: 'settlement', pos: 'top-[57%] left-1/2', align: '-translate-x-1/2', color: '#f5f0e6', tag: 'CENTRE · SETTLEMENT' },
  { id: 'fractured', pos: 'top-[42%] right-[2%]', align: '', color: '#dcd4e6', tag: 'EAST · FRACTURED' },
  { id: 'coast', pos: 'bottom-[3%] left-1/2', align: '-translate-x-1/2', color: '#b5f0f2', tag: 'SOUTH · COAST' },
];

export const WorldMapModal: React.FC<Props> = ({ snap, onClose, onFastTravel }) => {
  const pct = (v: number) => `${(v / WORLD_SIZE) * 100}%`;
  const exploredPct = Math.round(
    (snap.fogGrid.reduce((acc, v) => acc + (v ? 1 : 0), 0) / Math.max(1, snap.fogGrid.length)) * 100
  );
  const tracked =
    snap.quests.find((q) => q.id === snap.trackedQuestId && q.status === 'active') ??
    snap.quests.find((q) => q.status === 'active');
  const currentRegion = REGIONS[snap.region];
  const chartedLandmarks = snap.landmarks.filter((l) => l.discovered);

  return (
    <div className="modal-backdrop fixed inset-0 z-40 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-panel rounded-xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-fade-up">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#f5f0e6] tracking-wider">
              CONTINENT ATLAS — {exploredPct}% CHARTED
            </h2>
            <p className="text-[11px] text-[#cfc6b4]/75">
              Five regions surround the Still Quarter. Unexplored sectors stay veiled until visited. {snap.inInterior ? 'Leave the dungeon to fast-travel.' : 'Select any discovered Waystone to fast-travel.'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded bg-white/5 hover:bg-white/10 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_278px] gap-4 p-4 overflow-y-auto paradox-scroll">
          <div className="flex flex-col gap-2.5 min-w-0">
            <div className="relative aspect-square max-h-[500px] w-full mx-auto rounded-lg overflow-hidden border border-[#d9ccb2]/25 bg-[#1b221e]">
              {/* Regional ground tints */}
              <div
                className="absolute inset-0"
                style={{
                  background: `
                    radial-gradient(circle at 50% 50%, rgba(104,115,93,0.92) 0%, transparent 34%),
                    radial-gradient(circle at 16% 50%, rgba(196,162,106,0.92) 0%, transparent 42%),
                    radial-gradient(circle at 50% 16%, rgba(44,86,62,0.95) 0%, transparent 44%),
                    radial-gradient(circle at 84% 50%, rgba(108,96,105,0.92) 0%, transparent 42%),
                    radial-gradient(circle at 50% 84%, rgba(82,114,116,0.92) 0%, transparent 42%)
                  `,
                }}
              />

              {/* Pixel chart grid over the terrain washes */}
              <div
                className="absolute inset-0 opacity-35 pointer-events-none"
                style={{
                  backgroundImage:
                    'linear-gradient(rgba(11,15,20,0.55) 1px, transparent 1px), linear-gradient(90deg, rgba(11,15,20,0.55) 1px, transparent 1px)',
                  backgroundSize: '8px 8px',
                }}
              />

              {/* Simplified roads & water lines */}
              <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full opacity-80">
                <rect x="10.8" y="88.1" width="78.3" height="7.5" fill="#1e4e63" />
                <rect x="30.8" y="74.1" width="38.3" height="2.6" fill="#2e5d5e" />
                <rect x="30.4" y="31.1" width="40.4" height="2.4" fill="#266d7a" />
                <rect x="31" y="36.4" width="2.7" height="26.6" fill="#16121c" />
                <rect x="71.6" y="33.7" width="2.8" height="32.5" fill="#16121c" />
                <line x1="13" y1="50" x2="87" y2="50" stroke="#e4dac4" strokeWidth="1.2" />
                <line x1="50" y1="15" x2="50" y2="85" stroke="#e4dac4" strokeWidth="1.2" />
                <line x1="34" y1="81.6" x2="73.3" y2="76.6" stroke="#e4dac4" strokeWidth="0.9" />
              </svg>

              {/* Progressive 24x24 Fog-of-War overlay */}
              <div
                className="absolute inset-0 grid pointer-events-none"
                style={{
                  gridTemplateColumns: `repeat(${FOG_RES}, 1fr)`,
                  gridTemplateRows: `repeat(${FOG_RES}, 1fr)`,
                }}
              >
                {snap.fogGrid.map((val, idx) => (
                  <div key={idx} className={val ? 'bg-transparent' : 'bg-[#0d1016]/80'} />
                ))}
              </div>

              {/* Region name badges (always readable, above the fog) */}
              {REGION_BADGES.map((b) => {
                const r = REGIONS[b.id];
                const isCurrent = b.id === snap.region;
                return (
                  <div
                    key={b.id}
                    className={`absolute ${b.pos} ${b.align} pointer-events-none text-center px-2 py-0.5 rounded bg-[#0b0f14]/80 border ${
                      isCurrent ? 'border-[#e0c285]/70' : 'border-white/15'
                    }`}
                  >
                    <div
                      className="font-display text-[10px] font-semibold tracking-[0.14em] uppercase leading-tight whitespace-nowrap"
                      style={{ color: b.color }}
                    >
                      {r.name}
                    </div>
                    <div className="font-mono-tech text-[7px] tracking-widest text-[#cfc6b4]/75 whitespace-nowrap">
                      {b.tag}
                    </div>
                  </div>
                );
              })}

              {/* Discovered Landmarks */}
              {chartedLandmarks.map((l) => (
                <div
                  key={l.id}
                  style={{ left: pct(l.x), top: pct(l.y) }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[#e8dfc8] ring-1 ring-[#0b0f14]/70 pointer-events-none"
                  title={l.name}
                />
              ))}

              {/* Tracked Quest Objective Beacon */}
              {tracked && (
                <div
                  style={{ left: pct(tracked.target.x), top: pct(tracked.target.y) }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 border-[#e8d49c] animate-ping pointer-events-none"
                />
              )}

              {/* Regional Disturbances */}
              {snap.sites.map((s) => (
                <div
                  key={s.id}
                  style={{
                    left: pct(s.x),
                    top: pct(s.y),
                    backgroundColor: s.stabilized ? '#7ee6b2' : '#15121d',
                    borderColor: s.stabilized ? '#ffffff' : s.color,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rotate-45 border-2 pointer-events-none"
                  title={s.name}
                />
              ))}

              {/* Waystones */}
              {snap.waystones.map((ws) => (
                <button
                  key={ws.id}
                  disabled={snap.inInterior || !ws.discovered}
                  onClick={() => onFastTravel(ws.id)}
                  style={{ left: pct(ws.x), top: pct(ws.y) }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded flex items-center justify-center transition ${
                    ws.discovered && !snap.inInterior
                      ? 'bg-[#6ad9cf] text-[#0c1b1e] hover:scale-125 ring-1 ring-white cursor-pointer'
                      : 'bg-white/15 text-white/30 cursor-not-allowed'
                  }`}
                  title={snap.inInterior ? 'Leave the dungeon to fast-travel' : ws.discovered ? `Fast-travel: ${ws.name}` : 'Undiscovered Waystone'}
                >
                  <MapPin className="w-3 h-3" />
                </button>
              ))}

              {/* Player marker */}
              <div
                style={{ left: pct(snap.playerX), top: pct(snap.playerY) }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white ring-2 ring-[#e07a68] pointer-events-none"
              />
              <div
                style={{ left: pct(snap.playerX), top: pct(snap.playerY) }}
                className="absolute translate-x-2.5 -translate-y-1/2 pointer-events-none font-mono-tech text-[8px] font-bold tracking-wider text-[#e07a68] bg-[#0b0f14]/85 px-1 rounded-sm border border-[#e07a68]/50"
              >
                YOU
              </div>
            </div>

            {/* Map legend */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 rounded-lg bg-white/[0.03] border border-white/10 px-3 py-2 text-[10px] text-[#cfc6b4]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#6ad9cf] ring-1 ring-white" /> Waystone {snap.inInterior ? '(unavailable indoors)' : '(click to travel)'}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#e8dfc8] ring-1 ring-[#0b0f14]/70" /> Charted landmark
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rotate-45 border-2 bg-[#15121d]"
                  style={{ borderColor: '#e07a68' }}
                />{' '}
                Disturbance
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full border-2 border-[#e8d49c]" /> Tracked quest
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-white ring-2 ring-[#e07a68]" /> You
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-2.5 rounded-sm bg-[#0d1016]/85 border border-white/25" /> Unexplored
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3 min-w-0">
            {/* Current location */}
            <div
              className="order-1 rounded-lg p-3 border"
              style={{ borderColor: `${currentRegion.particleColor}55`, background: `${currentRegion.particleColor}10` }}
            >
              <div className="font-mono-tech text-[9px] uppercase tracking-widest text-[#a8c9c8]">You are here</div>
              <div className="font-display text-base font-semibold text-[#f5f0e6] leading-tight mt-0.5">
                {currentRegion.name}
              </div>
              <div className="text-[10px] text-[#cfc6b4]/85 leading-snug mt-0.5">{currentRegion.subtitle}</div>
              <div className="font-mono-tech text-[10px] text-[#e0c285] mt-1.5">
                X {Math.round(snap.playerX)} · Y {Math.round(snap.playerY)} · {REGION_BIOME[snap.region]}
              </div>
            </div>

            {/* Region guide */}
            <div className="order-3">
              <h3 className="font-mono-tech text-[10px] uppercase tracking-widest text-[#e0c285] mb-1.5">
                Region Guide
              </h3>
              <div className="flex flex-col gap-1">
                {REGION_ORDER.map((id) => {
                  const r = REGIONS[id];
                  const isCurrent = id === snap.region;
                  return (
                    <div
                      key={id}
                      className={`flex items-start gap-2 px-2.5 py-1.5 rounded-md border text-[11px] ${
                        isCurrent ? 'bg-white/[0.06] border-[#e0c285]/45' : 'bg-white/[0.015] border-white/5'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full mt-1 shrink-0 ring-1 ring-black/50"
                        style={{ backgroundColor: r.particleColor }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[#f2ede2] leading-tight">{r.name}</div>
                        <div className="text-[10px] text-[#cfc6b4]/65 leading-snug">{REGION_BIOME[id]}</div>
                      </div>
                      {isCurrent && (
                        <span className="font-mono-tech text-[8px] tracking-widest text-[#e0c285] mt-0.5 shrink-0">
                          HERE
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Progress */}
            <div className="order-5 rounded-lg bg-white/[0.03] border border-white/10 p-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#cfc6b4]">Disturbances</span>
                <span className="font-mono-tech text-[#f5f0e6]">{snap.stabilizedCount} / 3</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#cfc6b4]">Landmarks</span>
                <span className="font-mono-tech text-[#f5f0e6]">
                  {snap.landmarkCount} / {snap.totalLandmarks}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#cfc6b4]">Records</span>
                <span className="font-mono-tech text-[#f5f0e6]">
                  {snap.loreCount} / {snap.totalLore}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#cfc6b4]">Caches</span>
                <span className="font-mono-tech text-[#f5f0e6]">
                  {snap.treasureCount} / {snap.totalTreasures}
                </span>
              </div>
              <div className="pt-1.5 mt-1 border-t border-white/10 text-[10px] font-mono-tech text-[#a8c9c8]">
                Loaded Chunks ({snap.loadedRegions.length}/5):{' '}
                {snap.loadedRegions.map((r) => REGIONS[r].name.split(' ')[0]).join(', ')}
              </div>
            </div>

            {/* Waystones */}
            <div className="order-2">
              <h3 className="font-mono-tech text-[10px] uppercase tracking-widest text-[#e0c285] mb-1.5">
                Waystones
              </h3>
              <div className="flex flex-col gap-1.5">
                {snap.waystones.map((ws) => (
                  <button
                    key={ws.id}
                    disabled={snap.inInterior || !ws.discovered}
                    onClick={() => onFastTravel(ws.id)}
                    className={`flex items-center justify-between px-3 py-2 rounded-md border text-xs transition ${
                      ws.discovered && !snap.inInterior
                        ? 'bg-white/[0.04] hover:bg-[#6ad9cf]/15 border-[#6ad9cf]/35 text-[#f2ede2] cursor-pointer'
                        : 'bg-white/[0.015] border-white/5 text-white/30 cursor-not-allowed'
                    }`}
                  >
                    <span>{ws.discovered ? ws.name : 'Undiscovered'}</span>
                    {ws.discovered ? <Compass className="w-3.5 h-3.5 text-[#6ad9cf]" /> : <Lock className="w-3 h-3" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Charted landmarks */}
            <div className="order-4">
              <h3 className="font-mono-tech text-[10px] uppercase tracking-widest text-[#e0c285] mb-1.5">
                Charted Landmarks ({chartedLandmarks.length}/{snap.totalLandmarks})
              </h3>
              {chartedLandmarks.length === 0 ? (
                <p className="text-[10px] text-[#cfc6b4]/60 leading-snug">
                  None yet. Approach glowing sites and named places to chart them.
                </p>
              ) : (
                <ul className="max-h-40 overflow-y-auto paradox-scroll rounded-md border border-white/10 bg-white/[0.015] divide-y divide-white/5">
                  {chartedLandmarks.map((l) => (
                    <li key={l.id} className="px-2.5 py-1.5 flex items-start justify-between gap-2">
                      <span className="text-[11px] text-[#f2ede2] leading-tight">{l.name}</span>
                      <span className="font-mono-tech text-[9px] text-[#cfc6b4]/55 whitespace-nowrap mt-0.5">
                        {REGION_SHORT[l.region]}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <p className="order-6 text-[10px] text-[#bdb4a2]/70 leading-relaxed mt-auto">
              Note: Region names are marked as working proposals for this prototype.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
