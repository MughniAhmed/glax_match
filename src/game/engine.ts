import {
  ALL_TILE_COLORS,
  BoosterKind,
  CascadeStep,
  Cell,
  ClearedEvent,
  GameSnapshot,
  HintMove,
  LevelConfig,
  LevelObjective,
  MatchGroup,
  ObjectiveProgress,
  Position,
  SpecialKind,
  SwapResolution,
  Tile,
  TileColor,
} from './types';

export type RngFn = () => number;

export function createSeededRng(seed: number): RngFn {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

export function cloneBoard(board: Cell[][]): Cell[][] {
  return board.map((row) =>
    row.map((cell) => ({
      ...cell,
      tile: cell.tile ? { ...cell.tile } : null,
    })),
  );
}

export function cloneProgress(p: ObjectiveProgress): ObjectiveProgress {
  return {
    score: p.score,
    tiles: { ...p.tiles },
    ice: p.ice,
    crate: p.crate,
  };
}

export function createEmptyProgress(): ObjectiveProgress {
  return { score: 0, tiles: {}, ice: 0, crate: 0 };
}

export function isAdjacent(a: Position, b: Position): boolean {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return dr + dc === 1;
}

export function isCellPlayable(cell: Cell | undefined): boolean {
  if (!cell) return false;
  return !cell.blocked && cell.crate === 0 && cell.tile !== null;
}

/**
 * True when a tile can be swapped, dragged, hinted, shuffled, or dropped by gravity.
 * Tiles trapped inside an iceberg (`ice > 0`) are strictly locked in place until freed.
 */
export function isCellMovable(cell: Cell | undefined): boolean {
  if (!cell) return false;
  return !cell.blocked && cell.crate === 0 && cell.ice === 0 && cell.tile !== null;
}

function randomColor(tileTypes: TileColor[], rng: RngFn): TileColor {
  const idx = Math.floor(rng() * tileTypes.length);
  return tileTypes[Math.max(0, Math.min(tileTypes.length - 1, idx))];
}

/**
 * Generates an initial valid board with NO accidental pre-existing 3-matches
 * and at least one guaranteed valid player move.
 */
export function createInitialBoard(
  level: LevelConfig,
  rng: RngFn = Math.random,
): { board: Cell[][]; nextTileId: number } {
  const presetMap = new Map<string, { blocked?: boolean; ice?: number; crate?: number }>();
  for (const p of level.layout ?? []) {
    presetMap.set(`${p.row},${p.col}`, p);
  }

  let nextTileId = 1;
  const maxAttempts = 25;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    nextTileId = 1;
    const board: Cell[][] = [];

    for (let r = 0; r < level.rows; r++) {
      const rowCells: Cell[] = [];
      for (let c = 0; c < level.cols; c++) {
        const preset = presetMap.get(`${r},${c}`);
        const blocked = Boolean(preset?.blocked);
        const crate = blocked ? 0 : Math.max(0, Math.min(2, preset?.crate ?? 0));
        const ice = blocked || crate > 0 ? 0 : Math.max(0, Math.min(2, preset?.ice ?? 0));

        let tile: Tile | null = null;
        if (!blocked && crate === 0) {
          const forbidden = new Set<TileColor>();
          if (
            c >= 2 &&
            rowCells[c - 1]?.tile &&
            rowCells[c - 2]?.tile &&
            rowCells[c - 1].tile!.color === rowCells[c - 2].tile!.color
          ) {
            forbidden.add(rowCells[c - 1].tile!.color);
          }
          if (
            r >= 2 &&
            board[r - 1][c]?.tile &&
            board[r - 2][c]?.tile &&
            board[r - 1][c].tile!.color === board[r - 2][c].tile!.color
          ) {
            forbidden.add(board[r - 1][c].tile!.color);
          }

          const candidates = level.tileTypes.filter((t) => !forbidden.has(t));
          const pool = candidates.length > 0 ? candidates : level.tileTypes;
          tile = {
            id: nextTileId++,
            color: randomColor(pool, rng),
            special: 'none',
          };
        }

        rowCells.push({ row: r, col: c, blocked, ice, crate, tile });
      }
      board.push(rowCells);
    }

    if (findBestHint(board, level.objectives)) {
      return { board, nextTileId };
    }
  }

  // Fallback: force a reshuffle with guaranteed match
  const fallback: Cell[][] = [];
  nextTileId = 1;
  for (let r = 0; r < level.rows; r++) {
    const rowCells: Cell[] = [];
    for (let c = 0; c < level.cols; c++) {
      const preset = presetMap.get(`${r},${c}`);
      const blocked = Boolean(preset?.blocked);
      const crate = blocked ? 0 : Math.max(0, Math.min(2, preset?.crate ?? 0));
      const ice = blocked || crate > 0 ? 0 : Math.max(0, Math.min(2, preset?.ice ?? 0));
      rowCells.push({
        row: r,
        col: c,
        blocked,
        ice,
        crate,
        tile:
          blocked || crate > 0
            ? null
            : { id: nextTileId++, color: randomColor(level.tileTypes, rng), special: 'none' },
      });
    }
    fallback.push(rowCells);
  }
  const res = shuffleBoardTiles(fallback, level.tileTypes, level.objectives, rng);
  return { board: res, nextTileId };
}

/**
 * Finds all horizontal and vertical runs of >= 3 matching tiles and merges
 * intersecting same-color runs to detect L/T shapes (Nova Core) and 5+ (Quantum Orb).
 */
