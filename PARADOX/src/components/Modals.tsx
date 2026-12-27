import React from 'react';
import { RotateCcw } from 'lucide-react';
import { GraphicsQuality, HudSnapshot } from '../game/types';
import { ParadoxEmblem } from './Portraits';

export const PauseModal: React.FC<{
  snap: HudSnapshot;
  onResume: () => void;
  onNewGame: () => void;
  onToggleMute: () => void;
  onSetQuality: (q: GraphicsQuality) => void;
  onSetPopulationDensity: (d: 'low' | 'medium' | 'high') => void;
}> = ({ snap, onResume, onNewGame, onToggleMute, onSetQuality, onSetPopulationDensity }) => (
  <div className="modal-backdrop fixed inset-0 z-40 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="glass-panel rounded-xl p-6 w-full max-w-sm text-center animate-fade-up space-y-4">
      <div className="flex justify-center">
        <ParadoxEmblem size={52} />
      </div>
      <div>
        <h2 className="font-display text-xl tracking-[0.24em] text-[#f5f0e6]">PAUSED</h2>
        <p className="text-[11px] font-mono-tech text-[#cfc6b4]/80 mt-1">
          {snap.fps} FPS • {snap.loadedRegions.length}/5 Regions Loaded • LV {snap.level}
        </p>
      </div>

      <div className="rounded-lg bg-white/[0.03] border border-white/10 p-3 text-left">
        <div className="text-[10px] font-mono-tech uppercase tracking-widest text-[#cfc6b4] mb-2">
          Graphics Preset
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(['low', 'medium', 'high'] as const).map((q) => (
            <button
              key={q}
              onClick={() => onSetQuality(q)}
              className={`py-1.5 rounded text-[11px] font-mono-tech uppercase transition cursor-pointer ${
                snap.quality === q
                  ? 'bg-[#e8dfc8] text-[#101318] font-semibold'
                  : 'bg-white/5 text-[#e8dfc8]/80 hover:bg-white/10'
              }`}
            >
              {q}
            </button>
          ))}
        </div>
        <p className="text-[10px] text-[#bdb4a2]/70 mt-2 leading-snug">
          {snap.quality === 'low'
            ? 'Low: 1.0x scale, minimal shadows/particles, no blur. Keeps full combat readability.'
            : snap.quality === 'medium'
            ? 'Medium: Balanced 1.25x scale, cached shadows, wildlife and moderate particles.'
            : 'High: 1.5x scale, full vegetation, cloud shadows and atmospheric overlays.'}
        </p>
      </div>

      <div className="rounded-lg bg-white/[0.03] border border-white/10 p-3 text-left">
        <div className="text-[10px] font-mono-tech uppercase tracking-widest text-[#cfc6b4] mb-2">
          Population Density
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(['low', 'medium', 'high'] as const).map((d) => (
            <button
              key={d}
              onClick={() => onSetPopulationDensity(d)}
              className={`py-1.5 rounded text-[11px] font-mono-tech uppercase transition cursor-pointer ${
                snap.populationDensity === d
                  ? 'bg-[#e8dfc8] text-[#101318] font-semibold'
                  : 'bg-white/5 text-[#e8dfc8]/80 hover:bg-white/10'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
        <p className="text-[10px] text-[#bdb4a2]/70 mt-2 leading-snug">
          Low: 7 inhabitants. Medium: 11. High: 15. Far NPCs update less often.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <button
          onClick={onResume}
          className="w-full py-2.5 rounded-lg bg-[#e8dfc8] text-[#101318] font-display font-semibold tracking-wider text-sm hover:brightness-110 cursor-pointer"
        >
          RESUME
        </button>
        <button
          onClick={onToggleMute}
          className="w-full py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs uppercase tracking-widest text-[#e8dfc8] cursor-pointer"
        >
          Audio: {snap.muted ? 'Muted' : 'Active'}
        </button>
        <button
          onClick={onNewGame}
          className="w-full py-2 rounded-lg bg-white/[0.025] hover:bg-rose-500/15 border border-white/10 text-xs uppercase tracking-widest text-[#cfc6b4]/80 hover:text-rose-200 cursor-pointer"
        >
          Restart Prototype
        </button>
      </div>
    </div>
  </div>
);

export const DefeatModal: React.FC<{ onRecover: () => void }> = ({ onRecover }) => (
  <div className="modal-backdrop fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="glass-panel rounded-xl p-7 w-full max-w-md text-center animate-fade-up space-y-4 border-[#e07a68]/40">
      <h2 className="font-display text-2xl tracking-[0.2em] text-[#f5f0e6]">
        PERSPECTIVE LOST
      </h2>
      <p className="text-sm text-[#d9d0c0]/85 leading-relaxed">
        All active threads in the system have given out. Return to the nearest Waystone to continue investigating.
      </p>
      <button
        onClick={onRecover}
        className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-[#e8dfc8] text-[#101318] font-display font-semibold tracking-wider text-sm hover:brightness-110 cursor-pointer"
      >
        <RotateCcw className="w-4 h-4" />
        RETURN TO WAYSTONE
      </button>
    </div>
  </div>
);

/** Open Chapter I Milestone — deliberately leaves the larger PARADOX mystery unresolved. */
export const ChapterMilestoneModal: React.FC<{
  snap: HudSnapshot;
  onContinue: () => void;
  onNewGame: () => void;
}> = ({ snap, onContinue, onNewGame }) => {
  const mins = Math.max(1, Math.round(snap.playTime / 60));
  return (
    <div className="modal-backdrop fixed inset-0 z-50 bg-[#0b0e13]/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-panel rounded-xl p-7 sm:p-9 w-full max-w-xl text-center animate-fade-up space-y-5">
        <div className="flex justify-center">
          <ParadoxEmblem size={60} />
        </div>
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-[0.18em] text-[#f5f0e6]">
            PROTOTYPE CHAPTER I COMPLETE
          </h2>
          <p className="text-[11px] font-mono-tech uppercase tracking-widest text-[#e0c285] mt-1">
            The Confluence Opens • Mystery Unresolved
          </p>
        </div>

        <p className="text-sm text-[#e6dfd2] leading-relaxed text-left border-y border-white/10 py-4">
          The three local disturbances have quieted for now, and the misty road beyond the Confluence Passage stretches deeper into an unfamiliar continent. No ultimate answer or final antagonist is revealed here—those elements remain intentionally open as the larger PARADOX world and the remaining members of the twenty-three are developed.
        </p>

        <div className="grid grid-cols-4 gap-2 text-xs font-mono-tech">
          <div className="rounded bg-white/[0.04] p-2">
            <div className="text-[9px] text-[#bdb4a2]/70">TRUTH</div>
            <div className="text-sm text-[#6ad9cf]">{snap.truthLevel}%</div>
          </div>
          <div className="rounded bg-white/[0.04] p-2">
            <div className="text-[9px] text-[#bdb4a2]/70">LANDMARKS</div>
            <div className="text-sm text-[#f5f0e6]">{snap.landmarkCount}/{snap.totalLandmarks}</div>
          </div>
          <div className="rounded bg-white/[0.04] p-2">
            <div className="text-[9px] text-[#bdb4a2]/70">RECORDS</div>
            <div className="text-sm text-[#e8d49c]">{snap.loreCount}/{snap.totalLore}</div>
          </div>
          <div className="rounded bg-white/[0.04] p-2">
            <div className="text-[9px] text-[#bdb4a2]/70">TIME</div>
            <div className="text-sm text-[#f5f0e6]">{mins}m</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            onClick={onContinue}
            className="px-6 py-2.5 rounded-lg bg-[#e8dfc8] text-[#101318] font-display font-semibold tracking-wider text-sm hover:brightness-110 cursor-pointer"
          >
            CONTINUE EXPLORING
          </button>
          <button
            onClick={onNewGame}
            className="px-5 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 font-display tracking-wider text-sm text-[#f5f0e6] cursor-pointer"
          >
            NEW RUN
          </button>
        </div>
      </div>
    </div>
  );
};
