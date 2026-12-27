import { GALAXIES, WorldEntry, getAllWorlds } from './galaxy';
import { computeSequentialUnlockedIndex } from './storage';
import { PlanetId, SaveData } from './types';

export interface PlanetLoreEntry {
  worldNumber: number;
  classification: string;
  starSystem: string;
  coordinates: string;
  gravityG: string;
  surfaceTempC: string;
  atmosphere: string;
  dayLength: string;
  hazardProfile: string;
  loreTitle: string;
  loreDescription: string;
  expeditionLog: string;
  alienHabitat: string;
  alienDiet: string;
  alienTemperament: string;
  alienLore: string;
}

export type EncyclopediaFilter = 'all' | 'unlocked' | 'locked' | 'classic';

export interface EncyclopediaSummary {
  totalWorlds: number;
  unlockedWorlds: number;
  chartedWorlds: number;
  threeStarWorlds: number;
  speciesUnlocked: number;
}

const CLASSIC_LORE: Record<number, Omit<PlanetLoreEntry, 'worldNumber'>> = {
  1: {
    classification: 'Lunar Outpost · Class-M Satellite',
    starSystem: 'Solis-A',
    coordinates: '001.14 · +02.8°',
    gravityG: '0.18 g',
    surfaceTempC: '-48°C',
    atmosphere: 'Thin Exosphere · N2 Trace',
    dayLength: '29.4 h',
    hazardProfile: 'Micrometeor Dust · Low Thermal Drift',
    loreTitle: 'First Light Across the Sea of Echoes',
    loreDescription:
      'Luna Reach was the first stepping stone beyond the home orbit. Its basalt plains cradle antique relay dishes whose golden reflectors still pulse whenever solar winds sweep past the crater wall. Explorers calibrate their warp compasses here before attempting any outer jump.',
    expeditionLog:
      'Beacon arrays aligned at dawn. Acoustic sensors caught faint harmonic echoes rebounding inside Crater Four—later traced to hopping colonies of Lumina.',
    alienHabitat: 'Sun-warmed basalt rims and shallow relay craters',
    alienDiet: 'Static solar dust and condensed frost dew',
    alienTemperament: 'Curious · Playful',
    alienLore:
      'Lumina Hoppers migrate in quiet arcs following the terminator line, bouncing higher than a shuttle antenna whenever a match-3 pulse echoes beneath the regolith.',
  },
  2: {
    classification: 'Arid Frontier · Iron-Oxide World',
    starSystem: 'Solis-B',
    coordinates: '008.72 · -11.4°',
    gravityG: '0.41 g',
    surfaceTempC: '-19°C',
    atmosphere: 'Thin CO2 · Iron Dust',
    dayLength: '24.6 h',
    hazardProfile: 'Permafrost Ice Veins · Cargo Drift',
    loreTitle: 'Beneath the Terracotta Frost',
    loreDescription:
      'Red Mesa rises from ancient riverbeds stained deep copper by oxidized ore. Beneath its dusty scarps lie crystalline frost shelves locked under wind-scoured canyon floors. Long-haul salvagers dropped armored crates here during the early Solis Crossing, leaving a maze of buried fuel caches.',
    expeditionLog:
      'Core drills broke through three meters of warm shale into a sapphire ice seam. Local fauna immediately gathered around the steam vents.',
    alienHabitat: 'Subsurface thermal pockets beside frost fissures',
    alienDiet: 'Mineral salt crusts and trace iron spores',
    alienTemperament: 'Industrious · Shy',
    alienLore:
      'Cinder Sniffers sense heat signatures through solid canyon stone. Whenever explorers crack open frozen veins, whole burrows pop upright to inspect the warm glow.',
  },
  3: {
    classification: 'Cryo Moon · Subsurface Ocean',
    starSystem: 'Vespera-IV',
    coordinates: '019.05 · +31.9°',
    gravityG: '0.14 g',
    surfaceTempC: '-142°C',
    atmosphere: 'Cryo Oxygen Halo · Aurora Active',
    dayLength: '42.1 h',
    hazardProfile: 'Double-Layered Glacial Shells · High Slip',
    loreTitle: 'The Lantern Beneath the Ice',
    loreDescription:
      'Europa Drift drifts beneath sweeping sheets of teal aurora. Its mirror-smooth glaciers fracture every orbital tide, revealing glowing blue brine below. The oldest relay buoys on record float half-frozen along its northern shelf, humming steadily through centuries of silent polar night.',
    expeditionLog:
      'Thermal lanterns lowered into Ridge Nine illuminated translucent silhouettes gliding beneath the crust in disciplined spirals.',
    alienHabitat: 'Frozen tide pools and glowing glacial caves',
    alienDiet: 'Bioluminescent brine plankton and ice crystals',
    alienTemperament: 'Territorial · Clever',
    alienLore:
      'Glacier Jellies form fierce attachments to crystal-clear ice cubes, nudging them across frozen lakes like prized gemstones and chiming softly when one shatters.',
  },
  4: {
    classification: 'Ringed Gas Moon · Topaz Desert',
    starSystem: 'Aurelia Prime',
    coordinates: '034.61 · -04.2°',
    gravityG: '0.86 g',
    surfaceTempC: '+38°C',
    atmosphere: 'Dense Amber Haze · N2 / Argon',
    dayLength: '19.8 h',
    hazardProfile: 'Reinforced Cargo Wrecks · Ring Shadow Squalls',
    loreTitle: 'Cathedrals of Golden Dust',
    loreDescription:
      'Shadowed eternally by the towering golden rings of Aurelia, Amber Ring burns copper at twilight and silver at noon. Ancient freighters skimming too close to the inner ring shed cargo pods across its dunes, transforming the plateau into a gilded salvage graveyard lit by drifting dust arcs.',
    expeditionLog:
      'Solar sails caught steady thermal drafts between twin dune spires. Hundreds of luminous wings lifted together as the ring eclipse swept overhead.',
    alienHabitat: 'Wind-carved amber arches facing the planet rings',
    alienDiet: 'Warm pollen drifting from canyon oasis vines',
    alienTemperament: 'Graceful · Alert',
    alienLore:
      'Ringlet Moths navigate exclusively by polarized light refracted off the giant rings overhead, fluttering in glowing ribbons ahead of approaching sand squalls.',
  },
  5: {
    classification: 'Nebula Sanctuary · Crystal Core',
    starSystem: 'Amethyst Rift',
    coordinates: '052.90 · +47.3°',
    gravityG: '0.62 g',
    surfaceTempC: '-76°C',
    atmosphere: 'Ionized Xenon · Luminous Mist',
    dayLength: '15.2 h',
    hazardProfile: 'Layered Cryo-Crystal Locks · Dense Cargo Vaults',
    loreTitle: 'Heart of the Singing Spire',
    loreDescription:
      'Suspended inside an ionized filament of the Solis Frontier, Amethyst Core glows with natural mineral reefs that chime when distant supernovas ripple past. Scholars believe the planet formed around a shattered comet nucleus, trapping violet starlight deep within its crystalline arches.',
    expeditionLog:
      'Long-range spectrographs confirmed every spire resonates in harmonic fifths. Our crew stood silent for ten minutes just listening to the horizon sing.',
    alienHabitat: 'High amethyst spires suspended in nebula mist',
    alienDiet: 'Resonant plasma motes and starlight condensates',
    alienTemperament: 'Serene · Watchful',
    alienLore:
      'Amethyst Gazers perch motionless at the summit of crystalline cliffs, blinking in rhythm with distant pulsars as if charting the sky alongside passing explorers.',
  },
};

