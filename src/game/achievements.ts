import { TOTAL_PLANETS, TOTAL_SECTORS, getAllCampaignLevels } from './galaxy';
import { MAX_CREDITS } from './shop';
import { AchievementStats, SaveData, SwapResolution } from './types';

export type AchievementCategory = 'tiles' | 'planets' | 'mastery' | 'expedition';
export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'mythic';

export type AchievementBadgeId =
  | 'first-spark'
  | 'star-harvester'
  | 'nebula-sweeper'
  | 'supernova-sweeper'
  | 'glacier-breaker'
  | 'cargo-salvager'
  | 'first-landing'
  | 'classic-five'
  | 'galaxy-voyager'
  | 'star-collector'
  | 'constellation-ace'
  | 'astral-perfection'
  | 'chain-igniter'
  | 'orbital-tactician'
  | 'apex-navigator'
  | 'daily-vanguard'
  | 'comet-streak';

export interface AchievementDefinition {
  id: AchievementBadgeId;
  title: string;
  description: string;
  category: AchievementCategory;
  tier: AchievementTier;
  target: number;
  creditReward: number;
  accentHex: string;
  secondaryHex: string;
  unitLabel: string;
}

export interface CampaignPlanetMetrics {
  clearedSectors: number;
  clearedWorlds: number;
  threeStarWorlds: number;
  classicWorldsCleared: number;
  totalStars: number;
  totalWorlds: number;
  totalSectors: number;
}

export interface AchievementProgressView {
  def: AchievementDefinition;
  current: number;
  target: number;
  percent: number;
  unlocked: boolean;
  unlockedAt: number | null;
}

export const TIER_META: Record<
  AchievementTier,
  { label: string; colorHex: string; ringHex: string; bgHex: string }
> = {
  bronze: {
    label: 'Bronze',
    colorHex: '#f5b07a',
    ringHex: '#cd7f32',
    bgHex: 'rgba(205, 127, 50, 0.16)',
  },
  silver: {
    label: 'Silver',
    colorHex: '#e2e8f0',
    ringHex: '#94a3b8',
    bgHex: 'rgba(148, 163, 184, 0.16)',
  },
  gold: {
    label: 'Gold',
    colorHex: '#ffd670',
    ringHex: '#f5be58',
    bgHex: 'rgba(245, 190, 88, 0.18)',
  },
  mythic: {
    label: 'Mythic',
    colorHex: '#f0abfc',
    ringHex: '#c084fc',
    bgHex: 'rgba(192, 132, 252, 0.18)',
  },
};

export const ACHIEVEMENT_CATEGORIES: Array<{ id: 'all' | AchievementCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'tiles', label: 'Tiles & Hazards' },
  { id: 'planets', label: 'Planets & Stars' },
  { id: 'mastery', label: 'Combos' },
  { id: 'expedition', label: 'Expedition' },
];

