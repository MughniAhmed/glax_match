import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activateBooster,
  areObjectivesComplete,
  calculateStars,
  createInitialBoard,
  createSeededRng,
  createSnapshot,
  findBestHint,
  findMatchGroups,
  resolveSwap,
  shuffleBoardTiles,
  validateCustomLevel,
} from './engine';
import { CAMPAIGN_LEVELS } from './levels';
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

const simpleLevel: LevelConfig = {
  id: 'test-1',
  index: 0,
  planetId: 'luna',
  title: 'Test',
  rows: 5,
  cols: 5,
  tileTypes: ['fuel', 'oxygen', 'mineral', 'flora'],
  moves: 10,
  parMoves: 6,
  starThresholds: [500, 1000, 1500],
  objectives: [{ kind: 'tile', tileColor: 'fuel', target: 3 }],
};

test('initial board has zero pre-existing matches and at least one valid move', () => {
  const rng = createSeededRng(42);
  for (const lvl of CAMPAIGN_LEVELS) {
    const { board } = createInitialBoard(lvl, rng);
    const matches = findMatchGroups(board);
    assert.equal(matches.length, 0, `Level ${lvl.id} should start with no matches`);
    const hint = findBestHint(board, lvl.objectives);
    assert.ok(hint, `Level ${lvl.id} should start with at least one valid move`);
  }
});

test('findMatchGroups detects 3-match, 4-match line blaster, 5-match quantum, and L-shape nova', () => {
  // 4 horizontal fuel -> line-h
  const b4 = makeBoard([
    ['fuel', 'fuel', 'fuel', 'fuel', 'oxygen'],
    ['oxygen', 'mineral', 'flora', 'oxygen', 'mineral'],
    ['mineral', 'flora', 'oxygen', 'mineral', 'flora'],
    ['flora', 'oxygen', 'mineral', 'flora', 'oxygen'],
    ['oxygen', 'mineral', 'flora', 'oxygen', 'mineral'],
  ]);
  const g4 = findMatchGroups(b4);
  assert.equal(g4.length, 1);
  assert.equal(g4[0].spawnSpecial, 'line-h');

  // 5 horizontal -> quantum
  const b5 = makeBoard([
    ['mineral', 'mineral', 'mineral', 'mineral', 'mineral'],
    ['oxygen', 'fuel', 'flora', 'oxygen', 'fuel'],
    ['fuel', 'flora', 'oxygen', 'fuel', 'flora'],
    ['flora', 'oxygen', 'fuel', 'flora', 'oxygen'],
    ['oxygen', 'fuel', 'flora', 'oxygen', 'fuel'],
  ]);
  const g5 = findMatchGroups(b5);
  assert.equal(g5.length, 1);
  assert.equal(g5[0].spawnSpecial, 'quantum');

  // L-shape -> nova
  const bL = makeBoard([
    ['flora', 'flora', 'flora', 'oxygen', 'mineral'],
    ['flora', 'oxygen', 'mineral', 'fuel', 'oxygen'],
    ['flora', 'mineral', 'fuel', 'oxygen', 'mineral'],
    ['oxygen', 'fuel', 'oxygen', 'mineral', 'fuel'],
    ['mineral', 'oxygen', 'fuel', 'oxygen', 'mineral'],
  ]);
  const gL = findMatchGroups(bL);
  assert.equal(gL.length, 1);
  assert.equal(gL[0].spawnSpecial, 'nova');
});

