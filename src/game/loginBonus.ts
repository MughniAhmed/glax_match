import { getTodayDateKey } from './dailyQuest';
import { MAX_BOOSTER_COUNT, MAX_CREDITS } from './shop';
import { BoosterKind, LoginBonusState, SaveData } from './types';

export const MAX_SHARDS = 99999;

export interface LoginRewardBooster {
  kind: BoosterKind;
  amount: number;
}

export interface LoginRewardDay {
  day: number; // 1..7
  title: string;
  credits: number;
  shards: number; // rare currency: Astral Shards
  boosters: LoginRewardBooster[];
  isGrand?: boolean;
}

export const LOGIN_REWARD_SCHEDULE: readonly LoginRewardDay[] = [
  {
    day: 1,
    title: 'Orbital Ration',
    credits: 75,
    shards: 5,
    boosters: [],
  },
  {
    day: 2,
    title: 'Payload Drop',
    credits: 100,
    shards: 0,
    boosters: [{ kind: 'cosmic-bomb', amount: 1 }],
  },
  {
    day: 3,
    title: 'Crystal Cache',
    credits: 125,
    shards: 12,
    boosters: [],
  },
  {
    day: 4,
    title: 'Beam Array',
    credits: 150,
    shards: 0,
    boosters: [{ kind: 'laser-block', amount: 1 }],
  },
  {
    day: 5,
    title: 'Astral Vault',
    credits: 200,
    shards: 20,
    boosters: [],
  },
  {
    day: 6,
    title: 'Core Capacitor',
    credits: 250,
    shards: 0,
    boosters: [{ kind: 'nova-core', amount: 1 }],
  },
  {
    day: 7,
    title: 'Grand Orbit Drop',
    credits: 400,
    shards: 50,
    boosters: [
      { kind: 'cosmic-bomb', amount: 1 },
      { kind: 'laser-block', amount: 1 },
      { kind: 'nova-core', amount: 1 },
    ],
    isGrand: true,
  },
];

export const DEFAULT_LOGIN_BONUS: LoginBonusState = {
  streak: 0,
  lastClaimDate: null,
  totalClaims: 0,
};

const DATE_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseDateKeyUtcDay(dateKey: string): number | null {
  const m = DATE_KEY_RE.exec(dateKey);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const utc = Date.UTC(year, month - 1, day);
  if (!Number.isFinite(utc)) return null;
  const check = new Date(utc);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return Math.floor(utc / 86_400_000);
}

/**
 * Exact calendar day difference (toDateKey - fromDateKey) ignoring DST transitions.
 */
export function diffCalendarDays(fromDateKey: string, toDateKey: string): number | null {
  const from = parseDateKeyUtcDay(fromDateKey);
  const to = parseDateKeyUtcDay(toDateKey);
  if (from === null || to === null) return null;
  return to - from;
}

export function sanitizeLoginBonus(raw: unknown): LoginBonusState {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_LOGIN_BONUS };
  const rec = raw as Partial<LoginBonusState>;
  const streak =
    typeof rec.streak === 'number' && Number.isFinite(rec.streak) && rec.streak >= 0
      ? Math.floor(rec.streak)
      : 0;
  const totalClaims =
    typeof rec.totalClaims === 'number' && Number.isFinite(rec.totalClaims) && rec.totalClaims >= 0
      ? Math.floor(rec.totalClaims)
      : 0;
  const lastClaimDate =
    typeof rec.lastClaimDate === 'string' && parseDateKeyUtcDay(rec.lastClaimDate) !== null
      ? rec.lastClaimDate
      : null;
  return { streak, lastClaimDate, totalClaims };
}

export interface LoginStreakStatus {
  canClaim: boolean;
  claimedToday: boolean;
  /** Active consecutive streak count (resets to 0 if player missed 2+ calendar days) */
  effectiveStreak: number;
  /** 1..7 card index highlighted for claiming today (or last claimed if already claimed) */
  activeDay: number;
  /** Number of days within the current 7-day cycle already claimed (0..7) */
  claimedInCycle: number;
  /** True if player missed at least one day since last claim (streak broke) */
  streakReset: boolean;
  /** True if device clock moved backward before lastClaimDate */
  clockSkewed: boolean;
  nextReward: LoginRewardDay;
}

