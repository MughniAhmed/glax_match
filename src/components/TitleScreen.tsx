import React, { useState } from 'react';
import { BookOpen, Compass, Play } from 'lucide-react';
import { TITLE_BG_URL } from '../game/levels';
import { TitleLockup } from './PlanetEmblem';

interface TitleScreenProps {
  onStart: () => void;
  onOpenMap: () => void;
  onOpenEncyclopedia: () => void;
  onOpenSettings: () => void;
  onOpenCredits: () => void;
  onOpenDailyQuest: () => void;
  onOpenLoginBonus: () => void;
  onOpenLeaderboard: () => void;
  onOpenAchievements: () => void;
  onOpenPilotId: () => void;
  pilotCode: string;
  badgesUnlocked: number;
  badgesTotal: number;
  dailyAvailable: boolean;
  loginBonusAvailable: boolean;
  continueLabel: string;
  totalStars: number;
  maxStars: number;
  totalWorlds?: number;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  onOpenMap,
  onOpenEncyclopedia,
  onOpenSettings,
  onOpenCredits,
  onOpenDailyQuest,
  onOpenLoginBonus,
  onOpenLeaderboard,
  onOpenAchievements,
  onOpenPilotId,
  pilotCode,
  badgesUnlocked,
  badgesTotal,
  dailyAvailable,
  loginBonusAvailable,
  continueLabel,
  totalStars,
  maxStars,
  totalWorlds = 999,
}) => {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    setParallax({ x: -nx * 10, y: -ny * 6 });
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#040711] select-none"
      onMouseMove={handleMouseMove}
    >
      {/* Cinematic Sci-Fi Galaxy Key-Art Backdrop with gentle cursor parallax */}
      <img
        src={TITLE_BG_URL}
        alt="Astronaut explorer overlooking a luminous spiral galaxy and ringed world"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-right md:object-center transition-transform duration-300 ease-out"
        style={{
          transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0) scale(1.045)`,
        }}
      />

      {/* Deep directional cinematic scrim over left negative space */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(95deg, rgba(4, 7, 17, 0.92) 0%, rgba(4, 7, 17, 0.72) 32%, rgba(4, 7, 17, 0.16) 64%, rgba(4, 7, 17, 0.28) 100%), linear-gradient(180deg, rgba(4, 7, 17, 0.45) 0%, transparent 24%, transparent 78%, rgba(4, 7, 17, 0.72) 100%)',
        }}
      />

      {/* Subtle ambient starfield twinkle */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {[
          { left: '8%', top: '16%', d: '0s' },
          { left: '19%', top: '28%', d: '0.9s' },
          { left: '12%', top: '66%', d: '1.6s' },
          { left: '31%', top: '19%', d: '2.1s' },
          { left: '36%', top: '76%', d: '0.4s' },
          { left: '24%', top: '84%', d: '1.2s' },
        ].map((s, i) => (
          <span
            key={i}
            className="absolute w-1 h-1 rounded-full bg-[#e8f5ff] anim-twinkle"
            style={{ left: s.left, top: s.top, animationDelay: s.d }}
          />
        ))}
      </div>

      {/* Main Layout */}
      <main className="relative z-10 flex flex-col justify-between w-full h-full px-6 py-7 short:px-6 short:py-3 sm:px-14 sm:py-10">
        {/* Top Quiet Progress Line + Clean Text Nav */}
        <div className="flex flex-wrap short:flex-nowrap items-center justify-between gap-x-6 gap-y-2">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#c6d4ea]/90 tabular-nums whitespace-nowrap">
            <span className="font-mono-tech text-[#67d4ff]">{totalWorlds.toLocaleString()} Worlds</span>
            <span aria-hidden="true" className="text-[#8ea5cc]/50">·</span>
            <span>{totalStars.toLocaleString()} / {maxStars.toLocaleString()} Stars</span>
            <span aria-hidden="true" className="hidden md:inline text-[#8ea5cc]/50">·</span>
            <span className="hidden md:inline">{badgesUnlocked} / {badgesTotal} Badges</span>
          </div>

          <nav
            aria-label="Primary menu"
            className="flex items-center gap-4 short:gap-3 sm:gap-5 text-xs sm:text-sm font-medium text-[#d9e4f5]/90"
          >
            <button
              type="button"
              data-testid="title-login-bonus-btn"
              onClick={onOpenLoginBonus}
              className="relative hover:text-[#ffd670] transition-colors cursor-pointer whitespace-nowrap shrink-0 py-1.5 flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-[#67d4ff] rounded"
            >
              <span>Login Bonus</span>
              {loginBonusAvailable && (
                <span
                  aria-label="Daily login reward ready"
                  className="w-1.5 h-1.5 rounded-full bg-[#67d4ff]"
                />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenDailyQuest}
              className="relative hover:text-[#ffd670] transition-colors cursor-pointer whitespace-nowrap shrink-0 py-1.5 flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-[#67d4ff] rounded"
            >
              <span>Daily Quest</span>
              {dailyAvailable && (
                <span
                  aria-label="New quest available"
                  className="w-1.5 h-1.5 rounded-full bg-[#f5be58]"
                />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenAchievements}
              className="hover:text-[#ffd670] transition-colors cursor-pointer whitespace-nowrap shrink-0 py-1.5 focus-visible:outline-2 focus-visible:outline-[#67d4ff] rounded"
            >
              Badges
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="hover:text-[#ffd670] transition-colors cursor-pointer whitespace-nowrap shrink-0 py-1.5 focus-visible:outline-2 focus-visible:outline-[#67d4ff] rounded"
            >
              Leaderboard
            </button>
            <button
              type="button"
              data-testid="title-pilot-id-btn"
              onClick={onOpenPilotId}
              title={`Pilot ID ${pilotCode}`}
              className="hover:text-[#ffd670] transition-colors cursor-pointer whitespace-nowrap shrink-0 py-1.5 focus-visible:outline-2 focus-visible:outline-[#67d4ff] rounded text-[#67d4ff]"
            >
              Pilot ID
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="hover:text-[#ffd670] transition-colors cursor-pointer whitespace-nowrap shrink-0 py-1.5 focus-visible:outline-2 focus-visible:outline-[#67d4ff] rounded"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={onOpenCredits}
              className="hidden sm:inline-block hover:text-[#ffd670] transition-colors cursor-pointer whitespace-nowrap shrink-0 py-1.5 focus-visible:outline-2 focus-visible:outline-[#67d4ff] rounded"
            >
              Credits
            </button>
          </nav>
        </div>

        {/* Center-Left Cinematic Title Lockup & Actions */}
        <div className="max-w-lg short:max-w-sm flex flex-col items-start gap-6 short:gap-2.5 my-auto">
          <div className="w-full max-w-[350px] short:max-w-[195px] sm:max-w-[400px]">
            <TitleLockup className="w-full h-auto drop-shadow-[0_12px_36px_rgba(0,0,0,0.72)]" />
          </div>

          <p className="text-sm sm:text-lg short:text-xs text-[#d6e2f5]/88 leading-relaxed max-w-md">
            Voyage across {totalWorlds.toLocaleString()} charted worlds spanning 20 galaxies. Unlock ancient lore, discover native alien species, and master orbital puzzles.
          </p>

          <div className="flex flex-wrap items-center gap-3 short:gap-2 pt-1">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="font-display font-bold text-sm sm:text-base short:text-sm px-7 py-3 short:px-5 short:py-2 rounded-lg bg-[#f5be58] text-[#171108] hover:bg-[#ffd670] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2 shadow-[0_8px_28px_rgba(245,190,88,0.34)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{continueLabel}</span>
            </button>
            <button
              type="button"
              onClick={onOpenMap}
              className="font-display font-semibold text-sm sm:text-base short:text-sm px-5 py-3 short:px-4 short:py-2 rounded-lg bg-[#091228]/88 text-[#f2f4f8] border border-[#67d4ff]/38 hover:border-[#67d4ff] hover:bg-[#0f1f40] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#67d4ff]"
            >
              <Compass className="w-4 h-4 text-[#67d4ff]" />
              <span>Planet Map</span>
            </button>
            <button
              type="button"
              data-testid="title-encyclopedia-btn"
              onClick={onOpenEncyclopedia}
              className="font-display font-semibold text-sm sm:text-base short:text-sm px-5 py-3 short:px-4 short:py-2 rounded-lg bg-[#091228]/78 text-[#d9e4f5] border border-[#94c5ff]/22 hover:border-[#f5be58]/65 hover:text-[#ffd670] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5be58]"
            >
              <BookOpen className="w-4 h-4" />
              <span>Encyclopedia</span>
            </button>
          </div>
        </div>

        {/* Single flat borderless bottom control line */}
        <footer className="text-xs short:text-[10px] sm:text-sm text-[#9db1d1]/80 tracking-wide">
          Click or drag to swap · Arrows + Space move · H Hint · R Reset · Esc Pause
        </footer>
      </main>
    </div>
  );
};
