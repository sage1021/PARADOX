import { useState, type ReactNode } from 'react';
import { ChevronLeft, Play, RotateCcw, ScrollText, Settings, Volume2, VolumeX } from 'lucide-react';
import { GraphicsQuality, HudSnapshot, PopulationDensity } from '../game/types';
import { ParadoxEmblem } from './Portraits';

type MenuPanel = 'menu' | 'settings' | 'credits';

const QUALITY_COPY: Record<GraphicsQuality, string> = {
  low: 'Reduced vegetation and weather effects.',
  medium: 'Balanced scenery and effects.',
  high: 'Full vegetation and weather detail.',
};

const DENSITY_COPY: Record<PopulationDensity, string> = {
  low: '7 people nearby.',
  medium: '11 people nearby.',
  high: '15 people nearby.',
};

function MenuRow({
  index,
  title,
  note,
  onClick,
  icon,
}: {
  index: string;
  title: string;
  note?: string;
  onClick: () => void;
  icon?: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className="group relative flex w-full items-center gap-4 border border-[#b79958]/60 bg-[#101720]/85 rounded-sm px-4 mt-2 py-2.5 text-left sm:py-3.5 transition-colors duration-200 hover:border-[#d9ccb2]/45 focus:outline-none focus-visible:bg-white/5 cursor-pointer"
    >
      <span className="w-6 font-mono-tech text-[10px] tracking-widest text-[#cfc6b4]/45 transition-colors group-hover:text-[#e8dfc8]/80">
        {index}
      </span>
      <span className="flex-1">
        <span className="flex items-center gap-2 font-display text-[19px] font-semibold tracking-[0.16em] text-[#efe8da] transition-transform duration-200 group-hover:translate-x-1">
          {title}
          {icon}
        </span>
        {note && <span className="mt-0.5 block text-[11px] leading-snug text-[#c9c0ae]/65">{note}</span>}
      </span>
      <span className="h-[1px] w-0 bg-[#e0c285] transition-all duration-300 group-hover:w-6" />
    </button>
  );
}

