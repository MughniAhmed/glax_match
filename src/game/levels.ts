import { CellPreset, LevelConfig, PlanetId, PlanetTheme } from './types';

export const TITLE_BG_URL = '/src/assets/images/scifi_title_galaxy_1798365705715.jpg';
export const STARMAP_BG_URL = '/src/assets/images/scifi_starmap_nebula_1798365706146.jpg';
export const ENCYCLOPEDIA_BG_URL = '/src/assets/images/scifi_encyclopedia_bg_1798365706091.jpg';

export const PLANETS: Record<PlanetId, PlanetTheme> = {
  luna: {
    id: 'luna',
    name: 'Luna Reach',
    subtitle: 'Quiet crater basin and solar relay outpost',
    backgroundUrl: '/src/assets/images/planet_luna_1798056007506.jpg',
    accentHex: '#f5b841',
    frameTint: 'rgba(14, 22, 46, 0.78)',
    overlayScrim: 'rgba(7, 11, 24, 0.36)',
  },
  mars: {
    id: 'mars',
    name: 'Red Mesa',
    subtitle: 'Terracotta canyons dusted with frozen ice veins',
    backgroundUrl: '/src/assets/images/planet_mars_1798056008101.jpg',
    accentHex: '#ef7d57',
    frameTint: 'rgba(34, 18, 28, 0.78)',
    overlayScrim: 'rgba(18, 9, 14, 0.36)',
  },
  europa: {
    id: 'europa',
    name: 'Europa Drift',
    subtitle: 'Sculpted glacier ridges beneath pale auroras',
    backgroundUrl: '/src/assets/images/planet_europa_1798056008567.jpg',
    accentHex: '#5eead4',
    frameTint: 'rgba(10, 27, 42, 0.78)',
    overlayScrim: 'rgba(6, 15, 24, 0.34)',
  },
  amber: {
    id: 'amber',
    name: 'Amber Ring',
    subtitle: 'Golden dune moon shadowed by colossal rings',
    backgroundUrl: '/src/assets/images/planet_amber_1798056008935.jpg',
    accentHex: '#f5c063',
    frameTint: 'rgba(28, 22, 34, 0.78)',
    overlayScrim: 'rgba(12, 10, 20, 0.34)',
  },
  nebula: {
    id: 'nebula',
    name: 'Amethyst Core',
    subtitle: 'Bioluminescent asteroid sanctuary in deep space',
    backgroundUrl: '/src/assets/images/planet_nebula_1798056010203.jpg',
    accentHex: '#c084fc',
    frameTint: 'rgba(24, 15, 42, 0.78)',
    overlayScrim: 'rgba(10, 6, 20, 0.36)',
  },
};

export const PLANET_ORDER: PlanetId[] = ['luna', 'mars', 'europa', 'amber', 'nebula'];

function iceRect(r1: number, c1: number, r2: number, c2: number, layers = 1): CellPreset[] {
  const out: CellPreset[] = [];
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      out.push({ row: r, col: c, ice: layers });
    }
  }
  return out;
}

function cornersBlocked(rows: number, cols: number): CellPreset[] {
  return [
    { row: 0, col: 0, blocked: true },
    { row: 0, col: cols - 1, blocked: true },
    { row: rows - 1, col: 0, blocked: true },
    { row: rows - 1, col: cols - 1, blocked: true },
  ];
}