export const ACHIEVEMENTS: AchievementDefinition[] = [
  // Tiles & Hazards (6)
  {
    id: 'first-spark',
    title: 'First Spark',
    description: 'Clear 25 space tiles across any sector.',
    category: 'tiles',
    tier: 'bronze',
    target: 25,
    creditReward: 25,
    accentHex: '#f5a623',
    secondaryHex: '#ffd670',
    unitLabel: 'tiles',
  },
  {
    id: 'star-harvester',
    title: 'Star Harvester',
    description: 'Clear 250 space tiles on your voyage.',
    category: 'tiles',
    tier: 'silver',
    target: 250,
    creditReward: 75,
    accentHex: '#38bdf8',
    secondaryHex: '#bae6fd',
    unitLabel: 'tiles',
  },
  {
    id: 'nebula-sweeper',
    title: 'Nebula Sweeper',
    description: 'Clear 1,000 space tiles in total.',
    category: 'tiles',
    tier: 'gold',
    target: 1000,
    creditReward: 200,
    accentHex: '#f5be58',
    secondaryHex: '#fef08a',
    unitLabel: 'tiles',
  },
  {
    id: 'supernova-sweeper',
    title: 'Supernova Sweeper',
    description: 'Clear 5,000 space tiles across the galaxy.',
    category: 'tiles',
    tier: 'mythic',
    target: 5000,
    creditReward: 500,
    accentHex: '#e879f9',
    secondaryHex: '#fae8ff',
    unitLabel: 'tiles',
  },
  {
    id: 'glacier-breaker',
    title: 'Glacier Breaker',
    description: 'Shatter 50 frozen hull ice layers.',
    category: 'tiles',
    tier: 'silver',
    target: 50,
    creditReward: 100,
    accentHex: '#2dd4bf',
    secondaryHex: '#99f6e4',
    unitLabel: 'ice',
  },
  {
    id: 'cargo-salvager',
    title: 'Cargo Salvager',
    description: 'Smash 40 meteor cargo crate layers.',
    category: 'tiles',
    tier: 'silver',
    target: 40,
    creditReward: 100,
    accentHex: '#fb923c',
    secondaryHex: '#fed7aa',
    unitLabel: 'crates',
  },

  // Planets & Stars (6)
  {
    id: 'first-landing',
    title: 'First Landing',
    description: 'Clear your first campaign sector.',
    category: 'planets',
    tier: 'bronze',
    target: 1,
    creditReward: 40,
    accentHex: '#34d399',
    secondaryHex: '#a7f3d0',
    unitLabel: 'sector',
  },
  {
    id: 'classic-five',
    title: 'Frontier Explorer',
    description: 'Clear all sectors on the first 5 worlds.',
    category: 'planets',
    tier: 'silver',
    target: 5,
    creditReward: 120,
    accentHex: '#818cf8',
    secondaryHex: '#c7d2fe',
    unitLabel: 'worlds',
  },
  {
    id: 'galaxy-voyager',
    title: 'Galaxy Voyager',
    description: 'Clear 50 campaign planets across the Star Chart.',
    category: 'planets',
    tier: 'gold',
    target: 50,
    creditReward: 300,
    accentHex: '#f5be58',
    secondaryHex: '#fde68a',
    unitLabel: 'planets',
  },
  {
    id: 'star-collector',
    title: 'Star Collector',
    description: 'Earn 10 total campaign stars.',
    category: 'planets',
    tier: 'bronze',
    target: 10,
    creditReward: 50,
    accentHex: '#eab308',
    secondaryHex: '#fef08a',
    unitLabel: 'stars',
  },
  {
    id: 'constellation-ace',
    title: 'Constellation Ace',
    description: 'Score 3 stars on 10 different planets.',
    category: 'planets',
    tier: 'gold',
    target: 10,
    creditReward: 250,
    accentHex: '#38bdf8',
    secondaryHex: '#fde68a',
    unitLabel: 'planets',
  },
  {
    id: 'astral-perfection',
    title: 'Astral Perfection',
    description: `Score 3 stars on every planet (${TOTAL_PLANETS.toLocaleString()} worlds).`,
    category: 'planets',
    tier: 'mythic',
    target: TOTAL_PLANETS,
    creditReward: 1000,
    accentHex: '#c084fc',
    secondaryHex: '#fde047',
    unitLabel: 'planets',
  },

  // Mastery / Combos (3)
  {
    id: 'chain-igniter',
    title: 'Chain Igniter',
    description: 'Trigger a 4× cascade chain in a single move.',
    category: 'mastery',
    tier: 'silver',
    target: 4,
    creditReward: 80,
    accentHex: '#fb7185',
    secondaryHex: '#fecdd3',
    unitLabel: 'chain',
  },
  {
    id: 'orbital-tactician',
    title: 'Orbital Tactician',
    description: 'Fire 10 special blocks or dock boosters.',
    category: 'mastery',
    tier: 'silver',
    target: 10,
    creditReward: 80,
    accentHex: '#6366f1',
    secondaryHex: '#c7d2fe',
    unitLabel: 'uses',
  },
  {
    id: 'apex-navigator',
    title: 'Apex Navigator',
    description: 'Score 10,000 points in a single sector.',
    category: 'mastery',
    tier: 'gold',
    target: 10000,
    creditReward: 180,
    accentHex: '#f5be58',
    secondaryHex: '#ffffff',
    unitLabel: 'pts',
  },

  // Expedition (2)
  {
    id: 'daily-vanguard',
    title: 'Daily Vanguard',
    description: 'Complete a Daily Quest mission.',
    category: 'expedition',
    tier: 'bronze',
    target: 1,
    creditReward: 60,
    accentHex: '#34d399',
    secondaryHex: '#6ee7b7',
    unitLabel: 'quest',
  },
  {
    id: 'comet-streak',
    title: 'Comet Streak',
    description: 'Reach a 3-day Daily Quest streak.',
    category: 'expedition',
    tier: 'gold',
    target: 3,
    creditReward: 220,
    accentHex: '#fb923c',
    secondaryHex: '#fef08a',
    unitLabel: 'days',
  },
];

