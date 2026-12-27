import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock, Flame, Lock, Play, X } from 'lucide-react';
import {
  DailyQuestMission,
  canPlayDailyQuestToday,
  formatCountdown,
  generateDailyQuestLevel,
  getMsUntilNextDay,
  getTodayDateKey,
} from '../game/dailyQuest';
import { PLANETS } from '../game/levels';
import { BOOSTER_META, DailyQuestState, TILE_META } from '../game/types';
import { StarIcon } from './PlanetEmblem';
import { BoosterIcon, CrateIcon, IceOverlay, TileIcon } from './TileIcon';

interface DailyQuestModalProps {
  dailyQuest: DailyQuestState;
  onLaunchMission: (mission: DailyQuestMission) => void;
  onClose: () => void;
}

export const DailyQuestModal: React.FC<DailyQuestModalProps> = ({
  dailyQuest,
  onLaunchMission,
  onClose,
}) => {
  const dateKey = useMemo(() => getTodayDateKey(), []);
  const mission = useMemo(() => generateDailyQuestLevel(dateKey), [dateKey]);
  const planet = PLANETS[mission.level.planetId];
  const rewardMeta = BOOSTER_META[mission.rewardBooster];

  const canPlay = canPlayDailyQuestToday(dailyQuest, dateKey);
  const todayRec = dailyQuest.today?.dateKey === dateKey ? dailyQuest.today : null;
  const wonToday = Boolean(todayRec?.won || (dailyQuest.lastCompletedDate === dateKey && todayRec?.completed));

  const [msLeft, setMsLeft] = useState<number>(() => getMsUntilNextDay());

  useEffect(() => {
    if (canPlay) return;
    const id = window.setInterval(() => {
      setMsLeft(getMsUntilNextDay());
    }, 1000);
    return () => window.clearInterval(id);
  }, [canPlay]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 short:p-2"
      style={{ backgroundColor: 'rgba(6, 10, 24, 0.82)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Daily Quest"
    >
      <div className="relative w-full max-w-md max-h-[92dvh] short:max-h-[94dvh] overflow-y-auto cosmic-scroll rounded-2xl bg-[#111a36] border border-[#f4efe6]/20 shadow-[0_24px_64px_rgba(0,0,0,0.7)] text-[#f4efe6]">
        {/* Planet Horizon Banner */}
        <div className="relative h-32 short:h-16 overflow-hidden bg-[#0e162e]">
          <img
            src={planet.backgroundUrl}
            alt={planet.name}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(11, 17, 38, 0.25) 0%, rgba(17, 26, 54, 0.98) 100%)',
            }}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Daily Quest"
            className="absolute top-3 right-3 z-20 w-9 h-9 short:w-8 short:h-8 rounded-xl short:rounded-lg flex items-center justify-center bg-[#0b1126]/80 border border-[#f4efe6]/20 hover:border-[#f5be58] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="relative z-10 h-full flex flex-col justify-end px-5 pb-3 short:px-4 short:pb-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#ffd670]">
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Daily Mission · {mission.dateKey}</span>
            </div>
            <h2 className="font-display font-bold text-2xl short:text-lg tracking-tight leading-tight truncate">
              {mission.title}
            </h2>
          </div>
        </div>

        <div className="p-5 short:p-3 flex flex-col gap-4 short:gap-2">
          {/* Streak + Reward Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 short:py-1.5 rounded-xl bg-[#0b1126] border border-[#f4efe6]/12 text-xs">
            <div className="flex items-center gap-1.5 tabular-nums">
              <Flame
                className={`w-4 h-4 ${dailyQuest.streak > 0 ? 'text-amber-400' : 'text-[#9aa5bd]'}`}
              />
              <span className="font-semibold">{dailyQuest.streak} day streak</span>
            </div>
            <div className="flex items-center gap-1.5 text-[#e8dfcf]/88">
              <BoosterIcon kind={mission.rewardBooster} className="w-5 h-5 shrink-0" />
              <span>{wonToday ? 'Reward claimed' : `+1 ${rewardMeta.name}`}</span>
            </div>
          </div>

          {canPlay ? (
            <>
              <p className="text-xs sm:text-sm short:text-xs text-[#e8dfcf]/80 leading-relaxed short:leading-snug">
                {mission.subtitle} Playable once per day — no restarts once launched.
              </p>

              {/* Real In-Game Objectives Preview */}
              <div className="rounded-xl bg-[#162144] border border-[#f4efe6]/15 p-3.5 short:p-2.5 flex flex-col gap-2.5 short:gap-1.5">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#e8dfcf]/65">
                  <span>Mission Goals · {planet.name}</span>
                  <span className="tabular-nums text-[#ffd670] font-semibold">
                    {mission.level.moves} moves
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 short:gap-3 pt-0.5">
                  {mission.level.objectives.map((obj, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <div className="relative w-7 h-7 short:w-6 short:h-6 flex items-center justify-center shrink-0">
                        {obj.kind === 'tile' && obj.tileColor && (
                          <TileIcon color={obj.tileColor} className="w-full h-full" />
                        )}
                        {obj.kind === 'ice' && (
                          <div className="relative w-full h-full rounded bg-[#1e3a5f]/80">
                            <IceOverlay layers={2} />
                          </div>
                        )}
                        {obj.kind === 'crate' && (
                          <CrateIcon layers={1} className="w-full h-full" />
                        )}
                        {obj.kind === 'score' && <StarIcon filled className="w-5 h-5" />}
                      </div>
                      <div className="leading-tight">
                        <div className="font-display font-bold text-sm short:text-xs text-[#f4efe6] tabular-nums">
                          {obj.target}
                        </div>
                        <div className="text-[10px] text-[#e8dfcf]/65">
                          {obj.kind === 'ice'
                            ? 'Glacier Ice'
                            : obj.kind === 'crate'
                              ? 'Cargo Crate'
                              : obj.kind === 'tile' && obj.tileColor
                                ? TILE_META[obj.tileColor].label
                                : 'Score'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#e8dfcf]/65">
                <Lock className="w-3.5 h-3.5 text-[#f5be58]" />
                <span>One attempt today · Resets at midnight</span>
              </div>

              <button
                type="button"
                data-testid="launch-daily-mission"
                onClick={() => onLaunchMission(mission)}
                className="w-full py-3 short:py-2 rounded-xl bg-[#f5be58] text-[#171108] font-display font-bold text-base short:text-sm hover:bg-[#ffd670] active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(245,190,88,0.28)]"
              >
                <Play className="w-4 h-4" />
                <span>Launch Daily Mission</span>
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center text-center gap-3.5 short:gap-1.5 py-1 short:py-0">
              <div
                className={`w-12 h-12 short:w-8 short:h-8 rounded-2xl short:rounded-xl flex items-center justify-center border ${
                  wonToday
                    ? 'bg-emerald-950/70 border-emerald-400/50 text-emerald-300'
                    : 'bg-[#1a2444] border-[#f4efe6]/20 text-[#f5be58]'
                }`}
              >
                {wonToday ? (
                  <CheckCircle2 className="w-6 h-6 short:w-5 short:h-5" />
                ) : (
                  <Lock className="w-5 h-5 short:w-4 short:h-4" />
                )}
              </div>

              <div>
                <h3 className="font-display font-bold text-xl short:text-base text-[#f4efe6]">
                  {wonToday ? 'Cleared Today' : 'Attempt Used Today'}
                </h3>
                <p className="text-xs sm:text-sm short:text-xs text-[#e8dfcf]/75 mt-1 max-w-xs mx-auto leading-snug">
                  {wonToday
                    ? `Mission complete! You earned +1 ${rewardMeta.name} and logged your score.`
                    : 'Today’s single daily attempt has already been played. Come back tomorrow for a fresh mission.'}
                </p>
              </div>

              {wonToday && (
                <div className="flex items-center gap-1">
                  {[1, 2, 3].map((n) => (
                    <StarIcon
                      key={n}
                      filled={(todayRec?.stars ?? 0) >= n}
                      className="w-7 h-7 short:w-6 short:h-6"
                    />
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 short:gap-2 w-full">
                <div className="rounded-xl bg-[#0b1126] border border-[#f4efe6]/12 p-3 short:p-1.5">
                  <div className="text-[10px] uppercase tracking-wider text-[#e8dfcf]/60">Score</div>
                  <div className="font-display font-bold text-lg short:text-base text-[#ffd670] tabular-nums mt-0.5 short:mt-0">
                    {(todayRec?.score ?? 0).toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl bg-[#0b1126] border border-[#f4efe6]/12 p-3 short:p-1.5">
                  <div className="text-[10px] uppercase tracking-wider text-[#e8dfcf]/60">
                    Next Reset
                  </div>
                  <div className="font-display font-bold text-lg short:text-base text-[#f4efe6] tabular-nums mt-0.5 short:mt-0 flex items-center justify-center gap-1">
                    <Clock className="w-4 h-4 text-[#38bdf8]" />
                    <span>{formatCountdown(msLeft)}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 short:py-1.5 rounded-xl bg-[#182448] border border-[#f4efe6]/18 hover:border-[#f5be58] font-display font-bold text-sm cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
