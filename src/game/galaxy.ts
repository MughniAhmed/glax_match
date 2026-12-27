import { ALL_TILE_COLORS, LevelConfig, LevelObjective, PlanetId, PlanetTheme, TileColor } from './types';
import { PlanetAlienDesign, getAlienForWorld } from './aliens';
import { TOTAL_BOARD_DESIGNS, buildBoardDesign } from './boardDesigns';
import { CAMPAIGN_LEVELS, PLANET_ORDER, PLANETS } from './levels';

export const TOTAL_PLANETS = 999;
export const PLANETS_PER_CHART = 5;
export const PLANETS_PER_GALAXY = 50;
export const TOTAL_CHARTS = Math.ceil(TOTAL_PLANETS / PLANETS_PER_CHART); // 200
export const TOTAL_GALAXIES = Math.ceil(TOTAL_PLANETS / PLANETS_PER_GALAXY); // 20

// Total sectors: Worlds 1..5 have 2 handcrafted sectors each (10), Worlds 6..999 have 1 each (994) => 1,004
export const TOTAL_SECTORS = CAMPAIGN_LEVELS.length + (TOTAL_PLANETS - PLANET_ORDER.length);

export type EmblemStyle = 'cratered' | 'banded' | 'icy' | 'ringed' | 'crystal' | 'dualmoon' | 'aurora';

export interface GalaxyInfo {
  index: number; // 0..19
  name: string;
  startWorld: number; // 1-based inclusive
  endWorld: number; // 1-based inclusive
  startChart: number; // 0-based inclusive
  endChart: number; // 0-based inclusive
}

export interface WorldEntry {
  worldNumber: number; // 1..999
  key: string; // 'luna' | 'mars' | ... | 'world-6' .. 'world-999'
  name: string;
  subtitle: string;
  biome: PlanetId;
  galaxyIndex: number;
  chartIndex: number; // 0..199
  accentHex: string;
  backgroundUrl: string;
  frameTint: string;
  overlayScrim: string;
  hueShift: number; // CSS hue-rotate degrees
  saturate: number; // CSS saturate multiplier
  emblemStyle: EmblemStyle;
  emblemHue: number; // 0..359
  alien: PlanetAlienDesign;
  isClassic: boolean;
  sectors: LevelConfig[];
}

const GALAXY_NAMES = [
  'Solis Frontier',
  'Vela Expanse',
  'Cygnus Drift',
  'Lyra Arc',
  'Orion Crossing',
  'Carina Veil',
  'Draco Belt',
  'Aquila Reach',
  'Cassia Ring',
  'Perseus Gulf',
  'Pegasus Shoal',
  'Hydra Deep',
  'Scorpius Gate',
  'Taurus Spire',
  'Kestrel Halo',
  'Zephyr Corridor',
  'Astrea Core',
  'Hyperion Verge',
  'Elysium Rim',
  'Omega Horizon',
];

const NAME_PREFIXES = [
  'Aether', 'Alba', 'Altair', 'Antares', 'Apex', 'Arctis', 'Argon', 'Arion', 'Aster', 'Astra',
  'Atlas', 'Aura', 'Boreal', 'Caldera', 'Calypso', 'Caelum', 'Cinder', 'Cirrus', 'Cobalt', 'Corvus',
  'Cosmos', 'Cygni', 'Dione', 'Dorian', 'Draco', 'Ebon', 'Echo', 'Elda', 'Ember', 'Eos',
  'Erebus', 'Eris', 'Fable', 'Fenix', 'Flare', 'Frost', 'Galen', 'Gala', 'Halo', 'Helios',
  'Hesper', 'Ionis', 'Iris', 'Juno', 'Kairo', 'Kestrel', 'Kepler', 'Kora', 'Lumen', 'Lyra',
  'Marrow', 'Meridian', 'Mira', 'Mistral', 'Myra', 'Nadir', 'Nereid', 'Nimbus', 'Noctis', 'Nova',
  'Nyx', 'Onyx', 'Opal', 'Oria', 'Orion', 'Orbis', 'Pallas', 'Pax', 'Polaris', 'Prism',
  'Pyre', 'Quasar', 'Rhea', 'Rift', 'Rigel', 'Rime', 'Sable', 'Saffron', 'Selene', 'Seraph',
  'Sirius', 'Solace', 'Solis', 'Sora', 'Spire', 'Stellan', 'Strata', 'Talon', 'Taran', 'Tethys',
  'Thalass', 'Titan', 'Umbra', 'Valen', 'Vega', 'Vesper', 'Vesta', 'Vortex', 'Xylar', 'Zephyr',
];