export function findMatchGroups(
  board: Cell[][],
  preferredSpawnPositions: Position[] = [],
): MatchGroup[] {
  const rows = board.length;
  const cols = board[0]?.length ?? 0;

  interface Run {
    color: TileColor;
    orientation: 'h' | 'v';
    positions: Position[];
  }

  const runs: Run[] = [];

  // Horizontal runs
  for (let r = 0; r < rows; r++) {
    let c = 0;
    while (c < cols) {
      const cell = board[r][c];
      if (!cell.tile || cell.blocked || cell.crate > 0) {
        c++;
        continue;
      }
      const color = cell.tile.color;
      const positions: Position[] = [{ row: r, col: c }];
      let k = c + 1;
      while (
        k < cols &&
        board[r][k].tile &&
        !board[r][k].blocked &&
        board[r][k].crate === 0 &&
        board[r][k].tile!.color === color
      ) {
        positions.push({ row: r, col: k });
        k++;
      }
      if (positions.length >= 3) {
        runs.push({ color, orientation: 'h', positions });
      }
      c = k;
    }
  }

  // Vertical runs
  for (let c = 0; c < cols; c++) {
    let r = 0;
    while (r < rows) {
      const cell = board[r][c];
      if (!cell.tile || cell.blocked || cell.crate > 0) {
        r++;
        continue;
      }
      const color = cell.tile.color;
      const positions: Position[] = [{ row: r, col: c }];
      let k = r + 1;
      while (
        k < rows &&
        board[k][c].tile &&
        !board[k][c].blocked &&
        board[k][c].crate === 0 &&
        board[k][c].tile!.color === color
      ) {
        positions.push({ row: k, col: c });
        k++;
      }
      if (positions.length >= 3) {
        runs.push({ color, orientation: 'v', positions });
      }
      r = k;
    }
  }

  if (runs.length === 0) return [];

  // Union-Find to merge intersecting same-color runs
  const parent = runs.map((_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  const posToRun = new Map<string, number[]>();
  runs.forEach((run, idx) => {
    for (const p of run.positions) {
      const key = `${p.row},${p.col}`;
      const list = posToRun.get(key) ?? [];
      for (const otherIdx of list) {
        if (runs[otherIdx].color === run.color) {
          union(idx, otherIdx);
        }
      }
      list.push(idx);
      posToRun.set(key, list);
    }
  });

  const grouped = new Map<number, Run[]>();
  runs.forEach((run, idx) => {
    const root = find(idx);
    const list = grouped.get(root) ?? [];
    list.push(run);
    grouped.set(root, list);
  });

  const groups: MatchGroup[] = [];

  for (const groupRuns of grouped.values()) {
    const color = groupRuns[0].color;
    const posMap = new Map<string, Position>();
    let hasH = false;
    let hasV = false;
    let maxRunLen = 0;

    for (const r of groupRuns) {
      if (r.orientation === 'h') hasH = true;
      if (r.orientation === 'v') hasV = true;
      if (r.positions.length > maxRunLen) maxRunLen = r.positions.length;
      for (const p of r.positions) {
        posMap.set(`${p.row},${p.col}`, p);
      }
    }

    const positions = Array.from(posMap.values());
    const orientation: 'h' | 'v' | 'mixed' = hasH && hasV ? 'mixed' : hasH ? 'h' : 'v';

    let spawnSpecial: SpecialKind = 'none';
    if (maxRunLen >= 5) {
      spawnSpecial = 'quantum';
    } else if (hasH && hasV && positions.length >= 5) {
      spawnSpecial = 'nova';
    } else if (maxRunLen === 4) {
      spawnSpecial = orientation === 'h' ? 'line-h' : 'line-v';
    }

    let spawnAt = positions[Math.floor(positions.length / 2)];
    for (const pref of preferredSpawnPositions) {
      if (posMap.has(`${pref.row},${pref.col}`)) {
        spawnAt = pref;
        break;
      }
    }

    groups.push({ positions, color, orientation, spawnSpecial, spawnAt });
  }

  return groups;
}

function addDelta(target: ObjectiveProgress, event: ClearedEvent) {
  if (event.kind === 'tile') {
    target.tiles[event.color] = (target.tiles[event.color] ?? 0) + 1;
  } else if (event.kind === 'ice') {
    target.ice += 1;
  } else if (event.kind === 'crate') {
    target.crate += 1;
  }
}

/**
 * Expands a clear set to handle chained special tile detonations (Line Blaster, Nova Core, Quantum Orb).
 */
function expandSpecialClears(
  board: Cell[][],
  initialClear: Set<string>,
  quantumColors: TileColor[],
  events: ClearedEvent[],
): Set<string> {
  const rows = board.length;
  const cols = board[0]?.length ?? 0;
  const toClear = new Set<string>(initialClear);
  const triggeredSpecials = new Set<string>();
  const queue = Array.from(initialClear);

  // Add all tiles matching forced quantum colors
  for (const qc of quantumColors) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = board[r][c];
        if (cell.tile && cell.tile.color === qc && !cell.blocked && cell.crate === 0) {
          const key = `${r},${c}`;
          if (!toClear.has(key)) {
            toClear.add(key);
            queue.push(key);
          }
        }
      }
    }
  }

  while (queue.length > 0) {
    const key = queue.shift()!;
    const [r, c] = key.split(',').map(Number);
    const cell = board[r]?.[c];
    if (!cell || !cell.tile || cell.tile.special === 'none') continue;
    if (triggeredSpecials.has(key)) continue;
    triggeredSpecials.add(key);

    const sp = cell.tile.special;
    if (sp === 'line-h') {
      events.push({ row: r, col: c, color: cell.tile.color, special: sp, kind: 'beam-h' });
      for (let col = 0; col < cols; col++) {
        const t = `${r},${col}`;
        if (!board[r][col].blocked && !toClear.has(t)) {
          toClear.add(t);
          queue.push(t);
        }
      }
    } else if (sp === 'line-v') {
      events.push({ row: r, col: c, color: cell.tile.color, special: sp, kind: 'beam-v' });
      for (let row = 0; row < rows; row++) {
        const t = `${row},${c}`;
        if (!board[row][c].blocked && !toClear.has(t)) {
          toClear.add(t);
          queue.push(t);
        }
      }
    } else if (sp === 'nova') {
      events.push({ row: r, col: c, color: cell.tile.color, special: sp, kind: 'nova' });
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !board[nr][nc].blocked) {
            const t = `${nr},${nc}`;
            if (!toClear.has(t)) {
              toClear.add(t);
              queue.push(t);
            }
          }
        }
      }
    } else if (sp === 'quantum') {
      // Pick most common color on board if triggered via chain reaction
      const counts = new Map<TileColor, number>();
      for (let rr = 0; rr < rows; rr++) {
        for (let cc = 0; cc < cols; cc++) {
          const tile = board[rr][cc].tile;
          if (tile && tile.special !== 'quantum') {
            counts.set(tile.color, (counts.get(tile.color) ?? 0) + 1);
          }
        }
      }
      let bestColor: TileColor = cell.tile.color;
      let bestCount = -1;
      for (const [col, count] of counts.entries()) {
        if (count > bestCount) {
          bestCount = count;
          bestColor = col;
        }
      }
      const laserTargets: Position[] = [];
      for (let rr = 0; rr < rows; rr++) {
        for (let cc = 0; cc < cols; cc++) {
          const tile = board[rr][cc].tile;
          if (tile && tile.color === bestColor && !board[rr][cc].blocked && board[rr][cc].crate === 0) {
            laserTargets.push({ row: rr, col: cc });
            const t = `${rr},${cc}`;
            if (!toClear.has(t)) {
              toClear.add(t);
              queue.push(t);
            }
          }
        }
      }
      events.push({
        row: r,
        col: c,
        color: bestColor,
        special: sp,
        kind: 'quantum',
        targets: laserTargets,
      });
    }
  }

  return toClear;
}

