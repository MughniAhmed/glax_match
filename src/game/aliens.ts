export type AlienBodyShape =
  | 'blob'
  | 'pear'
  | 'mushroom'
  | 'saucer'
  | 'crystal'
  | 'cloud'
  | 'pebble'
  | 'bell'
  | 'starling'
  | 'pod';

export type AlienEyeStyle =
  | 'cyclops'
  | 'wide-duo'
  | 'stacked-duo'
  | 'trio'
  | 'quad'
  | 'visor'
  | 'sleepy'
  | 'sparkle';

export type AlienHeadgear =
  | 'antennae-orb'
  | 'twin-horns'
  | 'leaf-sprout'
  | 'halo-ring'
  | 'crown-fins'
  | 'radar-dish'
  | 'single-plume'
  | 'crystal-crest'
  | 'bobbles'
  | 'none';

export type AlienAppendage =
  | 'floppy-ears'
  | 'moth-wings'
  | 'fin-frills'
  | 'mini-arms'
  | 'floating-orbs'
  | 'pointed-ears'
  | 'tentacles'
  | 'none';

export type AlienPattern = 'spots' | 'stripes' | 'swirl' | 'runes' | 'blush' | 'speckles';
export type AlienMouthStyle = 'smile' | 'fangs' | 'tiny-o' | 'zigzag' | 'cat' | 'grin';

export interface PlanetAlienDesign {
  worldNumber: number;
  speciesName: string;
  quirk: string;
  bodyShape: AlienBodyShape;
  eyeStyle: AlienEyeStyle;
  headgear: AlienHeadgear;
  appendage: AlienAppendage;
  pattern: AlienPattern;
  mouthStyle: AlienMouthStyle;
  bodyColor: string;
  bodyShade: string;
  accentColor: string;
  bellyColor: string;
  eyeColor: string;
  cheekColor: string;
}

const BODY_SHAPES: AlienBodyShape[] = [
  'blob', 'pear', 'mushroom', 'saucer', 'crystal', 'cloud', 'pebble', 'bell', 'starling', 'pod',
];
const EYE_STYLES: AlienEyeStyle[] = [
  'cyclops', 'wide-duo', 'stacked-duo', 'trio', 'quad', 'visor', 'sleepy', 'sparkle',
];
const HEADGEAR: AlienHeadgear[] = [
  'antennae-orb', 'twin-horns', 'leaf-sprout', 'halo-ring', 'crown-fins', 'radar-dish', 'single-plume', 'crystal-crest', 'bobbles', 'none',
];
const APPENDAGES: AlienAppendage[] = [
  'floppy-ears', 'moth-wings', 'fin-frills', 'mini-arms', 'floating-orbs', 'pointed-ears', 'tentacles', 'none',
];
const PATTERNS: AlienPattern[] = ['spots', 'stripes', 'swirl', 'runes', 'blush', 'speckles'];
const MOUTH_STYLES: AlienMouthStyle[] = ['smile', 'fangs', 'tiny-o', 'zigzag', 'cat', 'grin'];

const SPECIES_PREFIX = [
  'Glint', 'Puff', 'Wisp', 'Zorp', 'Blib', 'Mochi', 'Fizz', 'Plip', 'Kiki', 'Nori',
  'Lumo', 'Boba', 'Twix', 'Vex', 'Sora', 'Yuki', 'Dodo', 'Pebble', 'Glim', 'Taro',
  'Cinder', 'Frost', 'Amber', 'Nova', 'Pip', 'Bramble', 'Velvet', 'Ripple', 'Comet', 'Quill',
  'Chirp', 'Wobble', 'Sprout', 'Drift', 'Glow', 'Blink', 'Hush', 'Mingle', 'Tinsel', 'Opal',
];

const SPECIES_SUFFIX = [
  'Hopper', 'Drifter', 'Sprite', 'Puffkin', 'Moth', 'Jelly', 'Crawler', 'Floater', 'Bloop', 'Critter',
  'Beetle', 'Noodle', 'Imp', 'Sniffer', 'Golem', 'Squid', 'Owl', 'Wisp', 'Fin', 'Peeper',
  'Scooter', 'Bouncer', 'Nibbler', 'Runner', 'Singer', 'Gazer', 'Pip', 'Dancer', 'Blink', 'Pod',
];

