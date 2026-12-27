import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LOGIN_REWARD_SCHEDULE,
  claimDailyLoginReward,
  computeLoginStreakStatus,
  diffCalendarDays,
  hasUnclaimedLoginBonus,
} from './loginBonus';
import { createDefaultSave, resetAllProgress } from './storage';

test('diffCalendarDays computes exact date gaps across month and leap boundaries', () => {
  assert.equal(diffCalendarDays('2026-12-26', '2026-12-27'), 1);
  assert.equal(diffCalendarDays('2026-12-31', '2027-01-01'), 1);
  assert.equal(diffCalendarDays('2024-02-28', '2024-03-01'), 2);
  assert.equal(diffCalendarDays('2026-12-27', '2026-12-25'), -2);
  assert.equal(diffCalendarDays('invalid', '2026-12-27'), null);
});

test('fresh save can claim Day 1 and blocks same-day double claiming', () => {
  let save = createDefaultSave();
  assert.equal(hasUnclaimedLoginBonus(save, '2026-12-01'), true);

  const day1 = claimDailyLoginReward(save, '2026-12-01');
  assert.equal(day1.claimed, true);
  assert.equal(day1.newStreak, 1);
  assert.equal(day1.reward?.day, 1);
  assert.equal(day1.nextSave.credits, save.credits + LOGIN_REWARD_SCHEDULE[0].credits);
  assert.equal(day1.nextSave.shards, LOGIN_REWARD_SCHEDULE[0].shards);

  save = day1.nextSave;
  assert.equal(hasUnclaimedLoginBonus(save, '2026-12-01'), false);

  const duplicate = claimDailyLoginReward(save, '2026-12-01');
  assert.equal(duplicate.claimed, false);
  assert.equal(duplicate.nextSave.credits, save.credits);
  assert.equal(duplicate.nextSave.shards, save.shards);
});

test('consecutive 7-day streak awards escalating boosters and rare Astral Shards, then cycles on Day 8', () => {
  let save = createDefaultSave();
  const baseCredits = save.credits;
  const baseBomb = save.boosters['cosmic-bomb'];
  const baseLaser = save.boosters['laser-block'];
  const baseNova = save.boosters['nova-core'];

  const days = [
    '2026-12-01',
    '2026-12-02',
    '2026-12-03',
    '2026-12-04',
    '2026-12-05',
    '2026-12-06',
    '2026-12-07',
  ];

  let totalCredits = 0;
  let totalShards = 0;
  days.forEach((d, idx) => {
    const res = claimDailyLoginReward(save, d);
    assert.equal(res.claimed, true);
    assert.equal(res.newStreak, idx + 1);
    assert.equal(res.reward?.day, idx + 1);
    totalCredits += LOGIN_REWARD_SCHEDULE[idx].credits;
    totalShards += LOGIN_REWARD_SCHEDULE[idx].shards;
    save = res.nextSave;
  });

  assert.equal(save.credits, baseCredits + totalCredits);
  assert.equal(save.shards, totalShards);
  assert.equal(save.boosters['cosmic-bomb'], baseBomb + 2); // Day 2 + Day 7
  assert.equal(save.boosters['laser-block'], baseLaser + 2); // Day 4 + Day 7
  assert.equal(save.boosters['nova-core'], baseNova + 2); // Day 6 + Day 7

  // Day 8 keeps incrementing overall streak but cycles back to Day 1 reward tier
  const day8 = claimDailyLoginReward(save, '2026-12-08');
  assert.equal(day8.claimed, true);
  assert.equal(day8.newStreak, 8);
  assert.equal(day8.reward?.day, 1);
});

test('missing 2+ days resets streak to Day 1 and backward clock cannot farm rewards', () => {
  let save = createDefaultSave();
  save = claimDailyLoginReward(save, '2026-12-10').nextSave;
  save = claimDailyLoginReward(save, '2026-12-11').nextSave;
  assert.equal(save.loginBonus?.streak, 2);

  // Clock skew backward
  const skewed = computeLoginStreakStatus(save.loginBonus, '2026-12-09');
  assert.equal(skewed.canClaim, false);
  assert.equal(skewed.clockSkewed, true);

  // Missed Dec 12 -> claim on Dec 13 resets streak
  const statusReset = computeLoginStreakStatus(save.loginBonus, '2026-12-13');
  assert.equal(statusReset.canClaim, true);
  assert.equal(statusReset.streakReset, true);
  assert.equal(statusReset.activeDay, 1);

  const claimedReset = claimDailyLoginReward(save, '2026-12-13');
  assert.equal(claimedReset.newStreak, 1);
  assert.equal(claimedReset.reward?.day, 1);

  // Progress reset clears shards and login bonus cleanly
  const wiped = resetAllProgress(claimedReset.nextSave);
  assert.equal(wiped.shards, 0);
  assert.equal(wiped.loginBonus?.streak, 0);
});