/**
 * Drops existing free tiles down within each column, stopping cleanly at blocked cells,
 * crates, and frozen iceberg cells (`ice > 0`). Frozen tiles never move until freed.
 * Any remaining empty playable cells (such as cells beneath a frozen barrier) are refilled
 * so no dead holes remain on the board.
 */
export function applyGravityAndRefill(
  board: Cell[][],
  tileTypes: TileColor[],
  nextTileIdStart: number,
  rng: RngFn,
): { board: Cell[][]; nextTileId: number } {
  const rows = board.length;
  const cols = board[0]?.length ?? 0;
  const next = cloneBoard(board);
  let nextTileId = nextTileIdStart;

  for (let c = 0; c < cols; c++) {
    // Process each column bottom-to-top, respecting blocked cells, crates, AND frozen ice cells as fixed barriers
    let writeRow = rows - 1;
    for (let r = rows - 1; r >= 0; r--) {
      const cell = next[r][c];
      if (cell.blocked || cell.crate > 0 || cell.ice > 0) {
        if (cell.tile && cell.ice > 0) {
          // Keep the frozen tile firmly locked in its exact cell
          cell.tile = { ...cell.tile, isFalling: false, isNew: false };
        }
        writeRow = r - 1;
        continue;
      }

      if (cell.tile) {
        if (r !== writeRow) {
          // Ensure writeRow is a valid movable destination (never overwrite ice/crate/blocked)
          while (
            writeRow > r &&
            (next[writeRow][c].blocked || next[writeRow][c].crate > 0 || next[writeRow][c].ice > 0)
          ) {
            writeRow--;
          }
          if (writeRow !== r) {
            next[writeRow][c].tile = { ...cell.tile, isFalling: true, isNew: false };
            cell.tile = null;
          } else {
            next[r][c].tile = { ...cell.tile, isFalling: false, isNew: false };
          }
        } else {
          next[r][c].tile = { ...cell.tile, isFalling: false, isNew: false };
        }
        writeRow--;
      }
    }

    // Fill any remaining empty playable cells in the column (including pockets below frozen cells)
    for (let r = rows - 1; r >= 0; r--) {
      const cell = next[r][c];
      if (!cell.blocked && cell.crate === 0 && !cell.tile) {
        cell.tile = {
          id: nextTileId++,
          color: randomColor(tileTypes, rng),
          special: 'none',
          isNew: true,
          isFalling: cell.ice === 0,
        };
      }
    }
  }

  return { board: next, nextTileId };
}

/**
 * Checks whether swapping `a` and `b` triggers a direct special+special combo
 * or a quantum orb swap.
 */
function resolveDirectSpecialSwap(
  board: Cell[][],
  a: Position,
  b: Position,
): { clearSet: Set<string>; quantumColors: TileColor[]; events: ClearedEvent[]; comboLabel?: string } | null {
  const cellA = board[a.row]?.[a.col];
  const cellB = board[b.row]?.[b.col];
  if (!cellA?.tile || !cellB?.tile) return null;

  const spA = cellA.tile.special;
  const spB = cellB.tile.special;
  const rows = board.length;
  const cols = board[0]?.length ?? 0;

  if (spA === 'none' && spB === 'none') return null;

  const clearSet = new Set<string>();
  const quantumColors: TileColor[] = [];
  const events: ClearedEvent[] = [];

  // Quantum + Quantum => Full board wipe!
  if (spA === 'quantum' && spB === 'quantum') {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!board[r][c].blocked) clearSet.add(`${r},${c}`);
      }
    }
    events.push({ row: a.row, col: a.col, color: cellA.tile.color, special: 'quantum', kind: 'quantum' });
    events.push({ row: b.row, col: b.col, color: cellB.tile.color, special: 'nova', kind: 'nova' });
    return { clearSet, quantumColors, events, comboLabel: 'Supernova!' };
  }

  // Quantum / Laser Block + Normal or Special
  if (spA === 'quantum' || spB === 'quantum') {
    const qPos = spA === 'quantum' ? a : b;
    const other = spA === 'quantum' ? cellB.tile : cellA.tile;
    clearSet.add(`${qPos.row},${qPos.col}`);
    quantumColors.push(other.color);
    const laserTargets: Position[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (board[r][c].tile?.color === other.color && !board[r][c].blocked && board[r][c].crate === 0) {
          laserTargets.push({ row: r, col: c });
          clearSet.add(`${r},${c}`);
        }
      }
    }
    events.push({
      row: qPos.row,
      col: qPos.col,
      color: other.color,
      special: 'quantum',
      kind: 'quantum',
      targets: laserTargets,
    });
    if (other.special !== 'none') {
      return { clearSet, quantumColors, events, comboLabel: 'Laser Surge!' };
    }
    return { clearSet, quantumColors, events, comboLabel: 'Laser Clear!' };
  }

  // Two specials swapped together
  if (spA !== 'none' && spB !== 'none') {
    const isLineA = spA === 'line-h' || spA === 'line-v';
    const isLineB = spB === 'line-h' || spB === 'line-v';

    if (isLineA && isLineB) {
      // Cross laser blast centered at b
      events.push({ row: b.row, col: b.col, color: cellB.tile.color, special: 'line-h', kind: 'beam-h' });
      events.push({ row: b.row, col: b.col, color: cellA.tile.color, special: 'line-v', kind: 'beam-v' });
      for (let c = 0; c < cols; c++) {
        if (!board[b.row][c].blocked) clearSet.add(`${b.row},${c}`);
      }
      for (let r = 0; r < rows; r++) {
        if (!board[r][b.col].blocked) clearSet.add(`${r},${b.col}`);
      }
      return { clearSet, quantumColors, events, comboLabel: 'Cross Beam!' };
    }

    if ((isLineA && spB === 'nova') || (isLineB && spA === 'nova')) {
      // Mega 3-row and 3-column blast!
      for (let d = -1; d <= 1; d++) {
        const rr = b.row + d;
        const cc = b.col + d;
        if (rr >= 0 && rr < rows) {
          events.push({ row: rr, col: b.col, color: cellA.tile.color, special: 'line-h', kind: 'beam-h' });
          for (let c = 0; c < cols; c++) {
            if (!board[rr][c].blocked) clearSet.add(`${rr},${c}`);
          }
        }
        if (cc >= 0 && cc < cols) {
          events.push({ row: b.row, col: cc, color: cellB.tile.color, special: 'line-v', kind: 'beam-v' });
          for (let r = 0; r < rows; r++) {
            if (!board[r][cc].blocked) clearSet.add(`${r},${cc}`);
          }
        }
      }
      return { clearSet, quantumColors, events, comboLabel: 'Mega Beam!' };
    }

    if (spA === 'nova' && spB === 'nova') {
      // Huge 5x5 crater blast
      events.push({ row: b.row, col: b.col, color: cellB.tile.color, special: 'nova', kind: 'nova' });
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const nr = b.row + dr;
          const nc = b.col + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !board[nr][nc].blocked) {
            clearSet.add(`${nr},${nc}`);
          }
        }
      }
      return { clearSet, quantumColors, events, comboLabel: 'Twin Nova!' };
    }
  }

  return null;
}

