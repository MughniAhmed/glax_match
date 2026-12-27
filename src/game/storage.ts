import {
  createDefaultStats,
  isValidAchievementId,
  mergeStats,
  sanitizeStats,
  unlockEligibleAchievements,
} from './achievements';
import {
  AchievementRecord,
  AchievementStats,
  BoosterInventory,
  BoosterKind,
  DailyQuestState,
  GameSettings,
  LeaderboardEntry,
  LevelConfig,
  LevelRecord,
  SaveData,
} from './types';
import { computeNextDailyStreak, getTodayDateKey } from './dailyQuest';
import { getAllCampaignLevels } from './galaxy';
import { DEFAULT_LOGIN_BONUS, MAX_SHARDS, sanitizeLoginBonus } from './loginBonus';
import {
  DAILY_CLEAR_CREDITS,
  MAX_BOOSTER_COUNT,
  MAX_CREDITS,
  SECTOR_CLEAR_CREDITS,
  STARTING_CREDITS,
  THREE_STAR_BONUS_CREDITS,
} from './shop';

const STORAGE_KEY = 'glax-match-save-v1';
const MAX_LEADERBOARD_ENTRIES = 50;
const PILOT_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const DEFAULT_STATUS_MESSAGE = 'Exploring the frontier';
const PILOT_CODE_RE = /^GLX-[A-Z0-9]{4,6}$/;
const BADGE_ID_RE = /^[a-z0-9-]*$/;

export function generatePilotCode(seed?: string): string {
  if (seed && seed.length > 0) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    let out = '';
    let x = h >>> 0;
    for (let i = 0; i < 6; i++) {
      x = Math.imul(x ^ (x >>> 15), 2246822507) >>> 0;
      out += PILOT_CODE_CHARS[x % PILOT_CODE_CHARS.length];
    }
    return `GLX-${out}`;
  }
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += PILOT_CODE_CHARS[Math.floor(Math.random() * PILOT_CODE_CHARS.length)];
  }
  return `GLX-${out}`;
}

export function normalizePilotCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '');
  return PILOT_CODE_RE.test(cleaned) ? cleaned : '';
}

export function sanitizeStatusMessage(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_STATUS_MESSAGE;
  return raw.replace(/\s+/g, ' ').trim().slice(0, 60);
}

export function sanitizeFeaturedBadgeId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().toLowerCase().slice(0, 40);
  if (!BADGE_ID_RE.test(cleaned)) return '';
  return isValidAchievementId(cleaned) ? cleaned : '';
}

export const DEFAULT_BOOSTERS: BoosterInventory = {
  'cosmic-bomb': 2,
  'laser-block': 2,
  'nova-core': 1,
};

export const DEFAULT_SETTINGS: GameSettings = {
  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 0.35,
  sfxVolume: 0.65,
  autoHint: true,
  colorblindSymbols: false,
  reducedMotion: false,
  cutscenesEnabled: true,
};

export const DEFAULT_DAILY_QUEST: DailyQuestState = {
  streak: 0,
  lastCompletedDate: null,
  totalCompleted: 0,
  today: null,
};

/**
 * Returns the highest campaign level index unlocked strictly sequentially:
 * sector N is unlocked only when every sector 0..N-1 has been cleared (stars > 0).
 */
export function computeSequentialUnlockedIndex(
  records: Record<string, LevelRecord>,
): number {
  const levels = getAllCampaignLevels();
  if (levels.length === 0) return 0;
  let unlocked = 0;
  for (let i = 0; i < levels.length; i++) {
    const rec = records[levels[i].id];
    if (rec && rec.stars > 0) {
      unlocked = Math.min(i + 1, levels.length - 1);
    } else {
      break;
    }
  }
  return unlocked;
}

export function isCampaignLevelUnlocked(save: SaveData, level: LevelConfig): boolean {
  if (level.isCustom || level.isDailyQuest) return true;
  if (level.index < 0) return false;
  if (level.index === 0) return true;
  return level.index <= computeSequentialUnlockedIndex(save.records);
}

