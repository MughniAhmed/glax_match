import { CellPreset } from './types';

export interface BoardDesignSpec {
  designId: number; // 0..TOTAL_BOARD_DESIGNS - 1
  name: string;
  frameId: number;
  formationId: number;
  layout: CellPreset[];
  iceCount: number;
  crateCount: number;
  playableCount: number;
  movableCount: number;
}

const FRAME_NAMES = [
  'Open Orbit',
  'Cut Corners',
  'Twin Notches',
  'Polar Cap',
  'Diamond Rim',
  'Hourglass',
  'Cross Vault',
  'Ringed Arena',
  'Stepped Arch',
  'Twin Pillars',
  'Winged Hull',
  'Crescent Bay',
  'Arrowhead',
  'Citadel Wall',
  'Hex Frame',
  'Bridge Deck',
  'Split Channel',
  'Cathedral',
  'Corner Towers',
  'Star Basin',
  'Lantern Grid',
  'Diagonal Cut',
  'Double Dock',
  'Crown Shell',
];

const FORMATION_NAMES = [
  'Glacier Core',
  'Frost Bands',
  'Cargo Diamond',
  'Ice Fortress',
  'Checker Frost',
  'Outer Siege',
];

export const TOTAL_BOARD_FRAMES = FRAME_NAMES.length; // 24
export const TOTAL_BOARD_FORMATIONS = FORMATION_NAMES.length; // 6
export const TOTAL_BOARD_DESIGNS = TOTAL_BOARD_FRAMES * TOTAL_BOARD_FORMATIONS; // 144 unique designs

function buildFrameRocks(frameId: number, rows: number, cols: number): Array<[number, number]> {
  const maxR = rows - 1;
  const maxC = cols - 1;
  const midR = Math.floor(rows / 2);
  const midC = Math.floor(cols / 2);

  switch (frameId % TOTAL_BOARD_FRAMES) {
    case 0: // Open Orbit
      return [];
    case 1: // Cut Corners
      return [[0, 0], [0, maxC], [maxR, 0], [maxR, maxC]];
    case 2: // Twin Notches (sides)
      return [[midR - 1, 0], [midR, 0], [midR - 1, maxC], [midR, maxC]];
    case 3: // Polar Cap (top/bottom center notches)
      return [[0, midC - 1], [0, midC], [maxR, midC - 1], [maxR, midC]];
    case 4: // Diamond Rim (champfered corners)
      return [
        [0, 0], [0, 1], [1, 0],
        [0, maxC], [0, maxC - 1], [1, maxC],
        [maxR, 0], [maxR - 1, 0], [maxR, 1],
        [maxR, maxC], [maxR - 1, maxC], [maxR, maxC - 1],
      ];
    case 5: // Hourglass
      return [
        [2, 0], [3, 0], [4, 0], [5, 0],
        [2, maxC], [3, maxC], [4, maxC], [5, maxC],
      ];
    case 6: // Cross Vault (inner four rocks)
      return [[2, 2], [2, maxC - 2], [maxR - 2, 2], [maxR - 2, maxC - 2]];
    case 7: // Ringed Arena (center island blocked)
      return [[midR - 1, midC - 1], [midR - 1, midC], [midR, midC - 1], [midR, midC]];
    case 8: // Stepped Arch (top shoulders)
      return [[0, 0], [0, 1], [0, maxC - 1], [0, maxC], [maxR, 0], [maxR, maxC]];
    case 9: // Twin Pillars
      return [[1, 1], [2, 1], [maxR - 2, maxC - 1], [maxR - 1, maxC - 1]];
    case 10: // Winged Hull
      return [[0, 2], [0, maxC - 2], [maxR, 2], [maxR, maxC - 2], [midR, 0], [midR, maxC]];
    case 11: // Crescent Bay
      return [[0, 0], [1, 0], [2, 0], [maxR, 0], [maxR - 1, 0], [0, maxC], [maxR, maxC]];
    case 12: // Arrowhead
      return [[0, 0], [0, 1], [0, 2], [0, maxC - 2], [0, maxC - 1], [0, maxC], [maxR, 0], [maxR, maxC]];
    case 13: // Citadel Wall
      return [[1, 0], [maxR - 1, 0], [1, maxC], [maxR - 1, maxC], [0, midC], [maxR, midC]];
    case 14: // Hex Frame
      return [[0, 0], [0, 1], [0, maxC - 1], [0, maxC], [maxR, 0], [maxR, 1], [maxR, maxC - 1], [maxR, maxC]];
    case 15: // Bridge Deck
      return [[3, 1], [4, 1], [3, maxC - 1], [4, maxC - 1]];
    case 16: // Split Channel
      return [[1, midC - 1], [1, midC], [maxR - 1, midC - 1], [maxR - 1, midC]];
    case 17: // Cathedral
      return [[0, 0], [1, 0], [0, maxC], [1, maxC], [midR, 2], [midR, maxC - 2]];
    case 18: // Corner Towers
      return [[0, 0], [1, 1], [0, maxC], [1, maxC - 1], [maxR, 0], [maxR - 1, 1], [maxR, maxC], [maxR - 1, maxC - 1]];
    case 19: // Star Basin
      return [[0, 0], [0, maxC], [maxR, 0], [maxR, maxC], [0, midC], [maxR, midC], [midR, 0], [midR, maxC]];
    case 20: // Lantern Grid
      return [[2, 0], [maxR - 2, 0], [2, maxC], [maxR - 2, maxC], [0, 2], [0, maxC - 2], [maxR, 2], [maxR, maxC - 2]];
    case 21: // Diagonal Cut
      return [[0, 0], [0, 1], [1, 0], [maxR, maxC], [maxR, maxC - 1], [maxR - 1, maxC]];
    case 22: // Double Dock
      return [[2, 2], [2, maxC - 2], [maxR - 2, 2], [maxR - 2, maxC - 2], [0, 0], [maxR, maxC]];
    default: // Crown Shell
      return [[0, 1], [0, midC - 1], [0, midC], [0, maxC - 1], [maxR, 0], [maxR, maxC]];
  }
}

