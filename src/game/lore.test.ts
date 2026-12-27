import assert from 'node:assert/strict';
import test from 'node:test';
import { getAllWorlds, getWorldByNumber } from './galaxy.ts';
import {
  computeEncyclopediaSummary,
  filterEncyclopediaWorlds,
  getLoreForWorld,
  getWorldStarTotals,
  isAlienSpeciesUnlocked,
  isWorldCleared,
  isWorldUnlocked,
} from './lore.ts';
import { createDefaultSave, recordLevelVictory } from './storage.ts';

test('getLoreForWorld returns complete deterministic lore for all 999 worlds', () => {
  const worlds = getAllWorlds();
  assert.equal(worlds.length, 999);

  for (const w of worlds) {
    const lore = getLoreForWorld(w);
    assert.equal(lore.worldNumber, w.worldNumber);
    assert.ok(lore.classification.length > 3);
    assert.ok(lore.loreTitle.length > 3);
    assert.ok(lore.loreDescription.length > 40);
    assert.ok(lore.expeditionLog.length > 20);
    assert.ok(lore.alienHabitat.length > 3);
    assert.ok(lore.alienDiet.length > 3);
    assert.ok(lore.alienLore.toLowerCase().includes(w.alien.speciesName.split(' ')[0].toLowerCase()));
  }

  // Deterministic check
  const w1a = getLoreForWorld(getWorldByNumber(1));
  const w1b = getLoreForWorld(getWorldByNumber(1));
  assert.deepEqual(w1a, w1b);
  assert.equal(w1a.loreTitle, 'First Light Across the Sea of Echoes');
});

test('encyclopedia unlock helpers track sequential progress and alien species discovery accurately', () => {
  let save = createDefaultSave();
  const w1 = getWorldByNumber(1);
  const w2 = getWorldByNumber(2);

  // Fresh save: World 1 is reachable (sector 0 unlocked), World 2 locked
  assert.equal(isWorldUnlocked(w1, 0), true);
  assert.equal(isWorldCleared(w1, save), false);
  assert.equal(isAlienSpeciesUnlocked(w1, save, 0), true);
  assert.equal(isWorldUnlocked(w2, 0), false);
  assert.equal(isAlienSpeciesUnlocked(w2, save, 0), false);

  const summary0 = computeEncyclopediaSummary(save);
  assert.equal(summary0.totalWorlds, 999);
  assert.equal(summary0.unlockedWorlds, 1);
  assert.equal(summary0.chartedWorlds, 0);
  assert.equal(summary0.speciesUnlocked, 1);

  // Clear both sectors of World 1 with 3 stars
  save = recordLevelVictory(save, w1.sectors[0], 4000, 3, 10);
  assert.equal(isWorldCleared(w1, save), false);
  assert.equal(isWorldUnlocked(w2, 1), false);

  save = recordLevelVictory(save, w1.sectors[1], 4500, 3, 11);
  assert.equal(isWorldCleared(w1, save), true);
  assert.equal(getWorldStarTotals(w1, save).earned, 6);
  assert.equal(isWorldUnlocked(w2, 2), true);
  assert.equal(isAlienSpeciesUnlocked(w2, save, 2), true);

  const summary1 = computeEncyclopediaSummary(save);
  assert.equal(summary1.unlockedWorlds, 2);
  assert.equal(summary1.chartedWorlds, 1);
  assert.equal(summary1.threeStarWorlds, 1);
  assert.equal(summary1.speciesUnlocked, 2);
});

test('filterEncyclopediaWorlds supports classic, unlocked, locked, galaxy, and species/number search', () => {
  const worlds = getAllWorlds();
  const save = createDefaultSave();

  assert.equal(
    filterEncyclopediaWorlds(worlds, save, 0, { filter: 'classic', galaxyIndex: 'all', query: '' }).length,
    5,
  );
  assert.equal(
    filterEncyclopediaWorlds(worlds, save, 0, { filter: 'unlocked', galaxyIndex: 'all', query: '' }).length,
    1,
  );
  assert.equal(
    filterEncyclopediaWorlds(worlds, save, 0, { filter: 'locked', galaxyIndex: 'all', query: '' }).length,
    998,
  );
  assert.equal(
    filterEncyclopediaWorlds(worlds, save, 0, { filter: 'all', galaxyIndex: 0, query: '' }).length,
    50,
  );

  // Search by alien species name
  const hopper = filterEncyclopediaWorlds(worlds, save, 0, {
    filter: 'all',
    galaxyIndex: 'all',
    query: 'Lumina Hopper',
  });
  assert.equal(hopper.length, 1);
  assert.equal(hopper[0].worldNumber, 1);

  // Search by world number with #
  const w999 = filterEncyclopediaWorlds(worlds, save, 0, {
    filter: 'all',
    galaxyIndex: 'all',
    query: '#999',
  });
  assert.equal(w999.length, 1);
  assert.equal(w999[0].worldNumber, 999);
});