export function createDefaultSave(): SaveData {
  return {
    unlockedIndex: 0,
    records: {},
    customLevels: [],
    boosters: { ...DEFAULT_BOOSTERS },
    credits: STARTING_CREDITS,
    settings: { ...DEFAULT_SETTINGS },
    pilotName: 'Explorer',
    pilotCode: generatePilotCode(),
    statusMessage: DEFAULT_STATUS_MESSAGE,
    featuredBadgeId: '',
    leaderboard: [],
    dailyQuest: { ...DEFAULT_DAILY_QUEST },
    stats: createDefaultStats(),
    achievements: {},
    seenCutscenes: [],
    shards: 0,
    loginBonus: { ...DEFAULT_LOGIN_BONUS },
  };
}

function sanitizeLeaderboard(raw: unknown): LeaderboardEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (e): e is LeaderboardEntry =>
        Boolean(e) &&
        typeof e === 'object' &&
        typeof (e as LeaderboardEntry).id === 'string' &&
        typeof (e as LeaderboardEntry).pilotName === 'string' &&
        ((e as LeaderboardEntry).mode === 'sector' ||
          (e as LeaderboardEntry).mode === 'daily-quest' ||
          (e as LeaderboardEntry).mode === 'daily-math') &&
        typeof (e as LeaderboardEntry).score === 'number',
    )
    .sort((a, b) => b.score - a.score || b.recordedAt - a.recordedAt)
    .slice(0, MAX_LEADERBOARD_ENTRIES);
}