const BIOME_CLASSES: Record<PlanetId, string[]> = {
  luna: ['Regolith Moon', 'Airless Crater World', 'Basalt Satellite', 'Tidal Relay Moon'],
  mars: ['Iron-Oxide World', 'Arid Canyon Planet', 'Red Highland Sphere', 'Dust-Veiled Terrestrial'],
  europa: ['Cryo Ocean Moon', 'Glacial Crust World', 'Aurora Ice Sphere', 'Frozen Tidally-Locked'],
  amber: ['Ringed Dust Moon', 'Topaz Desert World', 'Golden Equatorial', 'Arid Dune Satellite'],
  nebula: ['Crystal Nebula World', 'Ionized Reef Planet', 'Violet Star-Core', 'Luminous Sanctuary'],
};

const BIOME_ATMOSPHERES: Record<PlanetId, string[]> = {
  luna: ['Trace Exosphere', 'Thin Argon Veil', 'Vacuum · Solar Wind', 'Low-Pressure Helium'],
  mars: ['Thin CO2 · Iron Haze', 'Amber Dust · CO2', 'Dry Nitrogen · Rust', 'High-Altitude Carbonic'],
  europa: ['Cryo Oxygen Halo', 'Vapor Ice · Aurora', 'Frigid Methane Mist', 'Ionized Polar Fog'],
  amber: ['Dense Nitrogen · Argon', 'Golden Aerosol Haze', 'Warm Silicate Wind', 'Layered Amber Cloud'],
  nebula: ['Xenon Glow · Mist', 'Charged Plasma Veil', 'Violet Ionized Air', 'Luminous Ether Haze'],
};