export type PilotRankId = 'cadet' | 'scout' | 'pilot' | 'commander' | 'admiral' | 'legend';

export interface PilotRankInfo {
  id: PilotRankId;
  title: string;
  tierNumber: number; // 1..6
  colorHex: string;
  ringHex: string;
  bgHex: string;
  minStars: number;
  minBadges: number;
}

export const PILOT_RANKS: PilotRankInfo[] = [
  {
    id: 'cadet',
    title: 'Star Cadet',
    tierNumber: 1,
    colorHex: '#cbd5e1',
    ringHex: '#64748b',
    bgHex: 'rgba(100, 116, 139, 0.22)',
    minStars: 0,
    minBadges: 0,
  },
  {
    id: 'scout',
    title: 'Orbit Scout',
    tierNumber: 2,
    colorHex: '#99f6e4',
    ringHex: '#2dd4bf',
    bgHex: 'rgba(45, 212, 191, 0.2)',
    minStars: 5,
    minBadges: 2,
  },
  {
    id: 'pilot',
    title: 'Star Pilot',
    tierNumber: 3,
    colorHex: '#bae6fd',
    ringHex: '#38bdf8',
    bgHex: 'rgba(56, 189, 248, 0.2)',
    minStars: 15,
    minBadges: 5,
  },
  {
    id: 'commander',
    title: 'Commander',
    tierNumber: 4,
    colorHex: '#fcd34d',
    ringHex: '#f59e0b',
    bgHex: 'rgba(245, 158, 11, 0.2)',
    minStars: 45,
    minBadges: 9,
  },
  {
    id: 'admiral',
    title: 'Fleet Admiral',
    tierNumber: 5,
    colorHex: '#f0abfc',
    ringHex: '#c084fc',
    bgHex: 'rgba(192, 132, 252, 0.22)',
    minStars: 120,
    minBadges: 13,
  },
  {
    id: 'legend',
    title: 'Cosmic Legend',
    tierNumber: 6,
    colorHex: '#fef08a',
    ringHex: '#f5be58',
    bgHex: 'rgba(245, 190, 88, 0.26)',
    minStars: 300,
    minBadges: 16,
  },
];

const VALID_BADGE_IDS = new Set<string>(ACHIEVEMENTS.map((a) => a.id));

export function isValidAchievementId(id: string | undefined | null): id is AchievementBadgeId {
  return typeof id === 'string' && VALID_BADGE_IDS.has(id);
}

export function getPilotRank(totalStars: number, badgesUnlocked: number): PilotRankInfo {
  const safeStars = Math.max(0, Number.isFinite(totalStars) ? totalStars : 0);
  const safeBadges = Math.max(0, Number.isFinite(badgesUnlocked) ? badgesUnlocked : 0);
  for (let i = PILOT_RANKS.length - 1; i >= 0; i--) {
    const rank = PILOT_RANKS[i];
    if (safeStars >= rank.minStars || safeBadges >= rank.minBadges) {
      return rank;
    }
  }
  return PILOT_RANKS[0];
}

export function createDefaultStats(): AchievementStats {
  return {
    tilesCleared: 0,
    iceCleared: 0,
    cratesCleared: 0,
    boostersUsed: 0,
    specialsTriggered: 0,
    maxComboChain: 0,
    bestMoveScore: 0,
    bestLevelScore: 0,
    sectorsCleared: 0,
    perfectClears: 0,
    shopPurchases: 0,
  };
}