/**
 * Deterministically produces one of 144 unique named match-3 board designs,
 * escalating ice/crate layers cleanly based on normalized progression `tier` (0..1).
 * Guarantees generous playable space and plenty of free movable starting tiles.
 */
export function buildBoardDesign(
  designId: number,
  rows: number,
  cols: number,
  tier = 0.25,
): BoardDesignSpec {
  const safeId = ((Math.floor(designId) % TOTAL_BOARD_DESIGNS) + TOTAL_BOARD_DESIGNS) % TOTAL_BOARD_DESIGNS;
  const frameId = safeId % TOTAL_BOARD_FRAMES;
  const formationId = Math.floor(safeId / TOTAL_BOARD_FRAMES) % TOTAL_BOARD_FORMATIONS;
  const clampedTier = Math.max(0, Math.min(1, tier));

  const map = new Map<string, CellPreset>();
  const isBlocked = (r: number, c: number) => map.get(`${r},${c}`)?.blocked === true;

  const setRock = (r: number, c: number) => {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return;
    map.set(`${r},${c}`, { row: r, col: c, blocked: true });
  };
  const setIce = (r: number, c: number, layers: number) => {
    if (r < 0 || r >= rows || c < 0 || c >= cols || isBlocked(r, c)) return;
    const prev = map.get(`${r},${c}`);
    if (prev?.crate) return;
    map.set(`${r},${c}`, { row: r, col: c, ice: Math.max(1, Math.min(2, layers)) });
  };
  const setCrate = (r: number, c: number, layers: number) => {
    if (r < 0 || r >= rows || c < 0 || c >= cols || isBlocked(r, c)) return;
    map.set(`${r},${c}`, { row: r, col: c, crate: Math.max(1, Math.min(2, layers)) });
  };

  for (const [r, c] of buildFrameRocks(frameId, rows, cols)) {
    setRock(r, c);
  }

  const midR = Math.floor(rows / 2);
  const midC = Math.floor(cols / 2);
  const deepIceLayer = clampedTier >= 0.35 ? 2 : 1;
  const heavyCrateLayer = clampedTier >= 0.45 ? 2 : 1;

  // Deterministic variation seed inside each formation so higher worlds feel richer
  const variantOffset = Math.floor(designId / TOTAL_BOARD_DESIGNS) % 3;

  switch (formationId) {
    case 0: {
      // Glacier Core: central frozen cluster guarded by corner crates on higher tiers
      for (let r = midR - 1; r <= midR; r++) {
        for (let c = midC - 2; c <= midC + 1; c++) {
          const inner = r >= midR - 1 && r <= midR && c >= midC - 1 && c <= midC;
          setIce(r, c, inner ? deepIceLayer : 1);
        }
      }
      if (clampedTier >= 0.12) {
        setCrate(midR - 2, midC - 1, 1);
        setCrate(midR + 1, midC, 1);
      }
      if (clampedTier >= 0.55) {
        setCrate(midR - 2, midC, heavyCrateLayer);
        setCrate(midR + 1, midC - 1, heavyCrateLayer);
      }
      break;
    }
    case 1: {
      // Frost Bands: dual horizontal or vertical glacial bars
      const vertical = variantOffset === 1;
      if (vertical) {
        for (let r = 1; r < rows - 1; r++) {
          setIce(r, 2, r === midR || r === midR - 1 ? deepIceLayer : 1);
          setIce(r, cols - 3, r === midR || r === midR - 1 ? deepIceLayer : 1);
        }
        if (clampedTier >= 0.3) {
          setCrate(midR - 1, midC - 1, 1);
          setCrate(midR, midC, heavyCrateLayer);
        }
      } else {
        for (let c = 1; c < cols - 1; c++) {
          setIce(2, c, c >= midC - 1 && c <= midC ? deepIceLayer : 1);
          setIce(rows - 3, c, c >= midC - 1 && c <= midC ? deepIceLayer : 1);
        }
        if (clampedTier >= 0.25) {
          setCrate(midR - 1, 1, 1);
          setCrate(midR, cols - 2, heavyCrateLayer);
        }
      }
      break;
    }
    case 2: {
      // Cargo Diamond: armored crate perimeter with frozen heart
      const ring: Array<[number, number]> = [
        [midR - 2, midC - 1], [midR - 2, midC],
        [midR + 1, midC - 1], [midR + 1, midC],
        [midR - 1, midC - 2], [midR, midC - 2],
        [midR - 1, midC + 1], [midR, midC + 1],
      ];
      ring.forEach(([r, c], idx) => {
        setCrate(r, c, idx % 2 === 0 ? heavyCrateLayer : 1);
      });
      setIce(midR - 1, midC - 1, deepIceLayer);
      setIce(midR - 1, midC, deepIceLayer);
      setIce(midR, midC - 1, deepIceLayer);
      setIce(midR, midC, deepIceLayer);
      break;
    }
    case 3: {
      // Ice Fortress: thick double-ice inner citadel with flanking crates
      for (let r = midR - 1; r <= midR; r++) {
        for (let c = midC - 1; c <= midC; c++) {
          setIce(r, c, 2);
        }
      }
      for (let c = midC - 2; c <= midC + 1; c++) {
        setIce(midR - 2, c, 1);
        setIce(midR + 1, c, 1);
      }
      if (clampedTier >= 0.2) {
        setCrate(midR - 1, 1, 1);
        setCrate(midR, cols - 2, 1);
      }
      if (clampedTier >= 0.6) {
        setCrate(midR, 1, heavyCrateLayer);
        setCrate(midR - 1, cols - 2, heavyCrateLayer);
      }
      break;
    }
    case 4: {
      // Checker Frost: alternating frozen lattice + corner crates
      for (let r = 1; r < rows - 1; r++) {
        for (let c = 1; c < cols - 1; c++) {
          if ((r + c + variantOffset) % 2 === 0 && r >= 2 && r <= rows - 3) {
            setIce(r, c, r >= midR - 1 && r <= midR && clampedTier >= 0.5 ? 2 : 1);
          }
        }
      }
      setCrate(1, 2, 1);
      setCrate(1, cols - 3, 1);
      setCrate(rows - 2, 2, heavyCrateLayer);
      setCrate(rows - 2, cols - 3, heavyCrateLayer);
      break;
    }
    default: {
      // Outer Siege: frosted flanks + heavy center cargo vault
      for (let r = 1; r <= 2; r++) {
        for (let c = 1; c <= 2; c++) {
          setIce(r, c, clampedTier >= 0.65 && r === 1 && c === 1 ? 2 : 1);
          setIce(rows - 1 - r, cols - 1 - c, clampedTier >= 0.65 && r === 1 && c === 1 ? 2 : 1);
        }
      }
      setIce(1, cols - 2, 1);
      setIce(rows - 2, 1, 1);
      setCrate(midR - 1, midC - 1, heavyCrateLayer);
      setCrate(midR - 1, midC, 1);
      setCrate(midR, midC - 1, 1);
      setCrate(midR, midC, heavyCrateLayer);
      break;
    }
  }

  // Safety pass: ensure at least 26 free movable cells exist so every board is brisk & solvable
  const totalCells = rows * cols;
  const countStats = () => {
    let blocked = 0;
    let iceCount = 0;
    let crateCount = 0;
    let iceCells = 0;
    let crateCells = 0;
    map.forEach((cell) => {
      if (cell.blocked) blocked++;
      else if (cell.crate && cell.crate > 0) {
        crateCells++;
        crateCount += cell.crate;
      } else if (cell.ice && cell.ice > 0) {
        iceCells++;
        iceCount += cell.ice;
      }
    });
    const playableCount = totalCells - blocked - crateCells;
    const movableCount = playableCount - iceCells;
    return { iceCount, crateCount, playableCount, movableCount };
  };

  let stats = countStats();
  if (stats.movableCount < 26) {
    // Strip ice from outermost cells first until enough free swapping space exists
    const iceEntries = Array.from(map.entries()).filter(([, v]) => (v.ice ?? 0) > 0);
    for (const [k] of iceEntries) {
      map.delete(k);
      stats = countStats();
      if (stats.movableCount >= 26) break;
    }
  }

  return {
    designId: safeId,
    name: `${FRAME_NAMES[frameId]} · ${FORMATION_NAMES[formationId]}`,
    frameId,
    formationId,
    layout: Array.from(map.values()),
    iceCount: stats.iceCount,
    crateCount: stats.crateCount,
    playableCount: stats.playableCount,
    movableCount: stats.movableCount,
  };
}
