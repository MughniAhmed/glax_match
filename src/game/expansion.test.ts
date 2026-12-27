import test from 'node:test';
import assert from 'node:assert/strict';
import { getAlienForWorld } from './aliens';
import { TOTAL_BOARD_DESIGNS, buildBoardDesign } from './boardDesigns';
import { createInitialBoard, createSeededRng, findBestHint, findMatchGroups } from './engine';
import { TOTAL_PLANETS, getWorldByNumber } from './galaxy';
import { createDefaultSave, generatePilotCode, updatePilotProfile } from './storage';

test('boardDesigns exposes 144 unique architectures with playable movable cell counts', () => {
  assert.equal(TOTAL_BOARD_DESIGNS, 144);
  const names = new Set<string>();
  for (let i = 0; i < TOTAL_BOARD_DESIGNS; i++) {
    const built = buildBoardDesign(i, 7, 7, 0.5);
    names.add(built.name);
    const blocked = built.layout.filter((c) => c.blocked).length;
    const crates = built.layout.filter((c) => (c.crate ?? 0) > 0).length;
    const movable = 49 - blocked - crates;
    assert.ok(movable >= 26, `Design ${i} (${built.name}) has too few movable cells: ${movable}`);
  }
  assert.equal(names.size, 144, 'Every board design should have a unique name');
});

test('sampled worlds across 1..999 generate valid initial boards with zero matches and a hint', () => {
  const sampleWorlds = [1, 2, 5, 6, 12, 25, 50, 100, 250, 500, 750, 999];
  const rng = createSeededRng(12345);
  for (const wNum of sampleWorlds) {
    const world = getWorldByNumber(wNum);
    assert.ok(world.alien, `World ${wNum} should have a native alien`);
    for (const lvl of world.sectors) {
      const { board } = createInitialBoard(lvl, rng);
      assert.equal(findMatchGroups(board).length, 0, `World ${wNum} ${lvl.id} has initial match`);
      assert.ok(findBestHint(board, lvl.objectives), `World ${wNum} ${lvl.id} has no initial move`);
    }
  }
});

test('higher worlds escalate difficulty over early worlds', () => {
  const early = getWorldByNumber(6).sectors[0];
  const late = getWorldByNumber(800).sectors[0];
  const earlyObjTotal = early.objectives.reduce((s, o) => s + o.target, 0);
  const lateObjTotal = late.objectives.reduce((s, o) => s + o.target, 0);
  assert.ok(late.tileTypes.length >= early.tileTypes.length);
  assert.ok(late.starThresholds[2] > early.starThresholds[2]);
  assert.ok(lateObjTotal >= earlyObjTotal);
});

test('all 999 planets get deterministic, varied alien creature designs', () => {
  const seenNames = new Set<string>();
  const seenShapes = new Set<string>();
  for (let w = 1; w <= TOTAL_PLANETS; w++) {
    const a = getAlienForWorld(w, (w * 37) % 360);
    const b = getAlienForWorld(w, (w * 37) % 360);
    assert.deepEqual(a, b, `Alien for world ${w} must be deterministic`);
    assert.ok(a.speciesName.length >= 3);
    assert.ok(a.quirk.length >= 5);
    seenNames.add(a.speciesName);
    seenShapes.add(a.bodyShape);
  }
  assert.ok(seenNames.size >= 990, `Expected unique species names across 999 worlds, got ${seenNames.size}`);
  assert.ok(seenShapes.size >= 8, `Expected diverse body shapes, got ${seenShapes.size}`);
});

test('generatePilotCode and updatePilotProfile enforce strict validation bounds', () => {
  const c1 = generatePilotCode('pilot-seed-1');
  const c2 = generatePilotCode('pilot-seed-1');
  assert.equal(c1, c2);
  assert.match(c1, /^GLX-[A-Z0-9]{4,6}$/);

  const base = createDefaultSave();
  const updated = updatePilotProfile(base, {
    pilotName: '  Nova   Captain   LongName  ',
    statusMessage: 'x'.repeat(100),
    featuredBadgeId: 'nebula-sweeper',
  });
  assert.equal(updated.pilotName.length <= 18, true);
  assert.equal(updated.statusMessage.length, 60);
  assert.equal(updated.featuredBadgeId, 'nebula-sweeper');
});
