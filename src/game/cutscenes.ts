import { PlanetAlienDesign } from './aliens';
import { GALAXIES, WorldEntry, getWorldByNumber } from './galaxy';
import { ENCYCLOPEDIA_BG_URL, STARMAP_BG_URL, TITLE_BG_URL } from './levels';
import { getLoreForWorld } from './lore';
import { PlanetId, SaveData } from './types';

export type CutsceneKind = 'intro' | 'arrival' | 'world-cleared';

export type CutsceneSpeaker = 'commander' | 'nav' | 'alien';

export type CutsceneVisualMode = 'galaxy' | 'planet' | 'alien' | 'jump';

export interface CutsceneBeat {
  id: string;
  speaker: CutsceneSpeaker;
  speakerName: string;
  kicker: string;
  headline: string;
  caption: string;
  backgroundUrl: string;
  visualMode: CutsceneVisualMode;
  durationMs: number;
  telemetryLine?: string;
  showPlanetEmblem?: boolean;
  showAlien?: boolean;
  hueShift?: number;
  saturate?: number;
}

export interface CutsceneSequence {
  id: string;
  kind: CutsceneKind;
  title: string;
  worldNumber?: number;
  planetId?: PlanetId;
  emblemStyle?: WorldEntry['emblemStyle'];
  emblemHue?: number;
  isClassic?: boolean;
  accentHex: string;
  alien?: PlanetAlienDesign | null;
  beats: CutsceneBeat[];
  totalDurationMs: number;
}

const INTRO_CUTSCENE_ID = 'intro-prologue';

const ALIEN_GREETINGS: Record<string, string> = {
  luna: 'The old crater dishes hummed your name before your shuttle touched the dust.',
  mars: 'Red winds carry your match signals across the canyon relays. Keep pushing.',
  europa: 'Ice locks our deep beacons tight—crack them clean and the ridge will shine again.',
  amber: 'Golden rings resonate when energy flows in harmony. Follow the flare trails.',
  nebula: 'You reached the violet core. One final pulse wakes the whole frontier.',
};

const PROCEDURAL_GREETINGS = [
  'Our orbital arrays picked up your jump signature—steady hands out there, pilot.',
  'Long-range chimes have been quiet for ages. Your matches just woke the horizon.',
  'Watch the drifting hazards and chain big clears to keep the relay humming.',
  'Sensors lock onto your pulse frequency. Ready to restore this sector together?',
  'Rare dust storms swept the beacon lines. Break through and light the path onward.',
];

function getAlienGreeting(world: WorldEntry): string {
  if (world.isClassic && ALIEN_GREETINGS[world.biome]) {
    return ALIEN_GREETINGS[world.biome];
  }
  return PROCEDURAL_GREETINGS[world.worldNumber % PROCEDURAL_GREETINGS.length];
}

export function getIntroCutsceneId(): string {
  return INTRO_CUTSCENE_ID;
}

export function getArrivalCutsceneId(worldNumber: number): string {
  return `arrival-w${worldNumber}`;
}

export function getWorldClearedCutsceneId(worldNumber: number): string {
  return `cleared-w${worldNumber}`;
}

export function hasSeenCutscene(save: Pick<SaveData, 'seenCutscenes'>, cutsceneId: string): boolean {
  if (!Array.isArray(save.seenCutscenes)) return false;
  return save.seenCutscenes.includes(cutsceneId);
}

export function shouldAutoPlayCutscenes(save: Pick<SaveData, 'settings'>): boolean {
  return save.settings?.cutscenesEnabled !== false;
}

export function buildIntroCutscene(): CutsceneSequence {
  const firstWorld = getWorldByNumber(1);
  const beats: CutsceneBeat[] = [
    {
      id: 'intro-signal',
      speaker: 'nav',
      speakerName: 'NAV SYSTEM',
      kicker: 'TRANSMISSION 001',
      headline: 'Ancient Relays Awakened',
      caption:
        'A harmonic pulse just swept across 20 galaxies and 999 charted worlds. Someone—or something—is calling explorers back.',
      backgroundUrl: TITLE_BG_URL,
      visualMode: 'galaxy',
      durationMs: 4200,
      telemetryLine: 'SOLIS FRONTIER · 20 GALAXIES DETECTED',
    },
    {
      id: 'intro-launch',
      speaker: 'commander',
      speakerName: 'COMMANDER',
      kicker: 'COURSE LOCKED',
      headline: `Next Stop: ${firstWorld.name}`,
      caption:
        'Align space cores to recharge each planetary beacon, crack frozen hulls, and log every alien species waiting along the star chart.',
      backgroundUrl: STARMAP_BG_URL,
      visualMode: 'jump',
      durationMs: 4000,
      telemetryLine: 'DESTINATION #001 · ORBITAL DROP READY',
      showPlanetEmblem: true,
    },
  ];
  return {
    id: INTRO_CUTSCENE_ID,
    kind: 'intro',
    title: 'Expedition Prologue',
    worldNumber: firstWorld.worldNumber,
    planetId: firstWorld.biome,
    emblemStyle: firstWorld.emblemStyle,
    emblemHue: firstWorld.emblemHue,
    isClassic: firstWorld.isClassic,
    accentHex: '#67d4ff',
    alien: firstWorld.alien,
    beats,
    totalDurationMs: beats.reduce((sum, b) => sum + b.durationMs, 0),
  };
}