export const CAMPAIGN_LEVELS: LevelConfig[] = [
  // PLANET 1: Luna Reach (Clear rules & Power-ups tutorial)
  {
    id: 'luna-1',
    index: 0,
    planetId: 'luna',
    title: 'Landing Beacon',
    rows: 7,
    cols: 7,
    tileTypes: ['fuel', 'oxygen', 'mineral', 'flora'],
    moves: 18,
    parMoves: 10,
    starThresholds: [800, 1600, 2600],
    objectives: [
      { kind: 'tile', tileColor: 'fuel', target: 12 },
      { kind: 'tile', tileColor: 'oxygen', target: 12 },
    ],
    tutorialHint: 'Match 3 identical space items to power the lander. Match 4 in a row to forge a Line Blaster.',
  },
  {
    id: 'luna-2',
    index: 1,
    planetId: 'luna',
    title: 'Solar Relay',
    rows: 8,
    cols: 8,
    tileTypes: ['fuel', 'oxygen', 'mineral', 'flora', 'beacon'],
    moves: 18,
    parMoves: 12,
    starThresholds: [1700, 3000, 4600],
    objectives: [
      { kind: 'tile', tileColor: 'fuel', target: 18 },
      { kind: 'tile', tileColor: 'beacon', target: 16 },
      { kind: 'score', target: 1700 },
    ],
    tutorialHint: 'Match L or T shapes for a 3×3 Nova Core, or 5 in a line for a Quantum Orb.',
  },

  // PLANET 2: Red Mesa (Introduces Frozen Hull Ice)
  {
    id: 'mars-1',
    index: 2,
    planetId: 'mars',
    title: 'Canyon Thaw',
    rows: 8,
    cols: 8,
    tileTypes: ['fuel', 'oxygen', 'mineral', 'flora', 'beacon'],
    moves: 19,
    parMoves: 13,
    starThresholds: [1900, 3400, 5200],
    objectives: [
      { kind: 'ice', target: 12 },
      { kind: 'tile', tileColor: 'oxygen', target: 14 },
    ],
    layout: iceRect(2, 2, 5, 4, 1),
    tutorialHint: 'Frozen tiles cannot move! Match adjacent free tiles with them to shatter the ice.',
  },
  {
    id: 'mars-2',
    index: 3,
    planetId: 'mars',
    title: 'Dust Vault',
    rows: 8,
    cols: 8,
    tileTypes: ['fuel', 'oxygen', 'mineral', 'flora', 'beacon'],
    moves: 21,
    parMoves: 14,
    starThresholds: [2600, 4400, 6600],
    objectives: [
      { kind: 'ice', target: 20 },
      { kind: 'tile', tileColor: 'mineral', target: 20 },
    ],
    layout: [
      ...iceRect(1, 2, 2, 5, 1),
      ...iceRect(3, 3, 4, 4, 2),
      ...iceRect(5, 2, 6, 5, 1),
    ],
  },

  // PLANET 3: Europa Drift (Introduces Asteroid Rock cutouts)
  {
    id: 'europa-1',
    index: 4,
    planetId: 'europa',
    title: 'Glacier Arch',
    rows: 8,
    cols: 8,
    tileTypes: ['fuel', 'oxygen', 'mineral', 'flora', 'beacon'],
    moves: 20,
    parMoves: 14,
    starThresholds: [2500, 4200, 6200],
    objectives: [
      { kind: 'ice', target: 16 },
      { kind: 'tile', tileColor: 'oxygen', target: 22 },
    ],
    layout: [
      ...cornersBlocked(8, 8),
      ...iceRect(2, 1, 2, 6, 1),
      ...iceRect(5, 1, 5, 6, 1),
      { row: 3, col: 3, ice: 2 },
      { row: 3, col: 4, ice: 2 },
      { row: 4, col: 3, ice: 2 },
      { row: 4, col: 4, ice: 2 },
    ],
    tutorialHint: 'Dark basalt rocks block movement. Route cascades through the center ice bridge.',
  },
  {
    id: 'europa-2',
    index: 5,
    planetId: 'europa',
    title: 'Aurora Basin',
    rows: 8,
    cols: 8,
    tileTypes: ['fuel', 'oxygen', 'mineral', 'flora', 'beacon', 'comet'],
    moves: 22,
    parMoves: 15,
    starThresholds: [3000, 5000, 7400],
    objectives: [
      { kind: 'ice', target: 24 },
    ],
    layout: [
      { row: 3, col: 0, blocked: true },
      { row: 4, col: 0, blocked: true },
      { row: 3, col: 7, blocked: true },
      { row: 4, col: 7, blocked: true },
      ...iceRect(1, 2, 6, 5, 1),
    ],
  },

  // PLANET 4: Amber Ring (Introduces Meteor Cargo Crates)
  {
    id: 'amber-1',
    index: 6,
    planetId: 'amber',
    title: 'Dune Cargo',
    rows: 8,
    cols: 8,
    tileTypes: ['fuel', 'oxygen', 'mineral', 'flora', 'beacon'],
    moves: 22,
    parMoves: 15,
    starThresholds: [2800, 4700, 7000],
    objectives: [
      { kind: 'crate', target: 8 },
      { kind: 'tile', tileColor: 'fuel', target: 22 },
    ],
    layout: [
      { row: 2, col: 2, crate: 1 },
      { row: 2, col: 5, crate: 1 },
      { row: 3, col: 3, crate: 1 },
      { row: 3, col: 4, crate: 1 },
      { row: 4, col: 3, crate: 1 },
      { row: 4, col: 4, crate: 1 },
      { row: 5, col: 2, crate: 1 },
      { row: 5, col: 5, crate: 1 },
    ],
    tutorialHint: 'Match adjacent tiles or blast specials to crack open meteor cargo crates.',
  },
  {
    id: 'amber-2',
    index: 7,
    planetId: 'amber',
    title: 'Ring Spire',
    rows: 8,
    cols: 8,
    tileTypes: ['fuel', 'oxygen', 'mineral', 'flora', 'beacon', 'comet'],
    moves: 24,
    parMoves: 16,
    starThresholds: [3400, 5600, 8200],
    objectives: [
      { kind: 'crate', target: 10 },
      { kind: 'tile', tileColor: 'comet', target: 20 },
    ],
    layout: [
      ...cornersBlocked(8, 8),
      { row: 2, col: 3, crate: 2 },
      { row: 2, col: 4, crate: 2 },
      { row: 3, col: 2, crate: 1 },
      { row: 3, col: 5, crate: 1 },
      { row: 4, col: 2, crate: 1 },
      { row: 4, col: 5, crate: 1 },
      { row: 5, col: 3, crate: 2 },
      { row: 5, col: 4, crate: 2 },
      { row: 3, col: 3, ice: 1 },
      { row: 3, col: 4, ice: 1 },
      { row: 4, col: 3, ice: 1 },
      { row: 4, col: 4, ice: 1 },
      { row: 6, col: 2, crate: 1 },
      { row: 6, col: 5, crate: 1 },
    ],
    tutorialHint: 'Moon Pearls appear across the outer rings! Combine two specials to clear wide lanes.',
  },

  // PLANET 5: Amethyst Core (Mastery challenges)
  {
    id: 'nebula-1',
    index: 8,
    planetId: 'nebula',
    title: 'Prism Gate',
    rows: 8,
    cols: 8,
    tileTypes: ['fuel', 'oxygen', 'mineral', 'flora', 'beacon', 'comet'],
    moves: 24,
    parMoves: 17,
    starThresholds: [3800, 6200, 9000],
    objectives: [
      { kind: 'ice', target: 16 },
      { kind: 'crate', target: 8 },
    ],
    layout: [
      { row: 0, col: 0, blocked: true },
      { row: 0, col: 7, blocked: true },
      { row: 7, col: 0, blocked: true },
      { row: 7, col: 7, blocked: true },
      ...iceRect(2, 2, 5, 5, 1),
      { row: 1, col: 3, crate: 1 },
      { row: 1, col: 4, crate: 1 },
      { row: 3, col: 1, crate: 1 },
      { row: 4, col: 1, crate: 1 },
      { row: 3, col: 6, crate: 1 },
      { row: 4, col: 6, crate: 1 },
      { row: 6, col: 3, crate: 1 },
      { row: 6, col: 4, crate: 1 },
    ],
  },
  {
    id: 'nebula-2',
    index: 9,
    planetId: 'nebula',
    title: 'Heart of the Belt',
    rows: 8,
    cols: 8,
    tileTypes: ['fuel', 'oxygen', 'mineral', 'flora', 'beacon', 'comet'],
    moves: 26,
    parMoves: 18,
    starThresholds: [4600, 7600, 11000],
    objectives: [
      { kind: 'ice', target: 16 },
      { kind: 'crate', target: 8 },
      { kind: 'tile', tileColor: 'mineral', target: 22 },
    ],
    layout: [
      { row: 0, col: 3, blocked: true },
      { row: 0, col: 4, blocked: true },
      { row: 7, col: 3, blocked: true },
      { row: 7, col: 4, blocked: true },
      ...iceRect(2, 1, 5, 6, 1).filter(
        (c) =>
          !((c.row === 3 || c.row === 4) && (c.col === 3 || c.col === 4)) &&
          !((c.row === 2 || c.row === 5) && (c.col === 2 || c.col === 5)),
      ),
      { row: 3, col: 3, crate: 2 },
      { row: 3, col: 4, crate: 2 },
      { row: 4, col: 3, crate: 2 },
      { row: 4, col: 4, crate: 2 },
      { row: 2, col: 2, crate: 1 },
      { row: 2, col: 5, crate: 1 },
      { row: 5, col: 2, crate: 1 },
      { row: 5, col: 5, crate: 1 },
    ],
  },
];

export function getPlanetLevels(planetId: PlanetId): LevelConfig[] {
  return CAMPAIGN_LEVELS.filter((l) => l.planetId === planetId);
}

export function getLevelById(id: string, customLevels: LevelConfig[] = []): LevelConfig | undefined {
  return CAMPAIGN_LEVELS.find((l) => l.id === id) ?? customLevels.find((l) => l.id === id);
}
