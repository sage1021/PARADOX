import React from 'react';
import { FacialExpression, PlayableCharacterId, PortraitId } from '../game/types';

export const Portrait: React.FC<{
  id: PortraitId;
  size?: number;
  className?: string;
  expression?: FacialExpression;
  intense?: boolean;
}> = ({
  id,
  size = 48,
  className = '',
  expression = 'neutral',
  intense = false,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 rounded-lg overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {id === 'jon' && (
        <>
          <rect width="64" height="64" fill="#161920" />
          {/* Dual-timeline overlapping registration frames */}
          <rect x="8" y="9" width="44" height="48" fill="none" stroke="#e8e2d5" strokeWidth="0.9" opacity="0.28" />
          <rect x="12" y="12" width="44" height="48" fill="none" stroke="#e07a68" strokeWidth="1.0" opacity="0.45" />
          {/* Layered dark coat + contrasting ivory lapel + twin tags */}
          <path d="M10 64L17 39H47L54 64Z" fill="#252b36" />
          <path d="M34 39H47L54 64H34Z" fill="#1b2029" />
          <path d="M26.5 64L27.5 39H36.5L37.5 64Z" fill="#dcd4c5" />
          <polygon points="21,40 27.5,39 25.5,55" fill="#ede6d8" />
          <line x1="37" y1="39" x2="36.5" y2="63" stroke="#e07a68" strokeWidth="1.8" />
          <rect x="29.8" y="46" width="2.4" height="4" fill="#d4cdc0" />
          <rect x="32" y="47.2" width="2.2" height="3.8" fill="#9e7d6c" />
          {/* High layered scarf */}
          <polygon points="20,35 44,35 45,42 19,42" fill="#2f3542" />
          <rect x="21" y="36" width="22" height="2" fill="#3d4554" />
          {/* Neck + sculpted head with low-poly cheek facet */}
          <rect x="28" y="33" width="8" height="4" fill="#c4a38a" />
          <polygon points="32,12 41.5,19 42.5,27 39,34 32,38 25,34 21.5,27 22.5,19" fill="#e6ccb5" />
          <polygon points="35,21 42.5,27 39,34 32,38 33.5,29" fill="#caa88f" />
          {/* Messy side-parted dark hair with sheen */}
          <polygon points="19.5,27 20.5,13 30,8.5 41.5,12 44.5,26 40,20.5 34.5,17.5 29.5,22.5 25,19" fill="#181b21" />
          <polygon points="23,15.5 30,10 37.5,13.5 29.5,16.5" fill="#2d3440" />
          {/* Expressive eyes (sclera, iris, catchlight, brow) */}
          <rect x="25.5" y="24.2" width="4.4" height="2.4" fill="#f5f1ea" />
          <rect x="34.1" y="24.2" width="4.4" height="2.4" fill="#f5f1ea" />
          <rect x="26.5" y="24.2" width="2.6" height="2.4" fill="#281f1b" />
          <rect x="34.9" y="24.2" width="2.6" height="2.4" fill="#281f1b" />
          <rect x="26.9" y="24.5" width="0.9" height="0.9" fill="#fff" />
          <rect x="35.3" y="24.5" width="0.9" height="0.9" fill="#fff" />
          <line x1="25" y1="22.4" x2="30.2" y2="23.1" stroke="#1a1c20" strokeWidth="1.2" />
          <line x1="33.8" y1="23.1" x2="39" y2="22.4" stroke="#1a1c20" strokeWidth="1.2" />
          <polygon points="32,26 33.5,29.5 31.6,29.8" fill="#c09d83" opacity="0.6" />
          <line x1="29.4" y1="33" x2="34.6" y2="33" stroke="#594338" strokeWidth="1.15" />
        </>
      )}

      {id === 'yu' && (
        <>
          <rect width="64" height="64" fill="#14161a" />
          {/* Minimal negative-space frame & delicate connection ticks */}
          <rect x="13" y="9" width="38" height="48" fill="none" stroke="#e8e5dd" strokeWidth="0.95" opacity="0.38" />
          <path d="M0 32H13M51 32H64M32 0V9" stroke="#e8e5dd" strokeWidth="0.75" opacity="0.24" />
          {/* Austere layered charcoal & bone-white drape */}
          <path d="M15 64L20 37H44L49 64Z" fill="#2d3138" />
          <path d="M35 37H44L49 64H35Z" fill="#22262b" />
          <rect x="28.6" y="37" width="6.8" height="27" fill="#ebe8e0" />
          <line x1="32" y1="38" x2="32" y2="64" stroke="#22262b" strokeWidth="0.8" opacity="0.35" />
          <rect x="28.5" y="33" width="7" height="5" fill="#cbb7a4" />
          <polygon points="32,12 40.5,19 41.2,27 38.2,34 32,37.8 25.8,34 22.8,27 23.5,19" fill="#e5d4c3" />
          <polygon points="35,21 41.2,27 38.2,34 32,37.8 33.5,29" fill="#cbb7a4" />
          <polygon points="21.5,25 22.5,12.5 32,9.5 41.5,12.5 42.5,25 38,19 32,17 26,19" fill="#1f2228" />
          <polygon points="25,15 32,11 38,14.5 32,15.5" fill="#323740" />
          {/* Calm narrow serene eyes */}
          <rect x="25.8" y="24.8" width="4.4" height="1.9" fill="#f4f2ee" />
          <rect x="33.8" y="24.8" width="4.4" height="1.9" fill="#f4f2ee" />
          <rect x="26.9" y="24.8" width="2.4" height="1.9" fill="#4c535e" />
          <rect x="34.7" y="24.8" width="2.4" height="1.9" fill="#4c535e" />
          <line x1="25.5" y1="23.2" x2="30.2" y2="23.2" stroke="#25282e" strokeWidth="1.05" />
          <line x1="33.8" y1="23.2" x2="38.5" y2="23.2" stroke="#25282e" strokeWidth="1.05" />
          <line x1="29.6" y1="32.8" x2="34.4" y2="32.8" stroke="#66584e" strokeWidth="1" />
        </>
      )}

      {id === 'vivian' && (
        <>
          <rect width="64" height="64" fill="#122126" />
          {/* Luminous branching Choice-Sight paths */}
          <path d="M8 42L18 24L11 14M18 24L22 10M56 42L46 24L53 14M46 24L42 10" stroke="#6ad9cf" strokeWidth="1.15" opacity="0.62" />
          <path d="M13 33L5 29M51 33L59 29" stroke="#b7a9f2" strokeWidth="1" opacity="0.55" />
          <circle cx="18" cy="24" r="1.4" fill="#e8fffc" />
          <circle cx="46" cy="24" r="1.4" fill="#e8fffc" />
          {/* Low-tied auburn hair bun */}
          <circle cx="22.5" cy="34" r="6.8" fill="#3d2420" />
          {/* Tailored slate-teal field trench + storm capelet + auroral brooch */}
          <path d="M13 64L20 38H44L51 64Z" fill="#2a4f59" />
          <path d="M33 38H44L51 64H33Z" fill="#1f3c44" />
          <path d="M27.5 56L28.5 38H35.5L36.5 56Z" fill="#ece8de" />
          <polygon points="18,40 32,37 46,40 43,48 21,48" fill="#335f6b" />
          <polygon points="24,40 27.2,43.5 24,47 20.8,43.5" fill="#6ad9cf" />
          <rect x="28.8" y="33.5" width="6.4" height="5" fill="#d4b8a1" />
          <polygon points="32,13.5 40.2,19.5 40.8,27 37.8,33.5 32,37 26.2,33.5 23.2,27 23.8,19.5" fill="#edd7c4" />
          <polygon points="34.5,21 40.8,27 37.8,33.5 32,37 33.2,28.5" fill="#d4b8a1" />
          {/* Swept dark auburn hair + soft sheen + violet hairpin */}
          <polygon points="20.8,30 21.8,14.5 32,10.5 42.2,14.5 43.2,29.5 39,20.5 33,17.8 25.8,20.5 23.8,28" fill="#57342e" />
          <polygon points="25,15.5 32,11.8 38,15 30,16.8" fill="#73463d" />
          <rect x="37" y="18" width="5.2" height="2" fill="#b7a9f2" />
          <rect x="26" y="24.2" width="4.2" height="2.4" fill="#f7f5f0" />
          <rect x="33.8" y="24.2" width="4.2" height="2.4" fill="#f7f5f0" />
          <rect x="26.9" y="24.2" width="2.5" height="2.4" fill="#2e9c98" />
          <rect x="34.6" y="24.2" width="2.5" height="2.4" fill="#2e9c98" />
          <rect x="27.3" y="24.5" width="0.9" height="0.9" fill="#fff" />
          <rect x="35" y="24.5" width="0.9" height="0.9" fill="#fff" />
          <line x1="25.6" y1="22.5" x2="30.2" y2="22.8" stroke="#472a25" strokeWidth="1.05" />
          <line x1="33.8" y1="22.8" x2="38.4" y2="22.5" stroke="#472a25" strokeWidth="1.05" />
          <line x1="29.6" y1="32.4" x2="34.6" y2="32.1" stroke="#6e443c" strokeWidth="1.1" />
        </>
      )}

      {id === 'karim' && (
        <>
          <rect width="64" height="64" fill="#241d15" />
          {/* Subtle temporal echo offset behind head */}
          <circle cx="38" cy="27" r="9.5" fill="#e0b263" opacity="0.18" />
          <circle cx="32" cy="32" r="23" fill="none" stroke="#e0b263" strokeWidth="1" strokeDasharray="5 4" opacity="0.52" />
          <path d="M17 64L22 41H42L47 64Z" fill="#c49352" />
          <rect x="21" y="42" width="6" height="20" fill="#5c4634" />
          <rect x="37" y="42" width="6" height="20" fill="#5c4634" />
          <polygon points="19,39 45,39 42,47 22,47" fill="#e5d5b6" />
          <circle cx="32" cy="53.5" r="3.4" fill="#8f6c38" stroke="#f2d896" strokeWidth="1.3" />
          <rect x="28.8" y="35.5" width="6.4" height="4.5" fill="#bd9671" />
          <polygon points="32,17 40.2,22.5 40.6,29.5 37.8,35.5 32,38.8 26.2,35.5 23.4,29.5 23.8,22.5" fill="#d8b28c" />
          <polygon points="34.5,24 40.6,29.5 37.8,35.5 32,38.8 33.2,31" fill="#bd9671" />
          <polygon points="21.5,27 22.8,17.5 28.5,14 34,15 39.5,16.5 42.5,27 38,22 33.5,20 29,22.5 25,21" fill="#241b15" />
          <rect x="26.2" y="26.8" width="4.1" height="2.7" fill="#f5f1ea" />
          <rect x="33.7" y="26.8" width="4.1" height="2.7" fill="#f5f1ea" />
          <rect x="27.2" y="26.8" width="2.4" height="2.7" fill="#2a1d13" />
          <rect x="34.5" y="26.8" width="2.4" height="2.7" fill="#2a1d13" />
          <rect x="27.5" y="27.1" width="0.9" height="0.9" fill="#fff" />
          <rect x="34.8" y="27.1" width="0.9" height="0.9" fill="#fff" />
          <line x1="29.5" y1="34.2" x2="34.5" y2="34.2" stroke="#573d2b" strokeWidth="1.05" />
        </>
      )}

      {id === 'julian' && (
        <>
          <rect width="64" height="64" fill="#181c22" />
          {/* Subtle linguistic baseline lines */}
          <path d="M6 22H17M8 26H15M47 28H58M49 32H56" stroke="#cfd6e0" strokeWidth="1" opacity="0.35" />
          <path d="M12 64L18 37H46L52 64Z" fill="#2a323e" />
          <path d="M35 37H46L52 64H35Z" fill="#202731" />
          <path d="M27.5 60L28 38H36L36.5 60Z" fill="#d6d4ce" />
          {/* Exposed neck with prominent diagonal throat scar */}
          <rect x="28" y="33.5" width="8" height="9.5" fill="#e8d8ca" />
          <line x1="28.3" y1="39.2" x2="35.7" y2="37.6" stroke="#a85249" strokeWidth="1.9" strokeLinecap="round" />
          {/* Sharp angular face */}
          <polygon points="32,12 40.5,18.5 40.8,26.5 37.2,33.5 32,36.8 26.8,33.5 23.2,26.5 23.5,18.5" fill="#e8d8ca" />
          <polygon points="34.5,20 40.8,26.5 37.2,33.5 32,36.8 33.2,28" fill="#cbb7a6" />
          <polygon points="21.8,24 23,12 32,9.2 41,12 42.2,24 37,18.5 32,16.5 27,19" fill="#262b32" />
          {/* Storm-grey eyes */}
          <rect x="25.8" y="23.6" width="4.4" height="2.2" fill="#f3f4f6" />
          <rect x="33.8" y="23.6" width="4.4" height="2.2" fill="#f3f4f6" />
          <rect x="26.8" y="23.6" width="2.5" height="2.2" fill="#70849e" />
          <rect x="34.7" y="23.6" width="2.5" height="2.2" fill="#70849e" />
          <line x1="25.4" y1="21.9" x2="30.2" y2="22.5" stroke="#23272e" strokeWidth="1.2" />
          <line x1="33.8" y1="22.5" x2="38.6" y2="21.9" stroke="#23272e" strokeWidth="1.2" />
          <polygon points="32,25 33.8,29.4 31.6,29.6" fill="#b8a190" opacity="0.65" />
          {/* Dark gloved hand holding small notebook */}
          <rect x="40" y="45" width="9.5" height="12.5" fill="#4f3e32" stroke="#d4cec2" strokeWidth="0.9" />
          <circle cx="40.5" cy="52" r="2.8" fill="#1a191b" />
        </>
      )}

      {id === 'mera' && (
        <>
          <rect width="64" height="64" fill="#101624" />
          {/* Observation-fixation golden hairline arcs */}
          <path d="M11 19A24 24 0 0 0 11 41M53 19A24 24 0 0 1 53 41" fill="none" stroke="#e5bd49" strokeWidth="1" opacity="0.48" />
          <path d="M14 64L20 38H44L50 64Z" fill="#1b2640" />
          <rect x="29" y="39" width="6" height="25" fill="#e6e1d6" />
          <line x1="21" y1="40" x2="43" y2="40" stroke="#d9b44a" strokeWidth="1.4" />
          {/* Deep midnight-blue flowing hair */}
          <polygon points="16.5,52 18,16 32,9 46,16 47.5,52 40,46 40,22 24,22 24,46" fill="#182b57" />
          <polygon points="32,14 40,20 40.5,27 37.6,33.5 32,37 26.4,33.5 23.5,27 24,20" fill="#f0dfd0" />
          <polygon points="34.5,21 40.5,27 37.6,33.5 32,37 33.2,28.5" fill="#d4bfb0" />
          <polygon points="20.5,28 21.5,14 32,9.5 42.5,14 43.5,28 38.5,19.5 32,16.5 25.5,19.5" fill="#203a73" />
          {/* Striking golden eyes */}
          <rect x="25.6" y="24.2" width="4.8" height="2.6" fill="#ecc24d" />
          <rect x="33.6" y="24.2" width="4.8" height="2.6" fill="#ecc24d" />
          <rect x="27.3" y="24.6" width="1.2" height="1.8" fill="#5e4309" />
          <rect x="35.3" y="24.6" width="1.2" height="1.8" fill="#5e4309" />
          <rect x="26.5" y="24.5" width="0.9" height="0.9" fill="#fff9db" />
          <rect x="34.5" y="24.5" width="0.9" height="0.9" fill="#fff9db" />
          <line x1="29.5" y1="32.4" x2="34.5" y2="32.4" stroke="#6e5549" strokeWidth="1.05" />
        </>
      )}

      {id === 'myrin' && (
        <>
          <rect width="64" height="64" fill="#1b1917" />
          {/* Broad weathered humanoid wolf shoulders & draped cloth mantle */}
          <path d="M6 64L12 38H52L58 64Z" fill="#3e3834" />
          <polygon points="8,41 18,35 46,35 56,41 50,53 14,53" fill="#4d4640" />
          {/* Pointed ears (left ear subtly notched) */}
          <polygon points="18,23 17,7 22,12 24,10 29,17" fill="#3d3733" />
          <polygon points="46,23 47,7 35,17" fill="#3d3733" />
          {/* Weathered faceted wolf head */}
          <polygon points="32,13 45,21 47,30 41,38 32,42 23,38 17,30 19,21" fill="#4f4842" />
          <polygon points="35,19 45,21 47,30 41,38 32,42 35,30" fill="#403a35" />
          {/* Tapered muzzle & nose */}
          <polygon points="25.5,29 38.5,29 36.8,39.5 32,41.5 27.2,39.5" fill="#38322e" />
          <polygon points="29,34.5 35,34.5 32,37.8" fill="#191615" />
          {/* Old diagonal scars */}
          <line x1="22.5" y1="20" x2="28.2" y2="29.5" stroke="#9c8679" strokeWidth="1.5" />
          <line x1="39" y1="32" x2="43.5" y2="35" stroke="#8c776b" strokeWidth="1.1" />
          {/* Tired, distinctly HUMAN eyes */}
          <rect x="23.2" y="25" width="5.4" height="2.8" fill="#e8dfd2" />
          <rect x="35.4" y="25" width="5.4" height="2.8" fill="#e8dfd2" />
          <rect x="25" y="25" width="2.4" height="2.8" fill="#574536" />
          <rect x="36.6" y="25" width="2.4" height="2.8" fill="#574536" />
          <rect x="25.5" y="25.4" width="0.8" height="0.8" fill="#fff" />
          <rect x="37.1" y="25.4" width="0.8" height="0.8" fill="#fff" />
          {/* Heavy weary brows */}
          <line x1="22.5" y1="24" x2="29" y2="22.8" stroke="#24201d" strokeWidth="1.6" />
          <line x1="35" y1="22.8" x2="41.5" y2="24" stroke="#24201d" strokeWidth="1.6" />
        </>
      )}

      {id === 'milo' && (
        <>
          <rect width="64" height="64" fill="#161f22" />
          {/* Subtle exchange arcs */}
          <path d="M12 36A21 21 0 0 1 28 11" fill="none" stroke="#89e0b8" strokeWidth="1" opacity="0.4" />
          <path d="M52 28A21 21 0 0 1 36 53" fill="none" stroke="#c9a68b" strokeWidth="1" opacity="0.36" />
          <path d="M18 64L22 41H42L46 64Z" fill="#5e707a" />
          <rect x="28.5" y="42" width="7" height="16" fill="#cfd8dc" />
          <rect x="28.8" y="36" width="6.4" height="6" fill="#d8dad6" />
          <line x1="28.5" y1="39.2" x2="35.5" y2="39.2" stroke="#6f7e87" strokeWidth="1.1" />
          <polygon points="32,16.5 40.2,22 40.6,29.5 37.6,35.5 32,38.8 26.4,35.5 23.4,29.5 23.8,22" fill="#e6e4de" />
          <polygon points="34.5,24 40.6,29.5 37.6,35.5 32,38.8 33.2,30.5" fill="#c9cecf" />
          {/* Subtle mechanical panel seams & tiny temple pins */}
          <line x1="23.8" y1="30" x2="27.8" y2="31.4" stroke="#75848c" strokeWidth="0.9" />
          <line x1="40.2" y1="30" x2="36.2" y2="31.4" stroke="#75848c" strokeWidth="0.9" />
          <circle cx="24.2" cy="25.8" r="0.9" fill="#6f7e87" />
          <circle cx="39.8" cy="25.8" r="0.9" fill="#6f7e87" />
          <polygon points="22.4,25.5 23.8,16 32,13 40.2,16 41.6,25.5 32,20.5" fill="#4a555e" />
          {/* Luminous eyes */}
          <rect x="26.2" y="26.2" width="4.2" height="2.8" fill="#89e0b8" />
          <rect x="33.6" y="26.2" width="4.2" height="2.8" fill="#89e0b8" />
          <rect x="27.2" y="26.7" width="1.2" height="1.2" fill="#fff" />
          <rect x="34.6" y="26.7" width="1.2" height="1.2" fill="#fff" />
          <line x1="29.8" y1="34" x2="34.2" y2="34" stroke="#5d6b73" strokeWidth="1" />
        </>
      )}

      {id === 'tessa' && (
        <>
          <rect width="64" height="64" fill="#1f1a18" />
          {/* Offset projected self-shadow on wall behind her */}
          <path d="M27 64L32 39H54L58 64Z" fill="#10121a" opacity="0.65" />
          <circle cx="43" cy="26" r="10" fill="#10121a" opacity="0.6" />
          {/* Practical canvas jacket + paint flecks */}
          <path d="M15 64L20 39H42L47 64Z" fill="#485e70" />
          <rect x="27.5" y="40" width="7" height="24" fill="#dfd8ca" />
          <circle cx="22.5" cy="49" r="2.1" fill="#c97b63" />
          <circle cx="37.5" cy="53" r="1.8" fill="#e0b263" />
          <rect x="28" y="34.5" width="6.2" height="5" fill="#d1b69f" />
          <polygon points="31,15.5 39.5,21.5 40,28.5 37,34.5 31,37.8 25,34.5 22,28.5 22.5,21.5" fill="#ecd5c0" />
          <polygon points="33.5,23 40,28.5 37,34.5 31,37.8 32.2,30" fill="#d1b69f" />
          <polygon points="20.5,28 21.5,14.5 31,11.5 40.5,14.5 41.8,28 36.5,20.5 29.5,19 24.5,21.5" fill="#6e4434" />
          <rect x="25.5" y="25.5" width="4" height="2.5" fill="#f7f4ee" />
          <rect x="32.5" y="25.5" width="4" height="2.5" fill="#f7f4ee" />
          <rect x="26.4" y="25.5" width="2.3" height="2.5" fill="#2d241f" />
          <rect x="33.3" y="25.5" width="2.3" height="2.5" fill="#2d241f" />
          <circle cx="36.2" cy="30.8" r="1.4" fill="#c97b63" opacity="0.78" />
          {/* Paint-stained hand near corner */}
          <circle cx="43.5" cy="50" r="3.4" fill="#ecd5c0" />
          <circle cx="44.2" cy="50.5" r="1.6" fill="#c97b63" />
        </>
      )}

      {id === 'caroline' && (
        <>
          <rect width="64" height="64" fill="#1b1a18" />
          {/* Plain dark wool coat + natural woven shawl */}
          <path d="M13 64L19 39H45L51 64Z" fill="#3d3a35" />
          <polygon points="15,41 32,37 49,41 43,55 32,58 21,55" fill="#6e6a62" />
          {/* Loose flowing white hair */}
          <polygon points="16.5,51 18,16 32,10 46,16 47.5,51 40,46 40,22 24,22 24,46" fill="#d4d0c8" />
          <rect x="28.5" y="34" width="7" height="5" fill="#b39982" />
          <polygon points="32,15 40.5,21 41,28 38,34.2 32,37.8 26,34.2 23,28 23.5,21" fill="#cfb69f" />
          <polygon points="34.5,22 41,28 38,34.2 32,37.8 33.2,29.5" fill="#b59a84" />
          <polygon points="20.5,28 21.5,14.5 32,10.5 42.5,14.5 43.5,28 38.5,19.8 32,17 25.5,19.8" fill="#e6e3db" />
          {/* Deep-set calm eyes & gentle weathered lines */}
          <rect x="25.6" y="24.8" width="4.4" height="2.0" fill="#ebe7e0" />
          <rect x="34" y="24.8" width="4.4" height="2.0" fill="#ebe7e0" />
          <rect x="26.7" y="24.8" width="2.4" height="2.0" fill="#2b2724" />
          <rect x="34.9" y="24.8" width="2.4" height="2.0" fill="#2b2724" />
          <line x1="25.3" y1="23.2" x2="30" y2="23.2" stroke="#9e998f" strokeWidth="1.2" />
          <line x1="34" y1="23.2" x2="38.7" y2="23.2" stroke="#9e998f" strokeWidth="1.2" />
          <path d="M26.5 29.5L28 32.5M37.5 29.5L36 32.5" stroke="#856b56" strokeWidth="0.8" opacity="0.55" />
          <line x1="29.2" y1="33.2" x2="34.8" y2="33.2" stroke="#5c4b3f" strokeWidth="1.15" />
        </>
      )}

      {id === 'orin' && (
        <>
          <rect width="64" height="64" fill="#201e1a" />
          <path d="M14 64L20 39H44L50 64Z" fill="#5c5346" />
          <rect x="28.5" y="39" width="7" height="20" fill="#d9c69e" />
          <line x1="20" y1="40" x2="43" y2="62" stroke="#3d2f24" strokeWidth="2.5" />
          <polygon points="32,14 41,20 40.5,31 32,37 23.5,31 23,20" fill="#e3cbb2" />
          <polygon points="22,23 23.5,13 40.5,13 42,23 32,18" fill="#c9c4ba" />
          <polygon points="25.5,31 38.5,31 32,42" fill="#cfcac0" />
          <rect x="26.2" y="24.8" width="3.8" height="2" fill="#f4f0e8" />
          <rect x="34" y="24.8" width="3.8" height="2" fill="#f4f0e8" />
          <rect x="27.2" y="24.8" width="2" height="2" fill="#241f1b" />
          <rect x="34.8" y="24.8" width="2" height="2" fill="#241f1b" />
        </>
      )}

      {id === 'maren' && (
        <>
          <rect width="64" height="64" fill="#17231f" />
          <line x1="16" y1="22" x2="44" y2="54" stroke="#d9ccb2" strokeWidth="4.5" />
          <path d="M15 64L21 39H43L49 64Z" fill="#3f6359" />
          <rect x="28.5" y="39" width="7" height="18" fill="#b9ded1" />
          <polygon points="32,15 40.5,21 40,32 32,37 24,32 23.5,21" fill="#e6ceb5" />
          <polygon points="21.8,25 23.5,13 40.5,13 42.2,25 32,19" fill="#473326" />
          <rect x="26.5" y="25" width="3.8" height="2" fill="#f4f0e8" />
          <rect x="33.7" y="25" width="3.8" height="2" fill="#f4f0e8" />
          <rect x="27.5" y="25" width="2" height="2" fill="#1e2420" />
          <rect x="34.5" y="25" width="2" height="2" fill="#1e2420" />
        </>
      )}

      {id === 'dax' && (
        <>
          <rect width="64" height="64" fill="#1a2125" />
          <path d="M13 64L19 38H45L51 64Z" fill="#4c5863" />
          <rect x="17" y="38" width="9" height="6" fill="#6b757d" />
          <polygon points="32,14 41,20 40.5,31 32,37 23.5,31 23,20" fill="#e0c7ae" />
          <polygon points="21,23 23.5,12.5 40.5,12.5 43,23 32,18" fill="#2e2926" />
          <rect x="26.2" y="24.8" width="3.8" height="2" fill="#f4f0e8" />
          <rect x="34" y="24.8" width="3.8" height="2" fill="#f4f0e8" />
          <rect x="27.2" y="24.8" width="2" height="2" fill="#1d1a18" />
          <rect x="34.8" y="24.8" width="2" height="2" fill="#1d1a18" />
        </>
      )}

      {id === 'tablet' && (
        <>
          <rect width="64" height="64" fill="#1e1c18" />
          <rect x="19" y="13" width="26" height="38" fill="#d9d0bd" stroke="#b8a176" strokeWidth="1.8" />
          <path d="M25 24H39M25 32H39M25 40H35" stroke="#5e5444" strokeWidth="2.2" />
        </>
      )}

      {id === 'anomaly' && (
        <>
          <rect width="64" height="64" fill="#14151c" />
          <rect x="16" y="16" width="32" height="32" transform="rotate(18 32 32)" fill="none" stroke="#d9ccb2" strokeWidth="1.6" />
          <rect x="18" y="18" width="28" height="28" transform="rotate(-18 32 32)" fill="none" stroke="#e07a68" strokeWidth="1.4" />
          <polygon points="32,20 40,32 32,44 24,32" fill="#e8e2d5" />
        </>
      )}

      {/* Live expression overlay for playable portraits (HUD state: focused / hurt / exhausted / pressure) */}
      {(id === 'jon' || id === 'vivian' || id === 'yu') && expression !== 'neutral' && (
        <>
          {expression === 'focused' && (
            <>
              <path d="M24.8 22.0L30.4 23.2M39.2 22.0L33.6 23.2" stroke="#17181d" strokeWidth="1.55" strokeLinecap="round" />
              <path d="M29.2 32.9L34.8 32.9" stroke="#3d2c26" strokeWidth="1.2" strokeLinecap="round" />
            </>
          )}
          {expression === 'strained' && (
            <>
              <path d="M24.6 21.8L30.4 23.4M39.4 21.8L33.6 23.4" stroke="#17181d" strokeWidth="1.7" strokeLinecap="round" />
              <path d="M29 33.1L31 32.3L33 33.1L35 32.3" fill="none" stroke="#3d2c26" strokeWidth="1.15" strokeLinecap="round" />
            </>
          )}
          {expression === 'hurt' && (
            <>
              <path d="M24.9 22.8L30.2 21.7M39.1 22.8L33.8 21.7" stroke="#17181d" strokeWidth="1.35" strokeLinecap="round" />
              <path d="M29 34.1L32 32.9L35 34.1" fill="none" stroke="#4a2c26" strokeWidth="1.2" strokeLinecap="round" />
            </>
          )}
          {expression === 'exhausted' && (
            <>
              <path d="M25 22.3L30.2 23.4M39 22.3L33.8 23.4" stroke="#17181d" strokeWidth="1.25" strokeLinecap="round" opacity="0.85" />
              <rect x="25" y="24.5" width="5.2" height="1.25" fill="rgba(32,28,26,0.38)" />
              <rect x="33.8" y="24.5" width="5.2" height="1.25" fill="rgba(32,28,26,0.38)" />
              <path d="M29.6 33.3L34.4 33.5" stroke="#4a3a32" strokeWidth="1.05" strokeLinecap="round" />
            </>
          )}
          {expression === 'observant' && (
            <>
              <path d="M24.9 21.9L30.2 22.7M33.8 22.7L39.1 22.1" stroke="#17181d" strokeWidth="1.2" strokeLinecap="round" />
            </>
          )}
          {id === 'jon' && intense && (
            <>
              <rect x="26.9" y="24.5" width="2.3" height="2.1" fill="#d96a57" />
              <rect x="34.9" y="24.5" width="2.3" height="2.1" fill="#d96a57" />
              <path d="M24.7 21.9L30.4 23.3M39.3 21.9L33.6 23.3" stroke="#17181d" strokeWidth="1.65" strokeLinecap="round" />
            </>
          )}
        </>
      )}
    </svg>
  );
};

