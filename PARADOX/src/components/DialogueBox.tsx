import React, { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { PLAYABLE_CHARACTERS } from '../game/characters';
import { ActiveDialogue, DialogueChoice } from '../game/types';
import { Portrait } from './Portraits';

interface Props {
  dialogue: ActiveDialogue;
  onAdvance: () => void;
  onChoose: (c: DialogueChoice) => void;
}

export const DialogueBox: React.FC<Props> = ({ dialogue, onAdvance, onChoose }) => {
  const line = dialogue.lines[dialogue.index];
  const [shown, setShown] = useState(0);
  const full = line?.text ?? '';
  const done = shown >= full.length;

  useEffect(() => {
    setShown(0);
    if (!full) return;
    let i = 0;
    const t = window.setInterval(() => {
      i += 4;
      if (i >= full.length) {
        setShown(full.length);
        window.clearInterval(t);
      } else {
        setShown(i);
      }
    }, 15);
    return () => window.clearInterval(t);
  }, [dialogue.id, dialogue.index, full]);

  if (!line) return null;
  const hasChoices = !!line.choices && line.choices.length > 0;
  const def = PLAYABLE_CHARACTERS[dialogue.perspective];

  const handleClick = () => {
    if (!done) setShown(full.length);
    else if (!hasChoices) onAdvance();
  };

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-end items-center p-4 sm:p-8 bg-gradient-to-t from-black/60 via-transparent to-black/25">
      <div
        onClick={handleClick}
        className="pointer-events-auto w-full max-w-3xl glass-panel rounded-xl p-5 sm:p-6 animate-fade-up cursor-pointer"
      >
        <div className="flex items-start gap-4">
          <Portrait id={line.portrait} size={62} className="ring-1 ring-[#d9ccb2]/40" />

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <div className="flex flex-wrap items-baseline gap-2">
                <h3 className="font-display text-lg font-semibold text-[#f5f0e6] tracking-wide">
                  {line.speaker}
                </h3>
                <span className="text-[11px] uppercase tracking-wider text-[#cfc6b4]/75">
                  {line.speakerTitle}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {line.toneTag && (
                  <span className="font-mono-tech text-[9px] uppercase tracking-widest px-1.5 py-0.5 rounded bg-white/5 text-[#cfc6b4]/85 border border-white/10">
                    {line.toneTag}
                  </span>
                )}
                <span
                  className="font-mono-tech text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded border"
                  style={{ color: def.accentColor, borderColor: `${def.accentColor}55` }}
                >
                  {def.name.split(' ')[0]}
                </span>
              </div>
            </div>

            <p className="text-sm sm:text-[15px] leading-relaxed text-[#ece7dc] whitespace-pre-line min-h-[3rem]">
              {full.slice(0, shown)}
              {!done && <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-[#d9ccb2]/80 animate-pulse" />}
            </p>

            {line.innerThought && done && (
              <p className="mt-2.5 text-xs italic text-[#c9bfa8]/90 border-l-2 border-[#d9ccb2]/35 pl-3">
                {line.innerThought}
              </p>
            )}
          </div>
        </div>

        {hasChoices && done ? (
          <div className="mt-4 pt-3 border-t border-white/10 flex flex-col gap-2">
            {line.choices!.map((ch, idx) => (
              <button
                key={idx}
                onClick={(e) => {
                  e.stopPropagation();
                  onChoose(ch);
                }}
                className="group w-full flex flex-col gap-0.5 px-3.5 py-2.5 rounded-lg bg-white/[0.035] hover:bg-white/[0.09] border border-[#d9ccb2]/20 hover:border-[#d9ccb2]/55 text-left transition cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm text-[#f5f0e6] flex items-center gap-2">
                    <ChevronRight className="w-3.5 h-3.5 text-[#d9ccb2] transition-transform group-hover:translate-x-0.5" />
                    {ch.label}
                  </span>
                  {ch.tag && (
                    <span className="font-mono-tech text-[9px] uppercase tracking-widest px-1.5 py-0.5 rounded bg-[#d9ccb2]/15 text-[#e8dfc8]">
                      {ch.tag}
                    </span>
                  )}
                </div>
                {dialogue.choiceSightAvailable && ch.choiceSightHint && (
                  <span className="pl-5.5 text-[10px] text-[#6ad9cf]/85 italic">
                    Choice-Sight (uncertain): {ch.choiceSightHint}
                  </span>
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-3 flex items-center justify-between text-[10px] font-mono-tech text-[#bdb4a2]/70">
            <span>
              {dialogue.index + 1} / {dialogue.lines.length}
            </span>
            <span className="flex items-center gap-1 text-[#e8dfc8]/85">
              {done ? 'CONTINUE [SPACE]' : 'SKIP'}
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