/**
 * Pure resolution of a player swap from `a` to `b`.
 * Returns `valid: false` if the swap is illegal or creates no match/combo.
 */
export function resolveSwap(
  boardInput: Cell[][],
  a: Position,
  b: Position,
  level: LevelConfig,
  nextTileIdStart: number,
  rng: RngFn = Math.random,
): SwapResolution {
  if (!isAdjacent(a, b)) {
    return {
      valid: false,
      board: boardInput,
      steps: [],
      totalScoreDelta: 0,
      totalCollectedDelta: createEmptyProgress(),
      nextTileId: nextTileIdStart,
      hadCombo: false,
      maxChain: 0,
    };
  }

  const cellA = boardInput[a.row]?.[a.col];
  const cellB = boardInput[b.row]?.[b.col];
  if (!isCellMovable(cellA) || !isCellMovable(cellB)) {
    return {
      valid: false,
      board: boardInput,
      steps: [],
      totalScoreDelta: 0,
      totalCollectedDelta: createEmptyProgress(),
      nextTileId: nextTileIdStart,
      hadCombo: false,
      maxChain: 0,
    };
  }

  const board = cloneBoard(boardInput);
  // Swap tiles
  const temp = board[a.row][a.col].tile;
  board[a.row][a.col].tile = board[b.row][b.col].tile;
  board[b.row][b.col].tile = temp;

  const directCombo = resolveDirectSpecialSwap(board, a, b);
  const initialGroups = findMatchGroups(board, [b, a]);

  if (!directCombo && initialGroups.length === 0) {
    return {
      valid: false,
      board: boardInput,
      steps: [],
      totalScoreDelta: 0,
      totalCollectedDelta: createEmptyProgress(),
      nextTileId: nextTileIdStart,
      hadCombo: false,
      maxChain: 0,
    };
  }

  const steps: CascadeStep[] = [];
  const totalCollectedDelta = createEmptyProgress();
  let totalScoreDelta = 0;
  let currentBoard = board;
  let nextTileId = nextTileIdStart;
  let chainIndex = 0;
  const rows = currentBoard.length;
  const cols = currentBoard[0]?.length ?? 0;

  // Execute cascade loop
  while (true) {
    chainIndex++;
    const events: ClearedEvent[] = [];
    const spawnMap = new Map<string, { color: TileColor; special: SpecialKind }>();
    let initialClear = new Set<string>();
    let quantumColors: TileColor[] = [];
    let comboLabel: string | undefined;

    if (chainIndex === 1 && directCombo) {
      initialClear = directCombo.clearSet;
      quantumColors = directCombo.quantumColors;
      events.push(...directCombo.events);
      comboLabel = directCombo.comboLabel;
    }

    const groups =
      chainIndex === 1 ? initialGroups : findMatchGroups(currentBoard, []);

    if (groups.length === 0 && initialClear.size === 0) {
      chainIndex--;
      break;
    }

    for (const g of groups) {
      for (const p of g.positions) {
        initialClear.add(`${p.row},${p.col}`);
      }
      if (g.spawnSpecial !== 'none') {
        spawnMap.set(`${g.spawnAt.row},${g.spawnAt.col}`, {
          color: g.color,
          special: g.spawnSpecial,
        });
      }
    }

    const fullClear = expandSpecialClears(currentBoard, initialClear, quantumColors, events);
    const boardAfterClear = cloneBoard(currentBoard);

    // Damage crates adjacent to matched tiles (excluding crate hits themselves from radiating)
    const damagedCrates = new Set<string>();
    for (const key of initialClear) {
      const [r, c] = key.split(',').map(Number);
      const dirs = [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ];
      for (const [nr, nc] of dirs) {
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && boardAfterClear[nr][nc].crate > 0) {
          damagedCrates.add(`${nr},${nc}`);
        }
      }
    }
    // Specials hitting a crate directly also damage it
    for (const key of fullClear) {
      const [r, c] = key.split(',').map(Number);
      if (boardAfterClear[r][c].crate > 0) {
        damagedCrates.add(key);
      }
    }

    let stepPoints = 0;
    let forgedSpecial: SpecialKind = 'none';
    const crackedIceThisStep = new Set<string>();
    const specialRank = (sp: SpecialKind): number => {
      if (sp === 'quantum') return 4;
      if (sp === 'nova') return 3;
      if (sp === 'line-h' || sp === 'line-v') return 2;
      return 0;
    };

    for (const key of fullClear) {
      const [r, c] = key.split(',').map(Number);
      const cell = boardAfterClear[r][c];
      if (cell.blocked || cell.crate > 0) continue;

      if (cell.ice > 0) {
        cell.ice -= 1;
        crackedIceThisStep.add(key);
        const iceEvt: ClearedEvent = {
          row: r,
          col: c,
          color: cell.tile?.color ?? 'oxygen',
          special: 'none',
          kind: 'ice',
        };
        events.push(iceEvt);
        addDelta(totalCollectedDelta, iceEvt);
        stepPoints += 80;
        // If a second layer of ice still encases this cell, keep the tile frozen inside it
        if (cell.ice > 0) {
          if (cell.tile) {
            cell.tile = { ...cell.tile, isFalling: false, isNew: false };
          }
          continue;
        }
      }

      if (cell.tile) {
        const evt: ClearedEvent = {
          row: r,
          col: c,
          color: cell.tile.color,
          special: cell.tile.special,
          kind: 'tile',
        };
        events.push(evt);
        addDelta(totalCollectedDelta, evt);
        stepPoints += 40;
      }

      const spSpawn = spawnMap.get(key);
      if (spSpawn) {
        if (specialRank(spSpawn.special) > specialRank(forgedSpecial)) {
          forgedSpecial = spSpawn.special;
        }
        cell.tile = {
          id: nextTileId++,
          color: spSpawn.color,
          special: spSpawn.special,
          isNew: true,
        };
      } else {
        cell.tile = null;
      }
    }

    // Also crack frozen iceberg layers adjacent to matched tiles (keeps trapped tile pinned)
    for (const key of initialClear) {
      const [r, c] = key.split(',').map(Number);
      const dirs = [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ];
      for (const [nr, nc] of dirs) {
        const nKey = `${nr},${nc}`;
        if (
          nr >= 0 &&
          nr < rows &&
          nc >= 0 &&
          nc < cols &&
          !crackedIceThisStep.has(nKey) &&
          boardAfterClear[nr][nc].ice > 0
        ) {
          const ic = boardAfterClear[nr][nc];
          ic.ice -= 1;
          crackedIceThisStep.add(nKey);
          if (ic.tile) {
            ic.tile = { ...ic.tile, isFalling: false, isNew: false };
          }
          const iceEvt: ClearedEvent = {
            row: nr,
            col: nc,
            color: ic.tile?.color ?? 'oxygen',
            special: 'none',
            kind: 'ice',
          };
          events.push(iceEvt);
          addDelta(totalCollectedDelta, iceEvt);
          stepPoints += 80;
        }
      }
    }

    for (const crateKey of damagedCrates) {
      const [r, c] = crateKey.split(',').map(Number);
      const cell = boardAfterClear[r][c];
      if (cell.crate > 0) {
        cell.crate -= 1;
        const crateEvt: ClearedEvent = {
          row: r,
          col: c,
          color: 'fuel',
          special: 'none',
          kind: 'crate',
        };
        events.push(crateEvt);
        addDelta(totalCollectedDelta, crateEvt);
        stepPoints += 120;
      }
    }

    const multiplier = 1 + (chainIndex - 1) * 0.5;
    const scoreDelta = Math.round(stepPoints * multiplier);
    totalScoreDelta += scoreDelta;
    totalCollectedDelta.score += scoreDelta;

    const refilled = applyGravityAndRefill(boardAfterClear, level.tileTypes, nextTileId, rng);
    nextTileId = refilled.nextTileId;

    if (!comboLabel && forgedSpecial !== 'none') {
      if (forgedSpecial === 'quantum') comboLabel = 'Quantum Orb Forged!';
      else if (forgedSpecial === 'nova') comboLabel = 'Cosmic Bomb Forged!';
      else if (forgedSpecial === 'line-h') comboLabel = 'Laser Row Forged!';
      else if (forgedSpecial === 'line-v') comboLabel = 'Laser Column Forged!';
    } else if (!comboLabel && chainIndex >= 2) {
      comboLabel = chainIndex >= 4 ? `Cosmic ×${chainIndex}!` : `Cascade ×${chainIndex}`;
    }

    steps.push({
      boardAfterClear,
      boardAfterFall: refilled.board,
      events,
      scoreDelta,
      chainIndex,
      comboLabel,
    });

    currentBoard = refilled.board;

    // Safety cap against theoretical infinite loops
    if (chainIndex >= 16) break;
  }

  return {
    valid: true,
    board: currentBoard,
    steps,
    totalScoreDelta,
    totalCollectedDelta,
    nextTileId,
    hadCombo: Boolean(directCombo) || chainIndex >= 2,
    maxChain: chainIndex,
  };
}