const BIOME_HAZARDS: Record<PlanetId, string[]> = {
  luna: ['Micrometeor Showers', 'Deep Regolith Rifts', 'Unshielded Flare Gusts', 'Low-G Cargo Drift'],
  mars: ['Buried Frost Veins', 'Thermal Dust Squalls', 'Fractured Shale Plates', 'Orbital Crate Drops'],
  europa: ['Multi-Layer Ice Locks', 'Brine Geyser Shifts', 'Mirror-Glare Storms', 'Sub-Crust Tremors'],
  amber: ['Double-Sealed Cargo', 'Ring Shadow Squalls', 'Sinking Dune Pockets', 'High-Voltage Statics'],
  nebula: ['Resonant Ice Crystals', 'Ion Surge Currents', 'Dense Vault Matrices', 'Phase-Shifting Mist'],
};

const LORE_TITLES_PREFIX = [
  'Chronicles of',
  'Signal Over',
  'Echoes Beneath',
  'The Drift of',
  'Watchers of',
  'Shadows Along',
  'Lanterns on',
  'Songs from',
  'The Archive of',
  'Tides Around',
];

const BIOME_LORE_OPENERS: Record<PlanetId, string[]> = {
  luna: [
    'Silver dust settles softly across terraced crater walls that have stayed untouched for a billion orbits.',
    'Orbiting silently beneath cold starlight, this basalt world preserves the faint footprints of early probe relays.',
    'Long shadows stretch over obsidian basins where ancient solar collectors still glint on the rim.',
  ],
  mars: [
    'Towering rust-colored cliffs frame narrow canyon corridors carved long before the surrounding galaxy cooled.',
    'Crimson trade winds roll over buried cryo-seams, sculpting shifting dunes across abandoned landing pads.',
    'Deep thermal vents hiss beneath cracked ochre crust, warming hidden pockets of crystalline frost.',
  ],
  europa: [
    'Translucent ridges arch over a dark tidal sea illuminated only by sweeping ribbons of polar aurora.',
    'Every orbital cycle fractures the outer ice plate, tossing sparkling frost shards across mirror-like plains.',
    'Subzero squalls polish glacial cliffs to glass, trapping ancient beacons beneath glistening sapphire shells.',
  ],
  amber: [
    'Colossal rings spill warm honey-colored bands across desert plateaus shimmering in perpetual golden dusk.',
    'Wind-worn topaz spires rise above drifting sand seas peppered with weathered orbital cargo pods.',
    'Charged ring shadows sweep rapidly over the horizon, cooling sun-baked rock into humming canyon mazes.',
  ],
  nebula: [
    'Violet nebula filaments drape low over crystalline mineral gardens glowing with quiet borrowed starlight.',
    'Ionized plasma clouds drift between floating rock arches, turning every cascade into a ringing chord.',
    'Deep inside a luminous gas veil, amethyst veins trap light from distant supernovas in shimmering strata.',
  ],
};

const LORE_MIDDLES = [
  'Long-range cartographers flagged the world after picking up repeating orbital pulses along its equator.',
  'Passing scout vessels mapped dozens of puzzle-locked supply nodes scattered between natural rock formations.',
  'Survey teams note that matching local energy shards triggers brief atmospheric shimmers visible from orbit.',
  'Archive records describe a tranquil haven where debris rings settle into geometric grids across the crust.',
  'Deep-space beacons stationed above the north pole relay steady harmonic chimes back toward Solis Frontier.',
  'Its shifting terrain demands crisp move economy, yet rewards careful explorers with pristine mineral yields.',
];