test('frozen iceberg tiles cannot be swapped, but adjacent free matches crack ice and keep layer-2 trapped', () => {
  const board = makeBoard([
    ['oxygen', 'mineral', 'flora', 'oxygen', 'mineral'],
    ['fuel', 'fuel', 'oxygen', 'fuel', 'mineral'],
    ['mineral', 'flora', 'fuel', 'oxygen', 'flora'],
    ['flora', 'oxygen', 'mineral', 'flora', 'oxygen'],
    ['oxygen', 'mineral', 'flora', 'oxygen', 'mineral'],
  ]);
  // Put ice layer-1 under (1,2) and a crate adjacent at (2,1)
  board[1][2].ice = 1;
  board[2][1].crate = 1;
  board[2][1].tile = null;

  // Attempting to swap a frozen tile directly must be rejected
  const blockedSwap = resolveSwap(
    board,
    { row: 1, col: 2 },
    { row: 2, col: 2 },
    simpleLevel,
    100,
    createSeededRng(7),
  );
  assert.equal(blockedSwap.valid, false);
  assert.equal(board[1][2].ice, 1);

  // Now put ice layer-2 at (1,0) and swap FREE tiles (1,3) <-> (2,2)? No, arrange a free swap next to (1,2)
  const board2 = makeBoard([
    ['oxygen', 'mineral', 'flora', 'oxygen', 'mineral'],
    ['fuel', 'fuel', 'mineral', 'oxygen', 'mineral'],
    ['mineral', 'flora', 'fuel', 'flora', 'flora'],
    ['flora', 'oxygen', 'mineral', 'oxygen', 'oxygen'],
    ['oxygen', 'mineral', 'flora', 'mineral', 'flora'],
  ]);
  board2[1][2].ice = 2; // adjacent to (1,1) fuel
  const trappedId = board2[1][2].tile!.id;
  // Swap free fuel at (2,2) up to (1,2)? No, (1,2) is frozen. Instead make vertical fuel match at col 1:
  // (0,1)='fuel', (1,1)='fuel', (2,1)='oxygen', (2,0)='fuel' -> swap (2,0) <-> (2,1)
  board2[0][1].tile!.color = 'fuel';
  board2[1][1].tile!.color = 'fuel';
  board2[2][1].tile!.color = 'oxygen';
  board2[2][0].tile!.color = 'fuel';
  board2[1][0].crate = 1;
  board2[1][0].tile = null;

  const res = resolveSwap(
    board2,
    { row: 2, col: 0 },
    { row: 2, col: 1 },
    simpleLevel,
    100,
    createSeededRng(11),
  );
  assert.equal(res.valid, true);
  assert.ok((res.totalCollectedDelta.tiles.fuel ?? 0) >= 3);
  assert.ok(res.totalCollectedDelta.ice >= 1);
  assert.equal(res.totalCollectedDelta.crate, 1);
  assert.equal(res.steps[0].boardAfterClear[1][2].ice, 1, 'step 1 should crack layer-2 ice to layer-1');
  assert.equal(
    res.steps[0].boardAfterClear[1][2].tile?.id,
    trappedId,
    'tile inside layer-1 ice must stay pinned and trapped after crack',
  );
  assert.equal(
    res.steps[0].boardAfterFall[1][2].tile?.id,
    trappedId,
    'gravity must not move a tile that still has ice layer 1',
  );
  assert.equal(res.board[1][0].crate, 0);
});

test('findBestHint and shuffleBoardTiles never target frozen iceberg tiles', () => {
  const board = makeBoard([
    ['fuel', 'fuel', 'oxygen', 'mineral', 'flora'],
    ['mineral', 'flora', 'fuel', 'oxygen', 'mineral'],
    ['oxygen', 'mineral', 'flora', 'fuel', 'oxygen'],
    ['flora', 'oxygen', 'mineral', 'flora', 'mineral'],
    ['oxygen', 'mineral', 'flora', 'oxygen', 'fuel'],
  ]);
  board[0][0].ice = 1;
  board[1][2].ice = 2;
  const idA = board[0][0].tile!.id;
  const idB = board[1][2].tile!.id;

  const hint = findBestHint(board, simpleLevel.objectives);
  if (hint) {
    assert.equal(board[hint.from.row][hint.from.col].ice, 0);
    assert.equal(board[hint.to.row][hint.to.col].ice, 0);
  }

  const shuffled = shuffleBoardTiles(board, simpleLevel.tileTypes, simpleLevel.objectives, createSeededRng(9));
  assert.equal(shuffled[0][0].tile?.id, idA, 'frozen tile must stay in place during shuffle');
  assert.equal(shuffled[1][2].tile?.id, idB, 'frozen tile must stay in place during shuffle');
});