const NAME_SUFFIXES = [
  'Prime', 'Reach', 'Drift', 'Haven', 'Basin', 'Ridge', 'Gate', 'Outpost', 'Sanctum', 'Atoll',
  'Cairn', 'Crater', 'Crest', 'Dune', 'Hollow', 'Isle', 'Key', 'Ledge', 'Mesa', 'Node',
  'Orbit', 'Peak', 'Point', 'Port', 'Pulse', 'Quay', 'Reef', 'Ring', 'Rise', 'Sands',
  'Shelf', 'Shoal', 'Spire', 'Steppe', 'Vale', 'Vault', 'Veil', 'Verge', 'Vista', 'Watch',
  'Arc', 'Bay', 'Bend', 'Cove', 'Deep', 'Edge', 'Fall', 'Fold', 'Glen', 'Keep',
];

const BIOME_SUBTITLES: Record<PlanetId, string[]> = {
  luna: [
    'Silver crater flats and quiet relay beacons',
    'Low-gravity regolith beneath pale starlight',
    'Basalt maria cut by ancient orbital dust lanes',
    'Sunlit rim cliffs over shadowed lunar basins',
  ],
  mars: [
    'Crimson mesas carved by dry iron winds',
    'Ochre canyons laced with buried frost veins',
    'Rust-colored dunes beneath hazy amber skies',
    'Highland scarps rich in deep thermal shards',
  ],
  europa: [
    'Crystalline ice ridges glowing under auroras',
    'Fractured sea crust shimmering with cryo pods',
    'Mirror glaciers swept by silent polar gusts',
    'Cobalt ice shelves hiding warm orbital vents',
  ],
  amber: [
    'Golden dust seas shadowed by colossal rings',
    'Sun-baked plateaus beneath drifting moon arcs',
    'Topaz canyon spires gleaming at perpetual dusk',
    'Honey-toned plains dotted with cargo wrecks',
  ],
  nebula: [
    'Violet crystal spires in luminous star dust',
    'Amethyst rock gardens drifting through plasma mist',
    'Indigo sanctuary lit by distant supernova arcs',
    'Glowing mineral reefs suspended in quiet nebula',
  ],
};

const EMBLEM_STYLES: EmblemStyle[] = [
  'cratered',
  'banded',
  'icy',
  'ringed',
  'crystal',
  'dualmoon',
  'aurora',
];

const BIOME_BASE_HUE: Record<PlanetId, number> = {
  luna: 215,
  mars: 16,
  europa: 196,
  amber: 38,
  nebula: 268,
};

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

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = s / 100;
  const light = l / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (n: number) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// Procedural worlds now draw from 144 unique board designs in ./boardDesigns.ts

export const GALAXIES: GalaxyInfo[] = Array.from({ length: TOTAL_GALAXIES }, (_, gIdx) => {
  const startWorld = gIdx * PLANETS_PER_GALAXY + 1;
  const endWorld = Math.min(TOTAL_PLANETS, (gIdx + 1) * PLANETS_PER_GALAXY);
  return {
    index: gIdx,
    name: GALAXY_NAMES[gIdx] ?? `Sector ${gIdx + 1}`,
    startWorld,
    endWorld,
    startChart: Math.floor((startWorld - 1) / PLANETS_PER_CHART),
    endChart: Math.floor((endWorld - 1) / PLANETS_PER_CHART),
  };
});

