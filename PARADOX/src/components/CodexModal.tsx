import React, { useState } from 'react';
import { BookOpen, Check, Compass, X } from 'lucide-react';
import { PARADOX_CATALOGUE, TOTAL_PLANNED_PARADOX_CLASS } from '../game/characters';
import { LORE_CATALOG, QUEST_CHAINS, REGIONS } from '../game/narrative';
import { CatalogueCharacterId, HudSnapshot } from '../game/types';
import { CharacterPreview } from './CharacterPreview';
import { Portrait } from './Portraits';

interface Props {
  snap: HudSnapshot;
  onClose: () => void;
  onTrackQuest: (id: string) => void;
}

const CHAIN_QUEST_IDS = new Set<string>(
  QUEST_CHAINS.flatMap((c) => c.steps.map((s) => s.questId).filter((id): id is string => !!id))
);

export const CodexModal: React.FC<Props> = ({ snap, onClose, onTrackQuest }) => {
  const [tab, setTab] = useState<'quests' | 'discoveries' | 'dungeons' | 'roster' | 'system' | 'lore' | 'controls'>('quests');
  const [inspectId, setInspectId] = useState<CatalogueCharacterId>('jon');

  const inspected = PARADOX_CATALOGUE.find((c) => c.id === inspectId) ?? PARADOX_CATALOGUE[0];
  const chainQuest = (id?: string) => (id ? snap.quests.find((q) => q.id === id) : undefined);

  const statusBadge = (id: string, status: string) => {
    if (status === 'playable_start') return { label: 'Playable (Full Rig)', col: '#7ee6b2' };
    if (status === 'playable_story') {
      const unlocked = (id === 'vivian' && snap.characters.vivian.unlocked) || (id === 'yu' && snap.characters.yu.unlocked);
      return unlocked ? { label: 'Playable (Linked)', col: '#7ee6b2' } : { label: 'Unlockable via Story', col: '#e8d49c' };
    }
    if (status === 'in_world_echo') {
      return { label: snap.encounteredKarim ? 'In-World Echo (Kit Planned)' : 'In-World Echo (Desert)', col: '#e0b263' };
    }
    return { label: 'Visual Rig (Gameplay Planned)', col: '#b8b2a6' };
  };

  return (
    <div className="modal-backdrop fixed inset-0 z-40 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-panel rounded-xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden animate-fade-up">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-[#e0c285]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#f5f0e6] tracking-wider">
                JOURNAL & CODEX
              </h2>
              <p className="text-[11px] text-[#cfc6b4]/75">
                Truth Index: <span className="font-mono-tech text-[#6ad9cf]">{snap.truthLevel}%</span> • Unfinalized world notes are labeled [Proposal].
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded bg-white/5 hover:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 px-5 pt-2.5 border-b border-white/10">
          {(
            [
              ['quests', 'Quests'],
              ['discoveries', `Discoveries (${snap.secretCount}/${snap.totalSecrets})`],
              [
                'dungeons',
                `Dungeon Journal (${snap.journal.filter((j) => j.discovered).length}/${snap.journal.length})`,
              ],
              ['roster', `Roster (${snap.discoveredCharacterCount}/${snap.totalCharacters})`],
              ['system', `Paradox System (${PARADOX_CATALOGUE.length}/${TOTAL_PLANNED_PARADOX_CLASS})`],
              ['lore', `Records (${snap.loreCount}/${snap.totalLore})`],
              ['controls', 'Controls'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3 py-2 text-[11px] font-mono-tech uppercase tracking-wider border-b-2 transition cursor-pointer ${
                tab === id ? 'border-[#e0c285] text-[#f5f0e6]' : 'border-transparent text-[#bdb4a2]/65 hover:text-[#f5f0e6]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto paradox-scroll space-y-3">
          {tab === 'quests' && (
            <div className="space-y-3">
              {snap.questChains.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-mono-tech text-[10px] uppercase tracking-widest text-[#e0c285]">
                    Connected Threads
                  </h3>
                  <p className="text-[11px] italic text-[#bdb4a2]/70">
                    Each thread links what you already found. No new marker is added, and a step you have not reached stays sealed.
                  </p>
                  {snap.questChains.map((chain) => {
                    const doneCount = chain.steps.filter((s) => s.done).length;
                    return (
                      <div
                        key={chain.id}
                        className="rounded-lg p-3 border border-[#e0c285]/25 bg-white/[0.025] space-y-2"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[#f5f0e6]">{chain.title}</div>
                            <p className="text-[11px] text-[#cfc6b4]/75 mt-0.5">{chain.premise}</p>
                          </div>
                          <span
                            className={`font-mono-tech text-[9px] uppercase px-2 py-0.5 rounded shrink-0 ${
                              chain.complete
                                ? 'bg-emerald-400/15 text-emerald-300'
                                : 'bg-[#e0c285]/15 text-[#e0c285]'
                            }`}
                          >
                            {chain.complete ? 'Thread Resolved' : `${doneCount}/${chain.steps.length} steps`}
                          </span>
                        </div>
                        <ol>
                          {chain.steps.map((s, i) => {
                            const q = chainQuest(s.questId);
                            const isTracked = !!s.questId && snap.trackedQuestId === s.questId;
                            return (
                              <li key={`${chain.id}-${i}`} className="flex gap-2.5">
                                <div className="flex flex-col items-center">
                                  <span
                                    className={`mt-1 w-2 h-2 rounded-full shrink-0 ${
                                      s.done
                                        ? 'bg-[#7ee6b2]'
                                        : s.current
                                        ? 'bg-[#e0c285] ring-2 ring-[#e0c285]/30'
                                        : 'bg-white/15'
                                    }`}
                                  />
                                  {i < chain.steps.length - 1 && (
                                    <span
                                      className={`w-px flex-1 my-0.5 ${s.done ? 'bg-[#7ee6b2]/40' : 'bg-white/12'}`}
                                    />
                                  )}
                                </div>
                                <div className={`pb-2 min-w-0 flex-1 ${s.sealed ? 'opacity-55' : ''}`}>
                                  <p
                                    className={`text-xs ${
                                      s.done
                                        ? 'text-[#cfc6b4]/75'
                                        : s.current
                                        ? 'text-[#f5f0e6]'
                                        : 'text-[#bdb4a2]/70 italic'
                                    }`}
                                  >
                                    {s.sealed ? 'Next step not yet found' : s.text}
                                  </p>
                                  {s.current && q && q.status === 'active' && (
                                    <div className="flex items-center justify-between gap-3 mt-1">
                                      <p className="text-[11px] text-[#e8d49c]">{q.stepText}</p>
                                      <button
                                        onClick={() => onTrackQuest(q.id)}
                                        className={`px-2.5 py-1 rounded text-[10px] font-mono-tech uppercase shrink-0 cursor-pointer transition ${
                                          isTracked
                                            ? 'bg-[#e0c285] text-[#101318] font-semibold'
                                            : 'bg-white/5 hover:bg-white/10 text-[#e8dfc8]'
                                        }`}
                                      >
                                        {isTracked ? (
                                          <span className="inline-flex items-center gap-1">
                                            <Compass className="w-3 h-3" /> Tracked
                                          </span>
                                        ) : (
                                          'Track'
                                        )}
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </li>
                            );
                          })}
                        </ol>
                      </div>
                    );
                  })}
                </div>
              )}

              {(['main', 'character', 'exploration'] as const).map((cat) => {
              const items = snap.quests.filter((q) => q.category === cat && !CHAIN_QUEST_IDS.has(q.id));
              const heading =
                cat === 'main' ? 'Main Story' : cat === 'character' ? 'Character Threads' : 'Exploration & Puzzles';
              return (
                <div key={cat} className="space-y-2">
                  <h3 className="font-mono-tech text-[10px] uppercase tracking-widest text-[#e0c285]">{heading}</h3>
                  {items.map((q) => {
                    const isTracked = snap.trackedQuestId === q.id && q.status === 'active';
                    return (
                      <div
                        key={q.id}
                        className={`rounded-lg p-3 border flex items-center justify-between gap-3 ${
                          q.status === 'completed'
                            ? 'bg-emerald-950/15 border-emerald-400/20 opacity-80'
                            : q.status === 'locked'
                            ? 'bg-black/20 border-white/5 opacity-50'
                            : isTracked
                            ? 'bg-white/[0.06] border-[#e0c285]/50'
                            : 'bg-white/[0.025] border-white/10'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-medium text-[#f5f0e6] flex items-center gap-2">
                            {q.status === 'completed' && <Check className="w-3.5 h-3.5 text-[#7ee6b2]" />}
                            {q.title}
                            <span className="text-[9px] font-mono-tech uppercase text-[#bdb4a2]/70">
                              {REGIONS[q.target.region].name}
                            </span>
                          </div>
                          <p className="text-xs text-[#cfc6b4]/85 mt-0.5">{q.stepText}</p>
                        </div>
                        {q.status === 'active' && (
                          <button
                            onClick={() => onTrackQuest(q.id)}
                            className={`px-2.5 py-1 rounded text-[10px] font-mono-tech uppercase shrink-0 cursor-pointer transition ${
                              isTracked
                                ? 'bg-[#e0c285] text-[#101318] font-semibold'
                                : 'bg-white/5 hover:bg-white/10 text-[#e8dfc8]'
                            }`}
                          >
                            {isTracked ? (
                              <span className="inline-flex items-center gap-1">
                                <Compass className="w-3 h-3" /> Tracked
                              </span>
                            ) : (
                              'Track'
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
            </div>
          )}

          {tab === 'discoveries' && (
            <div className="space-y-3">
              <p className="text-xs italic text-[#cfc6b4]/85 bg-white/[0.025] border border-white/10 rounded-lg p-3">
                Concealed places are <span className="text-[#e0c285]">not marked on the world map</span>. They reveal themselves through
                observation, a prior clue, or the correct character lens. Discovered passages are listed here; undiscovered ones
                remain deliberately absent.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono-tech">
                <div className="rounded bg-white/[0.04] p-2.5">
                  <div className="text-[9px] text-[#bdb4a2]/70">PASSAGES</div>
                  <div className="text-sm text-[#f5f0e6]">{snap.secretCount}/{snap.totalSecrets}</div>
                </div>
                <div className="rounded bg-white/[0.04] p-2.5">
                  <div className="text-[9px] text-[#bdb4a2]/70">CHAMBERS</div>
                  <div className="text-sm text-[#f5f0e6]">{snap.chamberCount}/{snap.totalChambers}</div>
                </div>
                <div className="rounded bg-white/[0.04] p-2.5">
                  <div className="text-[9px] text-[#bdb4a2]/70">RECORDS</div>
                  <div className="text-sm text-[#e8d49c]">{snap.loreCount}/{snap.totalLore}</div>
                </div>
                <div className="rounded bg-white/[0.04] p-2.5">
                  <div className="text-[9px] text-[#bdb4a2]/70">LANDMARKS</div>
                  <div className="text-sm text-[#f5f0e6]">{snap.landmarkCount}/{snap.totalLandmarks}</div>
                </div>
              </div>

              <div className="space-y-2">
                {snap.secrets.filter((s) => s.discovered).length === 0 && (
                  <p className="text-xs text-[#bdb4a2]/65 italic py-4 text-center">
                    No concealed passages found yet. Watch for seams that only appear at certain angles, reeds that ignore the wind,
                    and paintings that show doors the world does not have.
                  </p>
                )}
                {snap.secrets
                  .filter((s) => s.discovered)
                  .map((s) => (
                    <div
                      key={s.id}
                      className="rounded-lg p-3 border bg-white/[0.03] border-[#d9ccb2]/20 flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-medium text-[#f5f0e6] flex items-center gap-2">
                          {s.name}
                          <span className="font-mono-tech text-[9px] uppercase text-[#bdb4a2]/70">
                            {REGIONS[s.region].name}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#cfc6b4]/80 mt-0.5">{s.hint}</p>
                        <p className="text-[10px] font-mono-tech text-[#bdb4a2]/60 mt-1">
                          Revealed by {s.revealMode.replace('_', ' ')} • [Proposal]
                        </p>
                      </div>
                      <span
                        className={`font-mono-tech text-[9px] uppercase px-2 py-0.5 rounded shrink-0 ${
                          s.opened ? 'bg-emerald-400/15 text-emerald-300' : 'bg-[#e0c285]/15 text-[#e0c285]'
                        }`}
                      >
                        {s.opened ? 'Opened' : 'Unopened'}
                      </span>
                    </div>
                  ))}
              </div>

              <div className="rounded-lg bg-white/[0.02] border border-white/10 p-3 text-[11px] text-[#cfc6b4]/80 space-y-1">
                <div className="font-mono-tech text-[9px] uppercase text-[#e0c285]">Observation notes</div>
                <p>• Jon’s overlapping timelines can read a dual inscription’s second layer before Truth rises.</p>
                <p>• Vivian’s Choice-Sight exposes possibility-branches, never which branch is true.</p>
                <p>• Karim’s echoes place marks that describe events that have not finished happening.</p>
                <p>• Julian’s torn notebook leaf makes certain inscriptions physically legible.</p>
                <p>• Tessa’s easel clue explains why a shadow can point at a door that is not there.</p>
              </div>
            </div>
          )}

          {tab === 'dungeons' && (
            <div className="space-y-3">
              <p className="text-xs italic text-[#cfc6b4]/85 bg-white/[0.025] border border-white/10 rounded-lg p-3">
                Interiors are charted by walking them. A location enters this journal when you find its entrance. Rooms are
                logged as you reach them. Full exploration needs every record and relic inside.
              </p>
              {snap.journal.map((j) => {
                const categoryLabel: Record<string, string> = {
                  temple: 'Ancient Temple',
                  dungeon: 'Underground Dungeon',
                  tomb: 'Forgotten Tomb',
                  dungeon_ruins: 'Abandoned Settlement',
                  laboratory: 'Underground Laboratory',
                  cave: 'Cave & Cavern',
                  sanctuary: 'Hidden Sanctuary',
                  anomalous: 'Anomalous Structure',
                };
                return (
                  <div
                    key={j.id}
                    className={`rounded-lg p-3 border ${
                      j.discovered ? 'bg-white/[0.03] border-[#d9ccb2]/20' : 'bg-black/20 border-white/5 opacity-60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#f5f0e6]">
                          {j.discovered ? j.name : 'Uncharted Interior'}
                          <span className="ml-2 font-mono-tech text-[9px] uppercase text-[#bdb4a2]/65">
                            {categoryLabel[j.category] ?? j.category}
                          </span>
                        </div>
                        {j.discovered && (
                          <p className="text-[11px] text-[#cfc6b4]/75 mt-0.5">{j.subtitle}</p>
                        )}
                      </div>
                      <span
                        className={`font-mono-tech text-[9px] uppercase px-2 py-0.5 rounded shrink-0 ${
                          j.cleared
                            ? 'bg-emerald-400/15 text-emerald-300'
                            : j.discovered
                            ? 'bg-[#e0c285]/15 text-[#e0c285]'
                            : 'bg-white/5 text-[#8a8478]'
                        }`}
                      >
                        {j.cleared ? 'Fully Explored' : j.discovered ? 'Entered' : 'Unfound'}
                      </span>
                    </div>
                    {j.discovered && (
                      <>
                        <p className="text-[11px] text-[#cfc6b4]/85 mt-1.5 leading-relaxed">
                          {j.note || 'No survey note recorded.'}
                          {j.isProposal && !j.note.includes('[Proposal]') && (
                            <span className="text-[#bdb4a2]/60"> [Proposal]</span>
                          )}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <div className="h-1.5 flex-1 rounded bg-white/10 overflow-hidden">
                            <div
                              className="h-full bg-[#e0c285]"
                              style={{ width: `${Math.round((j.roomsFound / Math.max(1, j.roomsTotal)) * 100)}%` }}
                            />
                          </div>
                          <span className="font-mono-tech text-[10px] text-[#bdb4a2]/75">
                            {j.roomsFound}/{j.roomsTotal} rooms
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'roster' && (
            <div className="space-y-3">
              <p className="text-xs italic text-[#cfc6b4]/85 bg-white/[0.025] border border-white/10 rounded-lg p-3">
                People are met through the world, not granted at the start. Undiscovered members stay unnamed until an
                encounter introduces them. Only linked playable characters can be switched to.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {snap.roster.map((r) => (
                  <div
                    key={r.id}
                    className={`rounded-lg p-3 border flex gap-3 items-center ${
                      r.discovered ? 'bg-white/[0.03] border-[#d9ccb2]/20' : 'bg-black/25 border-white/8 opacity-70'
                    }`}
                  >
                    <div className={r.discovered ? '' : 'grayscale opacity-50'}>
                      <Portrait id={r.portrait} size={42} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-[#f5f0e6] truncate">
                        {r.discovered ? r.name : 'Undiscovered'}
                      </div>
                      <div className="text-[10px] truncate" style={{ color: r.discovered ? r.accentColor : '#8a8478' }}>
                        {r.discovered ? r.epithet : 'Identity not yet encountered'}
                      </div>
                      <div className="mt-1">
                        <span
                          className={`font-mono-tech text-[9px] uppercase px-2 py-0.5 rounded ${
                            r.unlocked
                              ? 'bg-emerald-400/15 text-emerald-300'
                              : r.playable
                              ? 'bg-[#e0c285]/15 text-[#e0c285]'
                              : r.discovered
                              ? 'bg-white/5 text-[#cfc6b4]'
                              : 'bg-white/5 text-[#7d776b]'
                          }`}
                        >
                          {r.unlocked ? 'Available • Switch [1-3]' : r.playable ? 'Playable • Not Linked' : r.discovered ? 'Met' : 'Undiscovered'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'system' && (
            <div className="space-y-3">
              <p className="text-xs italic text-[#cfc6b4]/85 bg-white/[0.025] border border-white/10 rounded-lg p-3">
                The Paradox Class is not a conventional team — it is a system. Each member represents a different point of failure in logic and reality, and each is part of the reason the others have not collapsed. Select any of the 10 catalogued individuals (of {TOTAL_PLANNED_PARADOX_CLASS} planned) to inspect their live low-poly visual model and animations.
              </p>

              {/* Live Articulated Visual Inspector */}
              <div className="rounded-lg bg-white/[0.03] border border-white/10 p-3.5 grid grid-cols-1 sm:grid-cols-[228px_1fr] gap-4 items-center">
                <CharacterPreview
                  characterId={inspected.id}
                  accentColor={inspected.accentColor}
                  quality={snap.quality}
                  equipped={
                    inspected.id === 'jon' || inspected.id === 'vivian' || inspected.id === 'yu'
                      ? snap.characters[inspected.id].equipped
                      : undefined
                  }
                />
                <div className="space-y-2 text-xs">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-[#f5f0e6]">
                      {inspected.index}. {inspected.name}
                    </h3>
                    <span
                      className="font-mono-tech text-[10px]"
                      style={{ color: statusBadge(inspected.id, inspected.status).col }}
                    >
                      {statusBadge(inspected.id, inspected.status).label}
                    </span>
                  </div>
                  <div className="text-[11px]" style={{ color: inspected.accentColor }}>
                    {inspected.epithet} • {inspected.secondaryTitle}
                  </div>
                  <p className="text-[#e6dfd2] leading-relaxed">{inspected.personality}</p>
                  <p className="text-[11px] text-[#cfc6b4]/85 leading-relaxed">
                    <span className="font-mono-tech uppercase text-[9px] text-[#e0c285] mr-1.5">Visual Identity:</span>
                    {inspected.visualNotes}
                  </p>
                  <p className="text-[11px] text-[#bdb4a2]/80 leading-relaxed">
                    <span className="font-mono-tech uppercase text-[9px] text-[#6ad9cf] mr-1.5">System Role:</span>
                    {inspected.systemRole}
                  </p>
                  {inspected.canonNote && (
                    <p className="text-[10px] font-mono-tech text-[#bdb4a2]/65 pt-1 border-t border-white/10">
                      {inspected.canonNote}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {PARADOX_CATALOGUE.map((c) => {
                  const badge = statusBadge(c.id, c.status);
                  const selected = c.id === inspected.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => setInspectId(c.id)}
                      className={`rounded-lg p-2.5 border flex gap-3 text-left transition cursor-pointer ${
                        selected ? 'bg-white/[0.08]' : 'bg-white/[0.025] hover:bg-white/[0.05]'
                      }`}
                      style={{ borderColor: selected ? `${c.accentColor}99` : 'rgba(255,255,255,0.1)' }}
                    >
                      <Portrait id={c.id} size={46} />
                      <div className="min-w-0 flex-1 space-y-0.5 text-xs">
                        <div className="flex items-baseline justify-between gap-2">
                          <h4 className="font-display text-sm font-semibold text-[#f5f0e6] truncate">
                            {c.index}. {c.name}
                          </h4>
                          <span className="font-mono-tech text-[9px] shrink-0" style={{ color: badge.col }}>
                            {badge.label}
                          </span>
                        </div>
                        <div className="text-[10px] truncate" style={{ color: c.accentColor }}>
                          {c.epithet} • {c.secondaryTitle}
                        </div>
                        <p className="text-[10px] text-[#bdb4a2]/75 line-clamp-1">{c.systemRole}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="text-center text-[11px] font-mono-tech text-[#bdb4a2]/60 py-2 border border-dashed border-white/10 rounded-lg">
                + {TOTAL_PLANNED_PARADOX_CLASS - PARADOX_CATALOGUE.length} unestablished placeholder slots reserved for future canon.
              </div>
            </div>
          )}

          {tab === 'lore' &&
            LORE_CATALOG.map((e) => {
              const found = snap.discoveredLoreIds.includes(e.id);
              const showDiscrepancy = found && snap.truthLevel >= e.truthThreshold;
              return (
                <div
                  key={e.id}
                  className={`rounded-lg p-3.5 border ${
                    found ? 'bg-white/[0.03] border-[#d9ccb2]/20' : 'bg-black/20 border-white/5 opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className="font-display text-sm text-[#f5f0e6]">
                      {found ? e.title : 'Unrecovered Record'}
                      {found && e.isProposal && (
                        <span className="ml-2 font-mono-tech text-[9px] text-[#bdb4a2]/65">[Proposal]</span>
                      )}
                    </h4>
                    <span className="font-mono-tech text-[10px] text-[#bdb4a2]/70">
                      {REGIONS[e.region].name}
                    </span>
                  </div>
                  {found ? (
                    <>
                      <p className="text-xs text-[#e6dfd2] leading-relaxed">{e.surfaceText}</p>
                      {showDiscrepancy ? (
                        <p className="mt-2 pt-2 border-t border-[#6ad9cf]/25 text-xs text-[#9bf0e8] italic">
                          {e.contradictionText}
                        </p>
                      ) : (
                        <p className="mt-1.5 text-[10px] font-mono-tech text-[#bdb4a2]/55">
                          [Further discrepancy visible at {e.truthThreshold}% Truth]
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-xs italic text-[#bdb4a2]/55">Explore settlements, ruins, and underground chambers to recover.</p>
                  )}
                </div>
              );
            })}

          {tab === 'controls' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {[
                ['WASD / Arrows', 'Run (hold Ctrl to walk slowly)'],
                ['Left Click', '3-Hit Combo Attack'],
                ['Right Click / E / K', 'Character Paradox Ability'],
                ['Space / Shift', 'Dodge (time closely for Perfect Evade → Counter Window)'],
                ['Hold Alt', 'Block (70% damage reduction; perfect timing negates & staggers)'],
                ['1 / 2 / 3', 'Switch: Jon / Vivian / Yu (when unlocked)'],
                ['Q / Tab', 'Contextual Switch & Shift Surge'],
                ['F', 'Interact with NPCs, Puzzles, Clues & Doors'],
                ['R', 'Use Quiet Salt Tonic (Shared Pack)'],
                ['M / I / L (or J)', 'World Map / Inventory / Journal & Codex'],
                ['Esc', 'Pause & Graphics Quality (Low / Med / High)'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-3 px-3 py-2 rounded bg-white/[0.03] border border-white/10">
                  <span className="font-mono-tech text-[#e0c285]">{k}</span>
                  <span className="text-[#e6dfd2] text-right">{v}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