function OptionRow<T extends string>({
  label,
  value,
  options,
  copy,
  onPick,
}: {
  label: string;
  value: T;
  options: readonly T[];
  copy: Record<T, string>;
  onPick: (v: T) => void;
}) {
  return (
    <div className="border-t border-white/10 py-3.5">
      <div className="flex items-center justify-between">
        <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#cfc6b4]/75">{label}</span>
        <div className="flex gap-1">
          {options.map((o) => (
            <button
              key={o}
              onClick={() => onPick(o)}
              className={`rounded px-2 py-0.5 font-mono-tech text-[10px] uppercase tracking-wider transition cursor-pointer ${
                value === o
                  ? 'bg-[#e8dfc8] text-[#101318]'
                  : 'border border-white/15 text-[#ded5c3]/75 hover:border-white/35 hover:text-[#f5f0e6]'
              }`}
            >
              {o}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-1.5 text-[11px] leading-snug text-[#c9c0ae]/60">{copy[value]}</p>
    </div>
  );
}

export function TitleMenu({
  snap,
  onContinue,
  onNewGame,
  onSetQuality,
  onSetPopulationDensity,
  onToggleMute,
}: {
  snap: HudSnapshot;
  onContinue: () => void;
  onNewGame: () => void;
  onSetQuality: (q: GraphicsQuality) => void;
  onSetPopulationDensity: (d: PopulationDensity) => void;
  onToggleMute: () => void;
}) {
  const [panel, setPanel] = useState<MenuPanel>('menu');

  return (
    <div className="fixed inset-0 z-20 select-none">
      {/* Cinematic wash over the live world */}
      <div className="pointer-events-none absolute inset-0 bg-[#090f18]" />
      <div className="pointer-events-none absolute inset-0 bg-cover bg-center" style={{backgroundImage:"url('/illustrated/continent.webp')"}} />
      <div className="pointer-events-none absolute inset-3 border border-[#dcb869]/50 z-10" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_38%,transparent_0%,rgba(6,8,12,0.32)_58%,rgba(4,6,9,0.9)_100%)]" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#05080d]/95 via-[#05080d]/62 to-[#05080d]/20" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#04060a]/85 to-transparent" />

      <div className="relative flex h-full w-full items-start overflow-y-auto px-6 py-6 sm:px-12 sm:py-6 lg:items-center lg:px-20 lg:py-0">
        <div className="w-full max-w-[440px] animate-fade-up pb-24 pt-1 sm:pb-16">
          <div className="flex items-center gap-3">
            <ParadoxEmblem size={34} />
            <div className="h-[1px] flex-1 max-w-[64px] bg-gradient-to-r from-[#d9ccb2]/70 to-transparent" />
            <span className="font-mono-tech text-[9px] uppercase tracking-[0.22em] text-[#e0c285]/80">
              PARADOX · Illustrated 2D RPG
            </span>
          </div>

          <h1 className="mt-4 font-display text-[36px] leading-none font-bold tracking-[0.14em] text-[#f6f1e6] sm:mt-5 sm:text-[64px] sm:tracking-[0.2em] lg:text-[76px] drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]">
            PARADOX
          </h1>
          <p className="mt-3 font-mono-tech text-[9px] uppercase tracking-[0.26em] text-[#e0c285]/85 sm:text-[10px] sm:tracking-[0.34em]">
            A world that remembers differently
          </p>
          <p className="mt-4 hidden max-w-[350px] text-[13px] leading-relaxed text-[#ded5c3]/75 sm:block">
            Five regions share one buried record. Read what the land keeps, and
            decide which version of it walks away.
          </p>

          <div className="mt-5 max-w-[380px] sm:mt-7">
            {panel === 'menu' && (
              <div className="animate-fade-up">
                {snap.hasSave && (
                  <MenuRow
                    index="01"
                    title="CONTINUE"
                    note={`Return to the last Waystone • LV ${snap.level}`}
                    onClick={onContinue}
                    icon={<Play className="h-3.5 w-3.5 fill-current text-[#e0c285]/80" />}
                  />
                )}
                <MenuRow
                  index={snap.hasSave ? '02' : '01'}
                  title="NEW GAME"
                  note={snap.hasSave ? 'Begin a new record. The old save is replaced.' : 'Step into the Still Quarter.'}
                  onClick={onNewGame}
                  icon={snap.hasSave ? <RotateCcw className="h-3.5 w-3.5 text-[#e0c285]/80" /> : undefined}
                />
                <MenuRow
                  index={snap.hasSave ? '03' : '02'}
                  title="SETTINGS"
                  note="Graphics, people and sound"
                  onClick={() => setPanel('settings')}
                  icon={<Settings className="h-3.5 w-3.5 text-[#e0c285]/80" />}
                />
                <MenuRow
                  index={snap.hasSave ? '04' : '03'}
                  title="CREDITS"
                  note="Who made this prototype"
                  onClick={() => setPanel('credits')}
                  icon={<ScrollText className="h-3.5 w-3.5 text-[#e0c285]/80" />}
                />
                <div className="border-t border-white/10" />
              </div>
            )}

            {panel === 'settings' && (
              <div className="animate-fade-up">
                <button
                  onClick={() => setPanel('menu')}
                  className="mb-1 flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#cfc6b4]/70 hover:text-[#f5f0e6] cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Back
                </button>
                <OptionRow
                  label="Graphics"
                  value={snap.quality}
                  options={['low', 'medium', 'high'] as const}
                  copy={QUALITY_COPY}
                  onPick={onSetQuality}
                />
                <OptionRow
                  label="People nearby"
                  value={snap.populationDensity}
                  options={['low', 'medium', 'high'] as const}
                  copy={DENSITY_COPY}
                  onPick={onSetPopulationDensity}
                />
                <div className="flex items-center justify-between border-t border-white/10 py-3.5">
                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#cfc6b4]/75">Audio</span>
                  <button
                    onClick={onToggleMute}
                    className="flex items-center gap-1.5 rounded border border-white/15 px-2.5 py-1 font-mono-tech text-[10px] uppercase tracking-wider text-[#ded5c3] hover:border-white/35 cursor-pointer"
                  >
                    {snap.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                    {snap.muted ? 'Muted' : 'On'}
                  </button>
                </div>
                <div className="border-t border-white/10" />
              </div>
            )}

            {panel === 'credits' && (
              <div className="animate-fade-up max-h-[46vh] overflow-y-auto paradox-scroll pr-1">
                <button
                  onClick={() => setPanel('menu')}
                  className="mb-2 flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#cfc6b4]/70 hover:text-[#f5f0e6] cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Back
                </button>
                <div className="border-t border-white/10 pt-4">
                  <div className="font-display text-sm tracking-[0.18em] text-[#f5f0e6]">PARADOX — ILLUSTRATED 2D RPG</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#c9c0ae]/70">
                    The illustrated 2D build of PARADOX. World, characters and records are draft material and may
                    change.
                  </p>
                  <dl className="mt-4 space-y-3 text-[11px]">
                    <div>
                      <dt className="font-mono-tech text-[9px] uppercase tracking-[0.22em] text-[#e0c285]/80">Design and code</dt>
                      <dd className="text-[#ded5c3]/75">The PARADOX project</dd>
                    </div>
                    <div>
                      <dt className="font-mono-tech text-[9px] uppercase tracking-[0.22em] text-[#e0c285]/80">Engine</dt>
                      <dd className="text-[#ded5c3]/75">React, TypeScript and Canvas 2D. No game engine.</dd>
                    </div>
                    <div>
                      <dt className="font-mono-tech text-[9px] uppercase tracking-[0.22em] text-[#e0c285]/80">Type</dt>
                      <dd className="text-[#ded5c3]/75">Cinzel and JetBrains Mono</dd>
                    </div>
                    <div>
                      <dt className="font-mono-tech text-[9px] uppercase tracking-[0.22em] text-[#e0c285]/80">Thanks</dt>
                      <dd className="text-[#ded5c3]/75">Everyone who walked the Still Quarter and told us what they saw.</dd>
                    </div>
                  </dl>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-t from-[#04060a]/95 via-[#04060a]/70 to-transparent px-6 pb-4 pt-8 font-mono-tech text-[8px] uppercase tracking-[0.16em] text-[#cfc6b4]/50 sm:px-12 sm:text-[9px]">
        <span>WASD · ATTACK · E ABILITY · SPACE DODGE · ALT BLOCK · M MAP · J JOURNAL</span>
        <span className="hidden sm:inline">PARADOX · Canvas 2D · v0.9</span>
      </div>
    </div>
  );
}
