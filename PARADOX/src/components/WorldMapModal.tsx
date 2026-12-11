import React from 'react';
import { Compass, Lock, MapPin, X } from 'lucide-react';
import { REGIONS, WORLD_SIZE } from '../game/narrative';
import { HudSnapshot } from '../game/types';
import { FOG_RES } from '../game/world';

interface Props {
  snap: HudSnapshot;
  onClose: () => void;
  onFastTravel: (wsId: string) => void;
}

export const WorldMapModal: React.FC<Props> = ({ snap, onClose, onFastTravel }) => {
  const pct = (v: number) => `${(v / WORLD_SIZE) * 100}%`;
  const exploredPct = Math.round(
    (snap.fogGrid.reduce((acc, v) => acc + (v ? 1 : 0), 0) / Math.max(1, snap.fogGrid.length)) * 100
  );
  const tracked =
    snap.quests.find((q) => q.id === snap.trackedQuestId && q.status === 'active') ??
    snap.quests.find((q) => q.status === 'active');

  return (
    <div className="modal-backdrop fixed inset-0 z-40 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-panel rounded-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-fade-up">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#f5f0e6] tracking-wider">
              CONTINENT MAP — {exploredPct}% CHARTED
            </h2>
            <p className="text-[11px] text-[#cfc6b4]/75">
              Unexplored sectors stay veiled until visited. Select any discovered Waystone to fast-travel.
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded bg-white/5 hover:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_245px] gap-4 p-4 overflow-y-auto paradox-scroll">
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

            {/* Simplified roads & water lines */}
            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full opacity-70">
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
                <div
                  key={idx}
                  className={val ? 'bg-transparent' : 'bg-[#0d1016]/80'}
                />
              ))}
            </div>

            {/* Region titles (subtle) */}
            <div className="absolute left-1/2 top-[54%] -translate-x-1/2 text-[9px] font-display tracking-widest text-[#f5f0e6]/85 uppercase pointer-events-none">
              Still Quarter
            </div>
            <div className="absolute left-[4%] top-[43%] text-[9px] font-display tracking-wider text-[#f0d399]/85 uppercase pointer-events-none">
              Ash-Silt Reach
            </div>
            <div className="absolute left-1/2 -translate-x-1/2 top-[4%] text-[9px] font-display tracking-wider text-[#a8f0c8]/85 uppercase pointer-events-none">
              Emerald Canopy
            </div>
            <div className="absolute right-[4%] top-[43%] text-[9px] font-display tracking-wider text-[#dcd4e6]/85 uppercase pointer-events-none">
              Split Mesa
            </div>
            <div className="absolute left-1/2 -translate-x-1/2 bottom-[3%] text-[9px] font-display tracking-wider text-[#b5f0f2]/85 uppercase pointer-events-none">
              Tideglass Coast
            </div>

            {/* Discovered Landmarks */}
            {snap.landmarks
              .filter((l) => l.discovered)
              .map((l) => (
                <div
                  key={l.id}
                  style={{ left: pct(l.x), top: pct(l.y) }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[#e8dfc8]/80 pointer-events-none"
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
                disabled={!ws.discovered}
                onClick={() => onFastTravel(ws.id)}
                style={{ left: pct(ws.x), top: pct(ws.y) }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded flex items-center justify-center transition ${
                  ws.discovered
                    ? 'bg-[#6ad9cf] text-[#0c1b1e] hover:scale-125 ring-1 ring-white cursor-pointer'
                    : 'bg-white/15 text-white/30 cursor-not-allowed'
                }`}
                title={ws.discovered ? `Fast-travel: ${ws.name}` : 'Undiscovered Waystone'}
              >
                <MapPin className="w-3 h-3" />
              </button>
            ))}

            {/* Player */}
            <div
              style={{ left: pct(snap.playerX), top: pct(snap.playerY) }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white ring-2 ring-[#e07a68] pointer-events-none"
            />
          </div>

          <div className="flex flex-col gap-3.5">
            <div className="rounded-lg bg-white/[0.03] border border-white/10 p-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#cfc6b4]">Disturbances</span>
                <span className="font-mono-tech text-[#f5f0e6]">{snap.stabilizedCount} / 3</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#cfc6b4]">Landmarks</span>
                <span className="font-mono-tech text-[#f5f0e6]">{snap.landmarkCount} / {snap.totalLandmarks}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#cfc6b4]">Records</span>
                <span className="font-mono-tech text-[#f5f0e6]">{snap.loreCount} / {snap.totalLore}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#cfc6b4]">Caches</span>
                <span className="font-mono-tech text-[#f5f0e6]">{snap.treasureCount} / {snap.totalTreasures}</span>
              </div>
              <div className="pt-1.5 mt-1 border-t border-white/10 text-[10px] font-mono-tech text-[#a8c9c8]">
                Loaded Chunks ({snap.loadedRegions.length}/5):{' '}
                {snap.loadedRegions.map((r) => REGIONS[r].name.split(' ')[0]).join(', ')}
              </div>
            </div>

            <div>
              <h3 className="font-mono-tech text-[10px] uppercase tracking-widest text-[#e0c285] mb-2">
                Waystones
              </h3>
              <div className="flex flex-col gap-1.5">
                {snap.waystones.map((ws) => (
                  <button
                    key={ws.id}
                    disabled={!ws.discovered}
                    onClick={() => onFastTravel(ws.id)}
                    className={`flex items-center justify-between px-3 py-2 rounded-md border text-xs transition ${
                      ws.discovered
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

            <p className="text-[10px] text-[#bdb4a2]/70 leading-relaxed mt-auto">
              Note: Region names are marked as working proposals for this prototype.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
