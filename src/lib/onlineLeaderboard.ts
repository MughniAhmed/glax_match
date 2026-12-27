import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  ACHIEVEMENTS,
  computeCampaignPlanetMetrics,
  isValidAchievementId,
} from '../game/achievements';
import { getTodayDateKey } from '../game/dailyQuest';
import { LevelConfig, SaveData } from '../game/types';
import { OperationType, auth, db, handleFirestoreError } from './firebase';

export interface OnlineLeaderboardRow {
  id: string;
  ownerUid: string;
  pilotName: string;
  mode: 'sector' | 'daily-quest';
  score: number;
  label: string;
  stars: number;
  movesUsed: number;
  worldNumber?: number;
  dateKey: string;
  createdAtMs: number;
}

export interface OnlinePilotStanding {
  id: string;
  ownerUid: string;
  pilotName: string;
  pilotCode?: string;
  statusMessage?: string;
  featuredBadgeId?: string;
  totalStars: number;
  clearedSectors: number;
  bestScore: number;
  badgesUnlocked: number;
  updatedAtMs: number;
}

const LEADERBOARD_COLLECTION = 'leaderboard_entries';
const PILOT_STATS_COLLECTION = 'pilot_stats';

function sanitizePilotName(raw: string): string {
  const clean = raw.trim().replace(/\s+/g, ' ').slice(0, 18);
  return clean.length > 0 ? clean : 'Explorer';
}

function sanitizeLabel(raw: string): string {
  const clean = raw.trim().replace(/\s+/g, ' ').slice(0, 80);
  return clean.length > 0 ? clean : 'Sector Run';
}

function safeInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function timestampToMs(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function fetchOnlineLeaderboard(
  mode: 'sector' | 'daily-quest',
  maxRows = 25,
): Promise<OnlineLeaderboardRow[]> {
  const capped = Math.max(1, Math.min(50, Math.floor(maxRows)));
  try {
    const q = query(
      collection(db, LEADERBOARD_COLLECTION),
      where('mode', '==', mode),
      orderBy('score', 'desc'),
      limit(capped),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerUid: String(data.ownerUid ?? ''),
        pilotName: String(data.pilotName ?? 'Explorer'),
        mode: data.mode === 'daily-quest' ? 'daily-quest' : 'sector',
        score: Number(data.score ?? 0),
        label: String(data.label ?? ''),
        stars: Number(data.stars ?? 0),
        movesUsed: Number(data.movesUsed ?? 1),
        worldNumber: typeof data.worldNumber === 'number' ? data.worldNumber : undefined,
        dateKey: String(data.dateKey ?? ''),
        createdAtMs: timestampToMs(data.createdAt),
      };
    });
  } catch (error) {
    // Fallback query without composite orderBy if index is not yet built on the database
    if (error instanceof Error && error.message.toLowerCase().includes('index')) {
      try {
        const fallbackQ = query(
          collection(db, LEADERBOARD_COLLECTION),
          where('mode', '==', mode),
          limit(50),
        );
        const snap = await getDocs(fallbackQ);
        return snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerUid: String(data.ownerUid ?? ''),
              pilotName: String(data.pilotName ?? 'Explorer'),
              mode: (data.mode === 'daily-quest' ? 'daily-quest' : 'sector') as 'sector' | 'daily-quest',
              score: Number(data.score ?? 0),
              label: String(data.label ?? ''),
              stars: Number(data.stars ?? 0),
              movesUsed: Number(data.movesUsed ?? 1),
              worldNumber: typeof data.worldNumber === 'number' ? data.worldNumber : undefined,
              dateKey: String(data.dateKey ?? ''),
              createdAtMs: timestampToMs(data.createdAt),
            };
          })
          .sort((a, b) => b.score - a.score || b.createdAtMs - a.createdAtMs)
          .slice(0, capped);
      } catch (fallbackError) {
        handleFirestoreError(fallbackError, OperationType.LIST, LEADERBOARD_COLLECTION);
      }
    }
    handleFirestoreError(error, OperationType.LIST, LEADERBOARD_COLLECTION);
  }
}

