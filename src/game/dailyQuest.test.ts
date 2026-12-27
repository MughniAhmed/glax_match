import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canPlayDailyQuestToday,
  computeNextDailyStreak,
  formatCountdown,
  generateDailyQuestLevel,
  hasUsedDailyQuestToday,
} from './dailyQuest.ts';
import { createInitialBoard, findBestHint, findMatchGroups } from './engine.ts';
import { getAllWorlds } from './galaxy.ts';
import {
  createDefaultSave,
  finishDailyQuestAttempt,
  startDailyQuestAttempt,
} from './storage.ts';
import { ALL_TILE_COLORS, DailyQuestState, TILE_META } from './types.ts';

test('generateDailyQuestLevel builds a deterministic, solvable in-game match-3 mission', () => {
  const missionA = generateDailyQuestLevel('2026-12-23');
  const missionB = generateDailyQuestLevel('2026-12-23');
  const missionNext = generateDailyQuestLevel('2026-12-24');

  assert.deepEqual(missionA.level, missionB.level);
  assert.notEqual(missionA.level.id, missionNext.level.id);
  assert.equal(missionA.level.isDailyQuest, true);
  assert.equal(missionA.level.dailyDateKey, '2026-12-23');

  // Verify several dates generate playable boards with zero pre-matches and achievable objectives
  for (const dateKey of ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']) {
    const m = generateDailyQuestLevel(dateKey);
    const { board } = createInitialBoard(m.level);
    assert.equal(findMatchGroups(board).length, 0, `Daily ${dateKey} must not start with matches`);
    assert.ok(findBestHint(board, m.level.objectives), `Daily ${dateKey} must have a valid move`);
    assert.ok(m.level.objectives.length >= 2, `Daily ${dateKey} must have at least 2 goals`);

    // Ensure enough ice/crates exist on the generated board to satisfy objectives
    let totalIce = 0;
    let totalCrates = 0;
    for (const row of board) {
      for (const cell of row) {
        totalIce += cell.ice;
        totalCrates += cell.crate;
      }
    }
    for (const obj of m.level.objectives) {
      if (obj.kind === 'ice') {
        assert.ok(totalIce >= obj.target, `Daily ${dateKey} has ${totalIce} ice < target ${obj.target}`);
      }
      if (obj.kind === 'crate') {
        assert.ok(
          totalCrates >= obj.target,
          `Daily ${dateKey} has ${totalCrates} crates < target ${obj.target}`,
        );
      }
    }
  }
});

test('daily quest is strictly playable once per calendar day (win, loss, and mid-run lock)', () => {
  const empty: DailyQuestState = {
    streak: 0,
    lastCompletedDate: null,
    totalCompleted: 0,
    today: null,
  };
  assert.equal(canPlayDailyQuestToday(empty, '2026-12-23'), true);
  assert.equal(computeNextDailyStreak(empty, '2026-12-23'), 1);

  // Starting immediately locks today's attempt even before finishing
  let save = createDefaultSave();
  const started = startDailyQuestAttempt(save, '2026-12-23', 'cosmic-bomb');
  assert.equal(canPlayDailyQuestToday(started.dailyQuest, '2026-12-23'), false);
  assert.equal(hasUsedDailyQuestToday(started.dailyQuest, '2026-12-23'), true);
  // Next day automatically unlocks
  assert.equal(canPlayDailyQuestToday(started.dailyQuest, '2026-12-24'), true);

  // Starting again on same day is a no-op
  const startedAgain = startDailyQuestAttempt(started, '2026-12-23', 'nova-core');
  assert.equal(startedAgain, started);

  // Winning grants +1 booster, increments streak, logs daily-quest leaderboard entry
  const won = finishDailyQuestAttempt(started, '2026-12-23', {
    won: true,
    score: 4820,
    stars: 3,
    movesUsed: 14,
    rewardBooster: 'cosmic-bomb',
    missionTitle: 'Daily: Glacier Core Surge',
  });
  assert.equal(won.dailyQuest.streak, 1);
  assert.equal(won.dailyQuest.totalCompleted, 1);
  assert.equal(won.dailyQuest.lastCompletedDate, '2026-12-23');
  assert.equal(won.boosters['cosmic-bomb'], save.boosters['cosmic-bomb'] + 1);
  assert.equal(won.leaderboard.length, 1);
  assert.equal(won.leaderboard[0].mode, 'daily-quest');
  assert.equal(canPlayDailyQuestToday(won.dailyQuest, '2026-12-23'), false);

  // Double finish on same day is blocked
  const doubleFinish = finishDailyQuestAttempt(won, '2026-12-23', {
    won: true,
    score: 9999,
    stars: 3,
    movesUsed: 5,
    rewardBooster: 'cosmic-bomb',
    missionTitle: 'Daily: Glacier Core Surge',
  });
  assert.equal(doubleFinish, won);

  // Next day win extends streak to 2; losing does NOT extend streak but DOES lock the day
  const day2Start = startDailyQuestAttempt(won, '2026-12-24', 'laser-block');
  const day2Loss = finishDailyQuestAttempt(day2Start, '2026-12-24', {
    won: false,
    score: 1200,
    stars: 0,
    movesUsed: 22,
    rewardBooster: 'laser-block',
    missionTitle: 'Daily: Aurora Ice Bridge',
  });
  assert.equal(day2Loss.dailyQuest.streak, 1); // unchanged on loss
  assert.equal(day2Loss.dailyQuest.lastCompletedDate, '2026-12-23'); // unchanged on loss
  assert.equal(canPlayDailyQuestToday(day2Loss.dailyQuest, '2026-12-24'), false); // still locked today!
  assert.equal(canPlayDailyQuestToday(day2Loss.dailyQuest, '2026-12-25'), true); // unlocked next day!
});

test('formatCountdown formats HH:MM:SS accurately', () => {
  assert.equal(formatCountdown(0), '00:00:00');
  assert.equal(formatCountdown(3_661_000), '01:01:01');
  assert.equal(formatCountdown(11 * 3_600_000 + 9 * 60_000 + 5_000), '11:09:05');
});

test('all 14 space tile variants have unique symbols and appear across procedural worlds', () => {
  assert.equal(ALL_TILE_COLORS.length, 14);
  const symbols = new Set<string>();
  for (const c of ALL_TILE_COLORS) {
    const meta = TILE_META[c];
    assert.ok(meta, `Missing TILE_META for ${c}`);
    assert.ok(!symbols.has(meta.symbol), `Duplicate colorblind symbol ${meta.symbol}`);
    symbols.add(meta.symbol);
  }

  const seenAcrossWorlds = new Set<string>();
  for (const w of getAllWorlds().slice(0, 30)) {
    for (const t of w.sectors[0].tileTypes) {
      seenAcrossWorlds.add(t);
    }
  }
  for (const v of ['plasma', 'prism', 'saturn', 'meteor', 'pulsar', 'ufo', 'blackhole', 'satellite']) {
    assert.ok(seenAcrossWorlds.has(v), `Expected new tile variant ${v} to appear in Worlds 1-30`);
  }
});
