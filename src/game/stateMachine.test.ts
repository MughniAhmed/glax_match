import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialBoard, createSeededRng } from './engine';
import { CAMPAIGN_LEVELS } from './levels';
import {
  advanceCascadeStep,
  beginSwapTransition,
  canTransitionPhase,
  createPuzzleMachine,
  detectMatches,
  evaluateOutcome,
  pausePuzzle,
  resumePuzzle,
  transitionPuzzlePhase,
  validateGrid,
  validateSwapMove,
} from './stateMachine';
import { Cell, LevelConfig, TileColor } from './types';

function makeBoard(colors: TileColor[][]): Cell[][] {
  let id = 1;
  return colors.map((row, r) =>
    row.map((color, c) => ({
      row: r,
      col: c,
      blocked: false,
      ice: 0,
      crate: 0,
      tile: { id: id++, color, special: 'none' },
    })),
  );
}

const testLevel: LevelConfig = {
  id: 'sm-test',
  index: 0,
  planetId: 'luna',
  title: 'State Machine Test',
  rows: 5,
  cols: 5,
  tileTypes: ['fuel', 'oxygen', 'mineral', 'flora'],
  moves: 5,
  parMoves: 3,
  starThresholds: [200, 500, 900],
  objectives: [{ kind: 'tile', tileColor: 'fuel', target: 3 }],
};

test('validateGrid accepts all generated campaign boards and catches invalid invariants', () => {
  const rng = createSeededRng(101);
  for (const lvl of CAMPAIGN_LEVELS) {
    const { board } = createInitialBoard(lvl, rng);
    const res = validateGrid(board, lvl, { rejectPreexistingMatches: true });
    assert.equal(res.valid, true, `Level ${lvl.id} failed validation: ${res.issues.map((i) => i.message).join('; ')}`);
    assert.ok(res.playableCount > 0);
  }

  // Ragged row
  const ragged = makeBoard([
    ['fuel', 'oxygen', 'mineral', 'flora', 'fuel'],
    ['oxygen', 'mineral', 'flora', 'fuel'],
  ]);
  const rRes = validateGrid(ragged, testLevel);
  assert.equal(rRes.valid, false);
  assert.ok(rRes.issues.some((i) => i.code === 'RAGGED_ROW'));

  // Blocked cell holding a tile, invalid color, and missing tile on playable cell
  const bad = makeBoard([
    ['fuel', 'oxygen', 'mineral', 'flora', 'fuel'],
    ['oxygen', 'mineral', 'flora', 'fuel', 'oxygen'],
    ['mineral', 'flora', 'fuel', 'oxygen', 'mineral'],
    ['flora', 'fuel', 'oxygen', 'mineral', 'flora'],
    ['fuel', 'oxygen', 'mineral', 'flora', 'fuel'],
  ]);
  bad[0][0].blocked = true;
  bad[1][1].tile = null;
  bad[2][2].tile!.color = 'beacon'; // not allowed in testLevel
  bad[3][3].ice = 5;
  bad[4][4].tile!.id = bad[0][1].tile!.id; // duplicate ID

  const bRes = validateGrid(bad, testLevel);
  assert.equal(bRes.valid, false);
  const codes = new Set(bRes.issues.map((i) => i.code));
  assert.ok(codes.has('BLOCKED_CELL_HAS_TILE'));
  assert.ok(codes.has('MISSING_TILE'));
  assert.ok(codes.has('INVALID_TILE_COLOR'));
  assert.ok(codes.has('INVALID_OBSTACLE_LAYER'));
  assert.ok(codes.has('DUPLICATE_TILE_ID'));
});

test('detectMatches counts horizontal, vertical, and mixed 3+ space block matches', () => {
  const board = makeBoard([
    ['fuel', 'fuel', 'fuel', 'mineral', 'flora'],
    ['oxygen', 'mineral', 'flora', 'oxygen', 'mineral'],
    ['mineral', 'flora', 'oxygen', 'oxygen', 'flora'],
    ['flora', 'oxygen', 'mineral', 'flora', 'mineral'],
    ['oxygen', 'mineral', 'flora', 'mineral', 'mineral'],
  ]);
  // Force a vertical match of 3 flora in col 4 rows 0..2
  board[0][4].tile!.color = 'flora';
  board[1][4].tile!.color = 'flora';
  board[2][4].tile!.color = 'flora';

  const scan = detectMatches(board);
  assert.equal(scan.hasMatches, true);
  assert.equal(scan.horizontalCount, 1);
  assert.equal(scan.verticalCount, 1);
  assert.equal(scan.mixedCount, 0);
  assert.equal(scan.groups.length, 2);

  // Also reject pre-existing match when flag enabled
  const vRes = validateGrid(board, testLevel, { rejectPreexistingMatches: true });
  assert.equal(vRes.valid, false);
  assert.ok(vRes.issues.some((i) => i.code === 'PREEXISTING_MATCH'));
});

