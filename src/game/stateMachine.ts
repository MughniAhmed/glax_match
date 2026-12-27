import {
  areObjectivesComplete,
  calculateStars,
  createEmptyProgress,
  findBestHint,
  findMatchGroups,
  isAdjacent,
  isCellMovable,
  resolveSwap,
  shuffleBoardTiles,
  RngFn,
} from './engine';
import {
  ALL_TILE_COLORS,
  CascadeStep,
  Cell,
  LevelConfig,
  MatchGroup,
  ObjectiveProgress,
  Position,
  SwapResolution,
  TileColor,
} from './types';

/**
 * Finite phases of the core glax match puzzle state machine.
 */
export type PuzzlePhase =
  | 'idle'
  | 'swapping'
  | 'clearing'
  | 'falling'
  | 'checking'
  | 'reshuffling'
  | 'paused'
  | 'victory'
  | 'defeat';

export type PuzzleOutcome = 'playing' | 'victory' | 'defeat';

export interface GridValidationIssue {
  code:
    | 'INVALID_DIMENSIONS'
    | 'RAGGED_ROW'
    | 'COORDINATE_MISMATCH'
    | 'INVALID_OBSTACLE_LAYER'
    | 'BLOCKED_CELL_HAS_TILE'
    | 'CRATE_CELL_HAS_TILE'
    | 'MISSING_TILE'
    | 'INVALID_TILE_COLOR'
    | 'DUPLICATE_TILE_ID'
    | 'PREEXISTING_MATCH';
  message: string;
  row?: number;
  col?: number;
}

export interface GridValidationResult {
  valid: boolean;
  issues: GridValidationIssue[];
  playableCount: number;
  movableCount: number;
  frozenCount: number;
  crateCount: number;
  blockedCount: number;
}

export interface PuzzleOutcomeResult {
  outcome: PuzzleOutcome;
  objectivesMet: boolean;
  stars: number;
  moveBonus: number;
  finalScore: number;
}

export interface MatchScanResult {
  hasMatches: boolean;
  horizontalCount: number;
  verticalCount: number;
  mixedCount: number;
  groups: MatchGroup[];
}

export interface PuzzleMachineState {
  phase: PuzzlePhase;
  previousPhase: PuzzlePhase | null;
  level: LevelConfig;
  board: Cell[][];
  nextTileId: number;
  score: number;
  movesLeft: number;
  movesUsed: number;
  collected: ObjectiveProgress;
  pendingResolution: SwapResolution | null;
  stepIndex: number;
  lastOutcome: PuzzleOutcomeResult | null;
  stars: number;
  reshuffleCount: number;
}

/**
 * Explicit transition table enforcing valid puzzle state machine edges.
 */
export const ALLOWED_TRANSITIONS: Record<PuzzlePhase, readonly PuzzlePhase[]> = {
  idle: ['swapping', 'clearing', 'reshuffling', 'paused', 'victory', 'defeat'],
  swapping: ['clearing', 'idle', 'paused'],
  clearing: ['falling', 'paused'],
  falling: ['clearing', 'checking', 'paused'],
  checking: ['idle', 'reshuffling', 'victory', 'defeat', 'paused'],
  reshuffling: ['idle', 'paused'],
  paused: ['idle', 'swapping', 'clearing', 'falling', 'checking', 'reshuffling'],
  victory: ['idle'],
  defeat: ['idle'],
};