export async function fetchOnlinePilotStandings(
  maxRows = 25,
): Promise<OnlinePilotStanding[]> {
  const capped = Math.max(1, Math.min(50, Math.floor(maxRows)));
  try {
    const q = query(
      collection(db, PILOT_STATS_COLLECTION),
      where('totalStars', '>=', 0),
      orderBy('totalStars', 'desc'),
      limit(capped),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerUid: String(data.ownerUid ?? d.id),
        pilotName: String(data.pilotName ?? 'Explorer'),
        pilotCode: typeof data.pilotCode === 'string' ? data.pilotCode : undefined,
        statusMessage: typeof data.statusMessage === 'string' ? data.statusMessage : undefined,
        featuredBadgeId:
          typeof data.featuredBadgeId === 'string' && isValidAchievementId(data.featuredBadgeId)
            ? data.featuredBadgeId
            : '',
        totalStars: Number(data.totalStars ?? 0),
        clearedSectors: Number(data.clearedSectors ?? 0),
        bestScore: Number(data.bestScore ?? 0),
        badgesUnlocked: Math.max(0, Math.min(ACHIEVEMENTS.length, Number(data.badgesUnlocked ?? 0))),
        updatedAtMs: timestampToMs(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PILOT_STATS_COLLECTION);
  }
}

export async function submitOnlineLeaderboardRun(params: {
  level: LevelConfig;
  score: number;
  stars: number;
  movesUsed: number;
  pilotName: string;
}): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  if (params.level.isCustom) return false;

  const mode: 'sector' | 'daily-quest' = params.level.isDailyQuest ? 'daily-quest' : 'sector';
  const entryId = makeDocId(mode === 'daily-quest' ? 'dq' : 'sec');
  const rawLabel = params.level.planetNumber
    ? `#${params.level.planetNumber} ${params.level.title}`
    : params.level.title;

  const payload: Record<string, unknown> = {
    ownerUid: user.uid,
    pilotName: sanitizePilotName(params.pilotName),
    mode,
    score: safeInt(params.score, 0, 1000000),
    label: sanitizeLabel(rawLabel),
    stars: safeInt(params.stars, 0, 3),
    movesUsed: safeInt(params.movesUsed, 1, 500),
    dateKey: params.level.dailyDateKey && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(params.level.dailyDateKey)
      ? params.level.dailyDateKey
      : getTodayDateKey(),
    createdAt: serverTimestamp(),
  };

  if (typeof params.level.planetNumber === 'number') {
    payload.worldNumber = safeInt(params.level.planetNumber, 1, 999);
  }

  try {
    await setDoc(doc(db, LEADERBOARD_COLLECTION, entryId), payload);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${LEADERBOARD_COLLECTION}/${entryId}`);
  }
}

export async function syncOnlinePilotStats(save: SaveData): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;

  const metrics = computeCampaignPlanetMetrics(save);
  let bestScore = save.stats?.bestLevelScore ?? 0;
  for (const rec of Object.values(save.records)) {
    if (rec && rec.bestScore > bestScore) bestScore = rec.bestScore;
  }
  const badgesUnlocked = ACHIEVEMENTS.filter((a) => Boolean(save.achievements?.[a.id])).length;

  const docPath = `${PILOT_STATS_COLLECTION}/${user.uid}`;
  const docRef = doc(db, PILOT_STATS_COLLECTION, user.uid);
  const rawCode = (save.pilotCode || '').trim().toUpperCase();
  const safeCode = /^GLX-[A-Z0-9]{4,6}$/.test(rawCode) ? rawCode : '';
  const safeStatus = (save.statusMessage || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const rawBadge = (save.featuredBadgeId || '').trim().toLowerCase().slice(0, 40);
  const safeBadge =
    /^[a-z0-9-]*$/.test(rawBadge) && isValidAchievementId(rawBadge) && save.achievements?.[rawBadge]
      ? rawBadge
      : '';

  const payload: Record<string, unknown> = {
    ownerUid: user.uid,
    pilotName: sanitizePilotName(save.pilotName || user.displayName || 'Explorer'),
    statusMessage: safeStatus,
    featuredBadgeId: safeBadge,
    totalStars: safeInt(metrics.totalStars, 0, 3012),
    clearedSectors: safeInt(metrics.clearedSectors, 0, 1004),
    bestScore: safeInt(bestScore, 0, 1000000),
    badgesUnlocked: safeInt(badgesUnlocked, 0, ACHIEVEMENTS.length),
    updatedAt: serverTimestamp(),
  };
  if (safeCode) {
    payload.pilotCode = safeCode;
  }

  try {
    const existing = await getDoc(docRef);
    await setDoc(docRef, payload, { merge: existing.exists() });
    return true;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      docPath,
    );
  }
}
