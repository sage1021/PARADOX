import React, { useEffect, useRef } from 'react';
import {
  Backpack,
  BookOpen,
  Compass,
  FlaskConical,
  Lock,
  Map as MapIcon,
  Pause,
  RefreshCw,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { EQUIPMENT_CATALOG, PLAYABLE_CHARACTERS, PLAYABLE_ORDER } from '../game/characters';
import { REGIONS } from '../game/narrative';
import { FacialExpression, GamePhase, HudSnapshot, PlayableCharacterId } from '../game/types';
import { AbilityIcon, Portrait, WeaponIcon } from './Portraits';

interface HUDProps {
  snap: HudSnapshot;
  onSwitchChar: (id: PlayableCharacterId) => void;
  onContextualShift: () => void;
  onUseAbility: () => void;
  onUseTonic: () => void;
  onInteract: () => void;
  onSetPhase: (p: GamePhase) => void;
  onToggleMute: () => void;
  onBindMinimap: (el: HTMLCanvasElement | null) => void;
}

export const HUD: React.FC<HUDProps> = ({
  snap,
  onSwitchChar,
  onContextualShift,
  onUseAbility,
  onUseTonic,
  onInteract,
  onSetPhase,
  onToggleMute,
  onBindMinimap,
}) => {
  const miniRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    onBindMinimap(miniRef.current);
    return () => onBindMinimap(null);
  }, [onBindMinimap]);

  const activeDef = PLAYABLE_CHARACTERS[snap.activeChar];
  const activeRt = snap.characters[snap.activeChar];
  const tracked =
    snap.quests.find((q) => q.id === snap.trackedQuestId && q.status === 'active') ??
    snap.quests.find((q) => q.status === 'active');

  const unlockedCount = PLAYABLE_ORDER.filter((id) => snap.characters[id].unlocked).length;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* TOP-LEFT: Paradox System Character Slots */}
      <div className="pointer-events-auto absolute top-4 left-4 flex flex-col gap-2 transition-all duration-200">
        <div className="flex items-center gap-2">
          {PLAYABLE_ORDER.map((id) => {
            const def = PLAYABLE_CHARACTERS[id];
            const rt = snap.characters[id];
            const isActive = snap.activeChar === id;
            const isSuggested = snap.contextualShiftChar === id && !isActive && rt.unlocked && !rt.downed;
            const hpPct = Math.max(0, Math.min(100, (rt.hp / Math.max(1, rt.maxHp)) * 100));

            if (!rt.unlocked) {
              return (
                <div
                  key={id}
                  className="glass-panel-soft opacity-50 rounded-lg px-2 py-1.5 flex items-center gap-1.5"
                  title={`${def.name} — Unlocks through story progression`}
                >
                  <div className="w-8 h-8 rounded bg-black/40 border border-white/10 flex items-center justify-center">
                    <Lock className="w-3.5 h-3.5 text-[#c8c0b0]/60" />
                  </div>
                  <span className="text-[9px] font-mono-tech text-[#c8c0b0]/60 pr-1">[{def.keyHint}]</span>
                </div>
              );
            }

            return (
              <button
                key={id}
                onClick={() => onSwitchChar(id)}
                className={`relative flex items-center gap-2 rounded-lg px-2 py-1.5 transition-all cursor-pointer ${
                  isActive ? 'glass-panel' : 'glass-panel-soft opacity-80 hover:opacity-100'
                } ${isSuggested ? 'animate-pulse-ring' : ''} ${rt.downed ? 'grayscale opacity-45' : ''}`}
                style={{
                  borderColor: isActive || isSuggested ? def.accentColor : 'rgba(214,202,176,0.16)',
                }}
                title={`${def.name} — ${def.epithet} [${def.keyHint}]`}
              >
                <div className="relative">
                  <Portrait
                    id={id}
                    size={isActive ? 40 : 32}
                    expression={
                      (rt.downed || hpPct < 28
                        ? 'exhausted'
                        : isActive && snap.playerAnim === 'hit'
                          ? 'hurt'
                          : isActive && (snap.playerAnim === 'attack' || snap.playerAnim === 'ability')
                            ? 'focused'
                            : isActive
                              ? 'observant'
                              : 'neutral') as FacialExpression
                    }
                    intense={id === 'jon' && rt.pressure > 55}
                  />
                  <span
                    className="absolute -bottom-1 -right-1 w-4 h-4 rounded text-[9px] font-mono-tech font-semibold flex items-center justify-center bg-[#101318] border"
                    style={{ borderColor: def.accentColor, color: def.accentColor }}
                  >
                    {def.keyHint}
                  </span>
                </div>

                {isActive && (
                  <div className="pr-1.5 min-w-[86px] sm:min-w-[112px] text-left">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-xs font-semibold text-[#f5f0e6] tracking-wide">
                        {def.name.split(' ')[0]}
                      </span>
                      <span className="font-mono-tech text-[10px] text-[#d6cec0]/80">
                        {rt.hp}/{rt.maxHp}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full rounded-sm bg-black/60 overflow-hidden">
                      <div
                        className="h-full transition-all duration-150"
                        style={{ width: `${hpPct}%`, backgroundColor: def.accentColor }}
                      />
                    </div>
                    {id === 'jon' ? (
                      <div className="mt-1 flex items-center gap-1.5">
                        <div className="h-1 flex-1 bg-black/50 overflow-hidden">
                          <div className="h-full bg-[#e8e2d5]" style={{ width: `${rt.pressure}%` }} />
                        </div>
                        <span className="text-[8px] font-mono-tech uppercase text-[#d8cec0]/80">
                          PRS {rt.pressure}%
                        </span>
                      </div>
                    ) : (
                      <div className="mt-0.5 text-[8px] font-mono-tech uppercase tracking-widest text-[#cfc6b4]/75">
                        {def.domain}
                      </div>
                    )}
                  </div>
                )}

                {isSuggested && (
                  <span
                    className="absolute -top-2 right-1 text-[8px] font-mono-tech font-bold px-1 rounded bg-[#101318] border"
                    style={{ color: def.accentColor, borderColor: def.accentColor }}
                  >
                    [Q]
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Minimal Status Strip */}
        <div className="flex items-center gap-2.5 glass-panel-soft rounded-md px-2.5 py-1 w-fit text-[10px] font-mono-tech text-[#ded6c6]">
          <span>LV {snap.level}</span>
          <span className="text-[#e0c285] border-l border-white/15 pl-2">{snap.shards} SHARDS</span>
          <span className="text-[#a8c9c8] border-l border-white/15 pl-2">TRUTH {snap.truthLevel}%</span>
          <span className="text-[#cfc6b4]/80 border-l border-white/15 pl-2 hidden sm:inline">
            {snap.dayPhase.toUpperCase()} • {snap.weather.replace('_', ' ').toUpperCase()}
          </span>
        </div>

        {snap.ambientEventLabel && (
          <div className="text-[10px] font-mono-tech text-[#e0c8a8]/90 bg-[#12151a]/75 border border-[#e0c8a8]/25 px-2.5 py-0.5 rounded w-fit">
            {snap.ambientEventLabel}
          </div>
        )}
      </div>

      {/* TOP-CENTER: Elite Health Bar & Region Banner */}
      <div className="absolute top-32 sm:top-5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 w-full max-w-md px-4">
        {snap.elite && (
          <div className="w-full glass-panel rounded-lg px-4 py-2.5 animate-fade-up">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-display font-semibold tracking-wider text-[#f5f0e6]">
                {snap.elite.name}
              </span>
              <span className="font-mono-tech text-[10px] uppercase text-[#d8cec0]/80">
                ELITE • PHASE {snap.elite.phase}
              </span>
            </div>
            <div className="h-2 w-full bg-black/65 overflow-hidden">
              <div
                className="h-full transition-all duration-100"
                style={{ width: `${(snap.elite.hp / snap.elite.maxHp) * 100}%`, backgroundColor: snap.elite.color }}
              />
            </div>
            {snap.elite.ward > 0 && (
              <div className="mt-1 h-1 w-full bg-black/50 overflow-hidden">
                <div
                  className="h-full bg-[#e8e5dd]"
                  style={{ width: `${Math.min(100, (snap.elite.ward / Math.max(1, snap.elite.maxWard)) * 100)}%` }}
                />
              </div>
            )}
          </div>
        )}

        {snap.banner && !snap.elite && (
          <div key={snap.banner.id} className="animate-banner text-center drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            <div className="font-display text-lg sm:text-xl font-semibold text-[#f5f0e6] uppercase">
              {snap.banner.name}
            </div>
            <div className="h-[1px] w-36 mx-auto my-1 bg-gradient-to-r from-transparent via-[#d9ccb2]/80 to-transparent" />
            <div className="text-[10px] tracking-widest text-[#ded5c3]/90 uppercase">
              {snap.banner.subtitle}
            </div>
          </div>
        )}
      </div>

      {/* TOP-RIGHT: Progressive Fog Minimap & Clean Menu Icons */}
      <div className="pointer-events-auto absolute top-4 right-4 flex items-start gap-2">
        <div className="flex flex-col gap-1.5">
          <button
            onClick={() => onSetPhase('map')}
            className="glass-panel-soft hover:border-[#d9ccb2]/60 w-8 h-8 rounded-md flex items-center justify-center text-[#ece4d4] cursor-pointer"
            title="World Map & Fast Travel [M]"
          >
            <MapIcon className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onSetPhase('inventory')}
            className="glass-panel-soft hover:border-[#d9ccb2]/60 w-8 h-8 rounded-md flex items-center justify-center text-[#ece4d4] cursor-pointer"
            title="Equipment & Shared Inventory [I]"
          >
            <Backpack className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onSetPhase('codex')}
            className="glass-panel-soft hover:border-[#d9ccb2]/60 w-8 h-8 rounded-md flex items-center justify-center text-[#ece4d4] cursor-pointer"
            title="Quests, Paradox System & Codex [L / J]"
          >
            <BookOpen className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onToggleMute}
            className="glass-panel-soft hover:border-[#d9ccb2]/60 w-8 h-8 rounded-md flex items-center justify-center text-[#ece4d4] cursor-pointer"
            title="Toggle Audio"
          >
            {snap.muted ? <VolumeX className="w-3.5 h-3.5 opacity-60" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>

        <div className="flex flex-col items-center gap-1">
          <button
            onClick={() => onSetPhase('map')}
            className="relative hidden sm:block p-1 rounded-lg glass-panel hover:border-[#d9ccb2]/60 cursor-pointer"
            title="Open Progressive World Map [M]"
          >
            <canvas ref={miniRef} width={114} height={114} className="block rounded" />
          </button>
          <div className="flex items-center gap-1.5">
            <span className="hidden sm:inline text-[9px] font-mono-tech uppercase tracking-wider text-[#ded5c3]/85 bg-[#101318]/75 px-2 py-0.5 rounded">
              {REGIONS[snap.region].name.split(' ')[0]}
            </span>
            <button
              onClick={() => onSetPhase('paused')}
              className="glass-panel-soft w-6 h-6 rounded flex items-center justify-center text-[#ded5c3] cursor-pointer"
              title="Pause & Graphics Settings [Esc]"
            >
              <Pause className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* TOASTS */}
      {snap.toasts.length > 0 && (
        <div className="absolute top-48 right-4 flex flex-col gap-1.5 items-end max-w-xs">
          {snap.toasts.map((t) => (
            <div
              key={t.id}
              className="glass-panel rounded-md px-3 py-2 border-l-2 animate-fade-up text-right"
              style={{ borderLeftColor: t.color }}
            >
              <div className="text-xs font-medium text-[#f5f0e6]">{t.title}</div>
              {t.subtitle && <div className="text-[10px] text-[#cfc6b4]/85">{t.subtitle}</div>}
            </div>
          ))}
        </div>
      )}

      {/* BOTTOM-LEFT: Clickable Active Quest Tracker */}
      {tracked && (
        <button
          onClick={() => onSetPhase('codex')}
          className="pointer-events-auto absolute bottom-28 sm:bottom-4 left-4 glass-panel-soft hover:border-[#d9ccb2]/55 rounded-lg px-3.5 py-2 max-w-[240px] sm:max-w-[275px] text-left cursor-pointer transition"
          title="Open Quest Journal [J / L]"
        >
          <div className="flex items-center gap-1.5 text-[10px] font-mono-tech uppercase tracking-widest text-[#e0c285]">
            <Compass className="w-3 h-3" />
            {tracked.title}
          </div>
          <div className="text-[11px] text-[#ede7da] mt-0.5 leading-snug">{tracked.stepText}</div>
        </button>
      )}

      {/* BOTTOM-CENTER: Subtle Environmental Whisper */}
      {snap.whisper && !snap.elite && (
        <div
          key={snap.whisper.id}
          className="hidden lg:block absolute bottom-6 left-1/2 -translate-x-1/2 max-w-md text-center glass-panel-soft rounded-md px-4 py-1.5 animate-fade-up"
        >
          <span className="font-mono-tech text-[10px] uppercase tracking-wider mr-2" style={{ color: snap.whisper.color }}>
            {snap.whisper.speaker}:
          </span>
          <span className="text-xs italic text-[#ede7da]/95">“{snap.whisper.text}”</span>
        </div>
      )}

      {/* BOTTOM-RIGHT: Character-Specific Ability Slots */}
      <div className="pointer-events-auto absolute bottom-4 right-4 flex flex-wrap justify-end items-end gap-1.5 max-w-[calc(100vw-2rem)]">
        {snap.interactPrompt && (
          <button
            onClick={onInteract}
            className="glass-panel px-3 h-11 rounded-lg flex items-center gap-2 border-[#d9ccb2]/55 hover:bg-white/10 transition cursor-pointer animate-fade-up"
          >
            <span className="font-mono-tech text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#e8dfc8] text-[#101318]">
              {snap.interactPrompt.key}
            </span>
            <span className="text-xs text-[#f5f0e6]">{snap.interactPrompt.label}</span>
          </button>
        )}

        <div
          className="glass-panel-soft w-11 h-11 rounded-lg flex flex-col items-center justify-center"
          title={`${EQUIPMENT_CATALOG[activeRt.equipped.weapon]?.name ?? activeDef.attackName} — ${activeDef.attackName} [LMB]`}
        >
          <WeaponIcon char={snap.activeChar} weaponId={activeRt.equipped.weapon} color={activeDef.accentColor} size={17} />
          <span className="text-[8px] font-mono-tech text-[#c8c0b0] mt-0.5">LMB</span>
        </div>

        <button
          onClick={onUseAbility}
          className="glass-panel w-11 h-11 rounded-lg flex flex-col items-center justify-center relative overflow-hidden cursor-pointer"
          style={{ borderColor: activeRt.abilityReady >= 1 ? activeDef.accentColor : 'rgba(255,255,255,0.12)' }}
          title={`${activeDef.abilityName} [E / RMB]`}
        >
          {activeRt.abilityReady < 1 && (
            <div className="absolute inset-x-0 bottom-0 bg-white/15" style={{ height: `${activeRt.abilityReady * 100}%` }} />
          )}
          <div className="relative z-10">
            <AbilityIcon char={snap.activeChar} color={activeRt.abilityReady >= 1 ? activeDef.accentColor : '#777'} size={16} />
          </div>
          <span className="text-[8px] font-mono-tech text-[#ece4d4] mt-0.5 relative z-10">E</span>
        </button>

        <div className="glass-panel-soft w-11 h-11 rounded-lg flex flex-col items-center justify-center relative overflow-hidden" title="Dodge [SPACE]">
          {snap.dashReady < 1 && (
            <div className="absolute inset-x-0 bottom-0 bg-white/15" style={{ height: `${snap.dashReady * 100}%` }} />
          )}
          <Wind className={`w-3.5 h-3.5 relative z-10 ${snap.dashReady >= 1 ? 'text-[#ece4d4]' : 'text-white/35'}`} />
          <span className="text-[8px] font-mono-tech text-[#c8c0b0] mt-0.5 relative z-10">SPC</span>
        </div>

        <button
          onClick={onUseTonic}
          disabled={snap.tonicCount <= 0}
          className={`glass-panel-soft w-11 h-11 rounded-lg flex flex-col items-center justify-center relative ${
            snap.tonicCount > 0 ? 'cursor-pointer hover:border-[#89d9b2]/60' : 'opacity-40 cursor-not-allowed'
          }`}
          title="Use Quiet Salt Tonic (+55 HP) [R]"
        >
          <FlaskConical className="w-3.5 h-3.5 text-[#89d9b2]" />
          <span className="text-[8px] font-mono-tech text-[#c8c0b0] mt-0.5">R×{snap.tonicCount}</span>
        </button>

        {unlockedCount > 1 && (
          <button
            onClick={onContextualShift}
            className={`glass-panel-soft w-11 h-11 rounded-lg flex flex-col items-center justify-center cursor-pointer ${
              snap.shiftSurgeActive || snap.contextualShiftChar ? 'border-[#e8dfc8] bg-white/10' : ''
            }`}
            title="Contextual Shift [Q / 1-3]"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#e8dfc8]" />
            <span className="text-[8px] font-mono-tech text-[#e8dfc8] mt-0.5">Q</span>
          </button>
        )}
      </div>
    </div>
  );
};