export function computeLoginStreakStatus(
  state: LoginBonusState | undefined,
  todayKey: string = getTodayDateKey(),
): LoginStreakStatus {
  const safe = sanitizeLoginBonus(state);

  if (!safe.lastClaimDate || safe.streak <= 0) {
    return {
      canClaim: true,
      claimedToday: false,
      effectiveStreak: 0,
      activeDay: 1,
      claimedInCycle: 0,
      streakReset: false,
      clockSkewed: false,
      nextReward: LOGIN_REWARD_SCHEDULE[0],
    };
  }

  const diff = diffCalendarDays(safe.lastClaimDate, todayKey);
  if (diff === null) {
    return {
      canClaim: true,
      claimedToday: false,
      effectiveStreak: 0,
      activeDay: 1,
      claimedInCycle: 0,
      streakReset: false,
      clockSkewed: false,
      nextReward: LOGIN_REWARD_SCHEDULE[0],
    };
  }

  // Clock rolled backward relative to last recorded claim date
  if (diff < 0) {
    const activeDay = ((safe.streak - 1) % 7) + 1;
    return {
      canClaim: false,
      claimedToday: true,
      effectiveStreak: safe.streak,
      activeDay,
      claimedInCycle: activeDay,
      streakReset: false,
      clockSkewed: true,
      nextReward: LOGIN_REWARD_SCHEDULE[activeDay % 7],
    };
  }

  // Already claimed today
  if (diff === 0) {
    const activeDay = ((safe.streak - 1) % 7) + 1;
    return {
      canClaim: false,
      claimedToday: true,
      effectiveStreak: safe.streak,
      activeDay,
      claimedInCycle: activeDay,
      streakReset: false,
      clockSkewed: false,
      nextReward: LOGIN_REWARD_SCHEDULE[activeDay % 7],
    };
  }

  // Consecutive next day
  if (diff === 1) {
    const activeDay = (safe.streak % 7) + 1;
    return {
      canClaim: true,
      claimedToday: false,
      effectiveStreak: safe.streak,
      activeDay,
      claimedInCycle: safe.streak % 7,
      streakReset: false,
      clockSkewed: false,
      nextReward: LOGIN_REWARD_SCHEDULE[activeDay - 1],
    };
  }

  // Missed one or more full days (diff >= 2) -> streak resets to Day 1
  return {
    canClaim: true,
    claimedToday: false,
    effectiveStreak: 0,
    activeDay: 1,
    claimedInCycle: 0,
    streakReset: true,
    clockSkewed: false,
    nextReward: LOGIN_REWARD_SCHEDULE[0],
  };
}

export function hasUnclaimedLoginBonus(
  save: Pick<SaveData, 'loginBonus'>,
  todayKey: string = getTodayDateKey(),
): boolean {
  return computeLoginStreakStatus(save.loginBonus, todayKey).canClaim;
}

export interface ClaimLoginResult {
  nextSave: SaveData;
  claimed: boolean;
  reward: LoginRewardDay | null;
  newStreak: number;
}

/**
 * Pure transition that claims today's daily login bonus if eligible.
 * Caller is responsible for persisting nextSave to localStorage.
 */
export function claimDailyLoginReward(
  save: SaveData,
  todayKey: string = getTodayDateKey(),
): ClaimLoginResult {
  const status = computeLoginStreakStatus(save.loginBonus, todayKey);
  if (!status.canClaim) {
    return {
      nextSave: save,
      claimed: false,
      reward: null,
      newStreak: status.effectiveStreak,
    };
  }

  const reward = status.nextReward;
  const newStreak = status.effectiveStreak + 1;
  const prevState = sanitizeLoginBonus(save.loginBonus);

  const nextBoosters = { ...save.boosters };
  for (const b of reward.boosters) {
    nextBoosters[b.kind] = Math.min(MAX_BOOSTER_COUNT, (nextBoosters[b.kind] ?? 0) + b.amount);
  }

  const nextSave: SaveData = {
    ...save,
    credits: Math.min(MAX_CREDITS, (save.credits ?? 0) + reward.credits),
    shards: Math.min(MAX_SHARDS, (save.shards ?? 0) + reward.shards),
    boosters: nextBoosters,
    loginBonus: {
      streak: newStreak,
      lastClaimDate: todayKey,
      totalClaims: prevState.totalClaims + 1,
    },
  };

  return {
    nextSave,
    claimed: true,
    reward,
    newStreak,
  };
}
