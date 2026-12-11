import React, { useEffect, useRef, useState } from 'react';
import { drawCatalogueCharacter } from '../game/characterCatalogueRenderer';
import {
  CatalogueCharacterId,
  CharacterAnimState,
  EquipmentSlot,
  FacialExpression,
  GraphicsQuality,
} from '../game/types';

interface Props {
  characterId: CatalogueCharacterId;
  accentColor: string;
  quality: GraphicsQuality;
  equipped?: Record<EquipmentSlot, string>;
  compact?: boolean;
}

const POSES: Array<{ id: CharacterAnimState; label: string }> = [
  { id: 'idle', label: 'Idle' },
  { id: 'walk', label: 'Walk' },
  { id: 'run', label: 'Run' },
  { id: 'attack', label: 'Atk' },
  { id: 'dodge', label: 'Dog' },
  { id: 'hit', label: 'Hit' },
  { id: 'ability', label: 'Skill' },
];

const ANGLES: Array<{ label: string; rad: number }> = [
  { label: 'Front', rad: Math.PI * 0.45 },
  { label: 'Side', rad: 0.1 },
  { label: 'Back', rad: -Math.PI * 0.5 },
];

interface PreviewSettings {
  characterId: CatalogueCharacterId;
  accentColor: string;
  quality: GraphicsQuality;
  equipped?: Record<EquipmentSlot, string>;
  compact: boolean;
  pose: CharacterAnimState;
  angleIdx: number;
}

/**
 * Lightweight live articulated character preview used in Inventory and Codex modals.
 * One persistent rAF loop reads latest settings from a ref, so changing pose, angle,
 * character, or equipment never restarts/resets the animation clock.
 * Capped at ~20-30 FPS and automatically stopped when unmounted.
 */
export const CharacterPreview: React.FC<Props> = ({
  characterId,
  accentColor,
  quality,
  equipped,
  compact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pose, setPose] = useState<CharacterAnimState>('idle');
  const [angleIdx, setAngleIdx] = useState(0);

  const settingsRef = useRef<PreviewSettings>({
    characterId,
    accentColor,
    quality,
    equipped,
    compact,
    pose,
    angleIdx,
  });
  settingsRef.current = { characterId, accentColor, quality, equipped, compact, pose, angleIdx };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let lastDraw = 0;
    const start = performance.now();

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const s = settingsRef.current;
      const minInterval = s.quality === 'low' ? 48 : 32; // ~20-30 FPS for modal preview
      if (now - lastDraw < minInterval) return;
      lastDraw = now;

      const t = (now - start) / 1000;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle low-poly stage floor
      ctx.fillStyle = '#151920';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1e242d';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.82, w * 0.34, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `${s.accentColor}44`;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Cycle one-shot animations cleanly on loop for inspection (continuous clock)
      const cycleDur =
        s.pose === 'attack'
          ? 0.65
          : s.pose === 'ability'
            ? 1.1
            : s.pose === 'hit'
              ? 0.6
              : s.pose === 'dodge'
                ? 0.55
                : 1.0;
      const animProgress = (t % cycleDur) / cycleDur;
      const expr: FacialExpression =
        s.pose === 'hit'
          ? 'hurt'
          : s.pose === 'attack' || s.pose === 'ability'
            ? 'focused'
            : 'observant';

      ctx.save();
      const scale = s.compact ? 1.75 : 2.15;
      ctx.translate(w * 0.5, h * 0.8);
      ctx.scale(scale, scale);

      drawCatalogueCharacter(ctx, {
        id: s.characterId,
        x: 0,
        y: 0,
        facing: ANGLES[s.angleIdx].rad,
        time: t,
        anim: s.pose,
        animProgress,
        expression: expr,
        quality: s.quality,
        equipped: s.equipped,
        hitFlash: s.pose === 'hit' && animProgress < 0.2 ? 0.1 : 0,
      });

      ctx.restore();
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="rounded-lg bg-[#11151b] border border-white/10 p-2 flex flex-col items-center gap-2">
      <canvas
        ref={canvasRef}
        width={compact ? 164 : 210}
        height={compact ? 168 : 196}
        className="rounded block"
        aria-label={`${characterId} animated character preview`}
      />
      <div className="flex flex-wrap justify-center gap-1">
        {POSES.map((p) => (
          <button
            key={p.id}
            onClick={() => setPose(p.id)}
            className={`px-1.5 py-0.5 rounded text-[9px] font-mono-tech uppercase cursor-pointer transition ${
              pose === p.id
                ? 'bg-[#e8dfc8] text-[#101318] font-semibold'
                : 'bg-white/5 text-[#cfc6b4]/80 hover:bg-white/10'
            }`}
            aria-pressed={pose === p.id}
          >
            {p.label}
          </button>
        ))}
        <button
          onClick={() => setAngleIdx((i) => (i + 1) % ANGLES.length)}
          className="px-1.5 py-0.5 rounded text-[9px] font-mono-tech uppercase bg-white/10 text-[#e8dfc8] hover:bg-white/15 cursor-pointer"
          title="Rotate facing direction"
        >
          {ANGLES[angleIdx].label}
        </button>
      </div>
    </div>
  );
};