function sanitizeAchievements(raw: unknown): Record<string, AchievementRecord> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, AchievementRecord> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (
      isValidAchievementId(key) &&
      val &&
      typeof val === 'object' &&
      typeof (val as AchievementRecord).unlockedAt === 'number' &&
      Number.isFinite((val as AchievementRecord).unlockedAt)
    ) {
      out[key] = { unlockedAt: (val as AchievementRecord).unlockedAt };
    }
  }
  return out;
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const dq = parsed.dailyQuest;
    const records =
      parsed.records && typeof parsed.records === 'object' ? parsed.records : {};
    return {
      unlockedIndex: computeSequentialUnlockedIndex(records),
      records,
      customLevels: Array.isArray(parsed.customLevels) ? parsed.customLevels : [],
      boosters: {
        'cosmic-bomb':
          typeof parsed.boosters?.['cosmic-bomb'] === 'number'
            ? Math.max(0, Math.floor(parsed.boosters['cosmic-bomb']))
            : DEFAULT_BOOSTERS['cosmic-bomb'],
        'laser-block':
          typeof parsed.boosters?.['laser-block'] === 'number'
            ? Math.max(0, Math.floor(parsed.boosters['laser-block']))
            : DEFAULT_BOOSTERS['laser-block'],
        'nova-core':
          typeof parsed.boosters?.['nova-core'] === 'number'
            ? Math.max(0, Math.min(MAX_BOOSTER_COUNT, Math.floor(parsed.boosters['nova-core'])))
            : DEFAULT_BOOSTERS['nova-core'],
      },
      credits:
        typeof parsed.credits === 'number' && Number.isFinite(parsed.credits) && parsed.credits >= 0
          ? Math.min(MAX_CREDITS, Math.floor(parsed.credits))
          : STARTING_CREDITS,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}),
      },
      pilotName:
        typeof parsed.pilotName === 'string' && parsed.pilotName.trim().length > 0
          ? parsed.pilotName.trim().slice(0, 18)
          : 'Explorer',
      pilotCode: normalizePilotCode(parsed.pilotCode) || generatePilotCode(),
      statusMessage:
        typeof parsed.statusMessage === 'string'
          ? sanitizeStatusMessage(parsed.statusMessage)
          : DEFAULT_STATUS_MESSAGE,
      featuredBadgeId: sanitizeFeaturedBadgeId(parsed.featuredBadgeId),
      leaderboard: sanitizeLeaderboard(parsed.leaderboard),
      dailyQuest:
        dq && typeof dq === 'object'
          ? {
              streak: typeof dq.streak === 'number' && dq.streak >= 0 ? Math.floor(dq.streak) : 0,
              lastCompletedDate: typeof dq.lastCompletedDate === 'string' ? dq.lastCompletedDate : null,
              totalCompleted:
                typeof dq.totalCompleted === 'number' && dq.totalCompleted >= 0
                  ? Math.floor(dq.totalCompleted)
                  : 0,
              today: dq.today && typeof dq.today === 'object' ? dq.today : null,
            }
          : { ...DEFAULT_DAILY_QUEST },
      stats: sanitizeStats(parsed.stats),
      achievements: sanitizeAchievements(parsed.achievements),
      seenCutscenes: Array.isArray(parsed.seenCutscenes)
        ? Array.from(
            new Set(
              parsed.seenCutscenes.filter(
                (id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 64,
              ),
            ),
          ).slice(0, 1500)
        : [],
      shards:
        typeof parsed.shards === 'number' && Number.isFinite(parsed.shards) && parsed.shards >= 0
          ? Math.min(MAX_SHARDS, Math.floor(parsed.shards))
          : 0,
      loginBonus: sanitizeLoginBonus(parsed.loginBonus),
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function recordLeaderboardEntry(
  prev: SaveData,
  entry: Omit<LeaderboardEntry, 'id' | 'pilotName' | 'recordedAt'>,
): SaveData {
  const full: LeaderboardEntry = {
    ...entry,
    id: `${entry.mode}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    pilotName: prev.pilotName || 'Explorer',
    recordedAt: Date.now(),
  };
  const merged = [...prev.leaderboard, full]
    .sort((a, b) => b.score - a.score || b.recordedAt - a.recordedAt)
    .slice(0, MAX_LEADERBOARD_ENTRIES);

  const next: SaveData = {
    ...prev,
    leaderboard: merged,
  };
  persistSaveData(next);
  return next;
}

export function updatePilotName(prev: SaveData, rawName: string): SaveData {
  const clean = rawName.trim().slice(0, 18) || 'Explorer';
  const next: SaveData = {
    ...prev,
    pilotName: clean,
    leaderboard: prev.leaderboard.map((e) =>
      e.pilotName === prev.pilotName ? { ...e, pilotName: clean } : e,
    ),
  };
  persistSaveData(next);
  return next;
}

export function updatePilotProfile(
  prev: SaveData,
  patch: {
    pilotName?: string;
    statusMessage?: string;
    featuredBadgeId?: string;
    pilotCode?: string;
  },
): SaveData {
  const nextName =
    patch.pilotName !== undefined
      ? patch.pilotName.trim().replace(/\s+/g, ' ').slice(0, 18) || 'Explorer'
      : prev.pilotName;
  const nextStatus =
    patch.statusMessage !== undefined
      ? sanitizeStatusMessage(patch.statusMessage)
      : prev.statusMessage;
  const nextBadge =
    patch.featuredBadgeId !== undefined
      ? sanitizeFeaturedBadgeId(patch.featuredBadgeId)
      : prev.featuredBadgeId;
  const nextCode =
    patch.pilotCode !== undefined
      ? normalizePilotCode(patch.pilotCode) || prev.pilotCode
      : prev.pilotCode;

  const next: SaveData = {
    ...prev,
    pilotName: nextName,
    pilotCode: nextCode,
    statusMessage: nextStatus,
    featuredBadgeId: nextBadge,
    leaderboard:
      nextName !== prev.pilotName
        ? prev.leaderboard.map((e) =>
            e.pilotName === prev.pilotName ? { ...e, pilotName: nextName } : e,
          )
        : prev.leaderboard,
  };
  persistSaveData(next);
  return next;
}

export function recordLevelVictory(
  prev: SaveData,
  level: LevelConfig,
  score: number,
  stars: number,
  movesUsed: number,
): SaveData {
  const existing: LevelRecord | undefined = prev.records[level.id];
  const updatedRecord: LevelRecord = {
    stars: Math.max(existing?.stars ?? 0, stars),
    bestScore: Math.max(existing?.bestScore ?? 0, score),
    bestMovesUsed: existing ? Math.min(existing.bestMovesUsed, movesUsed) : movesUsed,
  };

  const nextRecords: Record<string, LevelRecord> = {
    ...prev.records,
    [level.id]: updatedRecord,
  };

  const nextUnlocked =
    level.isCustom || level.isDailyQuest
      ? prev.unlockedIndex
      : computeSequentialUnlockedIndex(nextRecords);

  const earnedCredits =
    level.isCustom || level.isDailyQuest
      ? 0
      : SECTOR_CLEAR_CREDITS + (stars >= 3 ? THREE_STAR_BONUS_CREDITS : 0);

  const prevStats = prev.stats ?? createDefaultStats();
  const nextStats = mergeStats(prevStats, {
    sectorsCleared: level.isCustom || level.isDailyQuest ? 0 : 1,
    perfectClears: !level.isCustom && !level.isDailyQuest && stars >= 3 ? 1 : 0,
    bestLevelScore: score,
  });

  const withRecord: SaveData = {
    ...prev,
    unlockedIndex: nextUnlocked,
    records: nextRecords,
    credits: Math.min(MAX_CREDITS, (prev.credits ?? 0) + earnedCredits),
    stats: nextStats,
  };

  return recordLeaderboardEntry(withRecord, {
    mode: 'sector',
    score,
    label: level.planetNumber ? `#${level.planetNumber} ${level.title}` : level.title,
    worldNumber: level.planetNumber,
    stars,
    movesUsed,
    dateKey: getTodayDateKey(),
  });
}