/** Character-specific ability SVG icons reflecting each member's unique paradox. */
export const AbilityIcon: React.FC<{ char: PlayableCharacterId; color: string; size?: number }> = ({
  char,
  color,
  size = 18,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    {char === 'jon' && (
      <>
        <rect x="3" y="5" width="12" height="14" stroke={color} strokeWidth="1.8" />
        <rect x="9" y="5" width="12" height="14" stroke="#e8e2d5" strokeWidth="1.6" strokeDasharray="3 2" />
      </>
    )}
    {char === 'vivian' && (
      <>
        <path d="M12 20V11M12 11L5 5M12 11L19 5M12 11V4" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="5" cy="5" r="1.6" fill={color} />
        <circle cx="19" cy="5" r="1.6" fill={color} />
      </>
    )}
    {char === 'yu' && (
      <>
        <circle cx="12" cy="12" r="8" stroke={color} strokeWidth="1.8" />
        <line x1="6" y1="12" x2="18" y2="12" stroke={color} strokeWidth="1.2" opacity="0.55" />
      </>
    )}
  </svg>
);

/** Equipment-specific weapon glyph shown in the HUD attack slot. */
export const WeaponIcon: React.FC<{
  char: PlayableCharacterId;
  weaponId?: string;
  color?: string;
  size?: number;
}> = ({ char, weaponId, color = '#ece4d4', size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    {char === 'jon' && weaponId === 'eq_jon_blade' && (
      <>
        <path d="M4 4L17 17M17 17L20 20" stroke="#e07a68" strokeWidth="1.2" strokeDasharray="2.5 2" opacity="0.75" />
        <polygon points="3,9 13,3 21,5 16,15 8,14" fill="#cfd5dc" stroke={color} strokeWidth="1.1" />
        <line x1="5" y1="10.5" x2="16" y2="12.5" stroke="#7e8794" strokeWidth="1.4" />
        <rect x="2.5" y="12.5" width="5" height="2.2" transform="rotate(48 5 13.5)" fill="#25282e" />
      </>
    )}
    {char === 'jon' && weaponId !== 'eq_jon_blade' && (
      <>
        <rect x="4" y="8" width="16" height="9" rx="3" fill="#3c4048" stroke={color} strokeWidth="1.2" />
        <line x1="8.2" y1="8" x2="8.2" y2="12" stroke="#d9d0c1" strokeWidth="1.4" />
        <line x1="12" y1="8" x2="12" y2="12" stroke="#d9d0c1" strokeWidth="1.4" />
        <line x1="15.8" y1="8" x2="15.8" y2="12" stroke="#d9d0c1" strokeWidth="1.4" />
        <path d="M5 20H19" stroke="#e07a68" strokeWidth="1.6" strokeLinecap="round" />
      </>
    )}
    {char === 'vivian' && weaponId === 'eq_viv_compass_rod' && (
      <>
        <path d="M4 5L13 10.5L20 7M4 19L13 13.5L20 17" stroke="#d8bc7e" strokeWidth="1.7" strokeLinecap="round" />
        <polygon points="17,8 21,12 17,16 13,12" fill="#e8fffc" stroke={color} strokeWidth="1.1" />
        <line x1="3" y1="12" x2="9" y2="12" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      </>
    )}
    {char === 'vivian' && weaponId !== 'eq_viv_compass_rod' && (
      <>
        <line x1="4" y1="17" x2="11" y2="10" stroke="#bfa268" strokeWidth="2.2" strokeLinecap="round" />
        <polygon points="11,7 21,3 17,13 13,11" fill="#9bf7ec" stroke={color} strokeWidth="1.1" />
        <path d="M13 15L8 20M16 17L12 21" stroke="#b7a9f2" strokeWidth="1.1" strokeLinecap="round" opacity="0.75" />
      </>
    )}
    {char === 'yu' && weaponId === 'eq_yu_ring' && (
      <>
        <circle cx="12" cy="12" r="8.2" stroke="#ffffff" strokeWidth="2.4" />
        <circle cx="12" cy="12" r="4.6" stroke={color} strokeWidth="1.2" opacity="0.65" />
        <circle cx="17.8" cy="6.2" r="1.1" fill="#ffffff" />
      </>
    )}
    {char === 'yu' && weaponId !== 'eq_yu_ring' && (
      <>
        <circle cx="12" cy="12" r="8.2" stroke={color} strokeWidth="1.7" strokeDasharray="4 3" />
        <circle cx="12" cy="12" r="1.6" fill={color} opacity="0.55" />
      </>
    )}
  </svg>
);

export const ParadoxEmblem: React.FC<{ size?: number }> = ({ size = 64 }) => (
  <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true">
    <rect x="14" y="14" width="52" height="52" fill="none" stroke="rgba(226,216,196,0.5)" strokeWidth="1.4" />
    <rect x="14" y="14" width="52" height="52" transform="rotate(45 40 40)" fill="none" stroke="rgba(224,122,104,0.65)" strokeWidth="1.4" />
    <line x1="40" y1="10" x2="40" y2="70" stroke="rgba(106,217,207,0.6)" strokeWidth="1.2" />
    <polygon points="38,24 38,56 26,40" fill="#e8e2d5" />
    <polygon points="42,24 42,56 54,40" fill="none" stroke="#e8e2d5" strokeWidth="1.5" />
  </svg>
);
