import {
  ALL_TILE_COLORS,
  BoosterKind,
  CellPreset,
  DailyQuestState,
  LevelConfig,
  LevelObjective,
  PlanetId,
  TileColor,
} from './types';

export interface DailyQuestMission {
  dateKey: string;
  title: string;
  subtitle: string;
  rewardBooster: BoosterKind;
  level: LevelConfig;
}

export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) - 1);
  return getTodayDateKey(dt);
}

export function getMsUntilNextDay(now: Date = new Date()): number {
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, nextMidnight.getTime() - now.getTime());
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function hashDateKey(dateKey: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1234567;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAILY_THEMES: Array<{ planetId: PlanetId; names: string[]; subtitle: string }> = [
  {
    planetId: 'luna',
    names: ['Lunar Supply Drop', 'Crater Signal Sweep', 'Apollo Drift'],
    subtitle: 'Clear crater ice and collect beacon fuel on the moon.',
  },
  {
    planetId: 'mars',
    names: ['Red Mesa Vault', 'Canyon Relay Run', 'Dust Storm Cargo'],
    subtitle: 'Break through meteor cargo crates across the canyon grid.',
  },
  {
    planetId: 'europa',
    names: ['Glacier Core Surge', 'Aurora Ice Bridge', 'Cryo Trench'],
    subtitle: 'Shatter thick glacier plates beneath the aurora.',
  },
  {
    planetId: 'amber',
    names: ['Amber Ring Harvest', 'Solar Flare Run', 'Golden Orbit'],
    subtitle: 'Harvest rare orbital cores before thrusters cool down.',
  },
  {
    planetId: 'nebula',
    names: ['Nebula Rift Pulse', 'Amethyst Outpost', 'Starlight Matrix'],
    subtitle: 'Chain deep-space combos through a shielded nebula grid.',
  },
];

type PatternId = 'glacier-cross' | 'cargo-vault' | 'diamond-ring' | 'twin-bridges' | 'corner-bastion';

function buildPatternLayout(
  pattern: PatternId,
  rows: number,
  cols: number,
): { layout: CellPreset[]; iceLayers: number; crateLayers: number } {
  const layout: CellPreset[] = [];
  let iceLayers = 0;
  let crateLayers = 0;
  const midR = Math.floor(rows / 2);
  const midC = Math.floor(cols / 2);

  const pushIce = (row: number, col: number, layers: number) => {
    layout.push({ row, col, ice: layers });
    iceLayers += layers;
  };
  const pushCrate = (row: number, col: number, layers: number) => {
    layout.push({ row, col, crate: layers });
    crateLayers += layers;
  };
  const pushBlocked = (row: number, col: number) => {
    layout.push({ row, col, blocked: true });
  };

  if (pattern === 'glacier-cross') {
    pushBlocked(0, 0);
    pushBlocked(0, cols - 1);
    pushBlocked(rows - 1, 0);
    pushBlocked(rows - 1, cols - 1);
    for (let c = 1; c < cols - 1; c++) {
      pushIce(midR - 1, c, c === midC - 1 || c === midC ? 2 : 1);
    }
    for (let r = 1; r < rows - 1; r++) {
      if (r === midR - 1) continue;
      pushIce(r, midC - 1, r === midR ? 2 : 1);
    }
  } else if (pattern === 'cargo-vault') {
    for (const c of [2, cols - 3]) {
      pushCrate(2, c, 2);
      pushCrate(rows - 3, c, 1);
    }
    pushIce(3, 3, 2);
    pushIce(3, 4, 2);
    pushIce(4, 3, 1);
    pushIce(4, 4, 1);
  } else if (pattern === 'diamond-ring') {
    pushBlocked(0, 0);
    pushBlocked(0, cols - 1);
    pushBlocked(rows - 1, 0);
    pushBlocked(rows - 1, cols - 1);
    const coords: Array<[number, number, number]> = [
      [1, 3, 1], [1, 4, 1],
      [2, 2, 1], [2, 5, 1],
      [3, 1, 1], [3, 6, 1],
      [4, 1, 1], [4, 6, 1],
      [5, 2, 1], [5, 5, 1],
      [6, 3, 1], [6, 4, 1],
    ];
    for (const [r, c, l] of coords) pushIce(r, c, l);
    pushCrate(3, 3, 1);
    pushCrate(4, 4, 1);
  } else if (pattern === 'twin-bridges') {
    pushBlocked(3, 0);
    pushBlocked(3, cols - 1);
    pushBlocked(4, 0);
    pushBlocked(4, cols - 1);
    for (let c = 1; c < cols - 1; c++) {
      pushIce(2, c, 1);
      pushIce(5, c, c === 3 || c === 4 ? 2 : 1);
    }
    pushCrate(3, 3, 2);
    pushCrate(4, 4, 2);
  } else {
    pushCrate(1, 1, 1);
    pushCrate(1, cols - 2, 1);
    pushCrate(rows - 2, 1, 1);
    pushCrate(rows - 2, cols - 2, 1);
    for (let r = 2; r <= 5; r++) {
      pushIce(r, 2, r === 3 || r === 4 ? 2 : 1);
      pushIce(r, 5, r === 3 || r === 4 ? 2 : 1);
    }
  }

  return { layout, iceLayers, crateLayers };
}

function pickDailyTileTypes(rng: () => number, count: number): TileColor[] {
  const pool = [...ALL_TILE_COLORS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

/**
 * Generates today's deterministic in-game Daily Mission as a real playable match-3 board.
 * Same dateKey always yields the same mission for every player, and it is strictly limited
 * to one attempt per calendar day via storage + UI guards.
 */
export function generateDailyQuestLevel(dateKey: string = getTodayDateKey()): DailyQuestMission {
  const seed = hashDateKey(`daily-mission-${dateKey}`);
  const rng = mulberry32(seed);

  const rewardPool: BoosterKind[] = ['cosmic-bomb', 'laser-block', 'nova-core'];
  const rewardBooster = rewardPool[seed % rewardPool.length];

  const theme = DAILY_THEMES[seed % DAILY_THEMES.length];
  const title = theme.names[Math.floor(rng() * theme.names.length)];

  const patterns: PatternId[] = [
    'glacier-cross',
    'cargo-vault',
    'diamond-ring',
    'twin-bridges',
    'corner-bastion',
  ];
  const pattern = patterns[Math.floor(rng() * patterns.length)];

  const rows = 8;
  const cols = 8;
  const tileTypes = pickDailyTileTypes(rng, 5);
  const { layout, iceLayers, crateLayers } = buildPatternLayout(pattern, rows, cols);

  const objectives: LevelObjective[] = [];
  if (iceLayers > 0) {
    const targetIce = Math.max(6, Math.min(iceLayers, Math.round(iceLayers * 0.85)));
    objectives.push({ kind: 'ice', target: targetIce });
  }
  if (crateLayers > 0) {
    objectives.push({ kind: 'crate', target: crateLayers });
  }
  // Always pair with a featured space item collection target so every daily feels unmistakably tied to the board
  const featuredColor = tileTypes[0];
  objectives.push({
    kind: 'tile',
    tileColor: featuredColor,
    target: 14 + Math.floor(rng() * 10),
  });

  const moves = 20 + Math.floor(rng() * 5); // 20–24 fair moves
  const parMoves = Math.max(10, moves - 7);
  const baseScore = 2400 + objectives.length * 600;
  const starThresholds: [number, number, number] = [
    baseScore,
    Math.round(baseScore * 1.45),
    Math.round(baseScore * 1.95),
  ];

  const level: LevelConfig = {
    id: `daily-${dateKey}`,
    index: -1,
    planetId: theme.planetId,
    title: `Daily: ${title}`,
    rows,
    cols,
    tileTypes,
    moves,
    parMoves,
    starThresholds,
    objectives,
    layout,
    tutorialHint: 'Daily Mission — one attempt today! Clear all goals to earn a booster & streak.',
    isDailyQuest: true,
    dailyDateKey: dateKey,
  };

  return {
    dateKey,
    title,
    subtitle: theme.subtitle,
    rewardBooster,
    level,
  };
}

export function computeNextDailyStreak(prev: DailyQuestState, dateKey: string): number {
  if (prev.lastCompletedDate === dateKey) return Math.max(1, prev.streak);
  const yesterday = getPreviousDateKey(dateKey);
  if (prev.lastCompletedDate === yesterday) return prev.streak + 1;
  return 1;
}

/**
 * Returns true once today's daily mission has been started or completed (strictly 1 play per day).
 */
export function hasUsedDailyQuestToday(
  dailyQuest: DailyQuestState,
  dateKey: string = getTodayDateKey(),
): boolean {
  if (dailyQuest.lastCompletedDate === dateKey) return true;
  if (!dailyQuest.today || dailyQuest.today.dateKey !== dateKey) return false;
  return Boolean(dailyQuest.today.started || dailyQuest.today.completed);
}

export function canPlayDailyQuestToday(
  dailyQuest: DailyQuestState,
  dateKey: string = getTodayDateKey(),
): boolean {
  return !hasUsedDailyQuestToday(dailyQuest, dateKey);
}

export function isDailyQuestCompletedToday(
  dailyQuest: DailyQuestState,
  dateKey: string = getTodayDateKey(),
): boolean {
  return hasUsedDailyQuestToday(dailyQuest, dateKey);
}
