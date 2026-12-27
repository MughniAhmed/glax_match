import React from 'react';
import { TITLE_BG_URL } from '../game/levels';
import { TitleLockup } from './PlanetEmblem';

interface TitleScreenProps {
  onStart: () => void;
  onOpenMap: () => void;
  onOpenSettings: () => void;
  onOpenCredits: () => void;
  onOpenDailyQuest: () => void;
  onOpenLeaderboard: () => void;
  onOpenAchievements: () => void;
  onOpenPilotId: () => void;
  pilotCode: string;
  badgesUnlocked: number;
  badgesTotal: number;
  dailyAvailable: boolean;
  continueLabel: string;
  totalStars: number;
  maxStars: number;
  totalWorlds?: number;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  onOpenMap,
  onOpenSettings,
  onOpenCredits,
  onOpenDailyQuest,
  onOpenLeaderboard,
  onOpenAchievements,
  onOpenPilotId,
  pilotCode,
  badgesUnlocked,
  badgesTotal,
  dailyAvailable,
  continueLabel,
  totalStars,
  maxStars,
  totalWorlds = 999,
}) => {
  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b1126] select-none">
      {/* Illustrated Key-Art Backdrop */}
      <img
        src={TITLE_BG_URL}
        alt="Astronaut explorer overlooking a ringed planet"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-right md:object-center"
      />

      {/* Subtle directional gradient scrim over the left negative space for high legibility */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(95deg, rgba(9, 14, 34, 0.88) 0%, rgba(9, 14, 34, 0.62) 34%, rgba(9, 14, 34, 0.14) 68%, rgba(9, 14, 34, 0.25) 100%)',
        }}
      />

      {/* Subtle twinkling stars */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {[
          { left: '8%', top: '14%', d: '0s' },
          { left: '19%', top: '28%', d: '0.9s' },
          { left: '12%', top: '62%', d: '1.6s' },
          { left: '29%', top: '18%', d: '2.1s' },
          { left: '34%', top: '76%', d: '0.4s' },
        ].map((s, i) => (
          <span
            key={i}
            className="absolute w-1.5 h-1.5 rounded-full bg-[#fff4cf] anim-twinkle"
            style={{ left: s.left, top: s.top, animationDelay: s.d }}
          />
        ))}
      </div>

      {/* Main Content anchored in the calm left third */}
      <main className="relative z-10 flex flex-col justify-between w-full h-full px-7 py-8 short:px-6 short:py-3 sm:px-14 sm:py-12">
        {/* Top quiet progress line (unboxed metadata) */}
        <div className="flex flex-wrap short:flex-nowrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex items-center gap-3 short:gap-2 text-sm short:text-xs text-[#e8dfcf]/85 tabular-nums">
            <span className="font-medium">{totalWorlds.toLocaleString()} Worlds</span>
            <span aria-hidden="true">·</span>
            <span>{totalStars.toLocaleString()} / {maxStars.toLocaleString()} Stars</span>
            <span aria-hidden="true" className="hidden md:inline">·</span>
            <span className="hidden md:inline">{badgesUnlocked} / {badgesTotal} Badges</span>
          </div>
          <div className="flex items-center gap-4 short:gap-3 sm:gap-5 text-xs sm:text-sm font-medium text-[#e8dfcf]/90 short:bg-[#090e22]/80 short:border short:border-[#f4efe6]/14 short:px-3 short:py-0.5 short:rounded-xl">
            <button
              type="button"
              onClick={onOpenDailyQuest}
              className="relative hover:text-[#ffd670] transition-colors cursor-pointer whitespace-nowrap shrink-0 py-2 short:py-1 flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-[#f5be58] rounded"
            >
              <span>Daily Quest</span>
              {dailyAvailable && (
                <span
                  aria-label="New quest available"
                  className="w-2 h-2 rounded-full bg-[#f5be58]"
                />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenAchievements}
              className="hover:text-[#ffd670] transition-colors cursor-pointer whitespace-nowrap shrink-0 py-2 short:py-1 focus-visible:outline-2 focus-visible:outline-[#f5be58] rounded"
            >
              Badges
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="hover:text-[#ffd670] transition-colors cursor-pointer whitespace-nowrap shrink-0 py-2 short:py-1 focus-visible:outline-2 focus-visible:outline-[#f5be58] rounded"
            >
              Leaderboard
            </button>
            <button
              type="button"
              data-testid="title-pilot-id-btn"
              onClick={onOpenPilotId}
              title={`Pilot ID ${pilotCode}`}
              className="hover:text-[#ffd670] transition-colors cursor-pointer whitespace-nowrap shrink-0 py-2 short:py-1 focus-visible:outline-2 focus-visible:outline-[#f5be58] rounded text-[#bae6fd]"
            >
              Pilot ID
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="hover:text-[#ffd670] transition-colors cursor-pointer whitespace-nowrap shrink-0 py-2 short:py-1 focus-visible:outline-2 focus-visible:outline-[#f5be58] rounded"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={onOpenCredits}
              className="hidden sm:inline-block hover:text-[#ffd670] transition-colors cursor-pointer whitespace-nowrap shrink-0 py-2 short:py-1 focus-visible:outline-2 focus-visible:outline-[#f5be58] rounded"
            >
              Credits
            </button>
          </div>
        </div>

        {/* Center-left Title Lockup & Actions */}
        <div className="max-w-md short:max-w-sm flex flex-col items-start gap-6 short:gap-2.5 my-auto">
          <div className="w-full max-w-[360px] short:max-w-[195px] sm:max-w-[400px]">
            <TitleLockup className="w-full h-auto drop-shadow-[0_10px_28px_rgba(0,0,0,0.55)]" />
          </div>

          <p className="text-base short:text-xs short:leading-snug short:max-w-xs sm:text-lg text-[#e8dfcf]/90 leading-relaxed max-w-sm">
            Chart {totalWorlds.toLocaleString()} worlds across 20 galaxies, clear orbital puzzles, and keep your expedition fueled.
          </p>

          <div className="flex flex-wrap items-center gap-3 short:gap-2.5 pt-1 short:pt-0.5">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="font-display font-bold text-base short:text-sm sm:text-lg px-8 py-3.5 short:px-6 short:py-2 rounded-xl bg-[#f5be58] text-[#171108] hover:bg-[#ffd670] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-[0_8px_24px_rgba(245,190,88,0.32)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {continueLabel}
            </button>
            <button
              type="button"
              onClick={onOpenMap}
              className="font-display font-semibold text-base short:text-sm px-6 py-3.5 short:px-5 short:py-2 rounded-xl bg-[#162040]/85 text-[#f4efe6] border border-[#f4efe6]/25 hover:bg-[#1e2c57] hover:border-[#f5be58]/60 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5be58]"
            >
              Planet Map
            </button>
          </div>
        </div>

        {/* Single flat borderless control hint line */}
        <footer className="text-xs short:text-[10px] sm:text-sm text-[#e8dfcf]/75 tracking-wide">
          Click or drag to swap · Arrows + Space move · H Hint · R Reset · Esc Pause
        </footer>
      </main>
    </div>
  );
};
