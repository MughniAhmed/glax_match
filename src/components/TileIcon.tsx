import React from 'react';
import { BoosterKind, SpecialKind, TILE_META, TileColor } from '../game/types';

interface TileIconProps {
  color: TileColor;
  special?: SpecialKind;
  showSymbol?: boolean;
  className?: string;
}

/**
 * Luminous space-relic SVG icons for all 14 space item types.
 * Every item uses a unified sci-fi enamel / glowing orbital relic art style:
 * dark metallic rim outline, layered radial/linear gradients, glowing energy core,
 * crisp glass specular highlight, and a completely distinct silhouette for instant scanning.
 */
export const TileIcon: React.FC<TileIconProps> = ({
  color,
  special = 'none',
  showSymbol = false,
  className = 'w-full h-full',
}) => {
  const meta = TILE_META[color];

  if (special === 'quantum') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="tile-quantum-core" cx="42%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="35%" stopColor="#bae6fd" />
            <stop offset="72%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#082f49" />
          </radialGradient>
          <linearGradient id="tile-quantum-rim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="50%" stopColor="#e0f2fe" />
            <stop offset="100%" stopColor="#a78bfa" />
          </linearGradient>
        </defs>
        <path
          d="M20 6 H44 L58 20 V44 L44 58 H20 L6 44 V20 Z"
          fill="#0b1224"
          stroke="url(#tile-quantum-rim)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M22 11 H42 L53 22 V42 L42 53 H22 L11 42 V22 Z" fill="#172554" opacity="0.9" />
        <line x1="8" y1="32" x2="56" y2="32" stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="32" y1="8" x2="32" y2="56" stroke="#fde68a" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="32" cy="32" r="14.5" fill="url(#tile-quantum-core)" stroke="#ffffff" strokeWidth="2.4" />
        <circle cx="27.5" cy="26.5" r="3.8" fill="#ffffff" opacity="0.96" />
        <circle cx="19" cy="19" r="3" fill="#f5a623" />
        <circle cx="45" cy="19" r="3" fill="#34d399" />
        <circle cx="45" cy="45" r="3" fill="#fb7185" />
        <circle cx="19" cy="45" r="3" fill="#a78bfa" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="sp-fuel-g" cx="40%" cy="34%" r="68%">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="32%" stopColor="#fde047" />
          <stop offset="72%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </radialGradient>
        <linearGradient id="sp-oxygen-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="40%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0369a1" />
        </linearGradient>
        <linearGradient id="sp-mineral-g" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#f5f3ff" />
          <stop offset="40%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#4c1d95" />
        </linearGradient>
        <radialGradient id="sp-flora-g" cx="38%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#ecfdf5" />
          <stop offset="42%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#065f46" />
        </radialGradient>
        <radialGradient id="sp-beacon-g" cx="45%" cy="38%" r="65%">
          <stop offset="0%" stopColor="#fff1f2" />
          <stop offset="40%" stopColor="#fb7185" />
          <stop offset="100%" stopColor="#9f1239" />
        </radialGradient>
        <radialGradient id="sp-comet-g" cx="36%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="52%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#64748b" />
        </radialGradient>
        <linearGradient id="sp-plasma-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ccfbf1" />
          <stop offset="45%" stopColor="#2dd4bf" />
          <stop offset="100%" stopColor="#0f766e" />
        </linearGradient>
        <radialGradient id="sp-prism-g" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ffedd5" />
          <stop offset="45%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#9a3412" />
        </radialGradient>
        <radialGradient id="sp-saturn-g" cx="36%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#e0e7ff" />
          <stop offset="42%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </radialGradient>
        <linearGradient id="sp-meteor-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="45%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#854d0e" />
        </linearGradient>
        <radialGradient id="sp-pulsar-g" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="35%" stopColor="#f0abfc" />
          <stop offset="75%" stopColor="#d946ef" />
          <stop offset="100%" stopColor="#581c87" />
        </radialGradient>
        <linearGradient id="sp-ufo-hull" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d9f99d" />
          <stop offset="50%" stopColor="#65a30d" />
          <stop offset="100%" stopColor="#1a2e05" />
        </linearGradient>
        <radialGradient id="sp-bh-g" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#020617" />
          <stop offset="56%" stopColor="#0f172a" />
          <stop offset="78%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#fde68a" />
        </radialGradient>
        <linearGradient id="sp-sat-wing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="55%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#0c4a6e" />
        </linearGradient>
      </defs>

      {/* 1. Solar Core — radiant 4-point supernova relic */}
      {color === 'fuel' && (
        <g>
          <path
            d="M32 4 L41.5 22.5 L60 32 L41.5 41.5 L32 60 L22.5 41.5 L4 32 L22.5 22.5 Z"
            fill="url(#sp-fuel-g)"
            stroke="#451a03"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M32 10 L38.5 25.5 L54 32 L38.5 38.5 L32 54 L25.5 38.5 L10 32 L25.5 25.5 Z"
            fill="none"
            stroke="#fef3c7"
            strokeWidth="1.5"
            opacity="0.85"
          />
          <circle cx="32" cy="32" r="8.5" fill="#fffbeb" stroke="#f59e0b" strokeWidth="1.8" />
          <circle cx="29.5" cy="29.5" r="3" fill="#ffffff" />
          <path d="M18 32 L26 26 L32 12 L25 25 Z" fill="#ffffff" opacity="0.65" />
        </g>
      )}

      {/* 2. Cryo Pod — luminous faceted ice hexagon */}
      {color === 'oxygen' && (
        <g>
          <path
            d="M32 5 L54 19.5 V44.5 L32 59 L10 44.5 V19.5 Z"
            fill="url(#sp-oxygen-g)"
            stroke="#082f49"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M32 10 L48.5 21.5 V42.5 L32 54 L15.5 42.5 V21.5 Z"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="1.5"
            opacity="0.7"
          />
          <path d="M32 10 L48.5 21.5 L32 32 L15.5 21.5 Z" fill="#f0f9ff" opacity="0.55" />
          <circle cx="32" cy="32" r="7.5" fill="#0c4a6e" opacity="0.45" />
          <path d="M32 21 L38 32 L32 43 L26 32 Z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.4" />
          <ellipse cx="23" cy="21" rx="4.5" ry="2.2" transform="rotate(-30 23 21)" fill="#ffffff" opacity="0.92" />
        </g>
      )}

      {/* 3. Nebula Shard — floating twin cosmic crystal */}
      {color === 'mineral' && (
        <g>
          <path
            d="M27 5 L43 17 L56 26 L48 53 L23 58 L9 41 L14 18 Z"
            fill="url(#sp-mineral-g)"
            stroke="#1e1b4b"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M27 10 L39 20 L30 46 L14 39 L17 20 Z" fill="#e9d5ff" opacity="0.55" />
          <path d="M27 10 L34 29 L17 20 Z" fill="#ffffff" opacity="0.72" />
          <path d="M40 20 L51 28 L44 50 L30 46 Z" fill="#3b0764" opacity="0.4" />
          <circle cx="24" cy="24" r="3" fill="#ffffff" opacity="0.95" />
          <circle cx="41" cy="36" r="2" fill="#f5d0fe" opacity="0.85" />
        </g>
      )}

      {/* 4. Bio Spore — glowing xenobotanical seed capsule */}
      {color === 'flora' && (
        <g>
          <path
            d="M32 6 C49 10 57 24 54 41 C50.5 53 40 58 32 58 C24 58 13.5 53 10 41 C7 24 15 10 32 6 Z"
            fill="url(#sp-flora-g)"
            stroke="#022c22"
            strokeWidth="3"
          />
          <circle cx="32" cy="35" r="11" fill="#064e3b" opacity="0.4" />
          <path d="M32 14 L32 50" stroke="#d1fae5" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
          <path d="M32 25 L43 19 M32 34 L21 27 M32 41 L42 35" stroke="#a7f3d0" strokeWidth="2.2" strokeLinecap="round" opacity="0.72" />
          <circle cx="32" cy="24" r="3.5" fill="#ecfdf5" />
          <ellipse cx="22" cy="22" rx="4.5" ry="2.2" transform="rotate(-38 22 22)" fill="#ffffff" opacity="0.9" />
        </g>
      )}

      {/* 5. Signal Flare — orbital defense radar octagon */}
      {color === 'beacon' && (
        <g>
          <path
            d="M21 6 H43 L58 21 V43 L43 58 H21 L6 43 V21 Z"
            fill="url(#sp-beacon-g)"
            stroke="#4c0519"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M23.5 11 H40.5 L53 23.5 V40.5 L40.5 53 H23.5 L11 40.5 V23.5 Z"
            fill="none"
            stroke="#fecdd3"
            strokeWidth="1.4"
            opacity="0.72"
          />
          <circle cx="32" cy="32" r="12" fill="#4c0519" opacity="0.5" />
          <circle cx="32" cy="32" r="9.5" fill="#fff1f2" stroke="#fb7185" strokeWidth="2" />
          <circle cx="32" cy="32" r="4.2" fill="#f43f5e" />
          <circle cx="29" cy="29" r="2.2" fill="#ffffff" />
        </g>
      )}

      {/* 6. Moon Pearl — ringed silver astro-orb */}
      {color === 'comet' && (
        <g>
          <ellipse
            cx="32"
            cy="33"
            rx="27"
            ry="7.5"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="4.2"
            transform="rotate(-20 32 33)"
          />
          <circle cx="32" cy="32" r="18" fill="url(#sp-comet-g)" stroke="#0f172a" strokeWidth="3" />
          <circle cx="26" cy="37" r="3.6" fill="#94a3b8" opacity="0.45" />
          <circle cx="39" cy="39" r="2.4" fill="#94a3b8" opacity="0.38" />
          <path
            d="M7 42 A27 7.5 0 0 0 57 24"
            fill="none"
            stroke="#fef3c7"
            strokeWidth="2.8"
            strokeLinecap="round"
            transform="rotate(-20 32 33)"
          />
          <ellipse cx="25" cy="23" rx="5" ry="2.6" transform="rotate(-28 25 23)" fill="#ffffff" opacity="0.95" />
        </g>
      )}

      {/* 7. Plasma Cell — high-voltage quantum reactor cylinder */}
      {color === 'plasma' && (
        <g>
          <rect x="24" y="4" width="16" height="6" rx="2.5" fill="#99f6e4" stroke="#042f2e" strokeWidth="2.2" />
          <rect x="24" y="54" width="16" height="5" rx="2.2" fill="#134e4a" stroke="#042f2e" strokeWidth="2" />
          <rect
            x="16"
            y="8"
            width="32"
            height="48"
            rx="10"
            fill="url(#sp-plasma-g)"
            stroke="#042f2e"
            strokeWidth="3"
          />
          <rect x="21" y="13" width="22" height="38" rx="6" fill="#042f2e" opacity="0.3" />
          <path
            d="M35 16 L23 34 H32 L28 48 L42 29 H33 Z"
            fill="#f0fdfa"
            stroke="#0d9488"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect x="19" y="12" width="5" height="22" rx="2.5" fill="#ffffff" opacity="0.55" />
        </g>
      )}

      {/* 8. Star Prism — faceted solar flare starburst */}
      {color === 'prism' && (
        <g>
          <path
            d="M32 4 L41 18 L57 18.5 L49 32 L57 45.5 L41 46 L32 60 L23 46 L7 45.5 L15 32 L7 18.5 L23 18 Z"
            fill="url(#sp-prism-g)"
            stroke="#431407"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="32" r="10.5" fill="#ffedd5" stroke="#ea580c" strokeWidth="2" />
          <circle cx="32" cy="32" r="4.5" fill="#ffffff" />
          <path d="M25 23 L32 11 L37 22 Z" fill="#ffffff" opacity="0.62" />
        </g>
      )}

      {/* 9. Ring Core — deep sapphire gas giant */}
      {color === 'saturn' && (
        <g>
          <ellipse
            cx="32"
            cy="34"
            rx="27.5"
            ry="8"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="4.5"
            transform="rotate(-24 32 34)"
          />
          <circle cx="32" cy="32" r="16.5" fill="url(#sp-saturn-g)" stroke="#0f172a" strokeWidth="3" />
          <path d="M18 26 Q32 21 46 26" fill="none" stroke="#c7d2fe" strokeWidth="3.2" strokeLinecap="round" opacity="0.72" />
          <path d="M19 37 Q32 42 45 37" fill="none" stroke="#312e81" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
          <path
            d="M7 43 A27.5 8 0 0 0 57 24"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="2.8"
            strokeLinecap="round"
            transform="rotate(-24 32 34)"
          />
          <circle cx="24" cy="23" r="3" fill="#ffffff" opacity="0.92" />
        </g>
      )}

      {/* 10. Gold Meteor — gilded orbital crest shield */}
      {color === 'meteor' && (
        <g>
          <path
            d="M32 5 L55 19 L49 47 L32 59 L15 47 L9 19 Z"
            fill="url(#sp-meteor-g)"
            stroke="#422006"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M32 10 L49 21 L32 31 L15 21 Z" fill="#fef9c3" opacity="0.82" />
          <path d="M32 31 L49 21 L44 44 L32 53 Z" fill="#a16207" opacity="0.38" />
          <circle cx="24" cy="38" r="3.4" fill="#fef9c3" opacity="0.8" />
          <circle cx="38" cy="40" r="2.2" fill="#713f12" opacity="0.55" />
          <path d="M32 13 L45 21" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
        </g>
      )}

      {/* 11. Pulsar Core — twin-jet magenta neutron star (NEW) */}
      {color === 'pulsar' && (
        <g>
          <path d="M32 4 L39 24 L32 32 L25 24 Z" fill="#f0abfc" stroke="#4a044e" strokeWidth="2" strokeLinejoin="round" />
          <path d="M32 60 L39 40 L32 32 L25 40 Z" fill="#f0abfc" stroke="#4a044e" strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="32" cy="32" rx="26" ry="8" fill="none" stroke="#f5d0fe" strokeWidth="3.5" opacity="0.9" />
          <circle cx="32" cy="32" r="15" fill="url(#sp-pulsar-g)" stroke="#3b0764" strokeWidth="3" />
          <circle cx="32" cy="32" r="6" fill="#ffffff" />
          <circle cx="11" cy="32" r="2.6" fill="#ffffff" />
          <circle cx="53" cy="32" r="2.6" fill="#ffffff" />
        </g>
      )}

      {/* 12. Scout Saucer — stylized chrome-lime UFO craft (NEW) */}
      {color === 'ufo' && (
        <g>
          {/* Tractor beam cone hint */}
          <path d="M23 44 L16 57 H48 L41 44 Z" fill="#bef264" opacity="0.32" />
          {/* Cockpit dome */}
          <path
            d="M19 30 C19 16 25 10 32 10 C39 10 45 16 45 30 Z"
            fill="#ecfccb"
            stroke="#1a2e05"
            strokeWidth="3"
          />
          <ellipse cx="27" cy="19" rx="4" ry="2.2" transform="rotate(-24 27 19)" fill="#ffffff" />
          {/* Metallic disc hull */}
          <ellipse
            cx="32"
            cy="35"
            rx="27"
            ry="11"
            fill="url(#sp-ufo-hull)"
            stroke="#1a2e05"
            strokeWidth="3"
          />
          {/* Glowing porthole lights */}
          <circle cx="16" cy="36" r="3" fill="#fef08a" stroke="#1a2e05" strokeWidth="1.2" />
          <circle cx="26.5" cy="39" r="3" fill="#fef08a" stroke="#1a2e05" strokeWidth="1.2" />
          <circle cx="37.5" cy="39" r="3" fill="#fef08a" stroke="#1a2e05" strokeWidth="1.2" />
          <circle cx="48" cy="36" r="3" fill="#fef08a" stroke="#1a2e05" strokeWidth="1.2" />
        </g>
      )}

      {/* 13. Singularity — gold-ringed cosmic black hole (NEW) */}
      {color === 'blackhole' && (
        <g>
          <ellipse
            cx="32"
            cy="32"
            rx="27"
            ry="10"
            fill="none"
            stroke="#fde68a"
            strokeWidth="4.6"
            transform="rotate(-18 32 32)"
          />
          <circle cx="32" cy="32" r="17.5" fill="url(#sp-bh-g)" stroke="#fde68a" strokeWidth="2.2" />
          <circle cx="32" cy="32" r="10.5" fill="#020617" stroke="#818cf8" strokeWidth="2" />
          <path
            d="M8 40 A27 10 0 0 0 56 24"
            fill="none"
            stroke="#fff7ed"
            strokeWidth="3"
            strokeLinecap="round"
            transform="rotate(-18 32 32)"
          />
          <circle cx="44" cy="21" r="2.2" fill="#fde68a" />
          <circle cx="20" cy="43" r="1.8" fill="#c7d2fe" />
        </g>
      )}

      {/* 14. Solar Probe — winged orbital satellite (NEW) */}
      {color === 'satellite' && (
        <g>
          {/* Left solar panel wing */}
          <rect
            x="4"
            y="22"
            width="18"
            height="20"
            rx="3.5"
            fill="url(#sp-sat-wing)"
            stroke="#082f49"
            strokeWidth="2.6"
          />
          <path d="M13 22 V42 M4 32 H22" stroke="#bae6fd" strokeWidth="1.4" opacity="0.7" />
          {/* Right solar panel wing */}
          <rect
            x="42"
            y="22"
            width="18"
            height="20"
            rx="3.5"
            fill="url(#sp-sat-wing)"
            stroke="#082f49"
            strokeWidth="2.6"
          />
          <path d="M51 22 V42 M42 32 H60" stroke="#bae6fd" strokeWidth="1.4" opacity="0.7" />
          {/* Antenna & core chassis */}
          <line x1="32" y1="8" x2="32" y2="18" stroke="#e0f2fe" strokeWidth="3" strokeLinecap="round" />
          <circle cx="32" cy="8" r="3.4" fill="#fde047" stroke="#082f49" strokeWidth="1.8" />
          <rect
            x="21"
            y="18"
            width="22"
            height="28"
            rx="6"
            fill="#e2e8f0"
            stroke="#082f49"
            strokeWidth="3"
          />
          <circle cx="32" cy="32" r="6" fill="#0ea5e9" stroke="#082f49" strokeWidth="2" />
          <circle cx="30" cy="30" r="2" fill="#e0f2fe" />
          {/* Dish base */}
          <path d="M23 48 Q32 58 41 48" fill="#cbd5e1" stroke="#082f49" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {/* Special Power-Up Overlays */}
      {special === 'line-h' && (
        <g>
          <rect
            x="4"
            y="24"
            width="56"
            height="16"
            rx="8"
            fill="rgba(15, 23, 42, 0.45)"
            stroke="#ffd670"
            strokeWidth="2.8"
          />
          <path d="M8 32 L18 24 V40 Z" fill="#fff7db" stroke="#78350f" strokeWidth="1.2" />
          <path d="M56 32 L46 24 V40 Z" fill="#fff7db" stroke="#78350f" strokeWidth="1.2" />
          <circle cx="32" cy="32" r="5" fill="#fff7db" stroke="#78350f" strokeWidth="1.8" />
        </g>
      )}

      {special === 'line-v' && (
        <g>
          <rect
            x="25"
            y="4"
            width="14"
            height="56"
            rx="7"
            fill="rgba(255,255,255,0.28)"
            stroke="#ffffff"
            strokeWidth="2.5"
          />
          <path d="M32 9 L25 18 H39 Z" fill="#ffffff" />
          <path d="M32 55 L25 46 H39 Z" fill="#ffffff" />
        </g>
      )}

      {special === 'nova' && (
        <g>
          <circle
            cx="32"
            cy="32"
            r="24"
            fill="none"
            stroke="#fef3c7"
            strokeWidth="3.5"
            strokeDasharray="6 4"
          />
          <circle cx="32" cy="32" r="14" fill="none" stroke="#ffffff" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="5" fill="#fef08a" stroke="#78350f" strokeWidth="1.5" />
        </g>
      )}

      {/* Optional colorblind letter assist */}
      {showSymbol && (
        <g>
          <circle cx="50" cy="50" r="9.5" fill="#0b1126" stroke="#f4efe6" strokeWidth="1.6" />
          <text
            x="50"
            y="54"
            textAnchor="middle"
            fill="#f4efe6"
            fontSize="11"
            fontWeight="700"
            fontFamily="Outfit, sans-serif"
          >
            {meta.symbol}
          </text>
        </g>
      )}
    </svg>
  );
};

export const IceOverlay: React.FC<{ layers: number }> = ({ layers }) => {
  if (layers <= 0) return null;
  const thick = layers >= 2;
  return (
    <svg
      viewBox="0 0 64 64"
      className="pointer-events-none absolute inset-0 w-full h-full z-[5]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={thick ? 'glacier-2' : 'glacier-1'} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={thick ? '#e0f2fe' : '#bae6fd'} stopOpacity={thick ? 0.56 : 0.3} />
          <stop offset="50%" stopColor={thick ? '#38bdf8' : '#38bdf8'} stopOpacity={thick ? 0.38 : 0.16} />
          <stop offset="100%" stopColor={thick ? '#0284c7' : '#0ea5e9'} stopOpacity={thick ? 0.52 : 0.24} />
        </linearGradient>
      </defs>
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="11"
        fill={`url(#${thick ? 'glacier-2' : 'glacier-1'})`}
        stroke={thick ? '#f0f9ff' : '#7dd3fc'}
        strokeWidth={thick ? '3.4' : '2.2'}
      />
      {/* Corner glacial clamps signaling the tile is frozen locked in place */}
      <path d="M2 16 V9 Q2 2 9 2 H16" fill="none" stroke="#f0f9ff" strokeWidth={thick ? '3.5' : '2.4'} strokeLinecap="round" opacity="0.9" />
      <path d="M48 2 H55 Q62 2 62 9 V16" fill="none" stroke="#f0f9ff" strokeWidth={thick ? '3.5' : '2.4'} strokeLinecap="round" opacity="0.9" />
      <path d="M62 48 V55 Q62 62 55 62 H48" fill="none" stroke="#bae6fd" strokeWidth={thick ? '3.5' : '2.4'} strokeLinecap="round" opacity="0.88" />
      <path d="M16 62 H9 Q2 62 2 55 V48" fill="none" stroke="#bae6fd" strokeWidth={thick ? '3.5' : '2.4'} strokeLinecap="round" opacity="0.88" />
      <path d="M5 17 L17 5 H28 L5 28 Z" fill="#f0f9ff" opacity={thick ? 0.45 : 0.28} />
      <path d="M59 44 L44 59 H55 L59 55 Z" fill="#0369a1" opacity={thick ? 0.36 : 0.2} />
      <path
        d="M11 49 L49 11"
        stroke="#f0f9ff"
        strokeWidth={thick ? '2.2' : '1.4'}
        strokeLinecap="round"
        opacity={thick ? 0.45 : 0.28}
      />
      {thick && (
        <>
          <path
            d="M16 14 L29 29 L22 44 M46 18 L34 33 L49 47"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.72"
          />
          <rect
            x="5"
            y="5"
            width="54"
            height="54"
            rx="8.5"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.3"
            opacity="0.5"
          />
        </>
      )}
    </svg>
  );
};

export const IceLayerBadge: React.FC<{ layers: number }> = ({ layers }) => {
  if (layers <= 0) return null;
  if (layers === 1) {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0.5 right-0.5 z-10 w-3.5 h-3.5 rounded-full bg-[#e0f2fe]/90 text-[#0369a1] flex items-center justify-center shadow border border-[#38bdf8]/70"
      >
        <svg viewBox="0 0 12 12" className="w-2.5 h-2.5">
          <path d="M6 1V11M1 6H11M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-0.5 right-0.5 z-10 w-4 h-4 short:w-3.5 short:h-3.5 rounded-full bg-[#e0f2fe] text-[#0c4a6e] font-display font-extrabold text-[10px] short:text-[9px] leading-none flex items-center justify-center shadow border border-[#0284c7]/70"
    >
      2
    </span>
  );
};

export const CrateIcon: React.FC<{ layers: number; className?: string }> = ({
  layers,
  className = 'w-full h-full',
}) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <rect
      x="5"
      y="5"
      width="54"
      height="54"
      rx="10"
      fill={layers >= 2 ? '#9a5b32' : '#c47b47'}
      stroke="#2c170b"
      strokeWidth="3.5"
    />
    <rect x="11" y="11" width="42" height="42" rx="6" fill={layers >= 2 ? '#7c4321' : '#a86234'} />
    <path
      d="M14 14 L50 50 M50 14 L14 50"
      stroke={layers >= 2 ? '#d9a066' : '#5e2f12'}
      strokeWidth="4"
      strokeLinecap="round"
    />
    <rect x="23" y="23" width="18" height="18" rx="4" fill="#e6a944" stroke="#2c170b" strokeWidth="2.5" />
    {layers >= 2 && (
      <text
        x="32"
        y="36"
        textAnchor="middle"
        fill="#2c170b"
        fontSize="13"
        fontWeight="800"
        fontFamily="Outfit, sans-serif"
      >
        2
      </text>
    )}
  </svg>
);

export const RockIcon: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <path
      d="M16 14 L34 8 L51 19 L55 39 L44 54 L20 55 L9 41 L10 24 Z"
      fill="#3b4c63"
      stroke="#0f172a"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
    <path d="M16 18 L34 12 L46 21 L32 31 L14 26 Z" fill="#64748b" />
    <path d="M32 31 L46 21 L51 37 L41 49 L29 44 Z" fill="#2b384b" />
    <circle cx="24" cy="40" r="4.5" fill="#1e293b" opacity="0.7" />
    <circle cx="40" cy="34" r="3.2" fill="#1e293b" opacity="0.6" />
    <path d="M18 16 L31 12" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" opacity="0.45" />
  </svg>
);

