import assert from 'node:assert/strict';
import test from 'node:test';
import { getAllCampaignLevels } from './galaxy.ts';
import { STARTING_CREDITS } from './shop.ts';
import {
  computeSequentialUnlockedIndex,
  createDefaultSave,
  isCampaignLevelUnlocked,
  recordLevelVictory,
  sanitizeFeaturedBadgeId,
} from './storage.ts';

test('fresh save unlocks only Sector 1 and locks all subsequent sectors', () => {
  const levels = getAllCampaignLevels();
  const save = createDefaultSave();

  assert.equal(computeSequentialUnlockedIndex(save.records), 0);
  assert.equal(isCampaignLevelUnlocked(save, levels[0]), true);
  assert.equal(isCampaignLevelUnlocked(save, levels[1]), false);
  assert.equal(isCampaignLevelUnlocked(save, levels[10]), false);
  assert.equal(isCampaignLevelUnlocked(save, levels[levels.length - 1]), false);
});

test('clearing sectors advances unlock index strictly one sector at a time', () => {
  const levels = getAllCampaignLevels();
  let save = createDefaultSave();

  save = recordLevelVictory(save, levels[0], 2400, 2, 12);
  assert.equal(save.unlockedIndex, 1);
  assert.equal(save.credits, STARTING_CREDITS + 40);
  assert.equal(isCampaignLevelUnlocked(save, levels[0]), true);
  assert.equal(isCampaignLevelUnlocked(save, levels[1]), true);
  assert.equal(isCampaignLevelUnlocked(save, levels[2]), false);

  save = recordLevelVictory(save, levels[1], 3100, 3, 14);
  assert.equal(save.unlockedIndex, 2);
  assert.equal(save.credits, STARTING_CREDITS + 40 + 65);
  assert.equal(isCampaignLevelUnlocked(save, levels[2]), true);
  assert.equal(isCampaignLevelUnlocked(save, levels[3]), false);
});

test('skipping ahead or stale unlockedIndex cannot unlock levels past the first uncleared sector', () => {
  const levels = getAllCampaignLevels();
  let save = {
    ...createDefaultSave(),
    unlockedIndex: 500,
  };

  assert.equal(computeSequentialUnlockedIndex(save.records), 0);
  assert.equal(isCampaignLevelUnlocked(save, levels[0]), true);
  assert.equal(isCampaignLevelUnlocked(save, levels[1]), false);
  assert.equal(isCampaignLevelUnlocked(save, levels[500]), false);

  save = recordLevelVictory(save, levels[50], 5000, 3, 10);
  assert.equal(save.unlockedIndex, 0);
  assert.equal(isCampaignLevelUnlocked(save, levels[1]), false);
  assert.equal(isCampaignLevelUnlocked(save, levels[51]), false);

  save = recordLevelVictory(save, levels[0], 2200, 1, 15);
  assert.equal(save.unlockedIndex, 1);
  assert.equal(isCampaignLevelUnlocked(save, levels[1]), true);
  assert.equal(isCampaignLevelUnlocked(save, levels[2]), false);
});

test('custom and daily levels are always individually accessible and do not unlock campaign sectors', () => {
  const levels = getAllCampaignLevels();
  let save = createDefaultSave();

  const customLvl = { ...levels[5], id: 'custom-1', isCustom: true };
  const dailyLvl = { ...levels[5], id: 'daily-2026-12-23', isDailyQuest: true };

  assert.equal(isCampaignLevelUnlocked(save, customLvl), true);
  assert.equal(isCampaignLevelUnlocked(save, dailyLvl), true);

  save = recordLevelVictory(save, customLvl, 4000, 3, 8);
  assert.equal(save.unlockedIndex, 0);
  assert.equal(isCampaignLevelUnlocked(save, levels[1]), false);
});

test('sanitizeFeaturedBadgeId strips removed shop badge and unknown IDs while preserving valid badges', () => {
  assert.equal(sanitizeFeaturedBadgeId('supply-officer'), '');
  assert.equal(sanitizeFeaturedBadgeId('non-existent-badge'), '');
  assert.equal(sanitizeFeaturedBadgeId('BAD!'), '');
  assert.equal(sanitizeFeaturedBadgeId('  First-Spark '), 'first-spark');
  assert.equal(sanitizeFeaturedBadgeId('astral-perfection'), 'astral-perfection');
});