const EXPEDITION_LOGS = [
  'Sensor sweep stabilized. Local energy signatures respond cleanly to orbital beam clears.',
  'Crew planted a brass chart marker on the northern ridge and logged clear skies across all three quadrants.',
  'Unusual harmonic resonance recorded right after a four-tile cascade cleared the upper shelf.',
  'Recon drone returned intact with crystalline dust samples and an unexpectedly cheerful alien recording.',
  'Ring-shadow timing confirmed. Recommended launching during calm solar windows for optimal visibility.',
  'Ice-core scan indicates trapped minerals remain locked in place until adjacent fissures fracture.',
];

const ALIEN_HABITATS: Record<PlanetId, string[]> = {
  luna: ['Shadowed crater shelves', 'Relay dish undersides', 'Quiet basalt ledges'],
  mars: ['Warm canyon fissures', 'Buried ore caverns', 'Sunlit rust mesas'],
  europa: ['Sub-crust aurora pools', 'Crystal frost arches', 'Mirror-ice hollows'],
  amber: ['Ring-facing dune spires', 'Shaded salvage hulls', 'Topaz cliff alcoves'],
  nebula: ['Violet crystal reefs', 'Floating mist plateaus', 'Ionized spire peaks'],
};

const ALIEN_DIETS = [
  'Condensed starlight dew and trace minerals',
  'Static plasma motes and comet dust',
  'Crystalline frost spores and warm vapor',
  'Amber canyon pollen and solar embers',
  'Bioluminescent brine plankton and salt',
  'Harmonic energy crumbs left by cascades',
];

const ALIEN_TEMPERAMENTS = [
  'Playful · Curious',
  'Gentle · Observant',
  'Bold · Mischievous',
  'Calm · Harmonious',
  'Nimble · Alert',
  'Shy · Devoted',
];

function hashSeed(n: number): number {
  let x = (n * 2654435761) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 2246822507) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 3266489909) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

function pick<T>(arr: T[], seed: number): T {
  return arr[seed % arr.length];
}

export function getLoreForWorld(world: WorldEntry): PlanetLoreEntry {
  const classic = CLASSIC_LORE[world.worldNumber];
  if (classic) {
    return {
      worldNumber: world.worldNumber,
      ...classic,
    };
  }

  const s1 = hashSeed(world.worldNumber * 13 + 7);
  const s2 = hashSeed(world.worldNumber * 31 + 19);
  const s3 = hashSeed(world.worldNumber * 53 + 41);
  const s4 = hashSeed(world.worldNumber * 97 + 67);
  const galaxy = GALAXIES[world.galaxyIndex] ?? GALAXIES[0];

  const coordA = String(((world.worldNumber * 7 + world.galaxyIndex * 19) % 899) + 100);
  const coordB = String((s1 % 90) + 10);
  const declSign = s2 % 2 === 0 ? '+' : '-';
  const declDeg = ((s2 % 680) / 10).toFixed(1);

  const baseG =
    world.biome === 'europa'
      ? 0.12 + (s1 % 38) / 100
      : world.biome === 'luna'
        ? 0.15 + (s1 % 45) / 100
        : world.biome === 'mars'
          ? 0.36 + (s1 % 55) / 100
          : world.biome === 'amber'
            ? 0.65 + (s1 % 62) / 100
            : 0.48 + (s1 % 58) / 100;

  const baseTemp =
    world.biome === 'europa'
      ? -180 + (s2 % 90)
      : world.biome === 'luna'
        ? -95 + (s2 % 110)
        : world.biome === 'mars'
          ? -52 + (s2 % 74)
          : world.biome === 'amber'
            ? 14 + (s2 % 48)
            : -115 + (s2 % 105);

  const dayLen = (11.5 + (s3 % 340) / 10).toFixed(1);
  const classification = `${pick(BIOME_CLASSES[world.biome], s1)} · Zone ${galaxy.index + 1}`;
  const starSystem = `${galaxy.name.split(' ')[0]}-${(world.worldNumber % 12) + 1}`;
  const titlePrefix = pick(LORE_TITLES_PREFIX, s4);
  const opener = pick(BIOME_LORE_OPENERS[world.biome], s1);
  const middle = pick(LORE_MIDDLES, s2);
  const habitat = pick(ALIEN_HABITATS[world.biome], s3);
  const diet = pick(ALIEN_DIETS, s4);
  const temperament = pick(ALIEN_TEMPERAMENTS, s1 + s3);

  return {
    worldNumber: world.worldNumber,
    classification,
    starSystem,
    coordinates: `${coordA}.${coordB} · ${declSign}${declDeg}°`,
    gravityG: `${baseG.toFixed(2)} g`,
    surfaceTempC: `${baseTemp >= 0 ? '+' : ''}${baseTemp}°C`,
    atmosphere: pick(BIOME_ATMOSPHERES[world.biome], s2),
    dayLength: `${dayLen} h`,
    hazardProfile: pick(BIOME_HAZARDS[world.biome], s3),
    loreTitle: `${titlePrefix} ${world.name}`,
    loreDescription: `${opener} ${middle}`,
    expeditionLog: pick(EXPEDITION_LOGS, s4),
    alienHabitat: habitat,
    alienDiet: diet,
    alienTemperament: temperament,
    alienLore: `${world.alien.speciesName} thrives among ${habitat.toLowerCase()} across ${world.name}. Field notes confirm it ${world.alien.quirk.toLowerCase()}, drawing energy from ${diet.toLowerCase()}.`,
  };
}