test('invalid swap returns valid: false without mutating board', () => {
  const board = makeBoard([
    ['fuel', 'oxygen', 'mineral', 'flora', 'fuel'],
    ['mineral', 'flora', 'fuel', 'oxygen', 'mineral'],
    ['oxygen', 'fuel', 'flora', 'mineral', 'oxygen'],
    ['flora', 'mineral', 'oxygen', 'fuel', 'flora'],
    ['fuel', 'oxygen', 'mineral', 'flora', 'fuel'],
  ]);
  const res = resolveSwap(
    board,
    { row: 0, col: 0 },
    { row: 0, col: 1 },
    simpleLevel,
    100,
    createSeededRng(1),
  );
  assert.equal(res.valid, false);
  assert.equal(board[0][0].tile?.color, 'fuel');
  assert.equal(board[0][1].tile?.color, 'oxygen');
});

test('quantum orb swap clears all tiles of swapped color', () => {
  const board = makeBoard([
    ['fuel', 'oxygen', 'mineral', 'flora', 'fuel'],
    ['oxygen', 'mineral', 'flora', 'fuel', 'oxygen'],
    ['mineral', 'flora', 'fuel', 'oxygen', 'mineral'],
    ['flora', 'fuel', 'oxygen', 'mineral', 'flora'],
    ['oxygen', 'mineral', 'flora', 'fuel', 'oxygen'],
  ]);
  board[2][2].tile!.special = 'quantum';
  const res = resolveSwap(
    board,
    { row: 2, col: 2 },
    { row: 2, col: 3 },
    simpleLevel,
    100,
    createSeededRng(99),
  );
  assert.equal(res.valid, true);
  assert.ok((res.totalCollectedDelta.tiles.oxygen ?? 0) >= 6);
});

test('snapshot undo isolation, objective completion, and star rating calculation', () => {
  const { board, nextTileId } = createInitialBoard(simpleLevel, createSeededRng(12));
  const snap = createSnapshot(board, 250, 8, 2, { score: 250, tiles: { fuel: 2 }, ice: 0, crate: 0 }, nextTileId);
  // Mutate live board
  board[0][0].ice = 2;
  assert.equal(snap.board[0][0].ice, 0);
  assert.equal(snap.score, 250);
  assert.equal(snap.movesLeft, 8);

  assert.equal(areObjectivesComplete(simpleLevel, { score: 300, tiles: { fuel: 3 }, ice: 0, crate: 0 }, 300), true);
  assert.equal(areObjectivesComplete(simpleLevel, { score: 300, tiles: { fuel: 2 }, ice: 0, crate: 0 }, 300), false);

  assert.equal(calculateStars(400, [500, 1000, 1500]), 1);
  assert.equal(calculateStars(1000, [500, 1000, 1500]), 2);
  assert.equal(calculateStars(1800, [500, 1000, 1500]), 3);
});

test('shuffleBoardTiles produces a valid move without instant matches', () => {
  const board = makeBoard([
    ['fuel', 'oxygen', 'mineral', 'flora', 'fuel'],
    ['oxygen', 'mineral', 'flora', 'fuel', 'oxygen'],
    ['mineral', 'flora', 'fuel', 'oxygen', 'mineral'],
    ['flora', 'fuel', 'oxygen', 'mineral', 'flora'],
    ['fuel', 'oxygen', 'mineral', 'flora', 'fuel'],
  ]);
  const shuffled = shuffleBoardTiles(board, simpleLevel.tileTypes, simpleLevel.objectives, createSeededRng(55));
  assert.ok(findBestHint(shuffled, simpleLevel.objectives));
});