export function sanitizeStats(raw: unknown): AchievementStats {
  const base = createDefaultStats();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<Record<keyof AchievementStats, unknown>>;
  const num = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  return {
    tilesCleared: num(obj.tilesCleared),
    iceCleared: num(obj.iceCleared),
    cratesCleared: num(obj.cratesCleared),
    boostersUsed: num(obj.boostersUsed),
    specialsTriggered: num(obj.specialsTriggered),
    maxComboChain: num(obj.maxComboChain),
    bestMoveScore: num(obj.bestMoveScore),
    bestLevelScore: num(obj.bestLevelScore),
    sectorsCleared: num(obj.sectorsCleared),
    perfectClears: num(obj.perfectClears),
    shopPurchases: num(obj.shopPurchases),
  };
}

export function extractStatsDeltaFromResolution(
  resolution: SwapResolution,
  usedBooster: boolean,
): Partial<AchievementStats> {
  let tilesCleared = 0;
  let iceCleared = 0;
  let cratesCleared = 0;
  let specialsTriggered = 0;

  for (const step of resolution.steps) {
    for (const evt of step.events) {
      if (evt.kind === 'tile') tilesCleared += 1;
      else if (evt.kind === 'ice') iceCleared += 1;
      else if (evt.kind === 'crate') cratesCleared += 1;
      else if (
        evt.kind === 'beam-h' ||
        evt.kind === 'beam-v' ||
        evt.kind === 'nova' ||
        evt.kind === 'quantum'
      ) {
        specialsTriggered += 1;
      }
    }
  }

  return {
    tilesCleared,
    iceCleared,
    cratesCleared,
    specialsTriggered,
    boostersUsed: usedBooster ? 1 : 0,
    maxComboChain: resolution.maxChain,
    bestMoveScore: resolution.totalScoreDelta,
  };
}

export function mergeStats(
  prev: AchievementStats,
  delta: Partial<AchievementStats>,
): AchievementStats {
  return {
    tilesCleared: prev.tilesCleared + Math.max(0, delta.tilesCleared ?? 0),
    iceCleared: prev.iceCleared + Math.max(0, delta.iceCleared ?? 0),
    cratesCleared: prev.cratesCleared + Math.max(0, delta.cratesCleared ?? 0),
    boostersUsed: prev.boostersUsed + Math.max(0, delta.boostersUsed ?? 0),
    specialsTriggered: prev.specialsTriggered + Math.max(0, delta.specialsTriggered ?? 0),
    maxComboChain: Math.max(prev.maxComboChain, delta.maxComboChain ?? 0),
    bestMoveScore: Math.max(prev.bestMoveScore, delta.bestMoveScore ?? 0),
    bestLevelScore: Math.max(prev.bestLevelScore, delta.bestLevelScore ?? 0),
    sectorsCleared: prev.sectorsCleared + Math.max(0, delta.sectorsCleared ?? 0),
    perfectClears: prev.perfectClears + Math.max(0, delta.perfectClears ?? 0),
    shopPurchases: prev.shopPurchases + Math.max(0, delta.shopPurchases ?? 0),
  };
}

export function computeCampaignPlanetMetrics(save: SaveData): CampaignPlanetMetrics {
  const levels = getAllCampaignLevels();
  const byWorld = new Map<number, { total: number; cleared: number; threeStar: number }>();
  let clearedSectors = 0;
  let totalStars = 0;

  for (const lvl of levels) {
    const rec = save.records[lvl.id];
    const stars = rec?.stars ?? 0;
    if (stars > 0) {
      clearedSectors += 1;
      totalStars += Math.min(3, stars);
    }

    const wNum = lvl.planetNumber ?? lvl.index + 1;
    let entry = byWorld.get(wNum);
    if (!entry) {
      entry = { total: 0, cleared: 0, threeStar: 0 };
      byWorld.set(wNum, entry);
    }
    entry.total += 1;
    if (stars > 0) entry.cleared += 1;
    if (stars >= 3) entry.threeStar += 1;
  }

  let clearedWorlds = 0;
  let threeStarWorlds = 0;
  let classicWorldsCleared = 0;

  for (const [wNum, entry] of byWorld.entries()) {
    if (entry.total > 0 && entry.cleared >= entry.total) {
      clearedWorlds += 1;
      if (wNum >= 1 && wNum <= 5) classicWorldsCleared += 1;
    }
    if (entry.total > 0 && entry.threeStar >= entry.total) {
      threeStarWorlds += 1;
    }
  }

  return {
    clearedSectors,
    clearedWorlds,
    threeStarWorlds,
    classicWorldsCleared,
    totalStars,
    totalWorlds: TOTAL_PLANETS,
    totalSectors: TOTAL_SECTORS,
  };
}

