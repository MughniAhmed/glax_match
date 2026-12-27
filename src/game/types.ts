export type TileColor =
  | 'fuel'
  | 'oxygen'
  | 'mineral'
  | 'flora'
  | 'beacon'
  | 'comet'
  | 'plasma'
  | 'prism'
  | 'saturn'
  | 'meteor'
  | 'pulsar'
  | 'ufo'
  | 'blackhole'
  | 'satellite';

export type SpecialKind = 'none' | 'line-h' | 'line-v' | 'nova' | 'quantum';

export type BoosterKind = 'cosmic-bomb' | 'laser-block' | 'nova-core';

export type BoosterInventory = Record<BoosterKind, number>;

export interface Tile {
  id: number;
  color: TileColor;
  special: SpecialKind;
  isNew?: boolean;
  isFalling?: boolean;
  isClearing?: boolean;
}

export interface Cell {
  row: number;
  col: number;
  blocked: boolean; // unmovable asteroid rock / void cutout
  ice: number; // 0, 1, or 2 layers of frozen hull ice beneath tile
  crate: number; // 0, 1, or 2 layers of meteor cargo blocking tile
  tile: Tile | null;
}

export type ObjectiveKind = 'score' | 'tile' | 'ice' | 'crate';

export interface LevelObjective {
  kind: ObjectiveKind;
  target: number;
  tileColor?: TileColor;
}

export type PlanetId = 'luna' | 'mars' | 'europa' | 'amber' | 'nebula';

export interface PlanetTheme {
  id: PlanetId;
  name: string;
  subtitle: string;
  backgroundUrl: string;
  accentHex: string;
  frameTint: string;
  overlayScrim: string;
}

export interface CellPreset {
  row: number;
  col: number;
  blocked?: boolean;
  ice?: number;
  crate?: number;
}

export interface LevelConfig {
  id: string;
  index: number;
  planetId: PlanetId;
  planetNumber?: number;
  title: string;
  rows: number;
  cols: number;
  tileTypes: TileColor[];
  moves: number;
  parMoves: number;
  starThresholds: [number, number, number];
  objectives: LevelObjective[];
  layout?: CellPreset[];
  tutorialHint?: string;
  boardDesignName?: string;
  isCustom?: boolean;
  isCommunity?: boolean;
  creatorName?: string;
  creatorUid?: string;
  creatorCode?: string;
  isDailyQuest?: boolean;
  dailyDateKey?: string;
}

export interface Position {
  row: number;
  col: number;
}

export interface MatchGroup {
  positions: Position[];
  color: TileColor;
  orientation: 'h' | 'v' | 'mixed';
  spawnSpecial: SpecialKind;
  spawnAt: Position;
}

export interface ClearedEvent {
  row: number;
  col: number;
  color: TileColor;
  special: SpecialKind;
  kind: 'tile' | 'ice' | 'crate' | 'beam-h' | 'beam-v' | 'nova' | 'quantum';
  /** Optional list of target coordinates for multi-ray laser block FX */
  targets?: Position[];
}

export interface ObjectiveProgress {
  score: number;
  tiles: Partial<Record<TileColor, number>>;
  ice: number;
  crate: number;
}

export interface GameSnapshot {
  board: Cell[][];
  score: number;
  movesLeft: number;
  movesUsed: number;
  collected: ObjectiveProgress;
  nextTileId: number;
}

export type ScreenMode =
  | 'splash'
  | 'title'
  | 'map'
  | 'playing'
  | 'paused'
  | 'victory'
  | 'gameover'
  | 'editor';

export interface LevelRecord {
  stars: number;
  bestScore: number;
  bestMovesUsed: number;
}

export interface GameSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
  autoHint: boolean;
  colorblindSymbols: boolean;
  reducedMotion: boolean;
  cutscenesEnabled?: boolean;
}

export interface LeaderboardEntry {
  id: string;
  pilotName: string;
  mode: 'sector' | 'daily-quest' | 'daily-math';
  score: number;
  label: string;
  worldNumber?: number;
  stars?: number;
  movesUsed?: number;
  correctCount?: number;
  totalQuestions?: number;
  dateKey: string;
  recordedAt: number;
}

export interface DailyQuestProgress {
  dateKey: string;
  started?: boolean;
  completed: boolean;
  won?: boolean;
  score: number;
  stars?: number;
  movesUsed?: number;
  correctCount: number;
  totalQuestions: number;
  rewardBooster: BoosterKind;
}

export interface DailyQuestState {
  streak: number;
  lastCompletedDate: string | null;
  totalCompleted: number;
  today: DailyQuestProgress | null;
}

export interface AchievementStats {
  tilesCleared: number;
  iceCleared: number;
  cratesCleared: number;
  boostersUsed: number;
  specialsTriggered: number;
  maxComboChain: number;
  bestMoveScore: number;
  bestLevelScore: number;
  sectorsCleared: number;
  perfectClears: number;
  shopPurchases: number;
}

export interface AchievementRecord {
  unlockedAt: number;
}

export interface LoginBonusState {
  streak: number; // consecutive days claimed (persists across 7-day cycles)
  lastClaimDate: string | null; // YYYY-MM-DD local date key
  totalClaims: number;
}

export interface SaveData {
  unlockedIndex: number; // highest campaign level index unlocked (0-based)
  records: Record<string, LevelRecord>;
  customLevels: LevelConfig[];
  boosters: BoosterInventory;
  credits: number;
  settings: GameSettings;
  pilotName: string;
  pilotCode: string;
  statusMessage: string;
  featuredBadgeId: string;
  leaderboard: LeaderboardEntry[];
  dailyQuest: DailyQuestState;
  stats: AchievementStats;
  achievements: Record<string, AchievementRecord>;
  seenCutscenes?: string[];
  shards?: number; // rare currency: Astral Shards
  loginBonus?: LoginBonusState;
}