export function canTransitionPhase(from: PuzzlePhase, to: PuzzlePhase): boolean {
  if (from === to) return true;
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function transitionPuzzlePhase(from: PuzzlePhase, to: PuzzlePhase): PuzzlePhase {
  if (!canTransitionPhase(from, to)) {
    throw new Error(`Illegal puzzle state transition: ${from} -> ${to}`);
  }
  return to;
}

/**
 * Validates grid geometry, cell invariants, obstacle layer ranges, tile IDs, colors,
 * and (optionally) ensures there are no pre-existing 3+ matches.
 */
export function validateGrid(
  board: Cell[][],
  level?: Pick<LevelConfig, 'rows' | 'cols' | 'tileTypes'>,
  options: { rejectPreexistingMatches?: boolean } = {},
): GridValidationResult {
  const issues: GridValidationIssue[] = [];
  let playableCount = 0;
  let movableCount = 0;
  let frozenCount = 0;
  let crateCount = 0;
  let blockedCount = 0;

  if (!Array.isArray(board) || board.length === 0) {
    return {
      valid: false,
      issues: [{ code: 'INVALID_DIMENSIONS', message: 'Grid must have at least 1 row.' }],
      playableCount,
      movableCount,
      frozenCount,
      crateCount,
      blockedCount,
    };
  }

  const expectedRows = level?.rows ?? board.length;
  const expectedCols = level?.cols ?? (board[0]?.length ?? 0);

  if (expectedRows <= 0 || expectedCols <= 0 || board.length !== expectedRows) {
    issues.push({
      code: 'INVALID_DIMENSIONS',
      message: `Expected ${expectedRows} rows, found ${board.length}.`,
    });
  }

  const allowedColors = new Set<TileColor>(level?.tileTypes ?? ALL_TILE_COLORS);
  const seenTileIds = new Set<number>();

  for (let r = 0; r < board.length; r++) {
    const row = board[r];
    if (!Array.isArray(row) || row.length !== expectedCols) {
      issues.push({
        code: 'RAGGED_ROW',
        message: `Row ${r} expected ${expectedCols} columns, found ${Array.isArray(row) ? row.length : 0}.`,
        row: r,
      });
      continue;
    }

    for (let c = 0; c < row.length; c++) {
      const cell = row[c];
      if (cell.row !== r || cell.col !== c) {
        issues.push({
          code: 'COORDINATE_MISMATCH',
          message: `Cell at (${r},${c}) reports coordinates (${cell.row},${cell.col}).`,
          row: r,
          col: c,
        });
      }

      if (
        !Number.isInteger(cell.ice) ||
        cell.ice < 0 ||
        cell.ice > 2 ||
        !Number.isInteger(cell.crate) ||
        cell.crate < 0 ||
        cell.crate > 2
      ) {
        issues.push({
          code: 'INVALID_OBSTACLE_LAYER',
          message: `Cell (${r},${c}) has out-of-range obstacle layers (ice=${cell.ice}, crate=${cell.crate}).`,
          row: r,
          col: c,
        });
      }

      if (cell.blocked) {
        blockedCount++;
        if (cell.tile !== null) {
          issues.push({
            code: 'BLOCKED_CELL_HAS_TILE',
            message: `Blocked cell (${r},${c}) must not hold a tile.`,
            row: r,
            col: c,
          });
        }
        continue;
      }

      if (cell.crate > 0) {
        crateCount++;
        if (cell.tile !== null) {
          issues.push({
            code: 'CRATE_CELL_HAS_TILE',
            message: `Crate cell (${r},${c}) must not hold a tile.`,
            row: r,
            col: c,
          });
        }
        continue;
      }

      playableCount++;
      if (cell.ice > 0) frozenCount++;
      else if (cell.tile !== null) movableCount++;

      if (!cell.tile) {
        issues.push({
          code: 'MISSING_TILE',
          message: `Playable cell (${r},${c}) is missing a tile.`,
          row: r,
          col: c,
        });
        continue;
      }

      if (!allowedColors.has(cell.tile.color)) {
        issues.push({
          code: 'INVALID_TILE_COLOR',
          message: `Tile color "${cell.tile.color}" at (${r},${c}) is not allowed for this level.`,
          row: r,
          col: c,
        });
      }

      if (seenTileIds.has(cell.tile.id)) {
        issues.push({
          code: 'DUPLICATE_TILE_ID',
          message: `Duplicate tile id ${cell.tile.id} found at (${r},${c}).`,
          row: r,
          col: c,
        });
      } else {
        seenTileIds.add(cell.tile.id);
      }
    }
  }

  if (options.rejectPreexistingMatches && issues.length === 0) {
    const groups = findMatchGroups(board);
    if (groups.length > 0) {
      issues.push({
        code: 'PREEXISTING_MATCH',
        message: `Found ${groups.length} pre-existing match group(s) on the grid.`,
        row: groups[0].spawnAt.row,
        col: groups[0].spawnAt.col,
      });
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    playableCount,
    movableCount,
    frozenCount,
    crateCount,
    blockedCount,
  };
}

/**
 * Detects horizontal, vertical, and intersecting (L/T) matches of 3 or more space blocks.
 */
export function detectMatches(board: Cell[][], preferredPositions: Position[] = []): MatchScanResult {
  const groups = findMatchGroups(board, preferredPositions);
  let horizontalCount = 0;
  let verticalCount = 0;
  let mixedCount = 0;

  for (const g of groups) {
    if (g.orientation === 'h') horizontalCount++;
    else if (g.orientation === 'v') verticalCount++;
    else mixedCount++;
  }

  return {
    hasMatches: groups.length > 0,
    horizontalCount,
    verticalCount,
    mixedCount,
    groups,
  };
}

/**
 * Evaluates win/loss conditions strictly:
 * Victory always takes precedence over defeat if the final move satisfies all objectives.
 */
export function evaluateOutcome(
  level: LevelConfig,
  collected: ObjectiveProgress,
  score: number,
  movesLeft: number,
): PuzzleOutcomeResult {
  const objectivesMet = areObjectivesComplete(level, collected, score);
  if (objectivesMet) {
    const moveBonus = Math.max(0, movesLeft) * 120;
    const finalScore = score + moveBonus;
    return {
      outcome: 'victory',
      objectivesMet: true,
      stars: calculateStars(finalScore, level.starThresholds),
      moveBonus,
      finalScore,
    };
  }
  if (movesLeft <= 0) {
    return {
      outcome: 'defeat',
      objectivesMet: false,
      stars: 0,
      moveBonus: 0,
      finalScore: score,
    };
  }
  return {
    outcome: 'playing',
    objectivesMet: false,
    stars: 0,
    moveBonus: 0,
    finalScore: score,
  };
}

/**
 * Validates whether a player swap between `from` and `to` is legal before running cascades.
 */
export function validateSwapMove(
  board: Cell[][],
  from: Position,
  to: Position,
): { ok: true } | { ok: false; reason: 'NOT_ADJACENT' | 'OUT_OF_BOUNDS' | 'LOCKED_CELL' } {
  const rows = board.length;
  const cols = board[0]?.length ?? 0;
  if (
    from.row < 0 ||
    from.row >= rows ||
    from.col < 0 ||
    from.col >= cols ||
    to.row < 0 ||
    to.row >= rows ||
    to.col < 0 ||
    to.col >= cols
  ) {
    return { ok: false, reason: 'OUT_OF_BOUNDS' };
  }
  if (!isAdjacent(from, to)) {
    return { ok: false, reason: 'NOT_ADJACENT' };
  }
  if (!isCellMovable(board[from.row]?.[from.col]) || !isCellMovable(board[to.row]?.[to.col])) {
    return { ok: false, reason: 'LOCKED_CELL' };
  }
  return { ok: true };
}

export function createPuzzleMachine(
  level: LevelConfig,
  board: Cell[][],
  nextTileId: number,
): PuzzleMachineState {
  return {
    phase: 'idle',
    previousPhase: null,
    level,
    board,
    nextTileId,
    score: 0,
    movesLeft: level.moves,
    movesUsed: 0,
    collected: createEmptyProgress(),
    pendingResolution: null,
    stepIndex: 0,
    lastOutcome: null,
    stars: 0,
    reshuffleCount: 0,
  };
}

export function mergeObjectiveProgress(
  base: ObjectiveProgress,
  delta: ObjectiveProgress,
): ObjectiveProgress {
  const tiles: ObjectiveProgress['tiles'] = { ...base.tiles };
  for (const [k, v] of Object.entries(delta.tiles)) {
    const color = k as TileColor;
    tiles[color] = (tiles[color] ?? 0) + (v ?? 0);
  }
  return {
    score: base.score + delta.score,
    ice: base.ice + delta.ice,
    crate: base.crate + delta.crate,
    tiles,
  };
}

/**
 * Initiates a player swap transition. Returns `accepted: false` without mutating state
 * or spending a move if the swap is illegal or creates no match/combo.
 */
export function beginSwapTransition(
  state: PuzzleMachineState,
  from: Position,
  to: Position,
  rng: RngFn = Math.random,
): { accepted: boolean; state: PuzzleMachineState; resolution: SwapResolution | null } {
  if (state.phase !== 'idle') {
    return { accepted: false, state, resolution: null };
  }

  const check = validateSwapMove(state.board, from, to);
  if (!check.ok) {
    return { accepted: false, state, resolution: null };
  }

  const resolution = resolveSwap(state.board, from, to, state.level, state.nextTileId, rng);
  if (!resolution.valid) {
    return { accepted: false, state, resolution };
  }

  return {
    accepted: true,
    resolution,
    state: {
      ...state,
      phase: transitionPuzzlePhase(state.phase, 'swapping'),
      previousPhase: state.phase,
      movesLeft: Math.max(0, state.movesLeft - 1),
      movesUsed: state.movesUsed + 1,
      pendingResolution: resolution,
      stepIndex: 0,
    },
  };
}

/**
 * Advances the active cascade by one sub-phase:
 * - swapping -> clearing (shows cleared tiles + FX for step 0)
 * - clearing -> falling (drops remaining items and refills empty cells)
 * - falling -> clearing (next cascade step) OR checking (all cascades settled)
 * - checking -> victory | defeat | reshuffling | idle
 * - reshuffling -> idle
 */
export function advanceCascadeStep(
  state: PuzzleMachineState,
  rng: RngFn = Math.random,
): { state: PuzzleMachineState; activeStep: CascadeStep | null } {
  const res = state.pendingResolution;

  if (state.phase === 'swapping') {
    if (!res || res.steps.length === 0) {
      return {
        activeStep: null,
        state: {
          ...state,
          phase: transitionPuzzlePhase(state.phase, 'idle'),
          pendingResolution: null,
          stepIndex: 0,
        },
      };
    }
    const step = res.steps[0];
    return {
      activeStep: step,
      state: {
        ...state,
        phase: transitionPuzzlePhase(state.phase, 'clearing'),
        previousPhase: 'swapping',
        board: step.boardAfterClear,
        stepIndex: 0,
      },
    };
  }

  if (state.phase === 'clearing') {
    const step = res?.steps[state.stepIndex] ?? null;
    if (!step) {
      return {
        activeStep: null,
        state: {
          ...state,
          phase: transitionPuzzlePhase(state.phase, 'checking'),
          previousPhase: 'clearing',
        },
      };
    }
    return {
      activeStep: step,
      state: {
        ...state,
        phase: transitionPuzzlePhase(state.phase, 'falling'),
        previousPhase: 'clearing',
        board: step.boardAfterFall,
      },
    };
  }

  if (state.phase === 'falling') {
    const nextIdx = state.stepIndex + 1;
    if (res && nextIdx < res.steps.length) {
      const nextStep = res.steps[nextIdx];
      return {
        activeStep: nextStep,
        state: {
          ...state,
          phase: transitionPuzzlePhase(state.phase, 'clearing'),
          previousPhase: 'falling',
          board: nextStep.boardAfterClear,
          stepIndex: nextIdx,
        },
      };
    }

    // All cascade steps settled: commit score, collected objectives, and tile ID counter
    const nextScore = res ? state.score + res.totalScoreDelta : state.score;
    const nextCollected = res
      ? mergeObjectiveProgress(state.collected, res.totalCollectedDelta)
      : state.collected;
    const nextTileId = res ? res.nextTileId : state.nextTileId;

    return {
      activeStep: null,
      state: {
        ...state,
        phase: transitionPuzzlePhase(state.phase, 'checking'),
        previousPhase: 'falling',
        score: nextScore,
        collected: nextCollected,
        nextTileId,
        pendingResolution: null,
        stepIndex: 0,
      },
    };
  }

  if (state.phase === 'checking') {
    const outcome = evaluateOutcome(state.level, state.collected, state.score, state.movesLeft);
    if (outcome.outcome === 'victory') {
      return {
        activeStep: null,
        state: {
          ...state,
          phase: transitionPuzzlePhase(state.phase, 'victory'),
          previousPhase: 'checking',
          score: outcome.finalScore,
          stars: outcome.stars,
          lastOutcome: outcome,
        },
      };
    }
    if (outcome.outcome === 'defeat') {
      return {
        activeStep: null,
        state: {
          ...state,
          phase: transitionPuzzlePhase(state.phase, 'defeat'),
          previousPhase: 'checking',
          lastOutcome: outcome,
        },
      };
    }

    // Still playing: ensure at least one legal move exists (prevent deadlocks)
    const hint = findBestHint(state.board, state.level.objectives);
    if (!hint) {
      const shuffled = shuffleBoardTiles(
        state.board,
        state.level.tileTypes,
        state.level.objectives,
        rng,
      );
      return {
        activeStep: null,
        state: {
          ...state,
          phase: transitionPuzzlePhase(state.phase, 'reshuffling'),
          previousPhase: 'checking',
          board: shuffled,
          reshuffleCount: state.reshuffleCount + 1,
        },
      };
    }

    return {
      activeStep: null,
      state: {
        ...state,
        phase: transitionPuzzlePhase(state.phase, 'idle'),
        previousPhase: 'checking',
        lastOutcome: outcome,
      },
    };
  }

  if (state.phase === 'reshuffling') {
    return {
      activeStep: null,
      state: {
        ...state,
        phase: transitionPuzzlePhase(state.phase, 'idle'),
        previousPhase: 'reshuffling',
      },
    };
  }

  return { activeStep: null, state };
}

export function pausePuzzle(state: PuzzleMachineState): PuzzleMachineState {
  if (state.phase === 'paused' || state.phase === 'victory' || state.phase === 'defeat') {
    return state;
  }
  return {
    ...state,
    previousPhase: state.phase,
    phase: transitionPuzzlePhase(state.phase, 'paused'),
  };
}

export function resumePuzzle(state: PuzzleMachineState): PuzzleMachineState {
  if (state.phase !== 'paused') return state;
  const target = state.previousPhase ?? 'idle';
  return {
    ...state,
    phase: transitionPuzzlePhase('paused', target),
    previousPhase: 'paused',
  };
}
