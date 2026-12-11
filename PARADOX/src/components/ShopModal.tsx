import React from 'react';
import { Coins, ShoppingBag, X } from 'lucide-react';
import { PLAYABLE_CHARACTERS } from '../game/characters';
import { HudSnapshot } from '../game/types';

interface Props {
  snap: HudSnapshot;
  onClose: () => void;
  onBuy: (index: number) => void;
}

const CATEGORY_ORDER: Array<{ id: HudSnapshot['shopStock'][number]['category']; label: string }> = [
  { id: 'weapons', label: 'Weapons' },
  { id: 'armour', label: 'Armour & Defence' },
  { id: 'character', label: 'Character Equipment' },
  { id: 'consumables', label: 'Consumables' },
  { id: 'recovery', label: 'Recovery Items' },
  { id: 'powerups', label: 'Power-ups' },
  { id: 'exploration', label: 'Exploration Supplies' },
  { id: 'upgrades', label: 'Ability Upgrades' },
];

export const ShopModal: React.FC<Props> = ({ snap, onClose, onBuy }) => {
  return (
    <div className="modal-backdrop fixed inset-0 z-40 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-panel rounded-xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden animate-fade-up">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#e0c285]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#f5f0e6] tracking-wider">
                SABLE’S TRADE LEDGER
              </h2>
              <p className="text-[11px] text-[#cfc6b4]/75">
                Equipment is bound to one character and is never shared. Currency is shared.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-tech text-xs px-3 py-1 rounded bg-white/5 border border-[#e0c285]/35 text-[#e8d49c] inline-flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5" /> {snap.shards} Shards
            </span>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded bg-white/5 hover:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto paradox-scroll space-y-4">
          {CATEGORY_ORDER.map((cat) => {
            const entries = snap.shopStock
              .map((entry, index) => ({ entry, index }))
              .filter(({ entry }) => entry.category === cat.id);
            if (entries.length === 0) return null;
            return (
              <div key={cat.id} className="space-y-2">
                <h3 className="font-mono-tech text-[10px] uppercase tracking-widest text-[#e0c285]">{cat.label}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {entries.map(({ entry, index }) => {
                    const owner = entry.owner ? PLAYABLE_CHARACTERS[entry.owner] : null;
                    const disabled = entry.owned || !entry.affordable;
                    return (
                      <div
                        key={`${entry.itemId}-${index}`}
                        className="rounded-lg bg-white/[0.03] border border-white/10 p-3 flex flex-col gap-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[#f5f0e6]">{entry.name}</div>
                            {owner && (
                              <div className="text-[10px] font-mono-tech" style={{ color: owner.accentColor }}>
                                Bound to {owner.name}
                              </div>
                            )}
                          </div>
                          <span className="font-mono-tech text-xs text-[#e8d49c] shrink-0">{entry.price}</span>
                        </div>
                        <p className="text-[10px] text-[#cfc6b4]/80 leading-snug flex-1">{entry.description}</p>
                        <button
                          disabled={disabled}
                          onClick={() => onBuy(index)}
                          className={`w-full py-1.5 rounded text-[10px] font-mono-tech uppercase tracking-wider transition ${
                            entry.owned
                              ? 'bg-emerald-400/15 text-emerald-300 cursor-default'
                              : entry.affordable
                              ? 'bg-[#e8dfc8] text-[#101318] font-semibold cursor-pointer hover:brightness-110'
                              : 'bg-white/5 text-white/30 cursor-not-allowed'
                          }`}
                        >
                          {entry.owned ? 'Owned' : entry.affordable ? `Buy • ${entry.price}` : 'Need More Shards'}
                        </button>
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
  );
};
