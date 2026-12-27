import React from 'react';
import { PlanetId } from '../game/types';

/**
 * Bespoke inline SVG title lockup for "glax match".
 */
export const TitleLockup: React.FC<{ className?: string }> = ({ className = 'w-full max-w-[380px]' }) => {
  return (
    <svg viewBox="0 0 420 138" className={className} role="img" aria-label="glax match">
      <defs>
        <linearGradient id="gm-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff4cf" />
          <stop offset="55%" stopColor="#f5be58" />
          <stop offset="100%" stopColor="#c97a16" />
        </linearGradient>
      </defs>
      {/* Orbital emblem above/beside wordmark */}
      <g transform="translate(36, 40)">
        <circle cx="0" cy="0" r="20" fill="#1e2c52" stroke="#f5be58" strokeWidth="3" />
        <circle cx="-5" cy="-5" r="5" fill="#38bdf8" opacity="0.85" />
        <ellipse
          cx="0"
          cy="2"
          rx="32"
          ry="8.5"
          fill="none"
          stroke="#f5be58"
          strokeWidth="3.2"
          transform="rotate(-18 0 2)"
        />
        <circle cx="29" cy="-6" r="4" fill="#fff4cf" />
      </g>

      {/* Main stylized lettering */}
      <text
        x="82"
        y="58"
        fill="url(#gm-gold)"
        fontFamily="Outfit, sans-serif"
        fontWeight="800"
        fontSize="60"
        letterSpacing="-1.5"
        style={{ paintOrder: 'stroke fill' }}
        stroke="#0b1126"
        strokeWidth="6"
        strokeLinejoin="round"
      >
        glax
      </text>
      <text
        x="84"
        y="114"
        fill="#f4efe6"
        fontFamily="Outfit, sans-serif"
        fontWeight="700"
        fontSize="56"
        letterSpacing="1"
        style={{ paintOrder: 'stroke fill' }}
        stroke="#0b1126"
        strokeWidth="6"
        strokeLinejoin="round"
      >
        match
      </text>

      {/* Crisp geometric star diamond accent */}
      <path
        d="M276 80 L282 95 L297 101 L282 107 L276 122 L270 107 L255 101 L270 95 Z"
        fill="#f5be58"
        stroke="#0b1126"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export type PlanetEmblemVariant =
  | 'cratered'
  | 'banded'
  | 'icy'
  | 'ringed'
  | 'crystal'
  | 'dualmoon'
  | 'aurora';

export const PlanetEmblem: React.FC<{
  planetId: PlanetId;
  className?: string;
  emblemStyle?: PlanetEmblemVariant;
  emblemHue?: number;
  isClassic?: boolean;
}> = ({
  planetId,
  className = 'w-14 h-14',
  emblemStyle,
  emblemHue,
  isClassic = true,
}) => {
  // Procedural palette for Worlds 6..999 so every world looks distinct
  if (!isClassic && emblemStyle && typeof emblemHue === 'number') {
    const base = `hsl(${emblemHue}, 58%, 48%)`;
    const light = `hsl(${(emblemHue + 18) % 360}, 78%, 74%)`;
    const dark = `hsl(${(emblemHue + 345) % 360}, 52%, 28%)`;
    const outline = `hsl(${(emblemHue + 345) % 360}, 62%, 14%)`;
    const accent = `hsl(${(emblemHue + 46) % 360}, 86%, 72%)`;

    return (
      <svg viewBox="0 0 72 72" className={className} aria-hidden="true">
        {emblemStyle === 'ringed' && (
          <g>
            <ellipse cx="36" cy="38" rx="33" ry="9" fill="none" stroke={accent} strokeWidth="4.2" transform="rotate(-18 36 38)" />
            <circle cx="36" cy="36" r="20" fill={base} stroke={outline} strokeWidth="3" />
            <path d="M18 31 Q36 25 54 31" fill="none" stroke={light} strokeWidth="4" strokeLinecap="round" opacity="0.72" />
            <path d="M18 42 Q36 37 54 42" fill="none" stroke={dark} strokeWidth="3.5" strokeLinecap="round" opacity="0.58" />
            <path d="M10 47 A33 9 0 0 0 64 29" fill="none" stroke={light} strokeWidth="2.8" strokeLinecap="round" transform="rotate(-18 36 38)" />
          </g>
        )}
        {emblemStyle === 'cratered' && (
          <g>
            <circle cx="36" cy="36" r="24" fill={base} stroke={outline} strokeWidth="3" />
            <circle cx="31" cy="30" r="16" fill={light} opacity="0.42" />
            <circle cx="25" cy="27" r="5" fill={dark} opacity="0.7" />
            <circle cx="44" cy="42" r="6" fill={dark} opacity="0.62" />
            <circle cx="41" cy="23" r="3" fill={dark} opacity="0.55" />
            <path d="M53 25 A24 24 0 0 1 25 58" fill="none" stroke={accent} strokeWidth="2.6" strokeLinecap="round" opacity="0.8" />
          </g>
        )}
        {emblemStyle === 'banded' && (
          <g>
            <circle cx="36" cy="36" r="24" fill={base} stroke={outline} strokeWidth="3" />
            <path d="M15 29 Q36 21 57 31" fill="none" stroke={light} strokeWidth="5" strokeLinecap="round" opacity="0.68" />
            <path d="M14 40 Q36 34 58 42" fill="none" stroke={dark} strokeWidth="5" strokeLinecap="round" opacity="0.62" />
            <path d="M22 50 Q36 46 50 51" fill="none" stroke={accent} strokeWidth="3" strokeLinecap="round" opacity="0.6" />
          </g>
        )}
        {emblemStyle === 'icy' && (
          <g>
            <circle cx="36" cy="36" r="24" fill={base} stroke={outline} strokeWidth="3" />
            <circle cx="32" cy="30" r="16" fill={light} opacity="0.5" />
            <path d="M15 34 L28 28 L42 36 L57 29" fill="none" stroke="#f0f9ff" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M19 46 L35 40 L51 47" fill="none" stroke={dark} strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
          </g>
        )}
        {emblemStyle === 'crystal' && (
          <g>
            <circle cx="36" cy="36" r="24" fill={base} stroke={outline} strokeWidth="3" />
            <circle cx="31" cy="29" r="15" fill={light} opacity="0.45" />
            <path d="M18 28 L26 21 L34 30 L42 19 L50 29" fill="none" stroke={accent} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="24" cy="44" r="3.4" fill={light} opacity="0.88" />
            <circle cx="46" cy="42" r="2.8" fill={accent} opacity="0.88" />
          </g>
        )}
        {emblemStyle === 'dualmoon' && (
          <g>
            <circle cx="34" cy="37" r="21" fill={base} stroke={outline} strokeWidth="3" />
            <circle cx="29" cy="31" r="14" fill={light} opacity="0.4" />
            <circle cx="56" cy="18" r="6" fill={accent} stroke={outline} strokeWidth="2.2" />
            <circle cx="15" cy="17" r="3.8" fill={light} stroke={outline} strokeWidth="1.8" />
            <path d="M16 44 Q34 38 53 45" fill="none" stroke={dark} strokeWidth="3.5" strokeLinecap="round" opacity="0.6" />
          </g>
        )}
        {emblemStyle === 'aurora' && (
          <g>
            <circle cx="36" cy="36" r="23" fill={base} stroke={outline} strokeWidth="3" />
            <path d="M17 24 Q36 10 55 24" fill="none" stroke={accent} strokeWidth="3.5" strokeLinecap="round" opacity="0.9" />
            <path d="M14 36 Q36 28 58 38" fill="none" stroke={light} strokeWidth="3.5" strokeLinecap="round" opacity="0.78" />
            <circle cx="28" cy="47" r="4" fill={dark} opacity="0.55" />
            <circle cx="45" cy="44" r="2.6" fill="#ffffff" opacity="0.78" />
          </g>
        )}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 72 72" className={className} aria-hidden="true">
      {planetId === 'luna' && (
        <g>
          <circle cx="36" cy="36" r="24" fill="#94a3b8" stroke="#0f172a" strokeWidth="3" />
          <circle cx="31" cy="31" r="18" fill="#cbd5e1" opacity="0.6" />
          <circle cx="26" cy="27" r="5" fill="#64748b" opacity="0.7" />
          <circle cx="44" cy="41" r="6.5" fill="#64748b" opacity="0.6" />
          <circle cx="39" cy="23" r="3" fill="#64748b" opacity="0.55" />
          <path d="M52 24 A24 24 0 0 1 26 58" fill="none" stroke="#f5b841" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
        </g>
      )}
      {planetId === 'mars' && (
        <g>
          <circle cx="36" cy="36" r="24" fill="#c2593f" stroke="#2c120d" strokeWidth="3" />
          <path d="M16 30 Q36 22 56 32" fill="none" stroke="#ef8a5e" strokeWidth="5" strokeLinecap="round" opacity="0.75" />
          <path d="M18 44 Q36 38 54 46" fill="none" stroke="#8a3322" strokeWidth="5" strokeLinecap="round" opacity="0.65" />
          <circle cx="27" cy="25" r="4" fill="#fca57c" opacity="0.7" />
        </g>
      )}
      {planetId === 'europa' && (
        <g>
          <circle cx="36" cy="36" r="24" fill="#38bdf8" stroke="#082442" strokeWidth="3" />
          <circle cx="33" cy="31" r="18" fill="#bae6fd" opacity="0.5" />
          <path d="M14 34 L28 28 L42 36 L58 29" fill="none" stroke="#e0f2fe" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M18 46 L34 40 L50 47" fill="none" stroke="#0369a1" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
        </g>
      )}
      {planetId === 'amber' && (
        <g>
          <ellipse cx="36" cy="38" rx="33" ry="9" fill="none" stroke="#f5c063" strokeWidth="4.5" transform="rotate(-18 36 38)" />
          <circle cx="36" cy="36" r="20" fill="#d99338" stroke="#2c1908" strokeWidth="3" />
          <path d="M18 31 Q36 26 54 31" fill="none" stroke="#fde68a" strokeWidth="4" strokeLinecap="round" opacity="0.75" />
          <path d="M18 41 Q36 36 54 41" fill="none" stroke="#92400e" strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
          <path d="M10 47 A33 9 0 0 0 64 29" fill="none" stroke="#fef3c7" strokeWidth="3.2" strokeLinecap="round" transform="rotate(-18 36 38)" />
        </g>
      )}
      {planetId === 'nebula' && (
        <g>
          <circle cx="36" cy="36" r="24" fill="#7c3aed" stroke="#1e1038" strokeWidth="3" />
          <circle cx="32" cy="30" r="16" fill="#c084fc" opacity="0.5" />
          <path d="M18 28 L25 22 L32 30 L39 20 L48 29" fill="none" stroke="#f5d0fe" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="24" cy="44" r="3.5" fill="#f5d0fe" opacity="0.85" />
          <circle cx="46" cy="41" r="2.8" fill="#fbcfe8" opacity="0.85" />
        </g>
      )}
    </svg>
  );
};

export const AstronautPortrait: React.FC<{
  mood: 'idle' | 'happy' | 'alert';
  className?: string;
}> = ({ mood, className = 'w-14 h-14' }) => {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Outer suit ring */}
      <circle cx="32" cy="32" r="29" fill="#f4efe6" stroke="#1e293b" strokeWidth="3" />
      <circle cx="32" cy="32" r="24" fill="#e6a944" stroke="#78350f" strokeWidth="2" />
      {/* Helmet visor */}
      <rect x="13" y="16" width="38" height="32" rx="15" fill="#172554" stroke="#0f172a" strokeWidth="2.5" />
      {/* Eyes / expression */}
      {mood === 'happy' ? (
        <>
          <path d="M21 31 Q25 25 29 31" fill="none" stroke="#fef3c7" strokeWidth="3" strokeLinecap="round" />
          <path d="M35 31 Q39 25 43 31" fill="none" stroke="#fef3c7" strokeWidth="3" strokeLinecap="round" />
          <path d="M26 38 Q32 43 38 38" fill="none" stroke="#f5be58" strokeWidth="2.5" strokeLinecap="round" />
        </>
      ) : mood === 'alert' ? (
        <>
          <circle cx="25" cy="30" r="3.2" fill="#fca5a5" />
          <circle cx="39" cy="30" r="3.2" fill="#fca5a5" />
          <path d="M27 39 Q32 36 37 39" fill="none" stroke="#fca5a5" strokeWidth="2.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="25" cy="30" r="2.8" fill="#fef3c7" />
          <circle cx="39" cy="30" r="2.8" fill="#fef3c7" />
          <path d="M27 38 Q32 41 37 38" fill="none" stroke="#fef3c7" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {/* Visor reflection */}
      <path d="M19 23 Q24 19 31 20" fill="none" stroke="#93c5fd" strokeWidth="2.6" strokeLinecap="round" opacity="0.65" />
    </svg>
  );
};

export const StarIcon: React.FC<{ filled: boolean; className?: string }> = ({
  filled,
  className = 'w-5 h-5',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 2.5 L14.9 8.6 L21.6 9.4 L16.6 14 L17.9 20.6 L12 17.3 L6.1 20.6 L7.4 14 L2.4 9.4 L9.1 8.6 Z"
      fill={filled ? '#f5b841' : 'rgba(244, 239, 230, 0.16)'}
      stroke={filled ? '#451a03' : 'rgba(244, 239, 230, 0.35)'}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);
