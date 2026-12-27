import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Lock, X } from 'lucide-react';
import {
  ACHIEVEMENT_CATEGORIES,
  AchievementCategory,
  AchievementDefinition,
  TIER_META,
  getAchievementViews,
} from '../game/achievements';
import { SaveData } from '../game/types';
import { CosmicBadgeIcon } from './CosmicBadgeIcon';
import { CreditCoinIcon } from './TileIcon';

interface AchievementsModalProps {
  save: SaveData;
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({ save, onClose }) => {
  const [category, setCategory] = useState<'all' | AchievementCategory>('all');

  const views = useMemo(() => getAchievementViews(save), [save]);
  const unlockedCount = useMemo(() => views.filter((v) => v.unlocked).length, [views]);
  const totalRewardsEarned = useMemo(
    () => views.filter((v) => v.unlocked).reduce((sum, v) => sum + v.def.creditReward, 0),
    [views],
  );
  const completionPct = Math.round((unlockedCount / Math.max(1, views.length)) * 100);

  const filtered = useMemo(
    () =>
      category === 'all' ? views : views.filter((v) => v.def.category === category),
    [views, category],
  );

  // Put unlocked first within each view while preserving curated order
  const ordered = useMemo(
    () =>
      [...filtered].sort((a, b) => {
        if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
        return 0;
      }),
    [filtered],
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 short:p-2"
      style={{ backgroundColor: 'rgba(6, 10, 24, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Cosmic Badges"
    >
      <div className="relative w-full max-w-3xl max-h-[92dvh] short:max-h-[94dvh] flex flex-col overflow-hidden rounded-2xl bg-[#111a36] border border-[#f4efe6]/20 shadow-[0_24px_64px_rgba(0,0,0,0.72)] text-[#f4efe6]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 short:px-4 short:py-2.5 border-b border-[#f4efe6]/12 bg-[#0d152d] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 short:w-8 short:h-8 rounded-xl bg-[#f5be58]/16 border border-[#f5be58]/40 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 short:w-4 short:h-4 text-[#ffd670]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-xl short:text-base tracking-tight leading-tight">
                Cosmic Badges
              </h2>
              <p className="text-xs short:text-[11px] text-[#e8dfcf]/70 tabular-nums">
                {unlockedCount} / {views.length} unlocked · {completionPct}% complete · +{totalRewardsEarned.toLocaleString()} credits earned
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Cosmic Badges"
            className="w-9 h-9 short:w-8 short:h-8 rounded-xl short:rounded-lg flex items-center justify-center bg-[#182448] border border-[#f4efe6]/18 hover:border-[#f5be58] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Filter Tabs & Overall Progress */}
        <div className="flex flex-col gap-2.5 short:gap-1.5 px-5 py-3 short:px-4 short:py-2 border-b border-[#f4efe6]/10 bg-[#0f1833] shrink-0">
          <div className="flex items-center gap-2.5 overflow-x-auto pb-0.5 cosmic-scroll">
            <div
              className="flex items-center gap-1 p-1 rounded-xl bg-[#0b1126] border border-[#f4efe6]/12 shrink-0"
              role="tablist"
              aria-label="Badge categories"
            >
              {ACHIEVEMENT_CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`badge-tab-${cat.id}`}
                    onClick={() => setCategory(cat.id)}
                    className={`px-3 py-1.5 short:px-2.5 short:py-1 rounded-lg text-xs font-display font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#f5be58] text-[#171108]'
                        : 'text-[#e8dfcf]/78 hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Slim expedition completion bar */}
          <div className="flex items-center gap-3 text-[11px] text-[#e8dfcf]/72 tabular-nums">
            <div className="flex-1 h-1.5 rounded-full bg-[#0b1126] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#38bdf8] via-[#f5be58] to-[#fde047] transition-all duration-300"
                style={{ width: `${Math.max(unlockedCount > 0 ? 4 : 0, completionPct)}%` }}
              />
            </div>
            <span className="shrink-0">
              {save.stats.tilesCleared.toLocaleString()} tiles cleared
            </span>
          </div>
        </div>

        {/* Scrollable Badge Grid */}
        <div className="flex-1 overflow-y-auto cosmic-scroll p-5 short:p-3 min-h-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 short:gap-2">
            {ordered.map((item) => {
              const tier = TIER_META[item.def.tier];
              return (
                <article
                  key={item.def.id}
                  data-testid={`badge-card-${item.def.id}`}
                  data-unlocked={item.unlocked ? 'true' : 'false'}
                  className={`flex items-start gap-3.5 short:gap-2.5 p-4 short:p-2.5 rounded-2xl short:rounded-xl border transition-colors ${
                    item.unlocked
                      ? 'bg-[#172347] border-[#f5be58]/42'
                      : 'bg-[#0e1630] border-[#f4efe6]/12'
                  }`}
                >
                  <div className="relative shrink-0">
                    <CosmicBadgeIcon
                      id={item.def.id}
                      tier={item.def.tier}
                      accentHex={item.def.accentHex}
                      secondaryHex={item.def.secondaryHex}
                      unlocked={item.unlocked}
                      className="w-14 h-14 short:w-11 short:h-11"
                    />
                    {!item.unlocked && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#0b1126] border border-[#f4efe6]/20 flex items-center justify-center">
                        <Lock className="w-2.5 h-2.5 text-[#9aa5bd]" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3
                          className={`font-display font-bold text-sm sm:text-base leading-tight truncate ${
                            item.unlocked ? 'text-[#f4efe6]' : 'text-[#cbd5e1]'
                          }`}
                        >
                          {item.def.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#e8dfcf]/65 mt-0.5 tabular-nums">
                          <span style={{ color: item.unlocked ? tier.colorHex : '#94a3b8' }}>
                            {tier.label}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#ffd670]">
                            <CreditCoinIcon className="w-3 h-3 shrink-0" />
                            +{item.def.creditReward.toLocaleString()} Credits
                          </span>
                        </div>
                      </div>

                      {item.unlocked && (
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5"
                          aria-label="Unlocked"
                        />
                      )}
                    </div>

                    <p className="text-xs text-[#e8dfcf]/75 leading-snug">
                      {item.def.description}
                    </p>

                    <div className="pt-0.5 flex flex-col gap-1">
                      <div className="h-1.5 rounded-full bg-[#090f22] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${item.percent}%`,
                            backgroundColor: item.unlocked ? tier.colorHex : item.def.accentHex,
                            opacity: item.unlocked ? 1 : 0.85,
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] tabular-nums">
                        <span className={item.unlocked ? 'text-emerald-300 font-medium' : 'text-[#e8dfcf]/60'}>
                          {item.unlocked ? 'Unlocked' : `${item.percent}%`}
                        </span>
                        <span className="text-[#e8dfcf]/78 font-medium">
                          {item.current.toLocaleString()} / {item.target.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

interface AchievementToastProps {
  badge: AchievementDefinition;
  onInspect: () => void;
  onDismiss: () => void;
}

export const AchievementToast: React.FC<AchievementToastProps> = ({
  badge,
  onInspect,
  onDismiss,
}) => {
  const tier = TIER_META[badge.tier];
  return (
    <div
      data-testid="achievement-toast"
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-4 z-[60] max-w-[92vw] w-[356px]"
    >
      <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#101936]/96 border border-[#f5be58]/60 shadow-[0_16px_44px_rgba(0,0,0,0.68)] text-[#f4efe6]">
        <CosmicBadgeIcon
          id={badge.id}
          tier={badge.tier}
          accentHex={badge.accentHex}
          secondaryHex={badge.secondaryHex}
          unlocked
          className="w-12 h-12 shrink-0"
        />
        <button
          type="button"
          onClick={onInspect}
          className="min-w-0 flex-1 text-left cursor-pointer"
        >
          <div className="text-[11px] font-medium tabular-nums" style={{ color: tier.colorHex }}>
            Badge Unlocked · {tier.label} · +{badge.creditReward.toLocaleString()} Credits
          </div>
          <div className="font-display font-bold text-sm text-[#f4efe6] truncate">
            {badge.title}
          </div>
          <div className="text-[11px] text-[#e8dfcf]/72 truncate">{badge.description}</div>
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss badge notification"
          className="w-7 h-7 rounded-lg flex items-center justify-center bg-[#0b1126] border border-[#f4efe6]/15 hover:border-[#f5be58]/60 cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