function generateWorldName(worldNumber: number): string {
  // Deterministic coprime stride guarantees unique prefix+suffix pairs across all 999 worlds
  // 100 * 50 = 5,000 unique combinations!
  const idx = worldNumber - 6; // 0..993
  const pIdx = (idx * 37 + 13) % NAME_PREFIXES.length;
  const sIdx = (idx * 17 + Math.floor(idx / NAME_PREFIXES.length) * 7 + 5) % NAME_SUFFIXES.length;
  return `${NAME_PREFIXES[pIdx]} ${NAME_SUFFIXES[sIdx]}`;
}

function buildProceduralWorld(worldNumber: number): WorldEntry {
  const rng = mulberry32(worldNumber * 2654435761);
  const biome = PLANET_ORDER[(worldNumber - 1 + Math.floor(rng() * 2)) % PLANET_ORDER.length];
  const baseTheme = PLANETS[biome];
  const galaxyIndex = Math.floor((worldNumber - 1) / PLANETS_PER_GALAXY);
  const chartIndex = Math.floor((worldNumber - 1) / PLANETS_PER_CHART);

  const hueShift = Math.round((rng() - 0.5) * 90);
  const saturate = Number((0.88 + rng() * 0.34).toFixed(2));
  const emblemHue = (BIOME_BASE_HUE[biome] + hueShift + 360) % 360;
  const accentHex = hslToHex((emblemHue + 28) % 360, 78, 66);
  const emblemStyle = EMBLEM_STYLES[Math.floor(rng() * EMBLEM_STYLES.length)];
  const subtitles = BIOME_SUBTITLES[biome];
  const subtitle = subtitles[Math.floor(rng() * subtitles.length)];
  const name = generateWorldName(worldNumber);

  // Smooth progression curve across Worlds 6..999
  const progress = (worldNumber - 6) / (TOTAL_PLANETS - 6); // 0..1
  const rows = 8;
  const cols = 8;
  // Curated palettes so every board keeps 5-6 high-contrast items while rotating all 14 variants
  const palettes: TileColor[][] = [
    ['fuel', 'oxygen', 'mineral', 'flora', 'plasma'],
    ['fuel', 'oxygen', 'prism', 'flora', 'saturn'],
    ['oxygen', 'mineral', 'beacon', 'pulsar', 'meteor'],
    ['fuel', 'flora', 'beacon', 'ufo', 'saturn', 'plasma'],
    ['oxygen', 'mineral', 'comet', 'prism', 'blackhole', 'meteor'],
    ['fuel', 'oxygen', 'flora', 'satellite', 'prism', 'pulsar'],
    ['mineral', 'beacon', 'comet', 'ufo', 'blackhole', 'meteor'],
    ['fuel', 'mineral', 'flora', 'pulsar', 'satellite', 'plasma'],
    ['oxygen', 'beacon', 'ufo', 'prism', 'blackhole', 'meteor'],
    ['fuel', 'satellite', 'pulsar', 'flora', 'saturn', 'comet'],
  ];
  const basePalette = palettes[(worldNumber - 6) % palettes.length];
  const colorCount = worldNumber < 12 ? 5 : 6;
  const tileTypes: TileColor[] =
    basePalette.length >= colorCount
      ? basePalette.slice(0, colorCount)
      : [...basePalette, ...ALL_TILE_COLORS.filter((c) => !basePalette.includes(c))].slice(0, colorCount);

  // Use a coprime stride so consecutive worlds always feature dramatically different board architectures
  const designId = ((worldNumber - 6) * 29 + galaxyIndex * 7) % TOTAL_BOARD_DESIGNS + Math.floor(progress * 2) * TOTAL_BOARD_DESIGNS;
  const design = buildBoardDesign(designId, rows, cols, progress);
  const { layout, iceCount, crateCount } = design;

  // Escalating challenge: tighter move budget as players climb through galaxies, balanced against obstacle density
  const difficultySqueeze = Math.round(progress * 4);
  const rawMoves = 22 + Math.round(iceCount * 0.24 + crateCount * 0.42 + (rng() * 3 - 1.5)) - difficultySqueeze;
  const moves = Math.max(17, Math.min(32, rawMoves));
  const parMoves = Math.max(10, moves - Math.round(6 + progress * 2));
  const s1 = Math.round((3000 + progress * 4600) / 100) * 100;
  const s2 = Math.round((s1 * (1.65 + progress * 0.12)) / 100) * 100;
  const s3 = Math.round((s1 * (2.4 + progress * 0.25)) / 100) * 100;

  const objectives: LevelObjective[] = [];
  if (iceCount > 0 && (worldNumber % 3 !== 2 || crateCount === 0)) {
    objectives.push({ kind: 'ice', target: iceCount });
  }
  if (crateCount > 0 && (worldNumber % 2 === 0 || iceCount === 0)) {
    objectives.push({ kind: 'crate', target: crateCount });
  }
  const targetColor = tileTypes[Math.floor(rng() * tileTypes.length)];
  const rawTileTarget = 18 + Math.min(22, Math.round(progress * 18 + rng() * 4));
  const tileTarget = Math.max(10, Math.min(rawTileTarget, Math.round(moves * 1.45)));
  objectives.push({ kind: 'tile', tileColor: targetColor, target: tileTarget });

  if (objectives.length < 3 && (worldNumber % 3 === 0 || progress > 0.35)) {
    const rawScoreGoal = Math.round((s1 * (0.85 + progress * 0.12)) / 100) * 100;
    const scoreGoal = Math.max(500, Math.min(s1, rawScoreGoal));
    objectives.push({ kind: 'score', target: scoreGoal });
  }

  const sectorIndex = CAMPAIGN_LEVELS.length + (worldNumber - 6); // 10..1003
  const level: LevelConfig = {
    id: `world-${worldNumber}`,
    index: sectorIndex,
    planetId: biome,
    planetNumber: worldNumber,
    title: `${name} Outpost`,
    boardDesignName: design.name,
    rows,
    cols,
    tileTypes,
    moves,
    parMoves,
    starThresholds: [s1, s2, s3],
    objectives,
    layout,
  };

  return {
    worldNumber,
    key: `world-${worldNumber}`,
    name,
    subtitle,
    biome,
    galaxyIndex,
    chartIndex,
    accentHex,
    backgroundUrl: baseTheme.backgroundUrl,
    frameTint: baseTheme.frameTint,
    overlayScrim: baseTheme.overlayScrim,
    hueShift,
    saturate,
    emblemStyle,
    emblemHue,
    alien: getAlienForWorld(worldNumber, emblemHue),
    isClassic: false,
    sectors: [level],
  };
}

