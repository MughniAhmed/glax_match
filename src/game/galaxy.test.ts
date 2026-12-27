import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialBoard, findBestHint, findMatchGroups } from './engine.ts';
import {
  GALAXIES,
  TOTAL_CHARTS,
  TOTAL_GALAXIES,
  TOTAL_PLANETS,
  TOTAL_SECTORS,
  getAllCampaignLevels,
  getAllWorlds,
  getWorldByNumber,
  getWorldsInChart,
  searchWorlds,
} from './galaxy.ts';

test('galaxy exposes 999 unique worlds across 20 galaxies and 200 charts', () => {
  const worlds = getAllWorlds();
  assert.equal(TOTAL_PLANETS, 999);
  assert.equal(worlds.length, 999);
  assert.equal(GALAXIES.length, TOTAL_GALAXIES);
  assert.equal(TOTAL_GALAXIES, 20);
  assert.equal(TOTAL_CHARTS, 200);

  const names = new Set<string>();
  const keys = new Set<string>();
  for (let i = 0; i < worlds.length; i++) {
    const w = worlds[i];
    assert.equal(w.worldNumber, i + 1);
    assert.ok(w.name.length >= 3, `World ${w.worldNumber} should have a name`);
    assert.ok(!names.has(w.name), `Duplicate world name detected: ${w.name}`);
    assert.ok(!keys.has(w.key), `Duplicate world key detected: ${w.key}`);
    names.add(w.name);
    keys.add(w.key);
    assert.ok(w.galaxyIndex >= 0 && w.galaxyIndex < TOTAL_GALAXIES);
    assert.ok(w.chartIndex >= 0 && w.chartIndex < TOTAL_CHARTS);
    assert.ok(w.sectors.length >= 1);
  }
});

test('classic Worlds 1-5 preserve handcrafted campaign and all 1,004 sectors are indexed contiguously', () => {
  const levels = getAllCampaignLevels();
  assert.equal(levels.length, TOTAL_SECTORS);
  assert.equal(TOTAL_SECTORS, 1004);
  for (let i = 0; i < levels.length; i++) {
    assert.equal(levels[i].index, i);
  }

  assert.equal(getWorldByNumber(1).name, 'Luna Reach');
  assert.equal(getWorldByNumber(2).name, 'Red Mesa');
  assert.equal(getWorldByNumber(3).name, 'Europa Drift');
  assert.equal(getWorldByNumber(4).name, 'Amber Ring');
  assert.equal(getWorldByNumber(5).name, 'Amethyst Core');

  const lastChart = getWorldsInChart(TOTAL_CHARTS - 1);
  assert.equal(lastChart.length, 4); // 996, 997, 998, 999
  assert.equal(lastChart[lastChart.length - 1].worldNumber, 999);
});

test('searchWorlds finds worlds by exact number and partial name', () => {
  const res999 = searchWorlds('999');
  assert.ok(res999.length >= 1);
  assert.equal(res999[0].worldNumber, 999);

  const world500 = getWorldByNumber(500);
  const byName = searchWorlds(world500.name.split(' ')[0]);
  assert.ok(byName.some((w) => w.worldNumber === 500));
});

test('sampled procedural worlds generate valid initial boards with moves and zero pre-matches', () => {
  for (const worldNum of [6, 50, 250, 500, 750, 999]) {
    const world = getWorldByNumber(worldNum);
    const level = world.sectors[0];
    const { board } = createInitialBoard(level);
    assert.equal(findMatchGroups(board).length, 0, `World ${worldNum} started with matches`);
    assert.ok(findBestHint(board, level.objectives) !== null, `World ${worldNum} has no valid move`);
  }
});