const QUIRKS = [
  'Hums when three stars align',
  'Collects shiny comet pebbles',
  'Sleeps upside down on craters',
  'Loves warm solar flares',
  'Blinks in Morse code',
  'Balloons up when startled',
  'Glows brighter after cascades',
  'Juggles miniature frost cubes',
  'Waves both antennae at ships',
  'Chases drifting moon dust',
  'Taps rhythms on cargo crates',
  'Wears invisible tiny boots',
  'Smells faintly of starfruit',
  'Hoards spare plasma batteries',
  'Naps inside hollow asteroids',
  'Cheers whenever ice cracks',
];

const CLASSIC_ALIEN_NAMES: Record<number, { name: string; quirk: string }> = {
  1: { name: 'Lumina Hopper', quirk: 'Bounces across quiet lunar craters' },
  2: { name: 'Cinder Sniffer', quirk: 'Loves digging warm frost veins' },
  3: { name: 'Glacier Jelly', quirk: 'Refuses to share its favorite ice cube' },
  4: { name: 'Ringlet Moth', quirk: 'Flutters beneath colossal golden rings' },
  5: { name: 'Amethyst Gazer', quirk: 'Watches supernovas from crystal spires' },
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

function hsl(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  return `hsl(${Math.round(hue)}, ${Math.round(s)}%, ${Math.round(l)}%)`;
}

/**
 * Generates a completely deterministic, playful alien creature design unique to each planet (1..999).
 */
export function getAlienForWorld(worldNumber: number, baseHue = 210): PlanetAlienDesign {
  const safeNum = Math.max(1, Math.min(999, Math.floor(worldNumber)));
  const rng = mulberry32(safeNum * 7919 + 104729);

  const classic = CLASSIC_ALIEN_NAMES[safeNum];
  const poolSize = SPECIES_PREFIX.length * SPECIES_SUFFIX.length; // 1,200
  const combo = (safeNum * 37 + 13) % poolSize; // gcd(37, 1200) === 1 => unique per world 1..999
  const pIdx = Math.floor(combo / SPECIES_SUFFIX.length);
  const sIdx = combo % SPECIES_SUFFIX.length;
  const speciesName = classic?.name ?? `${SPECIES_PREFIX[pIdx]} ${SPECIES_SUFFIX[sIdx]}`;
  const quirk = classic?.quirk ?? QUIRKS[(safeNum * 11 + Math.floor(rng() * QUIRKS.length)) % QUIRKS.length];

  const hue = (baseHue + Math.round((rng() - 0.5) * 80) + (safeNum * 29) % 120 + 360) % 360;
  const accentHue = (hue + 90 + Math.floor(rng() * 140)) % 360;
  const cheekHue = (hue + 335) % 360;

  return {
    worldNumber: safeNum,
    speciesName,
    quirk,
    bodyShape: BODY_SHAPES[Math.floor(rng() * BODY_SHAPES.length)],
    eyeStyle: EYE_STYLES[Math.floor(rng() * EYE_STYLES.length)],
    headgear: HEADGEAR[Math.floor(rng() * HEADGEAR.length)],
    appendage: APPENDAGES[Math.floor(rng() * APPENDAGES.length)],
    pattern: PATTERNS[Math.floor(rng() * PATTERNS.length)],
    mouthStyle: MOUTH_STYLES[Math.floor(rng() * MOUTH_STYLES.length)],
    bodyColor: hsl(hue, 72, 64),
    bodyShade: hsl(hue, 68, 38),
    accentColor: hsl(accentHue, 84, 68),
    bellyColor: hsl((hue + 18) % 360, 75, 86),
    eyeColor: rng() > 0.35 ? '#0f172a' : hsl(accentHue, 85, 22),
    cheekColor: hsl(cheekHue, 82, 74),
  };
}