/**
 * Pure execution of a player-deployed Booster Block directly on a board cell.
 * - `cosmic-bomb`: detonates across the target row (damaging ice, crates, and chaining specials).
 * - `laser-block`: locks onto the target tile's space item type and vaporizes every matching tile.
 * - `nova-core`: blasts a 3x3 crater centered on the target cell.
 */
export function activateBooster(
  boardInput: Cell[][],
  kind: BoosterKind,
  target: Position,
  level: LevelConfig,
  nextTileIdStart: number,
  rng: RngFn = Math.random,
): SwapResolution {
  const rows = boardInput.length;
  const cols = boardInput[0]?.length ?? 0;
  const cell = boardInput[target.row]?.[target.col];
  if (!cell || cell.blocked) {
    return {
      valid: false,
      board: boardInput,
      steps: [],
      totalScoreDelta: 0,
      totalCollectedDelta: createEmptyProgress(),
      nextTileId: nextTileIdStart,
      hadCombo: false,
      maxChain: 0,
    };
  }

  // Laser Block requires a playable tile to lock onto a specific space item type
  if (kind === 'laser-block' && !cell.tile) {
    return {
      valid: false,
      board: boardInput,
      steps: [],
      totalScoreDelta: 0,
      totalCollectedDelta: createEmptyProgress(),
      nextTileId: nextTileIdStart,
      hadCombo: false,
      maxChain: 0,
    };
  }

  let currentBoard = cloneBoard(boardInput);
  const initialClear = new Set<string>();
  const initialEvents: ClearedEvent[] = [];
  let comboLabel = 'Cosmic Bomb!';
  const quantumColors: TileColor[] = [];

  if (kind === 'cosmic-bomb') {
    comboLabel = 'Cosmic Bomb!';
    const beamColor = cell.tile?.color ?? 'fuel';
    initialEvents.push({
      row: target.row,
      col: target.col,
      color: beamColor,
      special: 'line-h',
      kind: 'beam-h',
    });
    for (let c = 0; c < cols; c++) {
      if (!currentBoard[target.row][c].blocked) {
        initialClear.add(`${target.row},${c}`);
      }
    }
  } else if (kind === 'laser-block') {
    const targetColor = cell.tile!.color;
    comboLabel = 'Laser Sweep!';
    quantumColors.push(targetColor);
    const laserTargets: Position[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const t = currentBoard[r][c];
        if (!t.blocked && t.crate === 0 && t.tile?.color === targetColor) {
          laserTargets.push({ row: r, col: c });
          initialClear.add(`${r},${c}`);
        }
      }
    }
    initialEvents.push({
      row: target.row,
      col: target.col,
      color: targetColor,
      special: 'quantum',
      kind: 'quantum',
      targets: laserTargets,
    });
  } else if (kind === 'nova-core') {
    comboLabel = 'Nova Blast!';
    const blastColor = cell.tile?.color ?? 'beacon';
    initialEvents.push({
      row: target.row,
      col: target.col,
      color: blastColor,
      special: 'nova',
      kind: 'nova',
    });
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = target.row + dr;
        const nc = target.col + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !currentBoard[nr][nc].blocked) {
          initialClear.add(`${nr},${nc}`);
        }
      }
    }
  }

  const steps: CascadeStep[] = [];
  const totalCollectedDelta = createEmptyProgress();
  let totalScoreDelta = 0;
  let nextTileId = nextTileIdStart;
  let chainIndex = 0;

  while (true) {
    chainIndex++;
    const events: ClearedEvent[] = chainIndex === 1 ? [...initialEvents] : [];
    const spawnMap = new Map<string, { color: TileColor; special: SpecialKind }>();
    let stepInitial = chainIndex === 1 ? new Set(initialClear) : new Set<string>();
    const stepQuantum = chainIndex === 1 ? quantumColors : [];

    if (chainIndex > 1) {
      const groups = findMatchGroups(currentBoard, []);
      if (groups.length === 0) {
        chainIndex--;
        break;
      }
      for (const g of groups) {
        for (const p of g.positions) {
          stepInitial.add(`${p.row},${p.col}`);
        }
        if (g.spawnSpecial !== 'none') {
          spawnMap.set(`${g.spawnAt.row},${g.spawnAt.col}`, {
            color: g.color,
            special: g.spawnSpecial,
          });
        }
      }
    }

    const fullClear = expandSpecialClears(currentBoard, stepInitial, stepQuantum, events);
    const boardAfterClear = cloneBoard(currentBoard);

    const damagedCrates = new Set<string>();
    for (const key of fullClear) {
      const [r, c] = key.split(',').map(Number);
      if (boardAfterClear[r][c].crate > 0) {
        damagedCrates.add(key);
      }
      // For row bombs/nova/matches, adjacent crates also take splash damage
      if (chainIndex === 1 && kind !== 'laser-block') {
        const adj = [
          [r - 1, c],
          [r + 1, c],
          [r, c - 1],
          [r, c + 1],
        ];
        for (const [nr, nc] of adj) {
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && boardAfterClear[nr][nc].crate > 0) {
            damagedCrates.add(`${nr},${nc}`);
          }
        }
      }
    }

    let stepPoints = 0;

    for (const key of fullClear) {
      const [r, c] = key.split(',').map(Number);
      const cellCur = boardAfterClear[r][c];
      if (cellCur.blocked || cellCur.crate > 0) continue;

      if (cellCur.ice > 0) {
        cellCur.ice -= 1;
        const iceEvt: ClearedEvent = {
          row: r,
          col: c,
          color: cellCur.tile?.color ?? 'oxygen',
          special: 'none',
          kind: 'ice',
        };
        events.push(iceEvt);
        addDelta(totalCollectedDelta, iceEvt);
        stepPoints += 80;
        // Keep the tile trapped if an ice layer still remains
        if (cellCur.ice > 0) {
          if (cellCur.tile) {
            cellCur.tile = { ...cellCur.tile, isFalling: false, isNew: false };
          }
          continue;
        }
      }

      if (cellCur.tile) {
        const evt: ClearedEvent = {
          row: r,
          col: c,
          color: cellCur.tile.color,
          special: cellCur.tile.special,
          kind: 'tile',
        };
        events.push(evt);
        addDelta(totalCollectedDelta, evt);
        stepPoints += 45;
      }

      const spSpawn = spawnMap.get(key);
      if (spSpawn) {
        cellCur.tile = {
          id: nextTileId++,
          color: spSpawn.color,
          special: spSpawn.special,
          isNew: true,
        };
      } else {
        cellCur.tile = null;
      }
    }

    for (const crateKey of damagedCrates) {
      const [r, c] = crateKey.split(',').map(Number);
      const cellCur = boardAfterClear[r][c];
      if (cellCur.crate > 0) {
        cellCur.crate -= 1;
        const crateEvt: ClearedEvent = {
          row: r,
          col: c,
          color: 'fuel',
          special: 'none',
          kind: 'crate',
        };
        events.push(crateEvt);
        addDelta(totalCollectedDelta, crateEvt);
        stepPoints += 120;
      }
    }

    const multiplier = 1 + (chainIndex - 1) * 0.5;
    const scoreDelta = Math.round(stepPoints * multiplier);
    totalScoreDelta += scoreDelta;
    totalCollectedDelta.score += scoreDelta;

    const refilled = applyGravityAndRefill(boardAfterClear, level.tileTypes, nextTileId, rng);
    nextTileId = refilled.nextTileId;

    const stepLabel =
      chainIndex === 1
        ? comboLabel
        : chainIndex >= 4
          ? `Cosmic ×${chainIndex}!`
          : `Cascade ×${chainIndex}`;

    steps.push({
      boardAfterClear,
      boardAfterFall: refilled.board,
      events,
      scoreDelta,
      chainIndex,
      comboLabel: stepLabel,
    });

    currentBoard = refilled.board;
    if (chainIndex >= 16) break;
  }

  return {
    valid: true,
    board: currentBoard,
    steps,
    totalScoreDelta,
    totalCollectedDelta,
    nextTileId,
    hadCombo: true,
    maxChain: chainIndex,
  };
}

