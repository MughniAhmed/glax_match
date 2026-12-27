import React from 'react';
import {
  AchievementBadgeId,
  AchievementTier,
  TIER_META,
} from '../game/achievements';

interface CosmicBadgeIconProps {
  id: AchievementBadgeId;
  tier: AchievementTier;
  accentHex: string;
  secondaryHex: string;
  unlocked: boolean;
  className?: string;
}

/**
 * Custom hexagonal orbital badge emblem SVG tailored to each cosmic achievement.
 */
export const CosmicBadgeIcon: React.FC<CosmicBadgeIconProps> = ({
  id,
  tier,
  accentHex,
  secondaryHex,
  unlocked,
  className = 'w-14 h-14',
}) => {
  const tierMeta = TIER_META[tier];
  const uid = `badge-${id}-${unlocked ? 'u' : 'l'}`;
  const bezelStart = unlocked ? tierMeta.colorHex : '#475569';
  const bezelEnd = unlocked ? tierMeta.ringHex : '#1e293b';
  const coreStart = unlocked ? accentHex : '#334155';
  const coreEnd = unlocked ? secondaryHex : '#64748b';

  const renderGlyph = () => {
    switch (id) {
      case 'first-spark':
        return (
          <path
            d="M32 15 L35.5 27.5 L48 31 L35.5 34.5 L32 47 L28.5 34.5 L16 31 L28.5 27.5 Z"
            fill={`url(#${uid}-glyph)`}
          />
        );
      case 'star-harvester':
        return (
          <g fill={`url(#${uid}-glyph)`}>
            <path d="M32 14 L36 25 L47 25 L38 32 L41 44 L32 37 L23 44 L26 32 L17 25 L28 25 Z" />
            <circle cx="46" cy="18" r="2.2" />
            <circle cx="18" cy="42" r="1.8" />
          </g>
        );
      case 'nebula-sweeper':
        return (
          <g>
            <ellipse
              cx="32"
              cy="32"
              rx="18"
              ry="7.5"
              transform="rotate(-24 32 32)"
              fill="none"
              stroke={unlocked ? secondaryHex : '#64748b'}
              strokeWidth="2.8"
            />
            <path
              d="M32 14 L35.8 26.2 L48 30 L35.8 33.8 L32 46 L28.2 33.8 L16 30 L28.2 26.2 Z"
              fill={`url(#${uid}-glyph)`}
            />
            <circle cx="46" cy="21" r="2.2" fill={unlocked ? '#ffffff' : '#64748b'} />
          </g>
        );
      case 'supernova-sweeper':
        return (
          <g>
            <circle cx="32" cy="32" r="16" fill="none" stroke={unlocked ? secondaryHex : '#64748b'} strokeWidth="1.6" strokeDasharray="3 3" />
            <path
              d="M32 11 L36.5 24 L49 18 L40 29 L52 32 L40 35 L49 46 L36.5 40 L32 53 L27.5 40 L15 46 L24 35 L12 32 L24 29 L15 18 L27.5 24 Z"
              fill={`url(#${uid}-glyph)`}
            />
            <circle cx="32" cy="32" r="5" fill={unlocked ? '#ffffff' : '#475569'} />
          </g>
        );
      case 'glacier-breaker':
        return (
          <g stroke={unlocked ? '#ffffff' : '#475569'} strokeWidth="1.3" strokeLinejoin="round">
            <polygon points="32,14 45,25 40,46 24,46 19,25" fill={`url(#${uid}-glyph)`} />
            <path d="M32 14 L32 46 M19 25 L45 25 M24 46 L32 25 L40 46" fill="none" opacity="0.7" />
          </g>
        );
      case 'cargo-salvager':
        return (
          <g>
            <rect
              x="19"
              y="19"
              width="26"
              height="26"
              rx="4"
              fill={`url(#${uid}-glyph)`}
              stroke={unlocked ? '#fef3c7' : '#475569'}
              strokeWidth="2"
            />
            <path
              d="M19 28 H45 M28 19 V45 M24 36 L40 24"
              stroke={unlocked ? '#0b1126' : '#1e293b'}
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.72"
            />
          </g>
        );
      case 'first-landing':
        return (
          <g>
            <path
              d="M15 43 Q32 33 49 43"
              fill="none"
              stroke={unlocked ? secondaryHex : '#64748b'}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path d="M27 16 V40" stroke={unlocked ? '#f8fafc' : '#64748b'} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M27 17 L44 22 L27 28 Z" fill={`url(#${uid}-glyph)`} />
          </g>
        );
      case 'classic-five':
        return (
          <g fill={`url(#${uid}-glyph)`}>
            <circle cx="32" cy="32" r="9" />
            <ellipse
              cx="32"
              cy="32"
              rx="18"
              ry="7"
              transform="rotate(-18 32 32)"
              fill="none"
              stroke={unlocked ? secondaryHex : '#64748b'}
              strokeWidth="2.2"
            />
            <circle cx="17" cy="21" r="2.6" />
            <circle cx="47" cy="21" r="2.2" />
            <circle cx="20" cy="44" r="2.2" />
            <circle cx="46" cy="43" r="2.6" />
          </g>
        );
      case 'galaxy-voyager':
        return (
          <g>
            <path
              d="M32 32 C32 23, 44 21, 47 29 C50 38, 36 47, 25 43 C15 39, 14 25, 25 19 C33 15, 44 17, 48 23"
              fill="none"
              stroke={`url(#${uid}-glyph)`}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle cx="32" cy="32" r="5" fill={unlocked ? '#ffffff' : '#64748b'} />
          </g>
        );
      case 'star-collector':
        return (
          <g fill={`url(#${uid}-glyph)`}>
            <path d="M32 15 L35.2 23.6 L44.2 24.2 L37.2 30.1 L39.6 39 L32 34.1 L24.4 39 L26.8 30.1 L19.8 24.2 L28.8 23.6 Z" />
            <path d="M18 44 L19.5 47 L22.5 47.5 L20.2 49.5 L21 52 L18 50.5 L15 52 L15.8 49.5 L13.5 47.5 L16.5 47 Z" opacity="0.85" />
            <path d="M46 44 L47.5 47 L50.5 47.5 L48.2 49.5 L49 52 L46 50.5 L43 52 L43.8 49.5 L41.5 47.5 L44.5 47 Z" opacity="0.85" />
          </g>
        );
      case 'constellation-ace':
        return (
          <g>
            <path
              d="M17 38 L27 22 L38 28 L47 17 M27 22 L34 42 L47 36"
              fill="none"
              stroke={unlocked ? secondaryHex : '#64748b'}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.85"
            />
            {[
              [17, 38],
              [27, 22],
              [38, 28],
              [47, 17],
              [34, 42],
              [47, 36],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r={i === 1 ? 4.2 : 3} fill={`url(#${uid}-glyph)`} />
            ))}
          </g>
        );
      case 'astral-perfection':
        return (
          <g>
            <circle cx="32" cy="34" r="10.5" fill={`url(#${uid}-glyph)`} />
            <ellipse
              cx="32"
              cy="34"
              rx="19"
              ry="6"
              transform="rotate(-14 32 34)"
              fill="none"
              stroke={unlocked ? '#fef08a' : '#64748b'}
              strokeWidth="2.4"
            />
            <path
              d="M21 20 L24 14 L29 19 L32 11 L35 19 L40 14 L43 20 Z"
              fill={unlocked ? '#fde047' : '#64748b'}
              stroke={unlocked ? '#0b1126' : '#1e293b'}
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </g>
        );
      case 'chain-igniter':
        return (
          <path
            d="M36 13 L19 34 H31 L27 51 L45 28 H33 Z"
            fill={`url(#${uid}-glyph)`}
            stroke={unlocked ? '#fff1f2' : '#475569'}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        );
      case 'orbital-tactician':
        return (
          <g fill="none" stroke={`url(#${uid}-glyph)`} strokeWidth="2.6">
            <circle cx="32" cy="32" r="12" />
            <circle cx="32" cy="32" r="4.5" fill={`url(#${uid}-glyph)`} />
            <path d="M32 13 V20 M32 44 V51 M13 32 H20 M44 32 H51" strokeLinecap="round" />
          </g>
        );
      case 'apex-navigator':
        return (
          <g>
            <path
              d="M32 12 L39 28 L50 32 L39 36 L32 52 L25 36 L14 32 L25 28 Z"
              fill={`url(#${uid}-glyph)`}
            />
            <path d="M32 22 L35 32 L32 42 L29 32 Z" fill={unlocked ? '#0b1126' : '#1e293b'} opacity="0.55" />
          </g>
        );
      case 'daily-vanguard':
        return (
          <g>
            <circle cx="32" cy="32" r="10" fill={`url(#${uid}-glyph)`} />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="32"
                y1="14"
                x2="32"
                y2="18.5"
                stroke={unlocked ? secondaryHex : '#64748b'}
                strokeWidth="2.8"
                strokeLinecap="round"
                transform={`rotate(${deg} 32 32)`}
              />
            ))}
          </g>
        );
      case 'comet-streak':
        return (
          <g>
            <path
              d="M15 47 Q24 31 38 22"
              fill="none"
              stroke={unlocked ? secondaryHex : '#64748b'}
              strokeWidth="4.2"
              strokeLinecap="round"
              opacity="0.7"
            />
            <path
              d="M19 49 Q29 37 42 26"
              fill="none"
              stroke={`url(#${uid}-glyph)`}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx="42" cy="22" r="7.5" fill={`url(#${uid}-glyph)`} stroke={unlocked ? '#fffbeb' : '#475569'} strokeWidth="1.4" />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} ${unlocked ? '' : 'opacity-65 grayscale-[0.55]'}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-bezel`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={bezelStart} />
          <stop offset="100%" stopColor={bezelEnd} />
        </linearGradient>
        <radialGradient id={`${uid}-bg`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor={unlocked ? '#1e2d5c' : '#151f38'} />
          <stop offset="100%" stopColor="#090f22" />
        </radialGradient>
        <linearGradient id={`${uid}-glyph`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={coreEnd} />
          <stop offset="100%" stopColor={coreStart} />
        </linearGradient>
      </defs>

      {/* Outer Hexagonal Medallion Bezel */}
      <polygon
        points="32,3 57,17.5 57,46.5 32,61 7,46.5 7,17.5"
        fill={`url(#${uid}-bezel)`}
        stroke="#080d1e"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Inner recessed enamel face */}
      <polygon
        points="32,7.5 52.5,19.5 52.5,44.5 32,56.5 11.5,44.5 11.5,19.5"
        fill={`url(#${uid}-bg)`}
        stroke={unlocked ? 'rgba(255,255,255,0.2)' : 'rgba(148,163,184,0.14)'}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Subtle specular sheen on unlocked badges */}
      {unlocked && (
        <path
          d="M14 21 L32 10.5 L50 21 L32 25 Z"
          fill="rgba(255,255,255,0.08)"
        />
      )}

      {renderGlyph()}
    </svg>
  );
};