export function isWorldUnlocked(world: WorldEntry, unlockedIndex: number): boolean {
  return world.sectors.some((sector) => sector.index <= unlockedIndex);
}

export function isWorldCleared(world: WorldEntry, save: SaveData): boolean {
  return world.sectors.length > 0 && world.sectors.every((sector) => (save.records[sector.id]?.stars ?? 0) > 0);
}

export function isAlienSpeciesUnlocked(world: WorldEntry, save: SaveData, unlockedIndex: number): boolean {
  // Alien species is discovered as soon as the player reaches (unlocks) or clears the world.
  return isWorldUnlocked(world, unlockedIndex) || isWorldCleared(world, save);
}

export function getWorldStarTotals(world: WorldEntry, save: SaveData): { earned: number; max: number } {
  const earned = world.sectors.reduce((sum, s) => sum + Math.min(3, save.records[s.id]?.stars ?? 0), 0);
  return { earned, max: world.sectors.length * 3 };
}

export function computeEncyclopediaSummary(save: SaveData): EncyclopediaSummary {
  const worlds = getAllWorlds();
  const unlockedIndex = computeSequentialUnlockedIndex(save.records);
  let unlockedWorlds = 0;
  let chartedWorlds = 0;
  let threeStarWorlds = 0;

  for (const w of worlds) {
    if (isWorldUnlocked(w, unlockedIndex)) unlockedWorlds += 1;
    if (isWorldCleared(w, save)) chartedWorlds += 1;
    const { earned, max } = getWorldStarTotals(w, save);
    if (max > 0 && earned >= max) threeStarWorlds += 1;
  }

  return {
    totalWorlds: worlds.length,
    unlockedWorlds,
    chartedWorlds,
    threeStarWorlds,
    speciesUnlocked: unlockedWorlds,
  };
}

export function filterEncyclopediaWorlds(
  worlds: WorldEntry[],
  save: SaveData,
  unlockedIndex: number,
  options: {
    filter: EncyclopediaFilter;
    galaxyIndex: number | 'all';
    query: string;
  },
): WorldEntry[] {
  const q = options.query.trim().toLowerCase().replace(/^#/, '');

  return worlds.filter((w) => {
    if (options.galaxyIndex !== 'all' && w.galaxyIndex !== options.galaxyIndex) return false;
    if (options.filter === 'classic' && !w.isClassic) return false;
    if (options.filter === 'unlocked' && !isWorldUnlocked(w, unlockedIndex)) return false;
    if (options.filter === 'locked' && isWorldUnlocked(w, unlockedIndex)) return false;

    if (!q) return true;
    return (
      String(w.worldNumber) === q ||
      String(w.worldNumber).startsWith(q) ||
      w.name.toLowerCase().includes(q) ||
      w.alien.speciesName.toLowerCase().includes(q) ||
      w.biome.toLowerCase().includes(q)
    );
  });
}