export interface BoosterMeta {
  kind: BoosterKind;
  name: string;
  hotkey: string;
  shortDesc: string;
  howToForge: string;
  accentHex: string;
}

export const BOOSTER_META: Record<BoosterKind, BoosterMeta> = {
  'cosmic-bomb': {
    kind: 'cosmic-bomb',
    name: 'Cosmic Bomb',
    hotkey: '1',
    shortDesc: 'Clears an entire row',
    howToForge: 'Match 4 in a horizontal row',
    accentHex: '#f5a623',
  },
  'laser-block': {
    kind: 'laser-block',
    name: 'Laser Block',
    hotkey: '2',
    shortDesc: 'Removes all of one item type',
    howToForge: 'Match 5 in a straight line',
    accentHex: '#38bdf8',
  },
  'nova-core': {
    kind: 'nova-core',
    name: 'Nova Core',
    hotkey: '3',
    shortDesc: 'Blasts a 3×3 crater area',
    howToForge: 'Match an L or T shape (5+)',
    accentHex: '#fb7185',
  },
};

export interface SwapResolution {
  valid: boolean;
  board: Cell[][];
  steps: CascadeStep[];
  totalScoreDelta: number;
  totalCollectedDelta: ObjectiveProgress;
  nextTileId: number;
  hadCombo: boolean;
  maxChain: number;
}

export interface CascadeStep {
  boardAfterClear: Cell[][];
  boardAfterFall: Cell[][];
  events: ClearedEvent[];
  scoreDelta: number;
  chainIndex: number;
  comboLabel?: string;
}

export interface HintMove {
  from: Position;
  to: Position;
  priority: number;
}

export interface TileMeta {
  color: TileColor;
  label: string;
  symbol: string;
  primary: string;
  secondary: string;
  glow: string;
}

export const TILE_META: Record<TileColor, TileMeta> = {
  fuel: {
    color: 'fuel',
    label: 'Solar Core',
    symbol: 'S',
    primary: '#f5a623',
    secondary: '#ffd670',
    glow: 'rgba(245, 166, 35, 0.55)',
  },
  oxygen: {
    color: 'oxygen',
    label: 'Cryo Pod',
    symbol: 'O',
    primary: '#38bdf8',
    secondary: '#9ae6ff',
    glow: 'rgba(56, 189, 248, 0.55)',
  },
  mineral: {
    color: 'mineral',
    label: 'Nebula Shard',
    symbol: 'N',
    primary: '#a78bfa',
    secondary: '#ddd6fe',
    glow: 'rgba(167, 139, 250, 0.55)',
  },
  flora: {
    color: 'flora',
    label: 'Bio Spore',
    symbol: 'B',
    primary: '#34d399',
    secondary: '#a7f3d0',
    glow: 'rgba(52, 211, 153, 0.55)',
  },
  beacon: {
    color: 'beacon',
    label: 'Signal Flare',
    symbol: 'F',
    primary: '#fb7185',
    secondary: '#fecdd3',
    glow: 'rgba(251, 113, 133, 0.55)',
  },
  comet: {
    color: 'comet',
    label: 'Moon Pearl',
    symbol: 'M',
    primary: '#e2e8f0',
    secondary: '#ffffff',
    glow: 'rgba(226, 232, 240, 0.55)',
  },
  plasma: {
    color: 'plasma',
    label: 'Plasma Cell',
    symbol: 'P',
    primary: '#2dd4bf',
    secondary: '#99f6e4',
    glow: 'rgba(45, 212, 191, 0.55)',
  },
  prism: {
    color: 'prism',
    label: 'Star Prism',
    symbol: 'R',
    primary: '#fb923c',
    secondary: '#fed7aa',
    glow: 'rgba(251, 146, 60, 0.55)',
  },
  saturn: {
    color: 'saturn',
    label: 'Ring Core',
    symbol: 'G',
    primary: '#818cf8',
    secondary: '#c7d2fe',
    glow: 'rgba(129, 140, 248, 0.55)',
  },
  meteor: {
    color: 'meteor',
    label: 'Gold Meteor',
    symbol: 'D',
    primary: '#eab308',
    secondary: '#fef08a',
    glow: 'rgba(234, 179, 8, 0.55)',
  },
  pulsar: {
    color: 'pulsar',
    label: 'Pulsar Core',
    symbol: 'U',
    primary: '#e879f9',
    secondary: '#fae8ff',
    glow: 'rgba(232, 121, 249, 0.6)',
  },
  ufo: {
    color: 'ufo',
    label: 'Scout Saucer',
    symbol: 'V',
    primary: '#84cc16',
    secondary: '#ecfccb',
    glow: 'rgba(132, 204, 22, 0.58)',
  },
  blackhole: {
    color: 'blackhole',
    label: 'Singularity',
    symbol: 'K',
    primary: '#6366f1',
    secondary: '#fde68a',
    glow: 'rgba(99, 102, 241, 0.62)',
  },
  satellite: {
    color: 'satellite',
    label: 'Probe Sat',
    symbol: 'T',
    primary: '#0ea5e9',
    secondary: '#e0f2fe',
    glow: 'rgba(14, 165, 233, 0.58)',
  },
};

export const ALL_TILE_COLORS: TileColor[] = [
  'fuel',
  'oxygen',
  'mineral',
  'flora',
  'beacon',
  'comet',
  'plasma',
  'prism',
  'saturn',
  'meteor',
  'pulsar',
  'ufo',
  'blackhole',
  'satellite',
];