// Build Worlds 1..5 preserving exact classic campaigns, then 6..999 deterministically
const CLASSIC_WORLD_STYLES: Record<PlanetId, { style: EmblemStyle; hue: number }> = {
  luna: { style: 'cratered', hue: 215 },
  mars: { style: 'banded', hue: 16 },
  europa: { style: 'icy', hue: 196 },
  amber: { style: 'ringed', hue: 38 },
  nebula: { style: 'crystal', hue: 268 },
};

let cachedWorlds: WorldEntry[] | null = null;
let cachedLevels: LevelConfig[] | null = null;

function ensureWorldsBuilt(): WorldEntry[] {
  if (cachedWorlds) return cachedWorlds;

  const list: WorldEntry[] = [];
  PLANET_ORDER.forEach((planetId, idx) => {
    const theme = PLANETS[planetId];
    const worldNumber = idx + 1;
    const classicLevels = CAMPAIGN_LEVELS.filter((l) => l.planetId === planetId).map((l) => ({
      ...l,
      planetNumber: worldNumber,
    }));
    list.push({
      worldNumber,
      key: planetId,
      name: theme.name,
      subtitle: theme.subtitle,
      biome: planetId,
      galaxyIndex: 0,
      chartIndex: 0,
      accentHex: theme.accentHex,
      backgroundUrl: theme.backgroundUrl,
      frameTint: theme.frameTint,
      overlayScrim: theme.overlayScrim,
      hueShift: 0,
      saturate: 1,
      emblemStyle: CLASSIC_WORLD_STYLES[planetId].style,
      emblemHue: CLASSIC_WORLD_STYLES[planetId].hue,
      alien: getAlienForWorld(worldNumber, CLASSIC_WORLD_STYLES[planetId].hue),
      isClassic: true,
      sectors: classicLevels,
    });
  });

  // Safety set to ensure 100% unique names even if classic names ever collided
  const seenNames = new Set(list.map((w) => w.name));
  for (let w = 6; w <= TOTAL_PLANETS; w++) {
    const entry = buildProceduralWorld(w);
    if (seenNames.has(entry.name)) {
      entry.name = `${entry.name} ${w}`;
      entry.sectors[0].title = `${entry.name} Outpost`;
    }
    seenNames.add(entry.name);
    list.push(entry);
  }

  cachedWorlds = list;
  cachedLevels = list.flatMap((w) => w.sectors);
  return cachedWorlds;
}

