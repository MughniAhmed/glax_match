import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildArrivalCutscene,
  buildIntroCutscene,
  buildWorldClearedCutscene,
  getArrivalCutsceneId,
  getIntroCutsceneId,
  getWorldClearedCutsceneId,
  hasSeenCutscene,
  shouldAutoPlayCutscenes,
} from './cutscenes';
import { getWorldByNumber } from './galaxy';
import { createDefaultSave, markCutsceneSeen } from './storage';

test('buildIntroCutscene produces two concise playable beats with telemetry', () => {
  const seq = buildIntroCutscene();
  assert.equal(seq.id, getIntroCutsceneId());
  assert.equal(seq.kind, 'intro');
  assert.equal(seq.beats.length, 2);
  assert.ok(seq.totalDurationMs > 5000 && seq.totalDurationMs <= 10000);
  for (const beat of seq.beats) {
    assert.ok(beat.headline.length > 0);
    assert.ok(beat.caption.length > 0);
    assert.ok(beat.backgroundUrl.length > 0);
    assert.ok(beat.durationMs >= 2500 && beat.durationMs <= 5500);
  }
});

test('buildArrivalCutscene generates unique orbital and first-contact beats across worlds', () => {
  const w1 = getWorldByNumber(1);
  const w5 = getWorldByNumber(5);
  const w240 = getWorldByNumber(240);

  for (const w of [w1, w5, w240]) {
    const seq = buildArrivalCutscene(w);
    assert.equal(seq.id, getArrivalCutsceneId(w.worldNumber));
    assert.equal(seq.kind, 'arrival');
    assert.equal(seq.beats.length, 2);
    assert.equal(seq.beats[0].headline, w.name);
    assert.equal(seq.beats[1].showAlien, true);
    assert.equal(seq.beats[1].headline, w.alien.speciesName);
  }
});

test('buildWorldClearedCutscene points to next world and marks galaxy milestones', () => {
  const w49 = getWorldByNumber(49);
  const w50 = getWorldByNumber(50);
  const w51 = getWorldByNumber(51);

  const mid = buildWorldClearedCutscene(w49, w50);
  assert.equal(mid.id, getWorldClearedCutsceneId(49));
  assert.ok(mid.beats[0].telemetryLine?.includes('NEXT JUMP'));
  assert.ok(!mid.beats[0].kicker.includes('COMPLETE'));

  const milestone = buildWorldClearedCutscene(w50, w51);
  assert.ok(milestone.beats[0].kicker.includes('COMPLETE'));

  const finale = buildWorldClearedCutscene(getWorldByNumber(999), null);
  assert.ok(finale.beats[0].telemetryLine?.includes('ALL BEACONS ACTIVE'));
});

test('seenCutscenes and cutscenesEnabled persist cleanly via storage helpers', () => {
  const fresh = createDefaultSave();
  assert.equal(shouldAutoPlayCutscenes(fresh), true);
  assert.equal(hasSeenCutscene(fresh, getIntroCutsceneId()), false);

  const withIntro = markCutsceneSeen(fresh, getIntroCutsceneId());
  assert.equal(hasSeenCutscene(withIntro, getIntroCutsceneId()), true);
  assert.equal(hasSeenCutscene(withIntro, getArrivalCutsceneId(1)), false);

  const deduped = markCutsceneSeen(withIntro, getIntroCutsceneId());
  assert.equal(deduped.seenCutscenes?.length, 1);

  const disabled = {
    ...fresh,
    settings: { ...fresh.settings, cutscenesEnabled: false },
  };
  assert.equal(shouldAutoPlayCutscenes(disabled), false);
});