/**
 * Finds the best available valid move for the Hint System.
 * Prioritizes: special+special swaps > ice/crate clears > objective tile clears > 4+/5+ matches.
 */
export function findBestHint(
  board: Cell[][],
  objectives: LevelObjective[] = [],
): HintMove | null {
  const rows = board.length;
  const cols = board[0]?.length ?? 0;
  let best: HintMove | null = null;

  const targetColors = new Set<TileColor>(
    objectives.filter((o) => o.kind === 'tile' && o.tileColor).map((o) => o.tileColor!),
  );
  const needsIce = objectives.some((o) => o.kind === 'ice');
  const needsCrate = objectives.some((o) => o.kind === 'crate');

  const tryPair = (a: Position, b: Position) => {
    const cellA = board[a.row]?.[a.col];
    const cellB = board[b.row]?.[b.col];
    if (!isCellMovable(cellA) || !isCellMovable(cellB)) return;

    const spA = cellA.tile!.special;
    const spB = cellB.tile!.special;

    let priority = 0;

    if (spA === 'quantum' || spB === 'quantum') {
      priority = 1000;
    } else if (spA !== 'none' && spB !== 'none') {
      priority = 900;
    } else {
      const testBoard = cloneBoard(board);
      const t = testBoard[a.row][a.col].tile;
      testBoard[a.row][a.col].tile = testBoard[b.row][b.col].tile;
      testBoard[b.row][b.col].tile = t;

      const groups = findMatchGroups(testBoard, [b, a]);
      if (groups.length === 0) return;

      for (const g of groups) {
        priority += g.positions.length * 10;
        if (g.spawnSpecial !== 'none') priority += 40;
        if (targetColors.has(g.color)) priority += 25;
        for (const p of g.positions) {
          if (needsIce && board[p.row][p.col].ice > 0) priority += 55;
          if (needsCrate) {
            const adj = [
              [p.row - 1, p.col],
              [p.row + 1, p.col],
              [p.row, p.col - 1],
              [p.row, p.col + 1],
            ];
            for (const [nr, nc] of adj) {
              if (board[nr]?.[nc]?.crate > 0) priority += 45;
            }
          }
        }
      }
    }

    if (!best || priority > best.priority) {
      best = { from: a, to: b, priority };
    }
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (c + 1 < cols) tryPair({ row: r, col: c }, { row: r, col: c + 1 });
      if (r + 1 < rows) tryPair({ row: r, col: c }, { row: r + 1, col: c });
    }
  }

  return best;
}