test('validateCustomLevel accepts valid schema and rejects invalid schema', () => {
  const ok = validateCustomLevel({
    title: 'My Moon',
    rows: 7,
    cols: 7,
    moves: 18,
    tileTypes: ['fuel', 'oxygen', 'mineral'],
    objectives: [{ kind: 'score', target: 1200 }],
    starThresholds: [600, 1200, 2000],
  });
  assert.equal(ok.ok, true);

  const bad = validateCustomLevel({ rows: 2, cols: 2, moves: 2, tileTypes: [], objectives: [] });
  assert.equal(bad.ok, false);
});

test('activateBooster cosmic-bomb clears entire target row and damages ice/crates', () => {
  const board = makeBoard([
    ['fuel', 'oxygen', 'mineral', 'flora', 'fuel'],
    ['oxygen', 'mineral', 'flora', 'fuel', 'oxygen'],
    ['mineral', 'flora', 'fuel', 'oxygen', 'mineral'],
    ['flora', 'fuel', 'oxygen', 'mineral', 'flora'],
    ['oxygen', 'mineral', 'flora', 'fuel', 'oxygen'],
  ]);
  board[2][0].ice = 1;
  board[2][4].crate = 1;
  board[2][4].tile = null;

  const res = activateBooster(board, 'cosmic-bomb', { row: 2, col: 2 }, simpleLevel, 200, createSeededRng(3));
  assert.equal(res.valid, true);
  assert.equal(res.totalCollectedDelta.ice, 1);
  assert.equal(res.totalCollectedDelta.crate, 1);
  assert.ok(res.steps[0].events.some((e) => e.kind === 'beam-h' && e.row === 2));
  assert.equal(res.board[2][0].ice, 0);
  assert.equal(res.board[2][4].crate, 0);
});

test('activateBooster laser-block removes all tiles of the targeted space item type with ray targets', () => {
  const board = makeBoard([
    ['fuel', 'oxygen', 'mineral', 'flora', 'fuel'],
    ['oxygen', 'mineral', 'flora', 'fuel', 'oxygen'],
    ['mineral', 'flora', 'fuel', 'oxygen', 'mineral'],
    ['flora', 'fuel', 'oxygen', 'mineral', 'flora'],
    ['oxygen', 'mineral', 'flora', 'fuel', 'oxygen'],
  ]);
  const res = activateBooster(board, 'laser-block', { row: 0, col: 0 }, simpleLevel, 200, createSeededRng(11));
  assert.equal(res.valid, true);
  assert.ok((res.totalCollectedDelta.tiles.fuel ?? 0) >= 6);
  const qEvt = res.steps[0].events.find((e) => e.kind === 'quantum');
  assert.ok(qEvt);
  assert.ok((qEvt?.targets?.length ?? 0) >= 6);
});

test('activateBooster nova-core blasts a 3x3 area and rejects blocked target cells', () => {
  const board = makeBoard([
    ['fuel', 'oxygen', 'mineral', 'flora', 'fuel'],
    ['oxygen', 'mineral', 'flora', 'fuel', 'oxygen'],
    ['mineral', 'flora', 'fuel', 'oxygen', 'mineral'],
    ['flora', 'fuel', 'oxygen', 'mineral', 'flora'],
    ['oxygen', 'mineral', 'flora', 'fuel', 'oxygen'],
  ]);
  board[0][0].blocked = true;
  const bad = activateBooster(board, 'nova-core', { row: 0, col: 0 }, simpleLevel, 200, createSeededRng(5));
  assert.equal(bad.valid, false);

  board[1][2].ice = 1;
  const res = activateBooster(board, 'nova-core', { row: 2, col: 2 }, simpleLevel, 200, createSeededRng(5));
  assert.equal(res.valid, true);
  assert.equal(res.totalCollectedDelta.ice, 1);
  assert.ok(res.steps[0].events.some((e) => e.kind === 'nova'));
});
