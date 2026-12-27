import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACHIEVEMENTS,
  PILOT_RANKS,
  computeCampaignPlanetMetrics,
  extractStatsDeltaFromResolution,
  getAchievementViews,
  getPilotRank,
  isValidAchievementId,
  mergeStats,
  unlockEligibleAchievements,
} from './achievements.ts';
import { TOTAL_PLANETS, getAllCampaignLevels } from './galaxy.ts';
import { createDefaultSave, recordLevelVictory } from './storage.ts';
import { LevelRecord, SwapResolution } from './types.ts';

test('achievement catalog has 17 unique badges including 1,000 tiles and 3-star all planets', () => {
  assert.equal(ACHIEVEMENTS.length, 17);
  const ids = new Set(ACHIEVEMENTS.map((a) => a.id));
  assert.equal(ids.size, 17);
  assert.equal(isValidAchievementId('supply-officer'), false);
  assert.equal(isValidAchievementId('first-spark'), true);
  assert.equal(isValidAchievementId(''), false);

  const tiles1000 = ACHIEVEMENTS.find((a) => a.id === 'nebula-sweeper');
  assert.ok(tiles1000);
  assert.equal(tiles1000.target, 1000);

  const allThreeStars = ACHIEVEMENTS.find((a) => a.id === 'astral-perfection');
  assert.ok(allThreeStars);
  assert.equal(allThreeStars.target, TOTAL_PLANETS);
});

test('getPilotRank assigns tiers accurately from stars and unlocked badges', () => {
  assert.equal(PILOT_RANKS.length, 6);
  assert.equal(getPilotRank(0, 0).title, 'Star Cadet');
  assert.equal(getPilotRank(-5, -1).title, 'Star Cadet');
  assert.equal(getPilotRank(5, 0).title, 'Orbit Scout');
  assert.equal(getPilotRank(0, 2).title, 'Orbit Scout');
  assert.equal(getPilotRank(15, 0).title, 'Star Pilot');
  assert.equal(getPilotRank(0, 5).title, 'Star Pilot');
  assert.equal(getPilotRank(45, 0).title, 'Commander');
  assert.equal(getPilotRank(0, 9).title, 'Commander');
  assert.equal(getPilotRank(120, 0).title, 'Fleet Admiral');
  assert.equal(getPilotRank(0, 13).title, 'Fleet Admiral');
  assert.equal(getPilotRank(300, 0).title, 'Cosmic Legend');
  assert.equal(getPilotRank(0, 16).title, 'Cosmic Legend');
});

test('clearing 1000 tiles unlocks First Spark, Star Harvester, and Nebula Sweeper with credit rewards', () => {
  const base = createDefaultSave();
  const updated = {
    ...base,
    stats: mergeStats(base.stats, { tilesCleared: 1000 }),
  };

  const { nextSave, newlyUnlocked } = unlockEligibleAchievements(updated, 12345);
  const unlockedIds = newlyUnlocked.map((a) => a.id);
  assert.deepEqual(unlockedIds, ['first-spark', 'star-harvester', 'nebula-sweeper']);
  assert.equal(nextSave.credits, base.credits + 25 + 75 + 200);
  assert.equal(nextSave.achievements['nebula-sweeper'].unlockedAt, 12345);

  // Calling again does not double-award
  const second = unlockEligibleAchievements(nextSave, 99999);
  assert.equal(second.newlyUnlocked.length, 0);
  assert.equal(second.nextSave.credits, nextSave.credits);
});