/**
 * Shuffles only normal tile colors when no valid moves remain (deadlock prevention).
 */
export function shuffleBoardTiles(
  boardInput: Cell[][],
  tileTypes: TileColor[],
  objectives: LevelObjective[] = [],
  rng: RngFn = Math.random,
): Cell[][] {
  const rows = boardInput.length;
  const cols = boardInput[0]?.length ?? 0;

  for (let attempt = 0; attempt < 25; attempt++) {
    const board = cloneBoard(boardInput);
    const coords: Position[] = [];
    const colors: TileColor[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (isCellMovable(board[r][c])) {
          coords.push({ row: r, col: c });
          colors.push(board[r][c].tile!.color);
        }
      }
    }

    // Fisher-Yates shuffle
    for (let i = colors.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = colors[i];
      colors[i] = colors[j];
      colors[j] = tmp;
    }

    coords.forEach((p, idx) => {
      board[p.row][p.col].tile = {
        ...board[p.row][p.col].tile!,
        color: colors[idx],
        isNew: true,
      };
    });

    if (findMatchGroups(board).length === 0 && findBestHint(board, objectives)) {
      return board;
    }
  }

  // Last-resort forced valid swap pattern using first available playable 2x2-ish spot
  const board = cloneBoard(boardInput);
  const c0 = tileTypes[0] ?? 'fuel';
  const c1 = tileTypes[1] ?? 'oxygen';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols - 3; c++) {
      if (
        isCellMovable(board[r][c]) &&
        isCellMovable(board[r][c + 1]) &&
        isCellMovable(board[r][c + 2]) &&
        isCellMovable(board[r][c + 3])
      ) {
        board[r][c].tile!.color = c0;
        board[r][c + 1].tile!.color = c0;
        board[r][c + 2].tile!.color = c1;
        board[r][c + 3].tile!.color = c0;
        return board;
      }
    }
  }
  return board;
}

export function getObjectiveValue(
  obj: LevelObjective,
  collected: ObjectiveProgress,
  score: number,
): number {
  if (obj.kind === 'score') return score;
  if (obj.kind === 'ice') return collected.ice;
  if (obj.kind === 'crate') return collected.crate;
  if (obj.kind === 'tile' && obj.tileColor) return collected.tiles[obj.tileColor] ?? 0;
  return 0;
}

export function areObjectivesComplete(
  level: LevelConfig,
  collected: ObjectiveProgress,
  score: number,
): boolean {
  return level.objectives.every((obj) => getObjectiveValue(obj, collected, score) >= obj.target);
}

export function calculateStars(score: number, thresholds: [number, number, number]): number {
  if (score >= thresholds[2]) return 3;
  if (score >= thresholds[1]) return 2;
  if (score >= thresholds[0]) return 1;
  return 1; // Always award at least 1 star on completing all objectives
}

export function countRemainingObstacles(board: Cell[][]): { ice: number; crate: number } {
  let ice = 0;
  let crate = 0;
  for (const row of board) {
    for (const cell of row) {
      ice += cell.ice;
      crate += cell.crate;
    }
  }
  return { ice, crate };
}

export function createSnapshot(
  board: Cell[][],
  score: number,
  movesLeft: number,
  movesUsed: number,
  collected: ObjectiveProgress,
  nextTileId: number,
): GameSnapshot {
  return {
    board: cloneBoard(board),
    score,
    movesLeft,
    movesUsed,
    collected: cloneProgress(collected),
    nextTileId,
  };
}

export interface LevelResourceAudit {
  ok: boolean;
  issues: string[];
  iceLayers: number;
  crateLayers: number;
  blockedCells: number;
  duplicateCoords: number;
}

export function auditLevelResources(level: LevelConfig): LevelResourceAudit {
  const issues: string[] = [];
  const map = new Map<string, { blocked?: boolean; ice?: number; crate?: number }>();
  let duplicateCoords = 0;

  for (const p of level.layout ?? []) {
    if (
      !Number.isInteger(p.row) ||
      !Number.isInteger(p.col) ||
      p.row < 0 ||
      p.row >= level.rows ||
      p.col < 0 ||
      p.col >= level.cols
    ) {
      issues.push(`out_of_bounds:${p.row},${p.col}`);
      continue;
    }
    const key = `${p.row},${p.col}`;
    if (map.has(key)) duplicateCoords += 1;
    map.set(key, p);
  }

  if (duplicateCoords > 0) {
    issues.push(`duplicate_coords:${duplicateCoords}`);
  }

  let iceLayers = 0;
  let crateLayers = 0;
  let blockedCells = 0;

  for (const [key, p] of map.entries()) {
    if (p.blocked) {
      blockedCells += 1;
      if ((p.ice ?? 0) > 0 || (p.crate ?? 0) > 0) {
        issues.push(`blocked_with_obstacle:${key}`);
      }
      continue;
    }
    const crate = Math.max(0, Math.min(2, p.crate ?? 0));
    const ice = crate > 0 ? 0 : Math.max(0, Math.min(2, p.ice ?? 0));
    if (crate > 0 && (p.ice ?? 0) > 0) {
      issues.push(`ice_and_crate_overlap:${key}`);
    }
    crateLayers += crate;
    iceLayers += ice;
  }

  const [s1, s2, s3] = level.starThresholds;
  if (!(s1 > 0 && s1 < s2 && s2 < s3)) {
    issues.push(`invalid_star_thresholds:${s1},${s2},${s3}`);
  }

  for (const o of level.objectives) {
    if (!Number.isFinite(o.target) || o.target <= 0) {
      issues.push(`non_positive_objective:${o.kind}`);
      continue;
    }
    if (o.kind === 'ice' && o.target > iceLayers) {
      issues.push(`ice_objective_exceeds_board:${o.target}>${iceLayers}`);
    } else if (o.kind === 'crate' && o.target > crateLayers) {
      issues.push(`crate_objective_exceeds_board:${o.target}>${crateLayers}`);
    } else if (o.kind === 'tile' && (!o.tileColor || !level.tileTypes.includes(o.tileColor))) {
      issues.push(`missing_tile_color:${String(o.tileColor)}`);
    } else if (o.kind === 'score' && o.target > s1) {
      issues.push(`score_objective_exceeds_one_star:${o.target}>${s1}`);
    }
  }

  return {
    ok: issues.length === 0,
    issues,
    iceLayers,
    crateLayers,
    blockedCells,
    duplicateCoords,
  };
}