/**
 * Locks today's daily mission immediately upon launch so it can only be played once per day
 * (even if the player reloads or quits mid-run).
 */
export function startDailyQuestAttempt(
  prev: SaveData,
  dateKey: string,
  rewardBooster: BoosterKind,
): SaveData {
  if (
    prev.dailyQuest.lastCompletedDate === dateKey ||
    (prev.dailyQuest.today?.dateKey === dateKey &&
      (prev.dailyQuest.today.started || prev.dailyQuest.today.completed))
  ) {
    return prev;
  }

  const next: SaveData = {
    ...prev,
    dailyQuest: {
      ...prev.dailyQuest,
      today: {
        dateKey,
        started: true,
        completed: false,
        won: false,
        score: 0,
        stars: 0,
        movesUsed: 0,
        correctCount: 0,
        totalQuestions: 0,
        rewardBooster,
      },
    },
  };
  persistSaveData(next);
  return next;
}

/**
 * Finalizes today's single Daily Mission attempt (win or loss), awarding +1 booster and streak on victory.
 */
export function finishDailyQuestAttempt(
  prev: SaveData,
  dateKey: string,
  result: {
    won: boolean;
    score: number;
    stars: number;
    movesUsed: number;
    rewardBooster: BoosterKind;
    missionTitle: string;
  },
): SaveData {
  const alreadyCompleted =
    prev.dailyQuest.today?.dateKey === dateKey && prev.dailyQuest.today.completed;
  if (alreadyCompleted) return prev;

  const nextStreak = result.won ? computeNextDailyStreak(prev.dailyQuest, dateKey) : prev.dailyQuest.streak;
  const nextDailyQuest: DailyQuestState = {
    streak: nextStreak,
    lastCompletedDate: result.won ? dateKey : prev.dailyQuest.lastCompletedDate,
    totalCompleted: result.won ? prev.dailyQuest.totalCompleted + 1 : prev.dailyQuest.totalCompleted,
    today: {
      dateKey,
      started: true,
      completed: true,
      won: result.won,
      score: Math.max(0, result.score),
      stars: result.won ? result.stars : 0,
      movesUsed: result.movesUsed,
      correctCount: result.won ? 1 : 0,
      totalQuestions: 1,
      rewardBooster: result.rewardBooster,
    },
  };

  const nextBoosters: BoosterInventory = result.won
    ? {
        ...prev.boosters,
        [result.rewardBooster]: Math.min(
          MAX_BOOSTER_COUNT,
          (prev.boosters[result.rewardBooster] ?? 0) + 1,
        ),
      }
    : prev.boosters;

  const updated: SaveData = {
    ...prev,
    boosters: nextBoosters,
    credits: result.won
      ? Math.min(MAX_CREDITS, (prev.credits ?? 0) + DAILY_CLEAR_CREDITS)
      : prev.credits,
    dailyQuest: nextDailyQuest,
  };

  if (result.score <= 0 && !result.won) {
    persistSaveData(updated);
    return updated;
  }

  return recordLeaderboardEntry(updated, {
    mode: 'daily-quest',
    score: result.score,
    label: result.won ? result.missionTitle : `${result.missionTitle} (Attempt)`,
    stars: result.won ? result.stars : 0,
    movesUsed: result.movesUsed,
    dateKey,
  });
}

