import React, { useMemo, useState } from 'react';
import { Check, Coins, Flame, Gem, Gift, Sparkles, X } from 'lucide-react';
import { audio } from '../game/audio';
import {
  LOGIN_REWARD_SCHEDULE,
  LoginRewardDay,
  computeLoginStreakStatus,
} from '../game/loginBonus';
import { BOOSTER_META, SaveData } from '../game/types';
import { CornerNotches } from './PlanetEncyclopediaModal';
import { BoosterIcon } from './TileIcon';

interface LoginBonusModalProps {
  save: SaveData;
  onClaim: () => LoginRewardDay | null;
  onClose: () => void;
}

export const LoginBonusModal: React.FC<LoginBonusModalProps> = ({
  save,
  onClaim,
  onClose,
}) => {
  const [justClaimed, setJustClaimed] = useState<LoginRewardDay | null>(null);

  const status = useMemo(
    () => computeLoginStreakStatus(save.loginBonus),
    [save.loginBonus],
  );

  const handleClaim = () => {
    if (!status.canClaim) return;
    audio.unlockAndStartAmbient();
    const reward = onClaim();
    if (reward) {
      setJustClaimed(reward);
      audio.victory();
    }
  };

  const days1to6 = LOGIN_REWARD_SCHEDULE.slice(0, 6);
  const day7 = LOGIN_REWARD_SCHEDULE[6];

  const isDayClaimed = (day: number): boolean => {
    if (status.claimedToday) return day <= status.activeDay;
    return day <= status.claimedInCycle;
  };

  const isDayActive = (day: number): boolean => status.canClaim && day === status.activeDay;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#02040b]/92"
      role="dialog"
      aria-modal="true"
      aria-label="Daily Login Streak"
      data-testid="login-bonus-modal"
    >
      <div className="relative w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-xl overflow-hidden bg-[#060b18] scifi-frame text-[#f2f4f8]">
        <CornerNotches color="rgba(245, 190, 88, 0.55)" size={12} />

        {/* Subtle header radial light */}
        <div
          className="absolute inset-x-0 top-0 h-44 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at 20% 0%, rgba(245, 190, 88, 0.14) 0%, transparent 60%), radial-gradient(ellipse at 85% 0%, rgba(103, 212, 255, 0.12) 0%, transparent 55%)',
          }}
        />

        {/* Header */}
        <header className="relative z-10 flex items-center justify-between gap-4 px-5 py-4 sm:px-6 border-b border-[#94c5ff]/14 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#121f3d] border border-[#f5be58]/45 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5 text-[#ffd670]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-lg sm:text-xl tracking-wide text-[#f2f4f8] truncate">
                Daily Login Streak
              </h2>
              <p className="text-[11px] sm:text-xs text-[#a9bddc] flex items-center gap-2 tabular-nums">
                <span className="inline-flex items-center gap-1 text-[#ffd670] font-medium whitespace-nowrap">
                  <Flame className="w-3.5 h-3.5 shrink-0" />
                  {status.effectiveStreak} day streak
                </span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden sm:inline truncate">Return daily for Astral Shards &amp; boosters</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Daily Login Streak"
            data-testid="login-bonus-close-btn"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center bg-[#0b152c] border border-[#94c5ff]/25 text-[#f2f4f8] hover:border-[#f5be58] hover:text-[#ffd670] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </header>

        {/* Scrollable Content */}
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto cosmic-scroll p-4 sm:p-6 flex flex-col gap-4">
          {/* Live Astronaut Vault Balances */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-[#091226] border border-[#94c5ff]/14 text-xs sm:text-sm tabular-nums">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[#ffd670] font-medium">
                <Coins className="w-4 h-4" />
                <span data-testid="login-credits-balance">{(save.credits ?? 0).toLocaleString()}</span>
                <span className="text-[#9eb4d6] font-normal text-xs">Credits</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#67d4ff] font-medium">
                <Gem className="w-4 h-4" />
                <span data-testid="login-shards-balance">{(save.shards ?? 0).toLocaleString()}</span>
                <span className="text-[#9eb4d6] font-normal text-xs">Astral Shards</span>
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs text-[#c6d4ea]">
              {(['cosmic-bomb', 'laser-block', 'nova-core'] as const).map((kind) => (
                <span key={kind} className="inline-flex items-center gap-1" title={BOOSTER_META[kind].name}>
                  <BoosterIcon kind={kind} className="w-5 h-5" />
                  <span className="font-mono-tech">{save.boosters[kind] ?? 0}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Status Feedback Banner */}
          {justClaimed ? (
            <div
              data-testid="login-claimed-banner"
              className="flex items-center gap-3 px-4 py-3 rounded-lg bg-[#10263f] border border-[#67d4ff]/45 text-xs sm:text-sm text-[#e6f7ff]"
            >
              <Sparkles className="w-4 h-4 text-[#ffd670] shrink-0" />
              <span>
                Day {justClaimed.day} supply drop secured: +{justClaimed.credits} Credits
                {justClaimed.shards > 0 ? `, +${justClaimed.shards} Astral Shards` : ''}
                {justClaimed.boosters.length > 0
                  ? `, +${justClaimed.boosters.map((b) => `${b.amount} ${BOOSTER_META[b.kind].name}`).join(', ')}`
                  : ''}
                .
              </span>
            </div>
          ) : status.streakReset ? (
            <div className="px-4 py-2.5 rounded-lg bg-[#241628] border border-[#f5be58]/35 text-xs text-[#ffd670]">
              Missed a cycle — streak restarted at Day 1. Claim today to rebuild your bonus!
            </div>
          ) : status.clockSkewed ? (
            <div className="px-4 py-2.5 rounded-lg bg-[#241628] border border-[#fb7185]/35 text-xs text-[#fecdd3]">
              Device clock appears earlier than your last claim. Check your system date to claim the next drop.
            </div>
          ) : null}

          {/* Days 1–6 Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
            {days1to6.map((reward) => {
              const claimed = isDayClaimed(reward.day);
              const active = isDayActive(reward.day);

              return (
                <div
                  key={reward.day}
                  data-testid={`login-day-${reward.day}`}
                  className={`relative rounded-xl p-3 sm:p-3.5 flex flex-col justify-between gap-3 border transition-all ${
                    active
                      ? 'bg-[#102040] border-[#f5be58] shadow-[0_0_24px_rgba(245,190,88,0.22)]'
                      : claimed
                        ? 'bg-[#091224] border-[#67d4ff]/30 opacity-80'
                        : 'bg-[#070d1e] border-[#94c5ff]/14'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono-tech text-[11px] font-semibold tracking-wider uppercase ${
                        active ? 'text-[#ffd670]' : claimed ? 'text-[#67d4ff]' : 'text-[#8ea5cc]'
                      }`}
                    >
                      Day {reward.day}
                    </span>
                    {claimed && (
                      <span className="w-5 h-5 rounded-full bg-[#67d4ff]/20 border border-[#67d4ff]/50 flex items-center justify-center">
                        <Check className="w-3 h-3 text-[#67d4ff]" />
                      </span>
                    )}
                    {active && (
                      <span className="w-2 h-2 rounded-full bg-[#f5be58]" aria-label="Ready to claim" />
                    )}
                  </div>

                  {/* Reward Contents */}
                  <div className="flex flex-col gap-1.5">
                    {reward.boosters.length > 0 ? (
                      <div className="flex items-center gap-2">
                        <BoosterIcon kind={reward.boosters[0].kind} className="w-8 h-8 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-display font-bold text-[#f2f4f8] truncate">
                            +{reward.boosters[0].amount} {BOOSTER_META[reward.boosters[0].kind].name}
                          </div>
                          <div className="text-[11px] text-[#ffd670] tabular-nums">
                            +{reward.credits} Credits
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-[#0d243b] border border-[#67d4ff]/35 flex items-center justify-center shrink-0">
                          <Gem className="w-4 h-4 text-[#67d4ff]" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-display font-bold text-[#67d4ff] tabular-nums whitespace-nowrap">
                            +{reward.shards} <span className="sm:hidden">Shards</span><span className="hidden sm:inline">Astral Shards</span>
                          </div>
                          <div className="text-[11px] text-[#ffd670] tabular-nums">
                            +{reward.credits} Credits
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="text-[10px] text-[#8ea5cc] truncate">
                    {reward.title}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Day 7 Grand Orbit Drop Featured Row */}
          {(() => {
            const claimed = isDayClaimed(7);
            const active = isDayActive(7);
            return (
              <div
                data-testid="login-day-7"
                className={`relative rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border overflow-hidden ${
                  active
                    ? 'bg-[#17213e] border-[#f5be58] shadow-[0_0_28px_rgba(245,190,88,0.28)]'
                    : claimed
                      ? 'bg-[#0b162d] border-[#67d4ff]/35 opacity-85'
                      : 'bg-[#0a1228] border-[#f5be58]/32'
                }`}
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tech text-[11px] font-semibold tracking-[0.14em] uppercase text-[#ffd670]">
                      Day 7 · {day7.title}
                    </span>
                    {claimed && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-[#67d4ff]">
                        <Check className="w-3 h-3" /> Claimed
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm tabular-nums mt-0.5">
                    <span className="inline-flex items-center gap-1.5 font-display font-bold text-[#67d4ff]">
                      <Gem className="w-4 h-4" /> +{day7.shards} Astral Shards
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-display font-bold text-[#ffd670]">
                      <Coins className="w-4 h-4" /> +{day7.credits} Credits
                    </span>
                    <span className="text-[#dbe6f7]">Full Booster Triad (+1 each)</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {day7.boosters.map((b) => (
                    <div
                      key={b.kind}
                      className="w-10 h-10 rounded-lg bg-[#060b18]/85 border border-[#94c5ff]/22 flex items-center justify-center"
                      title={`+${b.amount} ${BOOSTER_META[b.kind].name}`}
                    >
                      <BoosterIcon kind={b.kind} className="w-7 h-7" />
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Sticky Footer */}
        <footer className="relative z-10 px-5 py-3.5 sm:px-6 border-t border-[#94c5ff]/14 bg-[#050914]/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-[#9eb4d6] tabular-nums">
            {status.canClaim
              ? `Day ${status.activeDay} ready · +${status.nextReward.credits} Credits${
                  status.nextReward.shards > 0 ? ` +${status.nextReward.shards} Shards` : ''
                }`
              : `Next drop tomorrow: Day ${status.nextReward.day} (${status.nextReward.title})`}
          </div>

          <div className="flex items-center gap-2.5">
            {status.canClaim ? (
              <button
                type="button"
                data-testid="login-claim-btn"
                onClick={handleClaim}
                className="px-6 py-2.5 rounded-lg bg-[#f5be58] text-[#171108] font-display font-bold text-sm hover:bg-[#ffd670] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shadow-[0_8px_22px_rgba(245,190,88,0.28)]"
              >
                Claim Day {status.activeDay} Reward
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-lg bg-[#0f2142] border border-[#67d4ff]/45 text-[#67d4ff] font-display font-semibold text-sm hover:border-[#67d4ff] transition-colors cursor-pointer whitespace-nowrap"
              >
                Done
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
};