test('state machine validates transition graph and handles pause/resume cleanly', () => {
  assert.equal(canTransitionPhase('idle', 'swapping'), true);
  assert.equal(canTransitionPhase('swapping', 'clearing'), true);
  assert.equal(canTransitionPhase('clearing', 'falling'), true);
  assert.equal(canTransitionPhase('falling', 'checking'), true);
  assert.equal(canTransitionPhase('checking', 'victory'), true);
  assert.equal(canTransitionPhase('victory', 'clearing'), false);
  assert.throws(() => transitionPuzzlePhase('victory', 'clearing'));

  const board = makeBoard([
    ['fuel', 'oxygen', 'mineral', 'flora', 'fuel'],
    ['oxygen', 'mineral', 'flora', 'fuel', 'oxygen'],
    ['mineral', 'flora', 'fuel', 'oxygen', 'mineral'],
    ['flora', 'fuel', 'oxygen', 'mineral', 'flora'],
    ['fuel', 'oxygen', 'mineral', 'flora', 'fuel'],
  ]);
  const sm = createPuzzleMachine(testLevel, board, 100);
  const paused = pausePuzzle(sm);
  assert.equal(paused.phase, 'paused');
  assert.equal(paused.previousPhase, 'idle');
  const resumed = resumePuzzle(paused);
  assert.equal(resumed.phase, 'idle');
});

test('beginSwapTransition rejects out-of-bounds, non-adjacent, frozen, and non-matching swaps without spending moves', () => {
  const board = makeBoard([
    ['fuel', 'oxygen', 'mineral', 'flora', 'fuel'],
    ['oxygen', 'mineral', 'flora', 'fuel', 'oxygen'],
    ['mineral', 'flora', 'fuel', 'oxygen', 'mineral'],
    ['flora', 'fuel', 'oxygen', 'mineral', 'flora'],
    ['fuel', 'oxygen', 'mineral', 'flora', 'fuel'],
  ]);
  board[0][0].ice = 1;

  assert.equal(validateSwapMove(board, { row: -1, col: 0 }, { row: 0, col: 0 }).ok, false);
  assert.equal(validateSwapMove(board, { row: 0, col: 1 }, { row: 2, col: 1 }).ok, false);
  assert.equal(validateSwapMove(board, { row: 0, col: 0 }, { row: 0, col: 1 }).ok, false);

  const sm = createPuzzleMachine(testLevel, board, 100);
  const attempt = beginSwapTransition(sm, { row: 1, col: 1 }, { row: 1, col: 2 }, createSeededRng(7));
  assert.equal(attempt.accepted, false);
  assert.equal(attempt.state.phase, 'idle');
  assert.equal(attempt.state.movesLeft, testLevel.moves);
});

test('full swap -> clearing -> falling -> checking -> victory cycle runs and prioritizes win over loss on last move', () => {
  const board = makeBoard([
    ['fuel', 'fuel', 'oxygen', 'flora', 'mineral'],
    ['mineral', 'oxygen', 'fuel', 'mineral', 'flora'],
    ['oxygen', 'mineral', 'flora', 'oxygen', 'mineral'],
    ['flora', 'oxygen', 'mineral', 'flora', 'oxygen'],
    ['oxygen', 'mineral', 'flora', 'oxygen', 'flora'],
  ]);
  const oneMoveLevel: LevelConfig = { ...testLevel, moves: 1 };
  let sm = createPuzzleMachine(oneMoveLevel, board, 200);

  // Swap (0,2) oxygen with (1,2) fuel to create horizontal fuel match of 3 at row 0
  const started = beginSwapTransition(sm, { row: 0, col: 2 }, { row: 1, col: 2 }, createSeededRng(33));
  assert.equal(started.accepted, true);
  assert.equal(started.state.phase, 'swapping');
  assert.equal(started.state.movesLeft, 0);

  sm = started.state;
  const phasesSeen: string[] = [sm.phase];
  let safety = 0;
  while (sm.phase !== 'victory' && sm.phase !== 'defeat' && sm.phase !== 'idle' && safety++ < 40) {
    const stepped = advanceCascadeStep(sm, createSeededRng(33 + safety));
    sm = stepped.state;
    phasesSeen.push(sm.phase);
  }

  assert.ok(phasesSeen.includes('clearing'));
  assert.ok(phasesSeen.includes('falling'));
  assert.ok(phasesSeen.includes('checking'));
  assert.equal(sm.phase, 'victory', 'completing objectives on final move must yield victory, not defeat');
  assert.ok(sm.stars >= 1);
  assert.ok((sm.collected.tiles.fuel ?? 0) >= 3);
});

test('evaluateOutcome returns defeat when moves hit 0 with incomplete objectives, victory beats defeat', () => {
  const defeat = evaluateOutcome(testLevel, { score: 100, tiles: { fuel: 2 }, ice: 0, crate: 0 }, 100, 0);
  assert.equal(defeat.outcome, 'defeat');
  assert.equal(defeat.stars, 0);

  const playing = evaluateOutcome(testLevel, { score: 100, tiles: { fuel: 2 }, ice: 0, crate: 0 }, 100, 2);
  assert.equal(playing.outcome, 'playing');

  const winLastMove = evaluateOutcome(testLevel, { score: 250, tiles: { fuel: 3 }, ice: 0, crate: 0 }, 250, 0);
  assert.equal(winLastMove.outcome, 'victory');
  assert.equal(winLastMove.moveBonus, 0);
  assert.equal(winLastMove.stars, 1);

  const winBonus = evaluateOutcome(testLevel, { score: 500, tiles: { fuel: 4 }, ice: 0, crate: 0 }, 500, 4);
  assert.equal(winBonus.outcome, 'victory');
  assert.equal(winBonus.moveBonus, 480);
  assert.equal(winBonus.finalScore, 980);
  assert.equal(winBonus.stars, 3);
});
