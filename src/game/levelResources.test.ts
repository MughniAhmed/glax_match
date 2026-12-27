import assert from 'node:assert/strict';
import test from 'node:test';
import { generateDailyQuestLevel } from './dailyQuest.ts';
import { auditLevelResources, validateCustomLevel } from './engine.ts';
import { getAllCampaignLevels } from './galaxy.ts';

test('all campaign levels pass level resource audit with no impossible tasks or duplicate coords', () => {
  const levels = getAllCampaignLevels();
  assert.ok(levels.length >= 1000);

  const failures: string[] = [];
  for (const level of levels) {
    const audit = auditLevelResources(level);
    if (!audit.ok) {
      failures.push(`${level.id}: ${audit.issues.join(', ')}`);
    }
    if (level.id.startsWith('world-')) {
      const tileCap = Math.round(level.moves * 1.45) + 1;
      for (const obj of level.objectives) {
        if (obj.kind === 'tile' && obj.target > tileCap) {
          failures.push(`${level.id}: tile_target_too_high(${obj.target}>${tileCap})`);
        }
      }
    }
  }

  assert.deepEqual(failures, []);
});

test('nebula-2 matches exact ice layer count with zero duplicate layout coords', () => {
  const nebula2 = getAllCampaignLevels().find((l) => l.id === 'nebula-2');
  assert.ok(nebula2);
  const audit = auditLevelResources(nebula2);
  assert.equal(audit.ok, true);
  assert.equal(audit.duplicateCoords, 0);
  assert.equal(audit.iceLayers, 16);
  const iceObj = nebula2.objectives.find((o) => o.kind === 'ice');
  assert.equal(iceObj?.target, 16);
});

test('all 365 daily quest missions in 2026 pass level resource audit', () => {
  const failures: string[] = [];
  const start = new Date(Date.UTC(2026, 0, 1));
  for (let day = 0; day < 365; day++) {
    const d = new Date(start.getTime() + day * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    const mission = generateDailyQuestLevel(key);
    const audit = auditLevelResources(mission.level);
    if (!audit.ok) {
      failures.push(`${key}: ${audit.issues.join(', ')}`);
    }
  }
  assert.deepEqual(failures, []);
});

test('validateCustomLevel enforces board resources, deduplication, ascending stars, and score cap', () => {
  const base = {
    title: 'Test Sector',
    rows: 6,
    cols: 6,
    moves: 18,
    tileTypes: ['fuel', 'oxygen', 'crystal', 'plasma'],
    starThresholds: [2000, 1500, 1000],
    layout: [],
    objectives: [{ kind: 'score', target: 5000 }],
  };

  // Score objective clamped to s1 and thresholds coerced ascending
  const okScore = validateCustomLevel(base);
  assert.equal(okScore.ok, true);
  if (okScore.ok) {
    assert.deepEqual(okScore.level.starThresholds, [2000, 2100, 2200]);
    assert.equal(okScore.level.objectives[0].target, 2000);
    assert.equal(auditLevelResources(okScore.level).ok, true);
  }

  // Reject ice objective when no ice on board
  const badIce = validateCustomLevel({
    ...base,
    objectives: [{ kind: 'ice', target: 2 }],
  });
  assert.equal(badIce.ok, false);

  // Reject crate objective when no crate on board
  const badCrate = validateCustomLevel({
    ...base,
    objectives: [{ kind: 'crate', target: 1 }],
  });
  assert.equal(badCrate.ok, false);

  // Reject tile color not in tileTypes
  const badColor = validateCustomLevel({
    ...base,
    objectives: [{ kind: 'tile', tileColor: 'alloy', target: 10 }],
  });
  assert.equal(badColor.ok, false);

  // Deduplicate overlapping coords (crate overrides ice) and clamp excess objective targets
  const overlap = validateCustomLevel({
    ...base,
    layout: [
      { row: 1, col: 1, ice: 2, crate: 0 },
      { row: 1, col: 1, ice: 2, crate: 1 },
      { row: 2, col: 2, ice: 1, crate: 0 },
    ],
    objectives: [
      { kind: 'ice', target: 9 },
      { kind: 'crate', target: 5 },
    ],
  });
  assert.equal(overlap.ok, true);
  if (overlap.ok) {
    const audit = auditLevelResources(overlap.level);
    assert.equal(audit.ok, true);
    assert.equal(audit.duplicateCoords, 0);
    assert.equal(audit.crateLayers, 1);
    assert.equal(audit.iceLayers, 1);
    assert.equal(overlap.level.objectives.find((o) => o.kind === 'ice')?.target, 1);
    assert.equal(overlap.level.objectives.find((o) => o.kind === 'crate')?.target, 1);
  }
});