export function validateCustomLevel(input: unknown): { ok: true; level: LevelConfig } | { ok: false; error: string } {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Level JSON must be an object.' };
  }
  const obj = input as Partial<LevelConfig>;
  const rows = Number(obj.rows);
  const cols = Number(obj.cols);
  if (!Number.isInteger(rows) || rows < 5 || rows > 8 || !Number.isInteger(cols) || cols < 5 || cols > 8) {
    return { ok: false, error: 'Grid size must be between 5 and 8.' };
  }
  const moves = Number(obj.moves);
  if (!Number.isInteger(moves) || moves < 5 || moves > 60) {
    return { ok: false, error: 'Moves must be an integer between 5 and 60.' };
  }
  const validTileTypes = Array.from(
    new Set(
      Array.isArray(obj.tileTypes)
        ? obj.tileTypes.filter((t): t is TileColor => ALL_TILE_COLORS.includes(t as TileColor))
        : [],
    ),
  );
  if (validTileTypes.length < 3) {
    return { ok: false, error: 'Choose at least 3 valid space item types.' };
  }
  const rawObjectives = Array.isArray(obj.objectives) ? obj.objectives : [];
  if (rawObjectives.length === 0) {
    return { ok: false, error: 'Include at least 1 objective.' };
  }

  // Deduplicate and sanitize layout coordinates so counts match the real board
  const layoutMap = new Map<string, { row: number; col: number; blocked: boolean; ice: number; crate: number }>();
  if (Array.isArray(obj.layout)) {
    for (const c of obj.layout) {
      if (
        Number.isInteger(c.row) &&
        Number.isInteger(c.col) &&
        c.row >= 0 &&
        c.row < rows &&
        c.col >= 0 &&
        c.col < cols
      ) {
        const blocked = Boolean(c.blocked);
        const crate = blocked ? 0 : Math.max(0, Math.min(2, Math.floor(Number(c.crate) || 0)));
        const ice = blocked || crate > 0 ? 0 : Math.max(0, Math.min(2, Math.floor(Number(c.ice) || 0)));
        if (blocked || crate > 0 || ice > 0) {
          layoutMap.set(`${c.row},${c.col}`, { row: c.row, col: c.col, blocked, ice, crate });
        }
      }
    }
  }
  let iceLayers = 0;
  let crateLayers = 0;
  for (const cell of layoutMap.values()) {
    iceLayers += cell.ice;
    crateLayers += cell.crate;
  }

  const rawS1 = Array.isArray(obj.starThresholds) && obj.starThresholds.length === 3 ? Number(obj.starThresholds[0]) : 1000;
  const rawS2 = Array.isArray(obj.starThresholds) && obj.starThresholds.length === 3 ? Number(obj.starThresholds[1]) : 2000;
  const rawS3 = Array.isArray(obj.starThresholds) && obj.starThresholds.length === 3 ? Number(obj.starThresholds[2]) : 3200;
  const s1 = Math.max(100, Math.round(Number.isFinite(rawS1) ? rawS1 : 1000));
  const s2 = Math.max(s1 + 100, Math.round(Number.isFinite(rawS2) ? rawS2 : s1 * 1.7));
  const s3 = Math.max(s2 + 100, Math.round(Number.isFinite(rawS3) ? rawS3 : s2 * 1.5));
  const safeThresholds: [number, number, number] = [s1, s2, s3];

  const objectives: LevelObjective[] = [];
  for (const o of rawObjectives) {
    const rawTarget = Math.max(1, Math.min(20000, Math.round(Number(o.target) || 10)));
    if (o.kind === 'ice') {
      if (iceLayers <= 0) {
        return { ok: false, error: 'Ice objective requires ice tiles on the board.' };
      }
      objectives.push({ kind: 'ice', target: Math.min(rawTarget, iceLayers) });
    } else if (o.kind === 'crate') {
      if (crateLayers <= 0) {
        return { ok: false, error: 'Crate objective requires cargo crates on the board.' };
      }
      objectives.push({ kind: 'crate', target: Math.min(rawTarget, crateLayers) });
    } else if (o.kind === 'tile') {
      if (!o.tileColor || !validTileTypes.includes(o.tileColor)) {
        return { ok: false, error: 'Tile objective must use one of the selected space item types.' };
      }
      objectives.push({ kind: 'tile', tileColor: o.tileColor, target: rawTarget });
    } else if (o.kind === 'score') {
      objectives.push({ kind: 'score', target: Math.min(rawTarget, s1) });
    }
  }
  if (objectives.length === 0) {
    return { ok: false, error: 'Include at least 1 valid objective.' };
  }

  const level: LevelConfig = {
    id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : `custom-${Date.now()}`,
    index: 99,
    planetId:
      obj.planetId && ['luna', 'mars', 'europa', 'amber', 'nebula'].includes(obj.planetId)
        ? obj.planetId
        : 'luna',
    title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim().slice(0, 32) : 'Custom Sector',
    rows,
    cols,
    tileTypes: validTileTypes,
    moves,
    parMoves: Math.max(3, Math.floor(moves * 0.65)),
    starThresholds: safeThresholds,
    objectives,
    layout: Array.from(layoutMap.values()),
    isCustom: true,
  };
  return { ok: true, level };
}