export function buildArrivalCutscene(world: WorldEntry): CutsceneSequence {
  const galaxy = GALAXIES[world.galaxyIndex] ?? GALAXIES[0];
  const lore = getLoreForWorld(world);
  const worldTag = `WORLD ${String(world.worldNumber).padStart(3, '0')}`;

  const beats: CutsceneBeat[] = [
    {
      id: `arrival-orbit-${world.worldNumber}`,
      speaker: 'nav',
      speakerName: 'ORBITAL INSERTION',
      kicker: `${galaxy.name.toUpperCase()} · ${worldTag}`,
      headline: world.name,
      caption: `${lore.loreTitle}. ${lore.classification} orbiting ${lore.starSystem}.`,
      backgroundUrl: world.backgroundUrl,
      visualMode: 'planet',
      durationMs: 3600,
      telemetryLine: `${lore.coordinates} · ${lore.gravityG} · ${lore.surfaceTempC}`,
      showPlanetEmblem: true,
      hueShift: world.hueShift,
      saturate: world.saturate,
    },
    {
      id: `arrival-contact-${world.worldNumber}`,
      speaker: 'alien',
      speakerName: world.alien.speciesName.toUpperCase(),
      kicker: 'FIRST CONTACT',
      headline: world.alien.speciesName,
      caption: `“${getAlienGreeting(world)}”`,
      backgroundUrl: world.backgroundUrl,
      visualMode: 'alien',
      durationMs: 3800,
      telemetryLine: `${lore.alienTemperament.toUpperCase()} · ${world.alien.quirk.toUpperCase()}`,
      showAlien: true,
      hueShift: world.hueShift,
      saturate: world.saturate,
    },
  ];

  return {
    id: getArrivalCutsceneId(world.worldNumber),
    kind: 'arrival',
    title: `Arrival: ${world.name}`,
    worldNumber: world.worldNumber,
    planetId: world.biome,
    emblemStyle: world.emblemStyle,
    emblemHue: world.emblemHue,
    isClassic: world.isClassic,
    accentHex: world.accentHex,
    alien: world.alien,
    beats,
    totalDurationMs: beats.reduce((sum, b) => sum + b.durationMs, 0),
  };
}

export function buildWorldClearedCutscene(
  world: WorldEntry,
  nextWorld: WorldEntry | null,
): CutsceneSequence {
  const galaxy = GALAXIES[world.galaxyIndex] ?? GALAXIES[0];
  const isGalaxyMilestone = world.worldNumber === galaxy.endWorld;

  const beats: CutsceneBeat[] = [
    {
      id: `cleared-beacon-${world.worldNumber}`,
      speaker: 'commander',
      speakerName: 'EXPEDITION LOG',
      kicker: isGalaxyMilestone
        ? `${galaxy.name.toUpperCase()} COMPLETE`
        : `WORLD ${String(world.worldNumber).padStart(3, '0')} CHARTED`,
      headline: `${world.name} Beacon Restored`,
      caption: nextWorld
        ? `Signal locked and ${world.alien.speciesName} cataloged. Warp lane cleared for World #${nextWorld.worldNumber}: ${nextWorld.name}.`
        : `Every charted relay across the frontier now shines in unison. Safe travels, Cosmic Legend.`,
      backgroundUrl: nextWorld ? nextWorld.backgroundUrl : ENCYCLOPEDIA_BG_URL,
      visualMode: 'jump',
      durationMs: 3900,
      telemetryLine: nextWorld
        ? `NEXT JUMP → ${nextWorld.name.toUpperCase()} (#${String(nextWorld.worldNumber).padStart(3, '0')})`
        : 'FRONTIER COMPLETE · ALL BEACONS ACTIVE',
      showPlanetEmblem: true,
      showAlien: true,
      hueShift: nextWorld ? nextWorld.hueShift : world.hueShift,
      saturate: nextWorld ? nextWorld.saturate : world.saturate,
    },
  ];

  return {
    id: getWorldClearedCutsceneId(world.worldNumber),
    kind: 'world-cleared',
    title: `${world.name} Restored`,
    worldNumber: world.worldNumber,
    planetId: world.biome,
    emblemStyle: world.emblemStyle,
    emblemHue: world.emblemHue,
    isClassic: world.isClassic,
    accentHex: '#f5be58',
    alien: world.alien,
    beats,
    totalDurationMs: beats.reduce((sum, b) => sum + b.durationMs, 0),
  };
}
