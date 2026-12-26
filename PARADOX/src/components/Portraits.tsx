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
          <rect width="64" height="64" fill="#15171c" />
          {/* Dual-timeline overlapping registration frames */}
          <rect x="8" y="9" width="44" height="48" fill="none" stroke="#e8e2d5" strokeWidth="0.9" opacity="0.22" />
          <rect x="12" y="12" width="44" height="48" fill="none" stroke="#e07a68" strokeWidth="1.0" opacity="0.42" />
          {/* Black leather biker jacket worn open over a plain black shirt */}
          <path d="M11 64L17.5 40H46.5L53 64Z" fill="#1f2229" />
          <path d="M34 40H46.5L53 64H34Z" fill="#15171c" />
          <path d="M27.5 64L28.4 40H35.6L36.5 64Z" fill="#121317" />
          {/* Notched leather lapels */}
          <polygon points="20,41 27,40 24.5,52 20,47" fill="#282c35" />
          <polygon points="44,41 37,40 39.5,52 44,47" fill="#282c35" />
          {/* Silver zip teeth on the open edges and zip pull */}
          <line x1="27.2" y1="41" x2="27.2" y2="63" stroke="#bfc7d2" strokeWidth="1.1" />
          <line x1="36.8" y1="41" x2="36.8" y2="63" stroke="#bfc7d2" strokeWidth="1.1" />
          <rect x="36.2" y="45" width="1.6" height="2.6" fill="#bfc7d2" />
          {/* Black belt with silver buckle */}
          <rect x="25" y="58" width="14" height="3" fill="#0d0e12" />
          <rect x="30.2" y="57.6" width="3.6" height="3.4" fill="#c9d0da" />
          <rect x="31.4" y="58.7" width="1.2" height="1.2" fill="#2a2d34" />
          {/* Turned-up leather collar */}
          <polygon points="20,38 24.5,34 32,39 39.5,34 44,38 40,42 24,42" fill="#21242b" />
          {/* Neck + sculpted face */}
          <rect x="28.4" y="32" width="7.2" height="4.2" fill="#c4a38a" />
          <polygon points="32,12 41.5,19 42.5,27 39,34 32,38 25,34 21.5,27 22.5,19" fill="#e6ccb5" />
          <polygon points="35,21 42.5,27 39,34 32,38 33.5,29" fill="#caa88f" />
          {/* Messy black hair with sheen */}
          <polygon points="19.5,27 20.5,13 30,8.5 41.5,12 44.5,26 40,20.5 34.5,17.5 29.5,22.5 25,19" fill="#171a20" />
          <polygon points="23,15.5 30,10 37.5,13.5 29.5,16.5" fill="#2b303a" />
          {/* Eyes: sclera, dark iris, catchlight, brows */}
          <rect x="25.5" y="24.2" width="4.4" height="2.4" fill="#f5f1ea" />
          <rect x="34.1" y="24.2" width="4.4" height="2.4" fill="#f5f1ea" />
          <rect x="26.5" y="24.2" width="2.6" height="2.4" fill="#2a201c" />
          <rect x="34.9" y="24.2" width="2.6" height="2.4" fill="#2a201c" />
          <rect x="26.9" y="24.5" width="0.9" height="0.9" fill="#fff" />
          <rect x="35.3" y="24.5" width="0.9" height="0.9" fill="#fff" />
          <line x1="25" y1="22.4" x2="30.2" y2="23.1" stroke="#15171c" strokeWidth="1.2" />
          <line x1="33.8" y1="23.1" x2="39" y2="22.4" stroke="#15171c" strokeWidth="1.2" />
          <polygon points="32,26 33.5,29.5 31.6,29.8" fill="#c09d83" opacity="0.6" />
          <line x1="29.4" y1="33" x2="34.6" y2="33" stroke="#594338" strokeWidth="1.15" />
          {/* Silver pendant on a chain in the open collar */}
          <polyline points="26.4,40 32,47.2 37.6,40" fill="none" stroke="#c8cfd9" strokeWidth="0.9" />
          <rect x="30.4" y="46.6" width="3.2" height="4.2" fill="#e2e7ee" />
          <rect x="32.2" y="47.8" width="1.6" height="2.8" fill="#9fa8b4" />
        </>
      )}

      {id === 'yu' && (
        <>
          <rect width="64" height="64" fill="#14161a" />
          {/* Minimal negative-space frame & delicate connection ticks */}
          <rect x="13" y="9" width="38" height="48" fill="none" stroke="#e8e5dd" strokeWidth="0.95" opacity="0.34" />
          <path d="M0 32H13M51 32H64M32 0V9" stroke="#e8e5dd" strokeWidth="0.75" opacity="0.22" />
          {/* White high-collar tunic with lit and shaded planes (canon: white clothing) */}
          <path d="M14 64L19 38H45L50 64Z" fill="#ecebe4" />
          <path d="M35 38H45L50 64H35Z" fill="#cfcabd" />
          <path d="M29 37H35L35.6 64H29Z" fill="#dedad0" />
          {/* Mandarin collar */}
          <rect x="26" y="33" width="12" height="5.6" rx="1" fill="#ecebe4" />
          <rect x="26" y="33" width="12" height="1" fill="#f8f6ef" />
          <rect x="30.8" y="35" width="2.4" height="2.4" fill="#9a7b45" />
          {/* Frog-clasp buttons down the chest (brass contrast on white) */}
          <line x1="32" y1="38" x2="32" y2="56" stroke="#9a7b45" strokeWidth="0.9" />
          <path d="M25 41.5Q32 40.1 39 41.5M25 46.5Q32 45.1 39 46.5M25 51.5Q32 50.1 39 51.5" fill="none" stroke="#9a7b45" strokeWidth="1.3" />
          <circle cx="25" cy="41.5" r="1.5" fill="#c9a86a" /><circle cx="39" cy="41.5" r="1.5" fill="#c9a86a" />
          <circle cx="25" cy="46.5" r="1.5" fill="#c9a86a" /><circle cx="39" cy="46.5" r="1.5" fill="#c9a86a" />
          <circle cx="25" cy="51.5" r="1.5" fill="#c9a86a" /><circle cx="39" cy="51.5" r="1.5" fill="#c9a86a" />
          <rect x="31.2" y="40.2" width="1.6" height="2.6" fill="#9a7b45" />
          <rect x="31.2" y="45.2" width="1.6" height="2.6" fill="#9a7b45" />
          <rect x="31.2" y="50.2" width="1.6" height="2.6" fill="#9a7b45" />
          {/* White waist sash with highlight and hanging tail */}
          <rect x="17" y="56" width="30" height="5.2" fill="#e2ded2" />
          <rect x="17" y="56" width="30" height="1" fill="#f6f3ea" />
          <rect x="17" y="60.2" width="30" height="1" fill="#bdb7a8" />
          <polygon points="23,61 27,61 25.6,64 21.6,64" fill="#bdb7a8" />
          {/* Neck + calm face */}
          <rect x="28.5" y="32" width="7" height="5" fill="#cbb7a4" />
          <polygon points="32,12 40.5,19 41.2,27 38.2,34 32,37.8 25.8,34 22.8,27 23.5,19" fill="#e5d4c3" />
          <polygon points="35,21 41.2,27 38.2,34 32,37.8 33.5,29" fill="#cbb7a4" />
          {/* Short black hair with a straight fringe */}
          <polygon points="21.5,25 22.5,12.5 32,9.5 41.5,12.5 42.5,25 39.4,19.8 35,18 32,18.4 29,18 24.6,19.8" fill="#131419" />
          <polygon points="25,15 32,11 38,14.5 32,15.5" fill="#272c35" />
          {/* Calm narrow eyes */}
          <rect x="25.8" y="24.8" width="4.4" height="1.9" fill="#f4f2ee" />
          <rect x="33.8" y="24.8" width="4.4" height="1.9" fill="#f4f2ee" />
          <rect x="26.9" y="24.8" width="2.4" height="1.9" fill="#3b414a" />
          <rect x="34.7" y="24.8" width="2.4" height="1.9" fill="#3b414a" />
          <line x1="25.5" y1="23.2" x2="30.2" y2="23.2" stroke="#121419" strokeWidth="1.05" />
          <line x1="33.8" y1="23.2" x2="38.5" y2="23.2" stroke="#121419" strokeWidth="1.05" />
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
          {/* Long black locs falling behind the shoulders */}
          <path d="M40 28Q49 38 46 58M42 29Q51 40 50 60M39 30Q45 41 42 58" fill="none" stroke="#0e0f13" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M44 32Q50 42 49 57" fill="none" stroke="#232632" strokeWidth="0.9" strokeLinecap="round" />
          {/* Neck */}
          <rect x="28.6" y="33" width="6.8" height="5.5" fill="#5c3827" />
          {/* Cream puff-sleeve blouse */}
          <ellipse cx="17.4" cy="45" rx="6.2" ry="6.8" fill="#efe4cd" />
          <ellipse cx="46.6" cy="45" rx="6.2" ry="6.8" fill="#efe4cd" />
          <path d="M15 50Q17 52 20 50M44 50Q47 52 50 50" fill="none" stroke="#d6c5a6" strokeWidth="1.1" />
          <path d="M24 39H40L42 64H22Z" fill="#efe4cd" />
          <path d="M33 39H40L42 64H33Z" fill="#d6c5a6" />
          {/* Gold necklace over the neckline */}
          <polyline points="27,39.5 32,43.5 37,39.5" fill="none" stroke="#f3d98a" strokeWidth="0.9" />
          <circle cx="32" cy="43.8" r="1" fill="#d9b45a" />
          {/* Fitted black corset vest with sweetheart neckline and gold buttons */}
          <path d="M23.6 38.5L28.5 41.4L29.7 40.2L32 42L34.3 40.2L35.5 41.4L40.4 38.5L41 64H23Z" fill="#1c1d24" />
          <path d="M33 42H40.4L41 64H33Z" fill="#131419" />
          <line x1="29" y1="42" x2="29.2" y2="62" stroke="#efe4cd" strokeWidth="0.4" opacity="0.18" />
          <line x1="35" y1="42" x2="34.8" y2="62" stroke="#efe4cd" strokeWidth="0.4" opacity="0.18" />
          <circle cx="32" cy="46" r="1.1" fill="#d9b45a" /><circle cx="32" cy="49.4" r="1.1" fill="#d9b45a" /><circle cx="32" cy="52.8" r="1.1" fill="#d9b45a" /><circle cx="32" cy="56.2" r="1.1" fill="#d9b45a" />
          {/* Gold chain belt with hanging loop */}
          <path d="M23.5 57Q32 59.2 40.5 57" fill="none" stroke="#d9b45a" strokeWidth="1.6" />
          <path d="M29 58.4Q27 61 29.4 63" fill="none" stroke="#f3d98a" strokeWidth="1.1" />
          <circle cx="29.4" cy="63" r="1" fill="#f3d98a" />
          {/* Gold embroidered hem */}
          <path d="M22.6 62.6H41.4" stroke="#d9b45a" strokeWidth="1.2" />
          {/* Dark-skinned face with lit and shaded facet */}
          <polygon points="32,13.5 40.2,19.5 40.8,27 37.8,33.5 32,37 26.2,33.5 23.2,27 23.8,19.5" fill="#7a4d38" />
          <polygon points="34.5,21 40.8,27 37.8,33.5 32,37 33.2,28.5" fill="#5c3827" />
          {/* Black locs crown with centre part and high ponytail knot */}
          <polygon points="20.8,30 21.8,14.5 32,10.5 42.2,14.5 43.2,29.5 39,20.5 33,17.8 25.8,20.5 23.8,28" fill="#0e0f13" />
          <path d="M25 16.2Q29 13 32 12M39 16.2Q35 13 32 12M32 13V19.5" fill="none" stroke="#232632" strokeWidth="0.9" />
          <ellipse cx="33.2" cy="11.6" rx="3.2" ry="2.6" fill="#232632" />
          <ellipse cx="33.6" cy="11.9" rx="1.7" ry="1.3" fill="#0e0f13" />
          {/* Gold hoop earrings */}
          <ellipse cx="22.4" cy="29" rx="2" ry="2.6" fill="none" stroke="#d9b45a" strokeWidth="1.3" />
          <ellipse cx="41.6" cy="29" rx="2" ry="2.6" fill="none" stroke="#d9b45a" strokeWidth="1.3" />
          {/* Eyes: sclera, dark iris, catchlight, brows */}
          <rect x="26" y="24.2" width="4.2" height="2.4" fill="#faf6ee" />
          <rect x="33.8" y="24.2" width="4.2" height="2.4" fill="#faf6ee" />
          <rect x="26.9" y="24.2" width="2.5" height="2.4" fill="#2b1c15" />
          <rect x="34.6" y="24.2" width="2.5" height="2.4" fill="#2b1c15" />
          <rect x="27.3" y="24.5" width="0.9" height="0.9" fill="#fff" />
          <rect x="35" y="24.5" width="0.9" height="0.9" fill="#fff" />
          <line x1="25.6" y1="22.5" x2="30.2" y2="22.8" stroke="#111218" strokeWidth="1.05" />
          <line x1="33.8" y1="22.8" x2="38.4" y2="22.5" stroke="#111218" strokeWidth="1.05" />
          <line x1="29.6" y1="32.4" x2="34.6" y2="32.1" stroke="#5a2e24" strokeWidth="1.2" />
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
          {/* Royal-blue off-the-shoulder gown with gold trim and hem (canon: gown) */}
          <path d="M14 64L20 40H44L50 64Z" fill="#1d3f9e" />
          <path d="M34 40H44L50 64H34Z" fill="#15307a" />
          <line x1="20" y1="40" x2="44" y2="40" stroke="#e2c15e" strokeWidth="1.6" />
          {/* Gold chain belt */}
          <path d="M21 57Q32 59.4 43 57" fill="none" stroke="#e2c15e" strokeWidth="1.6" />
          <path d="M29 58.4Q27 61 29.4 63" fill="none" stroke="#f3d98a" strokeWidth="1.1" />
          <line x1="20.4" y1="62.4" x2="43.6" y2="62.4" stroke="#e2c15e" strokeWidth="1.3" />
          {/* Long wavy deep-blue hair falling behind the shoulders */}
          <path d="M22 32Q13 44 16 62M24 30Q16 40 20 58M42 32Q51 44 48 62M40 30Q48 40 44 58" fill="none" stroke="#1b2f63" strokeWidth="4" strokeLinecap="round" />
          <path d="M18 40Q15 48 17 58M46 40Q49 48 47 58" fill="none" stroke="#2b4b9a" strokeWidth="1" strokeLinecap="round" />
          {/* Bare dark shoulders and neck */}
          <rect x="27.4" y="33.5" width="9.2" height="7" fill="#7a4d38" />
          <path d="M17 41Q22 37.6 26.6 40.6L26 43.4Q21 41.6 16.4 43.6Z" fill="#7a4d38" />
          <path d="M47 41Q42 37.6 37.4 40.6L38 43.4Q43 41.6 47.6 43.6Z" fill="#7a4d38" />
          {/* Gold earrings, necklace and bracelets */}
          <circle cx="22.4" cy="32.4" r="1.7" fill="none" stroke="#e2c15e" strokeWidth="1.2" />
          <circle cx="41.6" cy="32.4" r="1.7" fill="none" stroke="#e2c15e" strokeWidth="1.2" />
          <path d="M27 39.6Q32 43.8 37 39.6" fill="none" stroke="#f3d98a" strokeWidth="1" />
          <circle cx="32" cy="43.6" r="1.2" fill="#e2c15e" />
          {/* Dark-skinned face with lit and shaded facet (canon: dark skin) */}
          <polygon points="32,14.6 40,20.4 40.6,27.4 37.6,33.6 32,37 26.4,33.6 23.4,27.4 24,20.4" fill="#8a5a3e" />
          <polygon points="34.5,21.6 40.6,27.4 37.6,33.6 32,37 33.2,28.8" fill="#6b4330" />
          {/* Deep-blue hair crown with a centre part and framing waves */}
          <polygon points="20.5,29 21.5,14 32,9.2 42.5,14 43.5,29 38.5,19.5 32,16.4 25.5,19.5" fill="#203a73" />
          <polygon points="23,15.8 32,10.6 38,13.6 32,16.4" fill="#2f53a0" />
          {/* Striking golden eyes */}
          <rect x="25.6" y="24.2" width="4.8" height="2.6" fill="#ecc24d" />
          <rect x="33.6" y="24.2" width="4.8" height="2.6" fill="#ecc24d" />
          <rect x="27.3" y="24.6" width="1.2" height="1.8" fill="#3a2706" />
          <rect x="35.3" y="24.6" width="1.2" height="1.8" fill="#3a2706" />
          <rect x="26.5" y="24.5" width="0.9" height="0.9" fill="#fff9db" />
          <rect x="34.5" y="24.5" width="0.9" height="0.9" fill="#fff9db" />
          <line x1="29.5" y1="32.4" x2="34.5" y2="32.4" stroke="#4a2c20" strokeWidth="1.05" />
        </>
      )}

      {id === 'myrin' && (
        <>
          <rect width="64" height="64" fill="#1b1917" />
          {/* Broad wolf shoulders in a brown hooded cloak (canon: wolf, not human) */}
          <path d="M6 64L12 38H52L58 64Z" fill="#4a3a2e" />
          <polygon points="8,41 18,35 46,35 56,41 50,53 14,53" fill="#5c4736" />
          <polygon points="18,39 32,42 32,59 21,62" fill="#3b2c20" />
          <polygon points="46,39 32,42 32,59 43,62" fill="#46342a" />
          {/* Pointed wolf ears (left ear subtly notched) */}
          <polygon points="18,23 17,7 22,12 24,10 29,17" fill="#3d3733" />
          <polygon points="46,23 47,7 35,17" fill="#3d3733" />
          <polygon points="20,20 19.6,10.5 26,17" fill="#5a524b" />
          <polygon points="44,20 44.4,10.5 38,17" fill="#5a524b" />
          {/* Dark grey furred wolf head */}
          <polygon points="32,13 45,21 47,30 41,38 32,42 23,38 17,30 19,21" fill="#4f4842" />
          <polygon points="35,19 45,21 47,30 41,38 32,42 35,30" fill="#403a35" />
          {/* Lighter grey muzzle, cheek ruff and nose */}
          <polygon points="25.5,28.5 38.5,28.5 36.8,39.5 32,42 27.2,39.5" fill="#7d766e" />
          <polygon points="29,34.5 35,34.5 32,37.8" fill="#191615" />
          <polygon points="18,31 24,33 22.5,38 18.8,35.6" fill="#6c655e" />
          <polygon points="46,31 40,33 41.5,38 45.2,35.6" fill="#605a54" />
          {/* Old diagonal scars */}
          <line x1="22.5" y1="20" x2="28.2" y2="29.5" stroke="#9c8679" strokeWidth="1.5" />
          <line x1="39" y1="32" x2="43.5" y2="35" stroke="#8c776b" strokeWidth="1.1" />
          {/* Amber-yellow wolf eyes */}
          <polygon points="22.8,26.4 28.6,24.8 28.2,27.8 23.6,28.2" fill="#f0b63c" />
          <polygon points="35.4,24.8 41.2,26.4 40.4,28.2 35.8,27.8" fill="#f0b63c" />
          <rect x="25.4" y="25.4" width="1.5" height="2.4" rx="0.5" fill="#231a0d" />
          <rect x="37.1" y="25.4" width="1.5" height="2.4" rx="0.5" fill="#231a0d" />
          <rect x="25.7" y="25.7" width="0.7" height="0.7" fill="#fff7d6" />
          <rect x="37.4" y="25.7" width="0.7" height="0.7" fill="#fff7d6" />
          {/* Heavy tired brows */}
          <line x1="22.5" y1="24" x2="29" y2="23.4" stroke="#24201d" strokeWidth="1.6" />
          <line x1="35" y1="23.4" x2="41.5" y2="24" stroke="#24201d" strokeWidth="1.6" />
        </>
      )}

      {id === 'milo' && (
        <>
          <rect width="64" height="64" fill="#161f22" />
          {/* Subtle exchange arcs */}
          <path d="M12 36A21 21 0 0 1 28 11" fill="none" stroke="#89e0b8" strokeWidth="1" opacity="0.4" />
          <path d="M52 28A21 21 0 0 1 36 53" fill="none" stroke="#c9a68b" strokeWidth="1" opacity="0.36" />
          {/* Dark under-shirt, white cropped jacket and dark shoulder straps (no goggles) */}
          <path d="M18 64L22 41H42L46 64Z" fill="#3a464f" />
          <rect x="28.5" y="42" width="7" height="16" fill="#cfd8dc" />
          <path d="M20 64L23.5 40H28L26 56H20Z" fill="#e9e8e2" />
          <path d="M44 64L40.5 40H36L38 56H44Z" fill="#d3d2cc" />
          <rect x="27.4" y="41" width="3" height="17" fill="#2f3a42" />
          <rect x="35.6" y="41" width="3" height="17" fill="#2f3a42" />
          <rect x="26.4" y="40.6" width="4.4" height="2.4" fill="#4a5761" />
          <rect x="35.2" y="40.6" width="4.4" height="2.4" fill="#4a5761" />
          <rect x="28.8" y="36" width="6.4" height="6" fill="#c3c8ca" />
          <line x1="28.5" y1="39.2" x2="35.5" y2="39.2" stroke="#6f7e87" strokeWidth="1.1" />
          <polygon points="32,16.5 40.2,22 40.6,29.5 37.6,35.5 32,38.8 26.4,35.5 23.4,29.5 23.8,22" fill="#e6e4de" />
          <polygon points="34.5,24 40.5,27 37.6,33.5 32,37 33.2,28.5" fill="#c9cecf" />
          {/* Subtle mechanical panel seams on the cheeks */}
          <line x1="23.8" y1="30" x2="27.8" y2="31.4" stroke="#75848c" strokeWidth="0.9" />
          <line x1="40.2" y1="30" x2="36.2" y2="31.4" stroke="#75848c" strokeWidth="0.9" />
          {/* Dark hair with no goggles on the head */}
          <polygon points="22.4,25.5 23.8,16 32,13 40.2,16 41.6,25.5 32,20.5" fill="#4a555e" />
          {/* Bright blue glowing eyes */}
          <rect x="26.2" y="26.2" width="4.2" height="2.8" fill="#74cfff" />
          <rect x="33.6" y="26.2" width="4.2" height="2.8" fill="#74cfff" />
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
          {/* Cream rolled-sleeve shirt under dark bib overalls with paint stains. No bow or arrow. */}
          <path d="M15 64L20 39H42L47 64Z" fill="#e6dcc8" />
          <path d="M21 64L22.5 41H41.5L43 64Z" fill="#2f3a44" />
          <rect x="24.4" y="40" width="3.2" height="12" fill="#2f3a44" />
          <rect x="36.4" y="40" width="3.2" height="12" fill="#26303a" />
          <rect x="27.5" y="40" width="7" height="6" fill="#e6dcc8" />
          <circle cx="22.5" cy="49" r="2.1" fill="#c97b63" />
          <circle cx="38.5" cy="54" r="1.8" fill="#e0b263" />
          <circle cx="33" cy="58" r="1.6" fill="#c97b63" opacity="0.8" />
          <rect x="28" y="34.5" width="6.2" height="5" fill="#d1b69f" />
          <polygon points="31,15.5 39.5,21.5 40,28.5 37,34.5 31,37.8 25,34.5 22,28.5 22.5,21.5" fill="#ecd5c0" />
          <polygon points="33.5,23 40,28.5 37,34.5 31,37.8 32.2,30" fill="#d1b69f" />
          {/* Short dark bob */}
          <polygon points="20.5,28 21.5,14.5 31,11.5 40.5,14.5 41.8,28 36.5,20.5 29.5,19 24.5,21.5" fill="#2a2220" />
          {/* Blue eyes */}
          <rect x="25.5" y="25.5" width="4" height="2.5" fill="#f7f4ee" />
          <rect x="32.5" y="25.5" width="4" height="2.5" fill="#f7f4ee" />
          <rect x="26.4" y="25.5" width="2.3" height="2.5" fill="#3d6fa8" />
          <rect x="33.3" y="25.5" width="2.3" height="2.5" fill="#3d6fa8" />
          <circle cx="36.2" cy="30.8" r="1.4" fill="#c97b63" opacity="0.78" />
          {/* Paint-stained hand and small sketchbook (no bow) */}
          <rect x="41" y="45" width="8.5" height="10.5" fill="#e9e2d2" stroke="#4a3f3a" strokeWidth="1" />
          <line x1="43" y1="48" x2="47.5" y2="48" stroke="#8a7f72" strokeWidth="0.8" />
          <line x1="43" y1="50.6" x2="47.5" y2="50.6" stroke="#8a7f72" strokeWidth="0.8" />
          <circle cx="42.5" cy="55" r="2.8" fill="#ecd5c0" />
          <circle cx="42.8" cy="55.4" r="1.3" fill="#c97b63" />
        </>
      )}

      {id === 'caroline' && (
        <>
          <rect width="64" height="64" fill="#1b1a18" />
          {/* Brown cardigan and shawl over a grey-teal top, long tan skirt */}
          <path d="M13 64L19 39H45L51 64Z" fill="#b89b72" />
          <path d="M15 59L19 39H45L49 59Z" fill="#6b4a35" />
          <polygon points="27,39 32,36.5 37,39 35.5,59 28.5,59" fill="#6f8a86" />
          <polygon points="15,41 24,37 32,39 40,37 49,41 44,47 32,44 20,47" fill="#7d5a42" />
          {/* Brown shoulder bag with strap across the chest */}
          <line x1="20" y1="42" x2="44" y2="58" stroke="#4a3222" strokeWidth="2.2" />
          <rect x="40" y="52" width="11" height="10" rx="1.5" fill="#7a5334" stroke="#4a3222" strokeWidth="1" />
          <path d="M40.6 54.4Q45.5 51.6 50.4 54.4" fill="none" stroke="#4a3222" strokeWidth="1" />
          {/* White hair pulled back */}
          <polygon points="19.5,30 20.5,15.5 32,10.5 43.5,15.5 44.5,30 40,21 32,17.5 24,21" fill="#dcd9d1" />
          <ellipse cx="32" cy="11.4" rx="6" ry="3" fill="#c9c5bb" />
          <rect x="28.5" y="34" width="7" height="5" fill="#b39982" />
          <polygon points="32,15 40.5,21 41,28 38,34.2 32,37.8 26,34.2 23,28 23.5,21" fill="#cfb69f" />
          <polygon points="34.5,22 41,28 38,34.2 32,37.8 33.2,29.5" fill="#b59a84" />
          {/* Simple necklace at the collar */}
          <path d="M27.8 39.4Q32 43 36.2 39.4" fill="none" stroke="#c9b78e" strokeWidth="0.9" />
          <circle cx="32" cy="43.2" r="1.1" fill="#b7d6d0" />
          {/* Deep-set calm eyes & gentle weathered lines */}
          <rect x="25.6" y="24.8" width="4.4" height="2.0" fill="#ebe7e0" />
          <rect x="34" y="24.8" width="4.4" height="2.0" fill="#ebe7e0" />
          <rect x="26.7" y="24.8" width="2.4" height="2.0" fill="#2b2724" />
          <rect x="34.9" y="24.8" width="2.4" height="2.0" fill="#2b2724" />
          <line x1="25.3" y1="23.2" x2="30" y2="23.2" stroke="#9e998f" strokeWidth="1.2" />
          <line x1="34" y1="23.2" x2="38.7" y2="23.2" stroke="#9e998f" strokeWidth="1.2" />
          <path d="M26.5 29.5L28 32.5M37.5 29.5L36 32.5" stroke="#856b56" strokeWidth="0.8" opacity="0.55" />
          <line x1="29.2" y1="33.2" x2="34.8" y2="33.2" stroke="#5c4b3f" strokeWidth="1.15" />
          {/* Wrinkled hand holding a dark walking stick */}
          <line x1="53" y1="43" x2="54.5" y2="64" stroke="#2e241c" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M49.5 44Q53 40.5 56.5 44" fill="none" stroke="#2e241c" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="52.4" cy="44.4" r="3" fill="#cfb69f" />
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
