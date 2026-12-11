import React, { useState } from 'react';
import { Check, Lock, X } from 'lucide-react';
import { EQUIPMENT_CATALOG, PLAYABLE_CHARACTERS, PLAYABLE_ORDER, UPGRADES } from '../game/characters';
import { EquipmentSlot, HudSnapshot, PlayableCharacterId } from '../game/types';
import { CharacterPreview } from './CharacterPreview';
import { Portrait } from './Portraits';

interface Props {
  snap: HudSnapshot;
  onClose: () => void;
  onEquip: (char: PlayableCharacterId, itemId: string) => void;
  onUnequip: (char: PlayableCharacterId, slot: EquipmentSlot) => void;
  onUseItem: (itemId: string) => void;
  onPurchaseUpgrade: (id: string) => void;
}

const SLOTS: Array<{ id: EquipmentSlot; label: string }> = [
  { id: 'weapon', label: 'Weapon / Focus' },
  { id: 'garment', label: 'Garment / Layer' },
  { id: 'keepsake', label: 'Personal Keepsake' },
];

export const InventoryModal: React.FC<Props> = ({
  snap,
  onClose,
  onEquip,
  onUnequip,
  onUseItem,
  onPurchaseUpgrade,
}) => {
  const [selectedChar, setSelectedChar] = useState<PlayableCharacterId>(snap.activeChar);
  const def = PLAYABLE_CHARACTERS[selectedChar];
  const rt = snap.characters[selectedChar];
  const charUpgrades = UPGRADES.filter((u) => u.character === selectedChar);

  return (
    <div className="modal-backdrop fixed inset-0 z-40 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-panel rounded-xl w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden animate-fade-up">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#f5f0e6] tracking-wider">
              EQUIPMENT & SHARED INVENTORY
            </h2>
            <p className="text-[11px] text-[#cfc6b4]/75">
              Personal equipment stays strictly bound to each character. Currency, consumables and quest items are shared.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-tech text-xs px-3 py-1 rounded bg-white/5 border border-[#e0c285]/35 text-[#e8d49c]">
              {snap.shards} Shards
            </span>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded bg-white/5 hover:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.9fr] gap-4 p-5 overflow-y-auto paradox-scroll">
          {/* LEFT: Strictly Character-Bound Equipment + Development Upgrades */}
          <div className="space-y-4">
            <div className="flex gap-2">
              {PLAYABLE_ORDER.map((cid) => {
                const cdef = PLAYABLE_CHARACTERS[cid];
                const crt = snap.characters[cid];
                const active = selectedChar === cid;
                return (
                  <button
                    key={cid}
                    onClick={() => setSelectedChar(cid)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs transition cursor-pointer ${
                      active ? 'bg-white/[0.08] text-[#f5f0e6]' : 'bg-white/[0.02] text-[#bdb4a2]/75 hover:bg-white/[0.05]'
                    }`}
                    style={{ borderColor: active ? cdef.accentColor : 'rgba(255,255,255,0.1)' }}
                  >
                    <Portrait id={cid} size={26} />
                    <span>{cdef.name.split(' ')[0]}</span>
                    {!crt.unlocked && <Lock className="w-3 h-3 opacity-60" />}
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg bg-white/[0.025] border border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base text-[#f5f0e6]">{def.name}</h3>
                  <p className="text-[11px]" style={{ color: def.accentColor }}>
                    {def.epithet} • Bound Equipment Only
                  </p>
                </div>
                <span className="font-mono-tech text-[10px] text-[#cfc6b4]/80">
                  HP {rt.hp}/{rt.maxHp}
                </span>
              </div>

              {!rt.unlocked && (
                <p className="text-xs italic text-[#cfc6b4]/70">
                  Not yet linked via story progression. Any gear discovered for {def.name.split(' ')[0]} waits safely here.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-[184px_1fr] gap-3 items-start">
                <CharacterPreview
                  characterId={selectedChar}
                  accentColor={def.accentColor}
                  quality={snap.quality}
                  equipped={rt.equipped}
                  compact
                />
                <div className="space-y-2.5">
                  {SLOTS.map(({ id: slot, label }) => {
                    const slotItems = rt.ownedEquipment
                      .map((eid) => EQUIPMENT_CATALOG[eid])
                      .filter((it) => it && it.owner === selectedChar && it.slot === slot);
                    return (
                      <div key={slot} className="rounded-md bg-black/25 border border-white/8 p-2.5">
                        <div className="text-[10px] font-mono-tech uppercase tracking-wider text-[#bdb4a2]/75 mb-1.5">
                          {label}
                        </div>
                        <div className="flex flex-col gap-1.5">
                          {slotItems.map((it) => {
                            const equipped = rt.equipped[slot] === it.id;
                            return (
                              <div
                                key={it.id}
                                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-white/[0.03] border"
                                style={{ borderColor: equipped ? `${def.accentColor}77` : 'rgba(255,255,255,0.06)' }}
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-medium text-[#f5f0e6] flex items-center gap-1.5">
                                    {it.name}
                                    {it.isProposal && (
                                      <span className="text-[8px] font-mono-tech text-[#bdb4a2]/60">[Proposal]</span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-[#cfc6b4]/75 truncate">{it.description}</div>
                                  <div className="text-[10px] font-mono-tech text-[#89d9b2] mt-0.5">
                                    {it.bonusDamage ? `+${it.bonusDamage} ATK ` : ''}
                                    {it.bonusMaxHp ? `+${it.bonusMaxHp} HP ` : ''}
                                    {it.bonusSpeed ? `+${it.bonusSpeed} SPD ` : ''}
                                    {it.bonusCooldownPct ? `-${Math.round(it.bonusCooldownPct * 100)}% CD` : ''}
                                    {!it.bonusDamage && !it.bonusMaxHp && !it.bonusSpeed && !it.bonusCooldownPct ? 'Base gear' : ''}
                                  </div>
                                </div>
                                {equipped ? (
                                  <button
                                    onClick={() => onUnequip(selectedChar, slot)}
                                    className="text-[10px] font-mono-tech px-2 py-0.5 rounded bg-white/10 text-[#f5f0e6] shrink-0 cursor-pointer hover:bg-white/20"
                                  >
                                    UNEQUIP
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => onEquip(selectedChar, it.id)}
                                    className="text-[10px] font-mono-tech px-2.5 py-1 rounded bg-[#e8dfc8] text-[#101318] font-semibold hover:brightness-110 cursor-pointer shrink-0"
                                  >
                                    EQUIP
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Character Development Upgrades */}
            <div className="rounded-lg bg-white/[0.025] border border-white/10 p-4 space-y-2.5">
              <h4 className="font-mono-tech text-[10px] uppercase tracking-widest text-[#e0c285]">
                Character Development (Uses Shared Shards)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {charUpgrades.map((u) => {
                  const rank = snap.upgrades[u.id] ?? 0;
                  const maxed = rank >= u.maxRank;
                  const cost = maxed ? 0 : u.costs[rank];
                  const canBuy = rt.unlocked && !maxed && snap.shards >= cost;
                  return (
                    <div key={u.id} className="rounded-md bg-black/25 border border-white/8 p-2.5 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-medium text-[#f5f0e6]">{u.name}</span>
                        <span className="text-[9px] font-mono-tech" style={{ color: def.accentColor }}>{rank}/{u.maxRank}</span>
                      </div>
                      <p className="text-[10px] text-[#cfc6b4]/80 leading-snug flex-1">{u.description}</p>
                      <button
                        disabled={!canBuy}
                        onClick={() => onPurchaseUpgrade(u.id)}
                        className={`w-full py-1 rounded text-[10px] font-mono-tech transition ${
                          maxed
                            ? 'bg-emerald-400/15 text-emerald-300 cursor-default'
                            : canBuy
                            ? 'bg-[#e8dfc8] text-[#101318] font-semibold cursor-pointer hover:brightness-110'
                            : 'bg-white/5 text-white/30 cursor-not-allowed'
                        }`}
                      >
                        {maxed ? <span className="inline-flex items-center gap-1"><Check className="w-3 h-3" /> MAX</span> : !rt.unlocked ? 'LOCKED' : `${cost} SHARDS`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: Shared Player Inventory (Resources, Quest Items, Clues, Consumables) */}
          <div className="rounded-lg bg-white/[0.025] border border-white/10 p-4 flex flex-col gap-3">
            <div>
              <h3 className="font-display text-base text-[#f5f0e6]">Shared Pack</h3>
              <p className="text-[11px] text-[#cfc6b4]/75">
                Accessible regardless of which character you are currently viewing.
              </p>
            </div>

            {snap.sharedItems.length === 0 ? (
              <p className="text-xs italic text-[#bdb4a2]/60 py-6 text-center">No shared items carried yet.</p>
            ) : (
              <div className="space-y-2">
                {snap.sharedItems.map((it) => (
                  <div
                    key={it.id}
                    className="rounded-md bg-black/25 border border-white/8 p-3 flex items-start justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-[#f5f0e6]">{it.name}</span>
                        <span className="font-mono-tech text-[9px] uppercase px-1.5 py-0.5 rounded bg-white/5 text-[#cfc6b4]">
                          {it.category}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#cfc6b4]/80 mt-1 leading-relaxed">{it.description}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className="font-mono-tech text-xs text-[#e8d49c]">×{it.quantity}</span>
                      {it.usable && (
                        <button
                          onClick={() => onUseItem(it.id)}
                          className="px-2 py-0.5 rounded text-[10px] font-mono-tech bg-[#89d9b2] text-[#0f1c16] font-semibold cursor-pointer hover:brightness-110"
                        >
                          USE
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
