import React from 'react';
import { PlanetAlienDesign, getAlienForWorld } from '../game/aliens';

interface AlienCreatureProps {
  worldNumber: number;
  baseHue?: number;
  design?: PlanetAlienDesign;
  className?: string;
  animate?: boolean;
}

/**
 * Playful vector alien creature mascot procedurally composed from each planet's unique trait DNA.
 */
export const AlienCreature: React.FC<AlienCreatureProps> = ({
  worldNumber,
  baseHue = 210,
  design: providedDesign,
  className = 'w-14 h-14',
  animate = true,
}) => {
  const d = providedDesign ?? getAlienForWorld(worldNumber, baseHue);
  const gradId = `alien-body-${d.worldNumber}`;
  const bellyId = `alien-belly-${d.worldNumber}`;

  const renderAppendages = () => {
    switch (d.appendage) {
      case 'floppy-ears':
        return (
          <g fill={d.bodyShade} stroke="#0b1126" strokeWidth="2.4" strokeLinejoin="round">
            <ellipse cx="14" cy="40" rx="8" ry="13" transform="rotate(24 14 40)" />
            <ellipse cx="66" cy="40" rx="8" ry="13" transform="rotate(-24 66 40)" />
            <ellipse cx="15" cy="40" rx="4" ry="8" transform="rotate(24 15 40)" fill={d.accentColor} stroke="none" opacity="0.8" />
            <ellipse cx="65" cy="40" rx="4" ry="8" transform="rotate(-24 65 40)" fill={d.accentColor} stroke="none" opacity="0.8" />
          </g>
        );
      case 'moth-wings':
        return (
          <g fill={d.accentColor} fillOpacity="0.82" stroke="#0b1126" strokeWidth="2" strokeLinejoin="round">
            <path d="M22 44 C4 26, 2 50, 20 56 Z" />
            <path d="M58 44 C76 26, 78 50, 60 56 Z" />
            <circle cx="11" cy="43" r="3" fill={d.bellyColor} stroke="none" />
            <circle cx="69" cy="43" r="3" fill={d.bellyColor} stroke="none" />
          </g>
        );
      case 'fin-frills':
        return (
          <g fill={d.accentColor} stroke="#0b1126" strokeWidth="2" strokeLinejoin="round">
            <path d="M22 38 L8 31 L13 42 L6 48 L21 50 Z" />
            <path d="M58 38 L72 31 L67 42 L74 48 L59 50 Z" />
          </g>
        );
      case 'mini-arms':
        return (
          <g fill={d.bodyShade} stroke="#0b1126" strokeWidth="2.4" strokeLinecap="round">
            <path d="M21 50 Q10 47 11 38" fill="none" strokeWidth="5.5" stroke="#0b1126" />
            <path d="M21 50 Q10 47 11 38" fill="none" strokeWidth="3.2" stroke={d.bodyColor} />
            <path d="M59 50 Q70 47 69 38" fill="none" strokeWidth="5.5" stroke="#0b1126" />
            <path d="M59 50 Q70 47 69 38" fill="none" strokeWidth="3.2" stroke={d.bodyColor} />
            <circle cx="11" cy="36" r="3.6" fill={d.accentColor} />
            <circle cx="69" cy="36" r="3.6" fill={d.accentColor} />
          </g>
        );
      case 'floating-orbs':
        return (
          <g>
            <circle cx="10" cy="42" r="5" fill={d.accentColor} stroke="#0b1126" strokeWidth="2" />
            <circle cx="70" cy="42" r="5" fill={d.accentColor} stroke="#0b1126" strokeWidth="2" />
            <circle cx="8.5" cy="40.5" r="1.5" fill="#ffffff" />
            <circle cx="68.5" cy="40.5" r="1.5" fill="#ffffff" />
          </g>
        );
      case 'pointed-ears':
        return (
          <g fill={d.bodyColor} stroke="#0b1126" strokeWidth="2.4" strokeLinejoin="round">
            <path d="M22 36 L8 20 L25 28 Z" />
            <path d="M58 36 L72 20 L55 28 Z" />
            <path d="M20 33 L13 24 L23 29 Z" fill={d.accentColor} stroke="none" />
            <path d="M60 33 L67 24 L57 29 Z" fill={d.accentColor} stroke="none" />
          </g>
        );
      case 'tentacles':
        return (
          <g fill="none" strokeLinecap="round">
            <path d="M26 60 Q22 72 15 69" stroke="#0b1126" strokeWidth="6" />
            <path d="M26 60 Q22 72 15 69" stroke={d.bodyShade} strokeWidth="3.2" />
            <path d="M40 62 Q40 74 36 73" stroke="#0b1126" strokeWidth="6" />
            <path d="M40 62 Q40 74 36 73" stroke={d.accentColor} strokeWidth="3.2" />
            <path d="M54 60 Q58 72 65 69" stroke="#0b1126" strokeWidth="6" />
            <path d="M54 60 Q58 72 65 69" stroke={d.bodyShade} strokeWidth="3.2" />
          </g>
        );
      default:
        return null;
    }
  };

  const renderHeadgear = () => {
    switch (d.headgear) {
      case 'antennae-orb':
        return (
          <g>
            <path d="M32 24 Q25 13 21 10" fill="none" stroke="#0b1126" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M48 24 Q55 13 59 10" fill="none" stroke="#0b1126" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M32 24 Q25 13 21 10" fill="none" stroke={d.bodyShade} strokeWidth="1.8" strokeLinecap="round" />
            <path d="M48 24 Q55 13 59 10" fill="none" stroke={d.bodyShade} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="20" cy="9" r="4.5" fill={d.accentColor} stroke="#0b1126" strokeWidth="2" />
            <circle cx="60" cy="9" r="4.5" fill={d.accentColor} stroke="#0b1126" strokeWidth="2" />
            <circle cx="18.6" cy="7.6" r="1.4" fill="#fff" />
            <circle cx="58.6" cy="7.6" r="1.4" fill="#fff" />
          </g>
        );
      case 'twin-horns':
        return (
          <g fill={d.accentColor} stroke="#0b1126" strokeWidth="2.3" strokeLinejoin="round">
            <path d="M27 25 Q22 10 31 13 Q33 18 33 24 Z" />
            <path d="M53 25 Q58 10 49 13 Q47 18 47 24 Z" />
          </g>
        );
      case 'leaf-sprout':
        return (
          <g stroke="#0b1126" strokeWidth="2" strokeLinejoin="round">
            <path d="M40 24 V13" strokeWidth="3" strokeLinecap="round" fill="none" />
            <ellipse cx="33" cy="12" rx="7" ry="4" transform="rotate(-24 33 12)" fill="#4ade80" />
            <ellipse cx="47" cy="12" rx="7" ry="4" transform="rotate(24 47 12)" fill="#22c55e" />
          </g>
        );
      case 'halo-ring':
        return (
          <ellipse
            cx="40"
            cy="12"
            rx="16"
            ry="4.2"
            fill="none"
            stroke={d.accentColor}
            strokeWidth="3.2"
          />
        );
      case 'crown-fins':
        return (
          <path
            d="M27 24 L25 12 L34 18 L40 8 L46 18 L55 12 L53 24 Z"
            fill={d.accentColor}
            stroke="#0b1126"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        );
      case 'radar-dish':
        return (
          <g stroke="#0b1126" strokeWidth="2" strokeLinecap="round">
            <line x1="40" y1="24" x2="40" y2="12" strokeWidth="3" />
            <path d="M31 11 Q40 19 49 11" fill={d.bellyColor} />
            <circle cx="40" cy="8" r="3" fill={d.accentColor} />
          </g>
        );
      case 'single-plume':
        return (
          <path
            d="M40 24 C36 10, 48 6, 46 15 C45 19, 43 21, 42 24 Z"
            fill={d.accentColor}
            stroke="#0b1126"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        );
      case 'crystal-crest':
        return (
          <g fill={d.accentColor} stroke="#0b1126" strokeWidth="2" strokeLinejoin="round">
            <polygon points="40,6 45,19 40,24 35,19" />
            <polygon points="29,12 34,20 31,24 27,20" fill={d.bellyColor} />
            <polygon points="51,12 53,20 49,24 46,20" fill={d.bellyColor} />
          </g>
        );
      case 'bobbles':
        return (
          <g stroke="#0b1126" strokeWidth="2">
            <circle cx="30" cy="21" r="5" fill={d.accentColor} />
            <circle cx="40" cy="18" r="6" fill={d.bellyColor} />
            <circle cx="50" cy="21" r="5" fill={d.accentColor} />
          </g>
        );
      default:
        return null;
    }
  };

  const renderBody = () => {
    const common = {
      fill: `url(#${gradId})`,
      stroke: '#0b1126',
      strokeWidth: 2.8,
      strokeLinejoin: 'round' as const,
    };
    switch (d.bodyShape) {
      case 'pear':
        return <path d="M40 21 C54 21, 61 36, 62 50 C63 62, 53 67, 40 67 C27 67, 17 62, 18 50 C19 36, 26 21, 40 21 Z" {...common} />;
      case 'mushroom':
        return (
          <g>
            <rect x="28" y="42" width="24" height="24" rx="10" fill={d.bellyColor} stroke="#0b1126" strokeWidth="2.6" />
            <path d="M14 45 C14 25, 66 25, 66 45 C66 49, 14 49, 14 45 Z" {...common} />
          </g>
        );
      case 'saucer':
        return <ellipse cx="40" cy="45" rx="26" ry="20" {...common} />;
      case 'crystal':
        return <path d="M40 19 L59 32 L61 54 L40 67 L19 54 L21 32 Z" {...common} />;
      case 'cloud':
        return <path d="M24 62 C15 62, 13 48, 22 44 C19 31, 30 22, 40 24 C50 22, 61 31, 58 44 C67 48, 65 62, 56 62 Z" {...common} />;
      case 'pebble':
        return <rect x="19" y="23" width="42" height="42" rx="18" {...common} />;
      case 'bell':
        return <path d="M40 20 C56 20, 62 38, 64 60 Q40 67 16 60 C18 38, 24 20, 40 20 Z" {...common} />;
      case 'starling':
        return <path d="M40 18 L51 29 L65 34 L57 49 L59 64 L40 59 L21 64 L23 49 L15 34 L29 29 Z" {...common} />;
      case 'pod':
        return <rect x="22" y="21" width="36" height="45" rx="18" {...common} />;
      default: // blob
        return <path d="M40 20 C58 20, 64 33, 63 50 C62 63, 52 67, 40 67 C28 67, 18 63, 17 50 C16 33, 22 20, 40 20 Z" {...common} />;
    }
  };

  const renderPattern = () => {
    switch (d.pattern) {
      case 'spots':
        return (
          <g fill={d.accentColor} opacity="0.55">
            <circle cx="26" cy="33" r="3" />
            <circle cx="53" cy="34" r="2.6" />
            <circle cx="29" cy="59" r="2.8" />
            <circle cx="51" cy="57" r="3.2" />
          </g>
        );
      case 'stripes':
        return (
          <g fill="none" stroke={d.bodyShade} strokeWidth="2.4" strokeLinecap="round" opacity="0.35">
            <path d="M24 55 Q40 58 56 55" />
            <path d="M27 60 Q40 63 53 60" />
          </g>
        );
      case 'runes':
        return (
          <g fill="none" stroke={d.bellyColor} strokeWidth="1.8" opacity="0.6">
            <path d="M36 58 L40 53 L44 58 L40 62 Z" />
          </g>
        );
      case 'swirl':
        return (
          <circle cx="40" cy="57" r="5" fill="none" stroke={d.accentColor} strokeWidth="2" opacity="0.5" strokeDasharray="4 3" />
        );
      case 'speckles':
        return (
          <g fill={d.bellyColor} opacity="0.65">
            <circle cx="24" cy="40" r="1.4" />
            <circle cx="56" cy="39" r="1.4" />
            <circle cx="32" cy="29" r="1.3" />
            <circle cx="49" cy="28" r="1.3" />
          </g>
        );
      default:
        return (
          <g fill={d.cheekColor} opacity="0.6">
            <ellipse cx="26" cy="48" rx="4.2" ry="2.4" />
            <ellipse cx="54" cy="48" rx="4.2" ry="2.4" />
          </g>
        );
    }
  };

  const renderEyes = () => {
    const whiteEye = (cx: number, cy: number, r: number) => (
      <g key={`${cx}-${cy}`}>
        <circle cx={cx} cy={cy} r={r} fill="#ffffff" stroke="#0b1126" strokeWidth="2" />
        <circle cx={cx + r * 0.12} cy={cy + r * 0.1} r={r * 0.54} fill={d.eyeColor} />
        <circle cx={cx - r * 0.16} cy={cy - r * 0.2} r={r * 0.26} fill="#ffffff" />
      </g>
    );

    switch (d.eyeStyle) {
      case 'cyclops':
        return whiteEye(40, 41, 8.2);
      case 'stacked-duo':
        return (
          <g>
            {whiteEye(40, 35, 5.2)}
            {whiteEye(40, 45, 4.4)}
          </g>
        );
      case 'trio':
        return (
          <g>
            {whiteEye(31, 42, 4.8)}
            {whiteEye(49, 42, 4.8)}
            {whiteEye(40, 34, 4.4)}
          </g>
        );
      case 'quad':
        return (
          <g>
            {whiteEye(32, 38, 3.8)}
            {whiteEye(48, 38, 3.8)}
            {whiteEye(34, 46, 2.8)}
            {whiteEye(46, 46, 2.8)}
          </g>
        );
      case 'visor':
        return (
          <g>
            <rect x="24" y="36" width="32" height="10" rx="5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.8" />
            <circle cx="33" cy="41" r="2.6" fill={d.accentColor} />
            <circle cx="47" cy="41" r="2.6" fill={d.accentColor} />
            <path d="M27 38.5 H38" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
          </g>
        );
      case 'sleepy':
        return (
          <g fill="none" stroke="#0b1126" strokeWidth="2.8" strokeLinecap="round">
            <path d="M28 42 Q32 46 36 42" />
            <path d="M44 42 Q48 46 52 42" />
          </g>
        );
      case 'sparkle':
        return (
          <g>
            {whiteEye(31.5, 41, 5.8)}
            {whiteEye(48.5, 41, 5.8)}
            <circle cx="33.5" cy="43" r="1.2" fill="#fff" />
            <circle cx="50.5" cy="43" r="1.2" fill="#fff" />
          </g>
        );
      default: // wide-duo
        return (
          <g>
            {whiteEye(31, 41, 5.5)}
            {whiteEye(49, 41, 5.5)}
          </g>
        );
    }
  };

  const renderMouth = () => {
    switch (d.mouthStyle) {
      case 'fangs':
        return (
          <g>
            <path d="M34 51 Q40 56 46 51" fill="none" stroke="#0b1126" strokeWidth="2.2" strokeLinecap="round" />
            <polygon points="36,52 38,56 40,52" fill="#fff" />
            <polygon points="40,52 42,56 44,52" fill="#fff" />
          </g>
        );
      case 'tiny-o':
        return <circle cx="40" cy="52" r="2.7" fill="#0b1126" />;
      case 'zigzag':
        return <path d="M34 52 L37 50 L40 53 L43 50 L46 52" fill="none" stroke="#0b1126" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />;
      case 'cat':
        return <path d="M34 51 Q37 54.5 40 51 Q43 54.5 46 51" fill="none" stroke="#0b1126" strokeWidth="2.2" strokeLinecap="round" />;
      case 'grin':
        return (
          <g>
            <path d="M33 50 Q40 59 47 50 Z" fill="#0b1126" />
            <path d="M36 52 Q40 54 44 52" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      default: // smile
        return <path d="M34 50 Q40 56 46 50" fill="none" stroke="#0b1126" strokeWidth="2.3" strokeLinecap="round" />;
    }
  };

  return (
    <svg
      viewBox="0 0 80 80"
      className={`${className} ${animate ? 'anim-float' : ''}`}
      role="img"
      aria-label={`${d.speciesName}, native alien of World ${d.worldNumber}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0%" stopColor={d.bodyColor} />
          <stop offset="100%" stopColor={d.bodyShade} />
        </linearGradient>
        <radialGradient id={bellyId} cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="100%" stopColor={d.bellyColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      {renderAppendages()}
      {renderHeadgear()}
      {renderBody()}
      <ellipse cx="40" cy="36" rx="14" ry="8" fill={`url(#${bellyId})`} />
      {renderPattern()}
      {renderEyes()}
      {renderMouth()}
    </svg>
  );
};