export function getAllWorlds(): WorldEntry[] {
  return ensureWorldsBuilt();
}

export function getAllCampaignLevels(): LevelConfig[] {
  ensureWorldsBuilt();
  return cachedLevels!;
}

export function getWorldByNumber(worldNumber: number): WorldEntry {
  const worlds = ensureWorldsBuilt();
  const clamped = Math.max(1, Math.min(TOTAL_PLANETS, Math.floor(worldNumber)));
  return worlds[clamped - 1];
}

export function getWorldsInChart(chartIndex: number): WorldEntry[] {
  const worlds = ensureWorldsBuilt();
  const clamped = Math.max(0, Math.min(TOTAL_CHARTS - 1, Math.floor(chartIndex)));
  const start = clamped * PLANETS_PER_CHART;
  return worlds.slice(start, start + PLANETS_PER_CHART);
}

export function getCampaignLevelByIndex(index: number): LevelConfig {
  const levels = getAllCampaignLevels();
  const clamped = Math.max(0, Math.min(levels.length - 1, Math.floor(index)));
  return levels[clamped];
}

export function getWorldForLevel(level: LevelConfig): WorldEntry | null {
  if (level.isCustom) return null;
  if (typeof level.planetNumber === 'number') {
    return getWorldByNumber(level.planetNumber);
  }
  const classicIdx = PLANET_ORDER.indexOf(level.planetId);
  if (classicIdx >= 0) return getWorldByNumber(classicIdx + 1);
  return getWorldByNumber(1);
}

export function getThemeForLevel(level: LevelConfig): PlanetTheme & { hueShift?: number; saturate?: number } {
  const world = getWorldForLevel(level);
  if (!world) return PLANETS[level.planetId];
  return {
    id: world.biome,
    name: world.isClassic ? world.name : `#${world.worldNumber} ${world.name}`,
    subtitle: world.subtitle,
    backgroundUrl: world.backgroundUrl,
    accentHex: world.accentHex,
    frameTint: world.frameTint,
    overlayScrim: world.overlayScrim,
    hueShift: world.hueShift,
    saturate: world.saturate,
  };
}

export function searchWorlds(query: string, limit = 8): WorldEntry[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];
  const worlds = ensureWorldsBuilt();

  // Exact or prefix number lookup first (e.g. "999", "#42")
  const numClean = trimmed.replace(/^#/, '');
  if (/^\d+$/.test(numClean)) {
    const exactNum = Number(numClean);
    const matches: WorldEntry[] = [];
    if (exactNum >= 1 && exactNum <= TOTAL_PLANETS) {
      matches.push(worlds[exactNum - 1]);
    }
    for (const w of worlds) {
      if (matches.length >= limit) break;
      if (w.worldNumber !== exactNum && String(w.worldNumber).startsWith(numClean)) {
        matches.push(w);
      }
    }
    return matches;
  }

  const out: WorldEntry[] = [];
  for (const w of worlds) {
    if (out.length >= limit) break;
    if (w.name.toLowerCase().includes(trimmed)) {
      out.push(w);
    }
  }
  return out;
}
