/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { BoosterDock } from './components/BoosterDock';
import { GameBoard } from './components/GameBoard';
import { CompanionStrip, GameHud } from './components/GameHud';
import { LevelEditor } from './components/LevelEditor';
import {
  BoosterGuideModal,
  CreditsModal,
  GameOverModal,
  PauseModal,
  SettingsModal,
  VictoryModal,
} from './components/Modals';
import { AchievementToast, AchievementsModal } from './components/AchievementsModal';
import { DailyQuestModal } from './components/DailyQuestModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LoginBonusModal } from './components/LoginBonusModal';
import { FxHandle } from './components/ParticleCanvas';
import { PilotIdModal, PilotInspectTarget } from './components/PilotIdModal';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { PlanetEncyclopediaModal } from './components/PlanetEncyclopediaModal';
import { PlanetMap } from './components/PlanetMap';
import { SplashScreen } from './components/SplashScreen';
import { TitleScreen } from './components/TitleScreen';
import {
  ACHIEVEMENTS,
  AchievementDefinition,
  extractStatsDeltaFromResolution,
  mergeStats,
  unlockEligibleAchievements,
} from './game/achievements';
import { audio } from './game/audio';
import { DailyQuestMission, canPlayDailyQuestToday } from './game/dailyQuest';
import {
  activateBooster,
  createEmptyProgress,
  createInitialBoard,
  findBestHint,
  isCellPlayable,
  resolveSwap,
  shuffleBoardTiles,
} from './game/engine';
import {
  PuzzlePhase,
  evaluateOutcome,
  validateGrid,
  validateSwapMove,
} from './game/stateMachine';
import {
  TOTAL_PLANETS,
  TOTAL_SECTORS,
  getAllCampaignLevels,
  getCampaignLevelByIndex,
  getThemeForLevel,
  getWorldForLevel,
} from './game/galaxy';
import {
  CutsceneSequence,
  buildArrivalCutscene,
  buildIntroCutscene,
  buildWorldClearedCutscene,
  getArrivalCutsceneId,
  getIntroCutsceneId,
  getWorldClearedCutsceneId,
  hasSeenCutscene,
  shouldAutoPlayCutscenes,
} from './game/cutscenes';
import {
  claimDailyLoginReward,
  hasUnclaimedLoginBonus,
} from './game/loginBonus';
import {
  awardBooster,
  computeSequentialUnlockedIndex,
  consumeBooster,
  deleteCustomLevel,
  finishDailyQuestAttempt,
  isCampaignLevelUnlocked,
  loadSaveData,
  markCutsceneSeen,
  persistSaveData,
  recordLevelVictory,
  resetAllProgress,
  saveCustomLevel,
  startDailyQuestAttempt,
  updatePilotProfile,
  updateSettings,
} from './game/storage';
import {
  BOOSTER_META,
  BoosterKind,
  Cell,
  GameSettings,
  HintMove,
  LevelConfig,
  ObjectiveProgress,
  Position,
  SaveData,
  ScreenMode,
  SwapResolution,
} from './game/types';
import { auth, googleProvider } from './lib/firebase';
import { submitOnlineLeaderboardRun, syncOnlinePilotStats } from './lib/onlineLeaderboard';
import { publishCommunityLevel } from './lib/social';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [screen, setScreen] = useState<ScreenMode>(() => (shouldAutostart() ? 'playing' : 'splash'));
  const [returnOverlay, setReturnOverlay] = useState<'title' | 'paused'>('title');
  const [showSettings, setShowSettings] = useState(false);
  const [showCredits, setShowCredits] = useState(false);
  const [showBoosterGuide, setShowBoosterGuide] = useState(false);
  const [showDailyQuest, setShowDailyQuest] = useState(false);
  const [showLoginBonus, setShowLoginBonus] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [encyclopediaState, setEncyclopediaState] = useState<{
    open: boolean;
    worldNumber: number;
    tab: 'lore' | 'species';
  }>({ open: false, worldNumber: 1, tab: 'lore' });
  const [mapJumpWorld, setMapJumpWorld] = useState<number | null>(null);
  const [pilotInspect, setPilotInspect] = useState<PilotInspectTarget | 'self' | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [toastQueue, setToastQueue] = useState<AchievementDefinition[]>([]);
  const [recentVictoryBadges, setRecentVictoryBadges] = useState<AchievementDefinition[]>([]);
  const [editingLevel, setEditingLevel] = useState<LevelConfig | undefined>(undefined);
  const [activeCutscene, setActiveCutscene] = useState<{
    sequence: CutsceneSequence;
    onDone?: () => void;
  } | null>(null);

  const [level, setLevel] = useState<LevelConfig>(() => {
    const s = loadSaveData();
    return shouldAutostart() ? getCampaignLevelByIndex(0) : getCampaignLevelByIndex(s.unlockedIndex);
  });

  const [board, setBoard] = useState<Cell[][]>(() => createInitialBoard(level).board);
  const [nextTileId, setNextTileId] = useState<number>(100);
  const [score, setScore] = useState(0);
  const [movesLeft, setMovesLeft] = useState(level.moves);
  const [movesUsed, setMovesUsed] = useState(0);
  const [collected, setCollected] = useState<ObjectiveProgress>(createEmptyProgress);

  const [selected, setSelected] = useState<Position | null>(null);
  const [activeBooster, setActiveBooster] = useState<BoosterKind | null>(null);
  const [rewardBooster, setRewardBooster] = useState<BoosterKind | null>(null);
  const [cursor, setCursor] = useState<Position>({ row: 0, col: 0 });
  const [keyboardActive, setKeyboardActive] = useState(false);
  const [hint, setHint] = useState<HintMove | null>(null);
  const [invalidPair, setInvalidPair] = useState<[Position, Position] | null>(null);
  const [puzzlePhase, setPuzzlePhase] = useState<PuzzlePhase>('idle');
  const [isBoardShaking, setIsBoardShaking] = useState(false);
  const [astronautMood, setAstronautMood] = useState<'idle' | 'happy' | 'alert'>('idle');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [earnedStars, setEarnedStars] = useState(1);
  const isResolving =
    puzzlePhase === 'swapping' ||
    puzzlePhase === 'clearing' ||
    puzzlePhase === 'falling' ||
    puzzlePhase === 'checking' ||
    puzzlePhase === 'reshuffling';

  const fxRef = useRef<FxHandle | null>(null);
  const timersRef = useRef<number[]>([]);
  const idleHintTimerRef = useRef<number | null>(null);
  const moodTimerRef = useRef<number | null>(null);
  const activeDailyBoosterRef = useRef<BoosterKind>('cosmic-bomb');
  const loginAutoPromptedRef = useRef(false);
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const commitSaveWithAchievements = useCallback(
    (nextRaw: SaveData): AchievementDefinition[] => {
      const { nextSave, newlyUnlocked } = unlockEligibleAchievements(nextRaw);
      persistSaveData(nextSave);
      saveRef.current = nextSave;
      setSave(nextSave);
      if (newlyUnlocked.length > 0) {
        setToastQueue((prev) => {
          const seen = new Set(prev.map((b) => b.id));
          const additions = newlyUnlocked.filter((b) => !seen.has(b.id));
          return additions.length > 0 ? [...prev, ...additions] : prev;
        });
      }
      return newlyUnlocked;
    },
    [],
  );

  // Unlock any retroactively eligible badges from imported/existing saves on mount
  useEffect(() => {
    const res = unlockEligibleAchievements(saveRef.current);
    if (res.newlyUnlocked.length > 0) {
      persistSaveData(res.nextSave);
      saveRef.current = res.nextSave;
      setSave(res.nextSave);
      const top = [...res.newlyUnlocked].sort((a, b) => b.creditReward - a.creditReward)[0];
      if (top) setToastQueue((prev) => (prev.length === 0 ? [top] : prev));
    }
  }, []);

  // Auto-open daily login bonus once per session when landing on Title with an unclaimed drop
  useEffect(() => {
    if (screen !== 'title' || shouldAutostart() || loginAutoPromptedRef.current) return;
    if (hasUnclaimedLoginBonus(saveRef.current)) {
      loginAutoPromptedRef.current = true;
      const id = window.setTimeout(() => {
        setShowLoginBonus(true);
      }, 420);
      return () => window.clearTimeout(id);
    }
  }, [screen]);

  // Auto-dismiss active badge toast after 4.2s
  useEffect(() => {
    if (toastQueue.length === 0) return;
    const id = window.setTimeout(() => {
      setToastQueue((prev) => prev.slice(1));
    }, 4200);
    return () => window.clearTimeout(id);
  }, [toastQueue]);

  // Track Firebase Auth session for online leaderboard submissions
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const handleSignIn = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    setAuthUser(cred.user);
    if (cred.user.emailVerified) {
      void syncOnlinePilotStats(saveRef.current).catch(() => {});
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
    setAuthUser(null);
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (idleHintTimerRef.current !== null) {
      window.clearTimeout(idleHintTimerRef.current);
      idleHintTimerRef.current = null;
    }
    if (moodTimerRef.current !== null) {
      window.clearTimeout(moodTimerRef.current);
      moodTimerRef.current = null;
    }
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  const flashMood = useCallback((mood: 'idle' | 'happy' | 'alert', msg: string | null = null, ms = 1600) => {
    setAstronautMood(mood);
    if (msg) setStatusMessage(msg);
    if (moodTimerRef.current !== null) window.clearTimeout(moodTimerRef.current);
    moodTimerRef.current = window.setTimeout(() => {
      setAstronautMood((prev) => (prev === mood ? 'idle' : prev));
      if (msg) setStatusMessage(null);
    }, ms);
  }, []);

  // Sync audio & reduced motion preferences
  useEffect(() => {
    audio.syncSettings(save.settings);
    document.documentElement.classList.toggle('reduce-motion', save.settings.reducedMotion);
  }, [save.settings]);

  // Mirror state machine to document.body.dataset.state for clean verification & styling
  useEffect(() => {
    const mapped =
      screen === 'victory' || screen === 'gameover'
        ? 'gameover'
        : screen === 'playing'
          ? 'playing'
          : screen === 'paused'
            ? 'paused'
            : screen === 'map'
              ? 'map'
              : screen === 'editor'
                ? 'editor'
                : 'title';
    document.body.dataset.state = mapped;
    document.body.dataset.phase = screen === 'paused' ? 'paused' : puzzlePhase;
    audio.setPaused(screen !== 'playing');
  }, [screen, puzzlePhase]);

  // Initialize a fresh board when level starts
  const startLevelNow = useCallback(
    (targetLevel: LevelConfig) => {
      clearTimers();
      fxRef.current?.clear();
      const { board: freshBoard, nextTileId: freshId } = createInitialBoard(targetLevel);
      const gridCheck = validateGrid(freshBoard, targetLevel, { rejectPreexistingMatches: true });
      const safeBoard = gridCheck.valid
        ? freshBoard
        : shuffleBoardTiles(freshBoard, targetLevel.tileTypes, targetLevel.objectives);
      setLevel(targetLevel);
      setBoard(safeBoard);
      setNextTileId(freshId);
      setScore(0);
      setMovesLeft(targetLevel.moves);
      setMovesUsed(0);
      setCollected(createEmptyProgress());
      setSelected(null);
      setActiveBooster(null);
      setRewardBooster(null);
      setCursor({ row: Math.floor(targetLevel.rows / 2), col: Math.floor(targetLevel.cols / 2) });
      setHint(null);
      setInvalidPair(null);
      setPuzzlePhase('idle');
      setIsBoardShaking(false);
      setAstronautMood('idle');
      setStatusMessage(null);
      setShowSettings(false);
      setShowCredits(false);
      setShowBoosterGuide(false);
      setRecentVictoryBadges([]);
      setScreen('playing');
      audio.unlockAndStartAmbient();
      audio.click();
    },
    [clearTimers],
  );

  const playCutscene = useCallback(
    (
      sequence: CutsceneSequence,
      options?: { markSeen?: boolean; onDone?: () => void },
    ) => {
      if (options?.markSeen !== false) {
        const nextSave = markCutsceneSeen(saveRef.current, sequence.id);
        if (nextSave !== saveRef.current) {
          saveRef.current = nextSave;
          setSave(nextSave);
        }
      }
      setActiveCutscene({ sequence, onDone: options?.onDone });
    },
    [],
  );

  const startLevel = useCallback(
    (targetLevel: LevelConfig, options?: { skipCutscene?: boolean }) => {
      const allowScene =
        !options?.skipCutscene &&
        !shouldAutostart() &&
        !targetLevel.isCustom &&
        !targetLevel.isDailyQuest &&
        shouldAutoPlayCutscenes(saveRef.current);

      if (allowScene) {
        const introId = getIntroCutsceneId();
        if (targetLevel.index === 0 && !hasSeenCutscene(saveRef.current, introId)) {
          const world = getWorldForLevel(targetLevel);
          if (world) {
            const nextSave = markCutsceneSeen(saveRef.current, getArrivalCutsceneId(world.worldNumber));
            if (nextSave !== saveRef.current) {
              saveRef.current = nextSave;
              setSave(nextSave);
            }
          }
          playCutscene(buildIntroCutscene(), {
            markSeen: true,
            onDone: () => startLevelNow(targetLevel),
          });
          return;
        }

        const world = getWorldForLevel(targetLevel);
        if (world && !hasSeenCutscene(saveRef.current, getArrivalCutsceneId(world.worldNumber))) {
          playCutscene(buildArrivalCutscene(world), {
            markSeen: true,
            onDone: () => startLevelNow(targetLevel),
          });
          return;
        }
      }

      startLevelNow(targetLevel);
    },
    [playCutscene, startLevelNow],
  );

  // Clean up timers on unmount
  useEffect(() => () => clearTimers(), [clearTimers]);

  // Ensure initial board on mount if autostart=1
  useEffect(() => {
    if (shouldAutostart()) {
      const { board: freshBoard, nextTileId: freshId } = createInitialBoard(level);
      setBoard(freshBoard);
      setNextTileId(freshId);
      setMovesLeft(level.moves);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Gentle auto-hint timer while idle during play
  useEffect(() => {
    if (idleHintTimerRef.current !== null) {
      window.clearTimeout(idleHintTimerRef.current);
      idleHintTimerRef.current = null;
    }
    if (screen !== 'playing' || isResolving || !save.settings.autoHint || hint) return;
    idleHintTimerRef.current = window.setTimeout(() => {
      const best = findBestHint(board, level.objectives);
      if (best) setHint(best);
    }, 9000);
    return () => {
      if (idleHintTimerRef.current !== null) window.clearTimeout(idleHintTimerRef.current);
    };
  }, [screen, isResolving, save.settings.autoHint, hint, board, level.objectives]);

  const handleRequestHint = useCallback(() => {
    if (screen !== 'playing' || isResolving) return;
    audio.unlockAndStartAmbient();
    const best = findBestHint(board, level.objectives);
    if (best) {
      setHint(best);
      audio.hint();
      flashMood('happy', 'Try swapping the pulsing tiles.', 1800);
    } else {
      const reshuffled = shuffleBoardTiles(board, level.tileTypes, level.objectives);
      setBoard(reshuffled);
      flashMood('idle', 'No moves detected — reshuffled board!', 1800);
    }
  }, [screen, isResolving, board, level, flashMood]);

  const animateResolution = useCallback(
    (resolution: SwapResolution, spendMove: boolean) => {
      setPuzzlePhase('swapping');

      const nextMovesLeft = spendMove ? movesLeft - 1 : movesLeft;
      const nextMovesUsed = spendMove ? movesUsed + 1 : movesUsed;
      if (spendMove) {
        setMovesLeft(nextMovesLeft);
        setMovesUsed(nextMovesUsed);
      }

      const nextCollected: ObjectiveProgress = {
        score: collected.score + resolution.totalCollectedDelta.score,
        ice: collected.ice + resolution.totalCollectedDelta.ice,
        crate: collected.crate + resolution.totalCollectedDelta.crate,
        tiles: { ...collected.tiles },
      };
      for (const [k, v] of Object.entries(resolution.totalCollectedDelta.tiles)) {
        const key = k as keyof ObjectiveProgress['tiles'];
        nextCollected.tiles[key] = (nextCollected.tiles[key] ?? 0) + (v ?? 0);
      }

      const nextScore = score + resolution.totalScoreDelta;

      const steps = resolution.steps;
      let elapsed = 0;
      const clearDur = save.settings.reducedMotion ? 60 : 190;
      const fallDur = save.settings.reducedMotion ? 60 : 210;

      steps.forEach((step, idx) => {
        schedule(() => {
          const hasBeam = step.events.some((e) => e.kind === 'beam-h' || e.kind === 'beam-v');
          const hasNova = step.events.some((e) => e.kind === 'nova');
          const hasQuantum = step.events.some((e) => e.kind === 'quantum');
          const hasIce = step.events.some((e) => e.kind === 'ice');
          const hasCrate = step.events.some((e) => e.kind === 'crate');

          if (hasQuantum) audio.quantum();
          else if (hasNova) audio.nova();
          else if (hasBeam) audio.beam();
          else audio.match(step.chainIndex);
          if (hasIce) audio.iceCrack();
          if (hasCrate) audio.crateBreak();

          if ((hasNova || hasQuantum || hasBeam || step.chainIndex >= 3) && !save.settings.reducedMotion) {
            setIsBoardShaking(true);
            schedule(() => setIsBoardShaking(false), 230);
          }

          fxRef.current?.emitEvents(step.events, level.rows, level.cols, step.comboLabel);
          setPuzzlePhase('clearing');
          setBoard(step.boardAfterClear);
        }, elapsed);

        elapsed += clearDur;

        schedule(() => {
          setPuzzlePhase('falling');
          setBoard(step.boardAfterFall);
          if (idx === steps.length - 1) {
            setPuzzlePhase('checking');
            setScore(nextScore);
            setCollected(nextCollected);
            setNextTileId(resolution.nextTileId);

            if (resolution.hadCombo) {
              flashMood('happy', `Great blast! +${resolution.totalScoreDelta}`, 1500);
            } else if (nextMovesLeft <= 4 && nextMovesLeft > 0) {
              flashMood('alert', `${nextMovesLeft} moves left — deploy a booster or combo!`, 1800);
            }

            const resDelta = extractStatsDeltaFromResolution(resolution, !spendMove);
            const withMoveStats: SaveData = {
              ...saveRef.current,
              stats: mergeStats(saveRef.current.stats, resDelta),
            };

            const outcomeResult = evaluateOutcome(level, nextCollected, nextScore, nextMovesLeft);
            if (outcomeResult.outcome === 'victory') {
              const finalScore = outcomeResult.finalScore;
              const stars = outcomeResult.stars;
              setScore(finalScore);
              setEarnedStars(stars);
              setPuzzlePhase('victory');

              if (level.isDailyQuest && level.dailyDateKey) {
                const dailyReward = activeDailyBoosterRef.current;
                setRewardBooster(dailyReward);
                const updated = finishDailyQuestAttempt(withMoveStats, level.dailyDateKey!, {
                  won: true,
                  score: finalScore,
                  stars,
                  movesUsed: nextMovesUsed,
                  rewardBooster: dailyReward,
                  missionTitle: level.title,
                });
                const unlocked = commitSaveWithAchievements(updated);
                setRecentVictoryBadges(unlocked);
                if (auth.currentUser?.emailVerified) {
                  void submitOnlineLeaderboardRun({
                    level,
                    score: finalScore,
                    stars,
                    movesUsed: nextMovesUsed,
                    pilotName: saveRef.current.pilotName,
                  }).catch(() => {});
                  void syncOnlinePilotStats(saveRef.current).catch(() => {});
                }
              } else {
                let granted: BoosterKind | null = null;
                if (stars >= 3) {
                  const pool: BoosterKind[] = ['cosmic-bomb', 'laser-block', 'nova-core'];
                  granted = pool[level.index % pool.length];
                }
                setRewardBooster(granted);

                const updated = recordLevelVictory(
                  withMoveStats,
                  level,
                  finalScore,
                  stars,
                  nextMovesUsed,
                );
                const withBooster = granted ? awardBooster(updated, granted, 1) : updated;
                const unlocked = commitSaveWithAchievements(withBooster);
                setRecentVictoryBadges(unlocked);
                if (auth.currentUser?.emailVerified && !level.isCustom) {
                  void submitOnlineLeaderboardRun({
                    level,
                    score: finalScore,
                    stars,
                    movesUsed: nextMovesUsed,
                    pilotName: saveRef.current.pilotName,
                  }).catch(() => {});
                  void syncOnlinePilotStats(saveRef.current).catch(() => {});
                }
              }
              audio.victory();
              const clearedWorld =
                !level.isCustom && !level.isDailyQuest ? getWorldForLevel(level) : null;
              const isWholeWorldCleared = Boolean(
                clearedWorld &&
                  clearedWorld.sectors.every(
                    (s) => s.id === level.id || (saveRef.current.records[s.id]?.stars ?? 0) > 0,
                  ),
              );
              if (
                clearedWorld &&
                isWholeWorldCleared &&
                !shouldAutostart() &&
                shouldAutoPlayCutscenes(saveRef.current) &&
                !hasSeenCutscene(saveRef.current, getWorldClearedCutsceneId(clearedWorld.worldNumber))
              ) {
                const allCampaign = getAllCampaignLevels();
                const lastSectorIdx = clearedWorld.sectors[clearedWorld.sectors.length - 1]?.index ?? -1;
                const nextLevel = allCampaign[lastSectorIdx + 1] ?? null;
                const nextWorld = nextLevel ? getWorldForLevel(nextLevel) ?? null : null;
                schedule(() => {
                  playCutscene(buildWorldClearedCutscene(clearedWorld, nextWorld), {
                    markSeen: true,
                    onDone: () => setScreen('victory'),
                  });
                }, 420);
              } else {
                schedule(() => setScreen('victory'), 420);
              }
            } else {
              commitSaveWithAchievements(withMoveStats);
              if (outcomeResult.outcome === 'defeat') {
                setPuzzlePhase('defeat');
                if (level.isDailyQuest && level.dailyDateKey) {
                  setSave((prev) =>
                    finishDailyQuestAttempt(prev, level.dailyDateKey!, {
                      won: false,
                      score: nextScore,
                      stars: 0,
                      movesUsed: nextMovesUsed,
                      rewardBooster: activeDailyBoosterRef.current,
                      missionTitle: level.title,
                    }),
                  );
                }
                audio.defeat();
                schedule(() => setScreen('gameover'), 420);
              } else if (!findBestHint(step.boardAfterFall, level.objectives)) {
                setPuzzlePhase('reshuffling');
                const shuffled = shuffleBoardTiles(
                  step.boardAfterFall,
                  level.tileTypes,
                  level.objectives,
                );
                setBoard(shuffled);
                flashMood('idle', 'Board reshuffled for fresh moves.', 1700);
                schedule(() => setPuzzlePhase('idle'), save.settings.reducedMotion ? 60 : 220);
              } else {
                setPuzzlePhase('idle');
              }
            }
          }
        }, elapsed);

        elapsed += fallDur;
      });
    },
    [
      movesLeft,
      movesUsed,
      collected,
      score,
      save.settings.reducedMotion,
      level,
      schedule,
      flashMood,
      commitSaveWithAchievements,
      playCutscene,
    ],
  );

  const handleSelectBooster = useCallback(
    (kind: BoosterKind) => {
      if (screen !== 'playing' || isResolving) return;
      if ((save.boosters[kind] ?? 0) <= 0) return;
      audio.unlockAndStartAmbient();
      setSelected(null);
      setHint(null);
      setActiveBooster((prev) => {
        if (prev === kind) {
          audio.click();
          flashMood('idle', 'Booster canceled.', 900);
          return null;
        }
        audio.select();
        flashMood(
          'happy',
          `${BOOSTER_META[kind].name} armed — click a target tile (${BOOSTER_META[kind].shortDesc.toLowerCase()}). Esc cancels.`,
          2600,
        );
        return kind;
      });
    },
    [screen, isResolving, save.boosters, flashMood],
  );

  const fireBoosterAt = useCallback(
    (kind: BoosterKind, target: Position) => {
      if (screen !== 'playing' || isResolving) return;
      if ((save.boosters[kind] ?? 0) <= 0) {
        setActiveBooster(null);
        return;
      }
      const resolution = activateBooster(board, kind, target, level, nextTileId);
      if (!resolution.valid) {
        audio.invalid();
        flashMood('alert', 'Choose a valid space item tile to fire that booster.', 1400);
        return;
      }
      setActiveBooster(null);
      setSave((prev) => consumeBooster(prev, kind));
      animateResolution(resolution, false);
    },
    [
      screen,
      isResolving,
      save.boosters,
      board,
      score,
      movesLeft,
      movesUsed,
      collected,
      nextTileId,
      level,
      animateResolution,
      flashMood,
    ],
  );

  const performSwap = useCallback(
    (from: Position, to: Position) => {
      if (screen !== 'playing' || isResolving || activeBooster) return;
      const moveCheck = validateSwapMove(board, from, to);
      if (!moveCheck.ok) {
        return;
      }

      audio.unlockAndStartAmbient();
      setHint(null);
      setSelected(null);

      const resolution = resolveSwap(board, from, to, level, nextTileId);

      if (!resolution.valid) {
        audio.invalid();
        setInvalidPair([from, to]);
        schedule(() => setInvalidPair(null), 280);
        return;
      }

      audio.swap();
      animateResolution(resolution, true);
    },
    [
      screen,
      isResolving,
      activeBooster,
      board,
      score,
      movesLeft,
      movesUsed,
      collected,
      nextTileId,
      level,
      schedule,
      animateResolution,
    ],
  );

  const handleCellClick = useCallback(
    (pos: Position) => {
      if (screen !== 'playing' || isResolving) return;
      if (activeBooster) {
        fireBoosterAt(activeBooster, pos);
        return;
      }
      const cell = board[pos.row]?.[pos.col];
      if (!cell || cell.blocked || cell.crate > 0 || !cell.tile) return;
      if (cell.ice > 0) {
        audio.invalid();
        setInvalidPair([pos, pos]);
        schedule(() => setInvalidPair(null), 260);
        flashMood('alert', 'Frozen in ice! Match adjacent free tiles or fire a booster to free it.', 1700);
        return;
      }
      if (!isCellPlayable(cell)) return;
      audio.unlockAndStartAmbient();
      setKeyboardActive(false);
      setCursor(pos);

      if (!selected) {
        setSelected(pos);
        audio.select();
        return;
      }

      if (selected.row === pos.row && selected.col === pos.col) {
        setSelected(null);
        return;
      }

      if (Math.abs(selected.row - pos.row) + Math.abs(selected.col - pos.col) === 1) {
        performSwap(selected, pos);
      } else {
        setSelected(pos);
        audio.select();
      }
    },
    [screen, isResolving, activeBooster, fireBoosterAt, board, selected, performSwap, schedule, flashMood],
  );

  const handleToggleMute = useCallback(() => {
    audio.unlockAndStartAmbient();
    const muted = !save.settings.sfxEnabled && !save.settings.musicEnabled;
    setSave((prev) =>
      updateSettings(prev, {
        musicEnabled: muted,
        sfxEnabled: muted,
      }),
    );
  }, [save.settings.sfxEnabled, save.settings.musicEnabled]);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSave((prev) => updateSettings(prev, patch));
  }, []);

  // Global keyboard shortcuts matching GDD
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Ignore keyboard shortcuts while typing in form inputs or watching a cutscene
      if (activeCutscene) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (
        showSettings ||
        showCredits ||
        showBoosterGuide ||
        showDailyQuest ||
        showLoginBonus ||
        showLeaderboard ||
        showAchievements ||
        encyclopediaState.open ||
        pilotInspect !== null
      ) {
        if (e.key === 'Escape') {
          setShowSettings(false);
          setShowCredits(false);
          setShowBoosterGuide(false);
          setShowDailyQuest(false);
          setShowLoginBonus(false);
          setShowLeaderboard(false);
          setShowAchievements(false);
          setEncyclopediaState((prev) => ({ ...prev, open: false }));
          setPilotInspect(null);
        }
        return;
      }

      if (screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startLevel(level);
        }
        return;
      }

      if (screen === 'paused') {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          setScreen('playing');
        }
        return;
      }

      if (screen !== 'playing') return;

      const lower = e.key.toLowerCase();
      if (e.key === 'Escape') {
        e.preventDefault();
        if (activeBooster) {
          setActiveBooster(null);
          flashMood('idle', 'Booster canceled.', 800);
        } else {
          setScreen('paused');
        }
        return;
      }
      if (lower === 'p') {
        e.preventDefault();
        setScreen('paused');
        return;
      }
      if (e.key === '1') {
        e.preventDefault();
        handleSelectBooster('cosmic-bomb');
        return;
      }
      if (e.key === '2') {
        e.preventDefault();
        handleSelectBooster('laser-block');
        return;
      }
      if (e.key === '3') {
        e.preventDefault();
        handleSelectBooster('nova-core');
        return;
      }
      if (lower === 'r') {
        e.preventDefault();
        if (level.isDailyQuest) {
          flashMood('alert', 'Restarts are disabled during the Daily Mission.', 1300);
          return;
        }
        startLevel(level);
        return;
      }
      if (lower === 'h') {
        e.preventDefault();
        handleRequestHint();
        return;
      }
      if (lower === 'm') {
        e.preventDefault();
        handleToggleMute();
        return;
      }

      // Keyboard cursor navigation & swap
      let dr = 0;
      let dc = 0;
      if (e.key === 'ArrowUp' || lower === 'w') dr = -1;
      else if (e.key === 'ArrowDown' || lower === 's') dr = 1;
      else if (e.key === 'ArrowLeft' || lower === 'a') dc = -1;
      else if (e.key === 'ArrowRight' || lower === 'd') dc = 1;

      if (dr !== 0 || dc !== 0) {
        e.preventDefault();
        setKeyboardActive(true);
        const nr = Math.max(0, Math.min(level.rows - 1, cursor.row + dr));
        const nc = Math.max(0, Math.min(level.cols - 1, cursor.col + dc));
        if (selected) {
          performSwap(selected, { row: nr, col: nc });
          setCursor({ row: nr, col: nc });
        } else {
          setCursor({ row: nr, col: nc });
          audio.select();
        }
        return;
      }

      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setKeyboardActive(true);
        handleCellClick(cursor);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    showSettings,
    showCredits,
    showBoosterGuide,
    showDailyQuest,
    showLoginBonus,
    showLeaderboard,
    showAchievements,
    encyclopediaState.open,
    pilotInspect,
    activeBooster,
    level,
    cursor,
    selected,
    startLevel,
    handleRequestHint,
    handleToggleMute,
    handleSelectBooster,
    flashMood,
    performSwap,
    handleCellClick,
    activeCutscene,
  ]);

  const planet = useMemo(() => getThemeForLevel(level), [level]);
  const nativeAlien = useMemo(() => {
    if (level.isCustom || level.isDailyQuest) return null;
    return getWorldForLevel(level)?.alien ?? null;
  }, [level]);
  const isMuted = !save.settings.sfxEnabled && !save.settings.musicEnabled;

  const totalStars = useMemo(() => {
    const customIds = new Set(save.customLevels.map((l) => l.id));
    let sum = 0;
    for (const [id, rec] of Object.entries(save.records)) {
      if (!customIds.has(id) && rec?.stars) sum += rec.stars;
    }
    return sum;
  }, [save.records, save.customLevels]);
  const maxStars = TOTAL_SECTORS * 3;
  const bestScore = Math.max(score, save.records[level.id]?.bestScore ?? 0);

  const handleLaunchDailyMission = useCallback(
    (mission: DailyQuestMission) => {
      if (!canPlayDailyQuestToday(save.dailyQuest, mission.dateKey)) {
        return;
      }
      activeDailyBoosterRef.current = mission.rewardBooster;
      setSave((prev) => startDailyQuestAttempt(prev, mission.dateKey, mission.rewardBooster));
      setShowDailyQuest(false);
      startLevel(mission.level);
    },
    [save.dailyQuest, startLevel],
  );

  const nextCampaignLevel = useMemo(() => {
    if (level.isCustom || level.isDailyQuest) return undefined;
    const allLevels = getAllCampaignLevels();
    if (level.index + 1 >= allLevels.length) return undefined;
    return allLevels[level.index + 1];
  }, [level]);

  const sequentialUnlockedIndex = useMemo(
    () => computeSequentialUnlockedIndex(save.records),
    [save.records],
  );

  const handleSelectMapLevel = useCallback(
    (targetLevel: LevelConfig) => {
      if (!isCampaignLevelUnlocked(save, targetLevel)) {
        return;
      }
      startLevel(targetLevel);
    },
    [save, startLevel],
  );

  const unlockedBadgesCount = useMemo(
    () => ACHIEVEMENTS.filter((a) => Boolean(save.achievements?.[a.id])).length,
    [save.achievements],
  );

  const continueLabel = sequentialUnlockedIndex > 0 ? 'Continue' : 'Play';

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b1126]">
      {screen === 'splash' && (
        <SplashScreen
          reducedMotion={save.settings.reducedMotion}
          onComplete={() => setScreen('title')}
        />
      )}

      {screen === 'title' && (
        <TitleScreen
          continueLabel={continueLabel}
          totalStars={totalStars}
          maxStars={maxStars}
          totalWorlds={TOTAL_PLANETS}
          dailyAvailable={canPlayDailyQuestToday(save.dailyQuest)}
          loginBonusAvailable={hasUnclaimedLoginBonus(save)}
          onStart={() => {
            startLevel(getCampaignLevelByIndex(sequentialUnlockedIndex));
          }}
          onOpenMap={() => {
            audio.unlockAndStartAmbient();
            audio.click();
            setScreen('map');
          }}
          onOpenEncyclopedia={() => {
            audio.unlockAndStartAmbient();
            audio.click();
            const currentWorldNum = getWorldForLevel(getCampaignLevelByIndex(sequentialUnlockedIndex))?.worldNumber ?? 1;
            setEncyclopediaState({ open: true, worldNumber: currentWorldNum, tab: 'lore' });
          }}
          onOpenDailyQuest={() => {
            audio.unlockAndStartAmbient();
            audio.click();
            setShowDailyQuest(true);
          }}
          onOpenLoginBonus={() => {
            audio.unlockAndStartAmbient();
            audio.click();
            setShowLoginBonus(true);
          }}
          onOpenAchievements={() => {
            audio.unlockAndStartAmbient();
            audio.click();
            setShowAchievements(true);
          }}
          onOpenPilotId={() => {
            audio.unlockAndStartAmbient();
            audio.click();
            setPilotInspect('self');
          }}
          pilotCode={save.pilotCode}
          badgesUnlocked={unlockedBadgesCount}
          badgesTotal={ACHIEVEMENTS.length}
          onOpenLeaderboard={() => {
            audio.unlockAndStartAmbient();
            audio.click();
            setShowLeaderboard(true);
          }}
          onOpenSettings={() => {
            setReturnOverlay('title');
            setShowSettings(true);
          }}
          onOpenCredits={() => setShowCredits(true)}
        />
      )}

      {screen === 'map' && (
        <PlanetMap
          save={save}
          currentUid={authUser?.uid ?? null}
          jumpToWorldNumber={mapJumpWorld}
          onConsumeJumpWorld={() => setMapJumpWorld(null)}
          onSelectLevel={handleSelectMapLevel}
          onPlayCommunityLevel={(lvl) => startLevel(lvl)}
          onInspectPilot={(target) => setPilotInspect(target)}
          onBack={() => setScreen('title')}
          onOpenEditor={(lvl) => {
            setEditingLevel(lvl);
            setScreen('editor');
          }}
          onDeleteCustom={(id) => setSave((prev) => deleteCustomLevel(prev, id))}
          onOpenEncyclopedia={(worldNumber, tab = 'lore') => {
            audio.unlockAndStartAmbient();
            audio.click();
            setEncyclopediaState({ open: true, worldNumber, tab });
          }}
          onOpenDailyQuest={() => setShowDailyQuest(true)}
          onOpenLoginBonus={() => setShowLoginBonus(true)}
          onOpenAchievements={() => setShowAchievements(true)}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          dailyAvailable={canPlayDailyQuestToday(save.dailyQuest)}
          loginBonusAvailable={hasUnclaimedLoginBonus(save)}
        />
      )}

      {screen === 'editor' && (
        <LevelEditor
          initialLevel={editingLevel}
          isSignedIn={Boolean(authUser?.emailVerified)}
          onSignIn={handleSignIn}
          onPublishCommunity={async (lvl, desc) => {
            await publishCommunityLevel(lvl, desc, {
              pilotName: saveRef.current.pilotName,
              pilotCode: saveRef.current.pilotCode,
              featuredBadgeId: saveRef.current.featuredBadgeId,
            });
          }}
          onBack={() => setScreen('map')}
          onSave={(lvl) => setSave((prev) => saveCustomLevel(prev, lvl))}
          onPlaytest={(lvl) => {
            setSave((prev) => saveCustomLevel(prev, lvl));
            startLevel(lvl);
          }}
        />
      )}

      {(screen === 'playing' ||
        screen === 'paused' ||
        screen === 'victory' ||
        screen === 'gameover') && (
        <div className="relative w-full h-full flex flex-col overflow-hidden">
          {/* Planet Backdrop */}
          <img
            src={planet.backgroundUrl}
            alt=""
            referrerPolicy="no-referrer"
            style={
              (planet.hueShift ?? 0) !== 0 || (planet.saturate ?? 1) !== 1
                ? { filter: `hue-rotate(${planet.hueShift ?? 0}deg) saturate(${planet.saturate ?? 1})` }
                : undefined
            }
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ backgroundColor: planet.overlayScrim }}
          />

          <GameHud
            level={level}
            planet={planet}
            score={score}
            movesLeft={movesLeft}
            collected={collected}
            isMuted={isMuted}
            colorblindSymbols={save.settings.colorblindSymbols}
            onHint={handleRequestHint}
            onReset={() => startLevel(level)}
            onToggleMute={handleToggleMute}
            onPause={() => setScreen('paused')}
            onOpenMap={() => setScreen('map')}
          />

          {/* Centered Unobstructed Puzzle Board + Side Booster Dock */}
          <main className="relative z-10 flex-1 flex flex-col short:flex-row lg:flex-row items-center justify-center gap-3 short:gap-3 sm:gap-5 px-3 short:px-3 short:py-1 py-2 min-h-0">
            <GameBoard
              board={board}
              selected={selected}
              cursor={cursor}
              keyboardActive={keyboardActive}
              hint={hint}
              invalidPair={invalidPair}
              isResolving={isResolving}
              puzzlePhase={puzzlePhase}
              isBoardShaking={isBoardShaking}
              activeBooster={activeBooster}
              colorblindSymbols={save.settings.colorblindSymbols}
              reducedMotion={save.settings.reducedMotion}
              accentHex={planet.accentHex}
              fxRef={fxRef}
              onCellClick={handleCellClick}
              onSwipe={performSwap}
            />

            <BoosterDock
              boosters={save.boosters}
              activeBooster={activeBooster}
              disabled={isResolving || screen !== 'playing'}
              onSelectBooster={handleSelectBooster}
              onOpenGuide={() => setShowBoosterGuide(true)}
            />
          </main>

          <CompanionStrip
            mood={astronautMood}
            text={statusMessage ?? level.tutorialHint}
            isHint={!statusMessage}
            alien={nativeAlien}
          />
        </div>
      )}

      {/* Focused Single Modals */}
      {screen === 'paused' && !showSettings && (
        <PauseModal
          levelTitle={level.isDailyQuest ? level.title : `${planet.name} · ${level.title}`}
          isDailyQuest={level.isDailyQuest}
          onResume={() => setScreen('playing')}
          onRestart={() => {
            if (!level.isDailyQuest) startLevel(level);
          }}
          onSettings={() => {
            setReturnOverlay('paused');
            setShowSettings(true);
          }}
          onMap={() => setScreen('map')}
          onTitle={() => setScreen('title')}
        />
      )}

      {screen === 'victory' && (
        <VictoryModal
          level={level}
          score={score}
          bestScore={bestScore}
          stars={earnedStars}
          movesUsed={movesUsed}
          rewardBooster={rewardBooster}
          unlockedBadges={recentVictoryBadges}
          nativeAlien={nativeAlien}
          hasNextLevel={Boolean(nextCampaignLevel)}
          onNext={() => {
            if (nextCampaignLevel && isCampaignLevelUnlocked(save, nextCampaignLevel)) {
              startLevel(nextCampaignLevel);
            } else {
              setScreen('map');
            }
          }}
          onReplay={() => startLevel(level)}
          onMap={() => setScreen('map')}
        />
      )}

      {screen === 'gameover' && (
        <GameOverModal
          level={level}
          score={score}
          bestScore={bestScore}
          collected={collected}
          onRetry={() => startLevel(level)}
          onMap={() => setScreen('map')}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={save.settings}
          onChange={handleUpdateSettings}
          onResetProgress={() => setSave((prev) => resetAllProgress(prev))}
          onClose={() => {
            setShowSettings(false);
            if (returnOverlay === 'paused' && screen === 'paused') {
              // stay paused
            }
          }}
        />
      )}

      {showCredits && <CreditsModal onClose={() => setShowCredits(false)} />}
      {showBoosterGuide && <BoosterGuideModal onClose={() => setShowBoosterGuide(false)} />}
      {showDailyQuest && (
        <DailyQuestModal
          dailyQuest={save.dailyQuest}
          onLaunchMission={handleLaunchDailyMission}
          onClose={() => setShowDailyQuest(false)}
        />
      )}
      {showLoginBonus && (
        <LoginBonusModal
          save={save}
          onClaim={() => {
            const res = claimDailyLoginReward(saveRef.current);
            if (!res.claimed) return null;
            persistSaveData(res.nextSave);
            saveRef.current = res.nextSave;
            setSave(res.nextSave);
            return res.reward;
          }}
          onClose={() => setShowLoginBonus(false)}
        />
      )}
      {showLeaderboard && (
        <LeaderboardModal
          save={save}
          authUser={authUser}
          authReady={authReady}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onInspectPilot={(target) => setPilotInspect(target)}
          onClose={() => setShowLeaderboard(false)}
        />
      )}
      {pilotInspect !== null && (
        <PilotIdModal
          save={save}
          authUser={authUser}
          target={pilotInspect}
          onSignIn={handleSignIn}
          onUpdateProfile={async (patch) => {
            const next = updatePilotProfile(saveRef.current, patch);
            persistSaveData(next);
            saveRef.current = next;
            setSave(next);
            if (auth.currentUser?.emailVerified) {
              await syncOnlinePilotStats(next);
            }
          }}
          onClose={() => setPilotInspect(null)}
        />
      )}
      {showAchievements && (
        <AchievementsModal
          save={save}
          onClose={() => setShowAchievements(false)}
        />
      )}
      {encyclopediaState.open && (
        <PlanetEncyclopediaModal
          save={save}
          initialWorldNumber={encyclopediaState.worldNumber}
          initialTab={encyclopediaState.tab}
          onJumpToWorld={(worldNumber) => {
            setEncyclopediaState((prev) => ({ ...prev, open: false }));
            setMapJumpWorld(worldNumber);
            setScreen('map');
          }}
          onLaunchLevel={(lvl) => {
            setEncyclopediaState((prev) => ({ ...prev, open: false }));
            handleSelectMapLevel(lvl);
          }}
          onWatchCutscene={(worldNumber) => {
            const targetWorld = getWorldForLevel(
              getAllCampaignLevels().find((l) => l.planetNumber === worldNumber) ??
                getCampaignLevelByIndex(0),
            );
            if (!targetWorld) return;
            setEncyclopediaState((prev) => ({ ...prev, open: false }));
            playCutscene(buildArrivalCutscene(targetWorld), { markSeen: false });
          }}
          onClose={() => setEncyclopediaState((prev) => ({ ...prev, open: false }))}
        />
      )}
      {activeCutscene && (
        <CutsceneOverlay
          sequence={activeCutscene.sequence}
          reducedMotion={save.settings.reducedMotion}
          onComplete={() => {
            const done = activeCutscene.onDone;
            setActiveCutscene(null);
            if (done) done();
          }}
        />
      )}
      {toastQueue.length > 0 && screen !== 'splash' && !showAchievements && (
        <AchievementToast
          badge={toastQueue[0]}
          onInspect={() => {
            setToastQueue((prev) => prev.slice(1));
            setShowAchievements(true);
          }}
          onDismiss={() => setToastQueue((prev) => prev.slice(1))}
        />
      )}
    </div>
  );
}