test('extractStatsDeltaFromResolution counts tiles, ice, crates, specials, and chain accurately', () => {
  const mockRes: SwapResolution = {
    valid: true,
    board: [],
    steps: [
      {
        boardAfterClear: [],
        boardAfterFall: [],
        scoreDelta: 450,
        chainIndex: 1,
        events: [
          { row: 0, col: 0, color: 'fuel', special: 'none', kind: 'tile' },
          { row: 0, col: 1, color: 'fuel', special: 'none', kind: 'tile' },
          { row: 0, col: 2, color: 'fuel', special: 'line-h', kind: 'beam-h' },
          { row: 0, col: 0, color: 'fuel', special: 'none', kind: 'ice' },
          { row: 1, col: 0, color: 'fuel', special: 'none', kind: 'crate' },
        ],
      },
      {
        boardAfterClear: [],
        boardAfterFall: [],
        scoreDelta: 650,
        chainIndex: 4,
        events: [
          { row: 2, col: 2, color: 'oxygen', special: 'nova', kind: 'nova' },
          { row: 2, col: 3, color: 'oxygen', special: 'none', kind: 'tile' },
        ],
      },
    ],
    totalScoreDelta: 1100,
    totalCollectedDelta: { score: 1100, tiles: { fuel: 2, oxygen: 1 }, ice: 1, crate: 1 },
    nextTileId: 500,
    hadCombo: true,
    maxChain: 4,
  };

  const delta = extractStatsDeltaFromResolution(mockRes, true);
  assert.equal(delta.tilesCleared, 3);
  assert.equal(delta.iceCleared, 1);
  assert.equal(delta.cratesCleared, 1);
  assert.equal(delta.specialsTriggered, 2);
  assert.equal(delta.boostersUsed, 1);
  assert.equal(delta.maxComboChain, 4);
  assert.equal(delta.bestMoveScore, 1100);
});

test('3 stars on every campaign planet unlocks Astral Perfection and ignores custom/daily levels', () => {
  const levels = getAllCampaignLevels();
  const base = createDefaultSave();

  const almostAll: Record<string, LevelRecord> = {};
  for (let i = 0; i < levels.length; i++) {
    almostAll[levels[i].id] = {
      stars: i === levels.length - 1 ? 2 : 3,
      bestScore: 5000,
      bestMovesUsed: 12,
    };
  }
  almostAll['custom-bonus'] = { stars: 3, bestScore: 9999, bestMovesUsed: 5 };

  const partialSave = { ...base, records: almostAll };
  const partialMetrics = computeCampaignPlanetMetrics(partialSave);
  assert.equal(partialMetrics.threeStarWorlds, TOTAL_PLANETS - 1);

  const partialViews = getAchievementViews(partialSave);
  assert.equal(partialViews.find((v) => v.def.id === 'astral-perfection')?.unlocked, false);

  const completeRecords = {
    ...almostAll,
    [levels[levels.length - 1].id]: { stars: 3, bestScore: 6000, bestMovesUsed: 11 },
  };
  const completeSave = { ...base, records: completeRecords };
  const completeMetrics = computeCampaignPlanetMetrics(completeSave);
  assert.equal(completeMetrics.threeStarWorlds, TOTAL_PLANETS);

  const { newlyUnlocked } = unlockEligibleAchievements(completeSave);
  assert.ok(newlyUnlocked.some((a) => a.id === 'astral-perfection'));
  assert.ok(newlyUnlocked.some((a) => a.id === 'constellation-ace'));
  assert.ok(newlyUnlocked.some((a) => a.id === 'galaxy-voyager'));
  assert.ok(newlyUnlocked.some((a) => a.id === 'classic-five'));
});

test('victory updates achievement stats and unlocks landing and score badges without shop badge', () => {
  const levels = getAllCampaignLevels();
  let save = createDefaultSave();
  save = recordLevelVictory(save, levels[0], 11200, 3, 10);
  assert.equal(save.stats.sectorsCleared, 1);
  assert.equal(save.stats.perfectClears, 1);
  assert.equal(save.stats.bestLevelScore, 11200);

  const { newlyUnlocked } = unlockEligibleAchievements(save);
  assert.ok(newlyUnlocked.some((a) => a.id === 'first-landing'));
  assert.ok(newlyUnlocked.some((a) => a.id === 'apex-navigator'));
  assert.ok(!newlyUnlocked.some((a) => (a.id as string) === 'supply-officer'));
});