function getRawProgressForBadge(
  id: AchievementBadgeId,
  save: SaveData,
  metrics: CampaignPlanetMetrics,
): number {
  const stats = save.stats ?? createDefaultStats();
  switch (id) {
    case 'first-spark':
    case 'star-harvester':
    case 'nebula-sweeper':
    case 'supernova-sweeper':
      return stats.tilesCleared;
    case 'glacier-breaker':
      return stats.iceCleared;
    case 'cargo-salvager':
      return stats.cratesCleared;
    case 'first-landing':
      return Math.max(metrics.clearedSectors, stats.sectorsCleared);
    case 'classic-five':
      return metrics.classicWorldsCleared;
    case 'galaxy-voyager':
      return metrics.clearedWorlds;
    case 'star-collector':
      return metrics.totalStars;
    case 'constellation-ace':
    case 'astral-perfection':
      return metrics.threeStarWorlds;
    case 'chain-igniter':
      return stats.maxComboChain;
    case 'orbital-tactician':
      return stats.specialsTriggered + stats.boostersUsed;
    case 'apex-navigator': {
      let bestRecord = stats.bestLevelScore;
      for (const rec of Object.values(save.records)) {
        if (rec && rec.bestScore > bestRecord) bestRecord = rec.bestScore;
      }
      return bestRecord;
    }
    case 'daily-vanguard':
      return save.dailyQuest?.totalCompleted ?? 0;
    case 'comet-streak':
      return save.dailyQuest?.streak ?? 0;
  }
}

export function getAchievementViews(save: SaveData): AchievementProgressView[] {
  const metrics = computeCampaignPlanetMetrics(save);
  const unlockedMap = save.achievements ?? {};
  return ACHIEVEMENTS.map((def) => {
    const rec = unlockedMap[def.id];
    const raw = getRawProgressForBadge(def.id, save, metrics);
    const unlocked = Boolean(rec) || raw >= def.target;
    const current = Math.min(def.target, Math.max(0, raw));
    const percent = def.target > 0 ? Math.min(100, Math.round((current / def.target) * 100)) : 100;
    return {
      def,
      current,
      target: def.target,
      percent: unlocked ? 100 : percent,
      unlocked,
      unlockedAt: rec?.unlockedAt ?? null,
    };
  });
}

export function unlockEligibleAchievements(
  save: SaveData,
  now = Date.now(),
): { nextSave: SaveData; newlyUnlocked: AchievementDefinition[] } {
  const metrics = computeCampaignPlanetMetrics(save);
  const unlockedMap = save.achievements ?? {};
  const newlyUnlocked: AchievementDefinition[] = [];
  let bonusCredits = 0;

  for (const def of ACHIEVEMENTS) {
    if (unlockedMap[def.id]) continue;
    const raw = getRawProgressForBadge(def.id, save, metrics);
    if (raw >= def.target) {
      newlyUnlocked.push(def);
      bonusCredits += def.creditReward;
    }
  }

  if (newlyUnlocked.length === 0) {
    return { nextSave: save, newlyUnlocked };
  }

  const nextAchievements = { ...unlockedMap };
  for (const def of newlyUnlocked) {
    nextAchievements[def.id] = { unlockedAt: now };
  }

  return {
    nextSave: {
      ...save,
      achievements: nextAchievements,
      credits: Math.min(MAX_CREDITS, (save.credits ?? 0) + bonusCredits),
    },
    newlyUnlocked,
  };
}