export function updateSettings(prev: SaveData, patch: Partial<GameSettings>): SaveData {
  const next: SaveData = {
    ...prev,
    settings: {
      ...prev.settings,
      ...patch,
    },
  };
  persistSaveData(next);
  return next;
}

export function saveCustomLevel(prev: SaveData, level: LevelConfig): SaveData {
  const filtered = prev.customLevels.filter((l) => l.id !== level.id);
  const next: SaveData = {
    ...prev,
    customLevels: [{ ...level, isCustom: true }, ...filtered].slice(0, 12),
  };
  persistSaveData(next);
  return next;
}

export function deleteCustomLevel(prev: SaveData, id: string): SaveData {
  const next: SaveData = {
    ...prev,
    customLevels: prev.customLevels.filter((l) => l.id !== id),
  };
  persistSaveData(next);
  return next;
}

export function consumeBooster(prev: SaveData, kind: BoosterKind): SaveData {
  const cur = prev.boosters[kind] ?? 0;
  if (cur <= 0) return prev;
  const next: SaveData = {
    ...prev,
    boosters: {
      ...prev.boosters,
      [kind]: cur - 1,
    },
  };
  persistSaveData(next);
  return next;
}

export function awardBooster(prev: SaveData, kind: BoosterKind, amount = 1): SaveData {
  const next: SaveData = {
    ...prev,
    boosters: {
      ...prev.boosters,
      [kind]: Math.min(MAX_BOOSTER_COUNT, (prev.boosters[kind] ?? 0) + amount),
    },
  };
  persistSaveData(next);
  return next;
}

export function awardCredits(prev: SaveData, amount: number): SaveData {
  if (amount <= 0) return prev;
  const next: SaveData = {
    ...prev,
    credits: Math.min(MAX_CREDITS, (prev.credits ?? 0) + Math.floor(amount)),
  };
  persistSaveData(next);
  return next;
}

export function applyResolutionStats(prev: SaveData, delta: Partial<AchievementStats>): SaveData {
  const next: SaveData = {
    ...prev,
    stats: mergeStats(prev.stats ?? createDefaultStats(), delta),
  };
  const { nextSave } = unlockEligibleAchievements(next);
  persistSaveData(nextSave);
  return nextSave;
}

export function syncAchievements(prev: SaveData): {
  nextSave: SaveData;
  newlyUnlocked: ReturnType<typeof unlockEligibleAchievements>['newlyUnlocked'];
} {
  const res = unlockEligibleAchievements(prev);
  if (res.newlyUnlocked.length > 0) {
    persistSaveData(res.nextSave);
  }
  return res;
}

export function markCutsceneSeen(prev: SaveData, cutsceneId: string): SaveData {
  if (!cutsceneId) return prev;
  const existing = Array.isArray(prev.seenCutscenes) ? prev.seenCutscenes : [];
  if (existing.includes(cutsceneId)) return prev;
  const next: SaveData = {
    ...prev,
    seenCutscenes: [...existing, cutsceneId].slice(-1500),
  };
  persistSaveData(next);
  return next;
}

export function resetAllProgress(prev: SaveData): SaveData {
  const next: SaveData = {
    unlockedIndex: 0,
    records: {},
    customLevels: prev.customLevels,
    boosters: { ...DEFAULT_BOOSTERS },
    credits: STARTING_CREDITS,
    settings: prev.settings,
    pilotName: prev.pilotName,
    pilotCode: prev.pilotCode,
    statusMessage: prev.statusMessage,
    featuredBadgeId: prev.featuredBadgeId,
    leaderboard: [],
    dailyQuest: { ...DEFAULT_DAILY_QUEST },
    stats: createDefaultStats(),
    achievements: {},
    seenCutscenes: [],
    shards: 0,
    loginBonus: { ...DEFAULT_LOGIN_BONUS },
  };
  persistSaveData(next);
  return next;
}