export const CreditCoinIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <circle cx="16" cy="16" r="13.5" fill="#f59e0b" stroke="#451a03" strokeWidth="2.2" />
    <circle cx="16" cy="16" r="10" fill="#fde047" />
    <path d="M16 8 L18.6 13.4 L24 16 L18.6 18.6 L16 24 L13.4 18.6 L8 16 L13.4 13.4 Z" fill="#b45309" />
    <path d="M16 10.5 L17.6 14.4 L21.5 16 L17.6 17.6 L16 21.5 L14.4 17.6 L10.5 16 L14.4 14.4 Z" fill="#fffbeb" />
  </svg>
);

export const BoosterIcon: React.FC<{ kind: BoosterKind; className?: string }> = ({
  kind,
  className = 'w-8 h-8',
}) => {
  if (kind === 'cosmic-bomb') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M3 32 L12 24 V40 Z" fill="#ffd670" />
        <path d="M61 32 L52 24 V40 Z" fill="#ffd670" />
        <path d="M32 18 Q36 9 43 9" fill="none" stroke="#ffd670" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="46" cy="9" r="4.5" fill="#fff7db" stroke="#f59e0b" strokeWidth="2" />
        <circle cx="32" cy="34" r="19" fill="#1e293b" stroke="#ffd670" strokeWidth="3" />
        <path d="M14 34 H50" stroke="#f5a623" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="32" cy="34" r="6" fill="#fef3c7" stroke="#92400e" strokeWidth="2" />
        <ellipse cx="25" cy="25" rx="4.5" ry="2.2" transform="rotate(-25 25 25)" fill="#94a3b8" opacity="0.7" />
      </svg>
    );
  }

  if (kind === 'laser-block') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path
          d="M20 8 H44 L56 20 V44 L44 56 H20 L8 44 V20 Z"
          fill="#0f172a"
          stroke="#7dd3fc"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <line x1="10" y1="32" x2="54" y2="32" stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="32" y1="10" x2="32" y2="54" stroke="#fde68a" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="32" cy="32" r="12" fill="#38bdf8" stroke="#ffffff" strokeWidth="2.5" />
        <circle cx="29" cy="28" r="3.5" fill="#ffffff" />
        <circle cx="19" cy="19" r="2.8" fill="#f5a623" />
        <circle cx="45" cy="19" r="2.8" fill="#34d399" />
        <circle cx="45" cy="45" r="2.8" fill="#fb7185" />
        <circle cx="19" cy="45" r="2.8" fill="#a78bfa" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="24" fill="#3f1422" stroke="#fb7185" strokeWidth="3" strokeDasharray="8 5" />
      <circle cx="32" cy="32" r="15" fill="#fb7185" stroke="#ffe4e6" strokeWidth="2.5" />
      <path d="M32 10 V20 M32 44 V54 M10 32 H20 M44 32 H54" stroke="#fef08a" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="32" cy="32" r="6" fill="#fff7db" />
    </svg>
  );
};
