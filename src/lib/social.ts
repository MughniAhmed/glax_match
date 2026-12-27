import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { ACHIEVEMENTS, isValidAchievementId } from '../game/achievements';
import { validateCustomLevel } from '../game/engine';
import { generatePilotCode } from '../game/storage';
import {
  CellPreset,
  LevelConfig,
  LevelObjective,
  PlanetId,
  TileColor,
} from '../game/types';
import { OperationType, auth, db, handleFirestoreError } from './firebase';
import { OnlinePilotStanding } from './onlineLeaderboard';

const PILOT_STATS_COLLECTION = 'pilot_stats';
const FRIENDSHIPS_COLLECTION = 'friendships';
const COMMUNITY_LEVELS_COLLECTION = 'community_levels';

export interface FriendshipRecord {
  id: string;
  memberUids: [string, string];
  requesterUid: string;
  recipientUid: string;
  requesterName: string;
  requesterCode: string;
  recipientName: string;
  recipientCode: string;
  status: 'pending' | 'accepted';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CommunityLevelRecord {
  id: string;
  isCommunity: true;
  creatorUid: string;
  creatorName: string;
  creatorCode: string;
  creatorBadgeId: string;
  title: string;
  description: string;
  planetId: PlanetId;
  rows: number;
  cols: number;
  moves: number;
  parMoves: number;
  tileTypes: TileColor[];
  starThresholds: [number, number, number];
  objectives: LevelObjective[];
  layout: CellPreset[];
  plays: number;
  createdAtMs: number;
}

function timestampToMs(val: unknown): number {
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function sanitizePilotName(raw: string): string {
  const clean = raw.trim().replace(/\s+/g, ' ').slice(0, 18);
  return clean.length > 0 ? clean : 'Explorer';
}

function sanitizeCode(raw: string | undefined, fallbackSeed: string): string {
  const cleaned = (raw || '').trim().toUpperCase().replace(/\s+/g, '');
  if (/^GLX-[A-Z0-9]{4,6}$/.test(cleaned)) return cleaned;
  return generatePilotCode(fallbackSeed);
}

function sanitizeBadgeId(raw: string | undefined): string {
  const cleaned = (raw || '').trim().toLowerCase().slice(0, 40);
  if (!/^[a-z0-9-]*$/.test(cleaned)) return '';
  return isValidAchievementId(cleaned) ? cleaned : '';
}

function safeInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function parsePilotDoc(id: string, data: Record<string, unknown>): OnlinePilotStanding {
  return {
    id,
    ownerUid: String(data.ownerUid ?? id),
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
}

export function makeFriendshipPairId(uidA: string, uidB: string): {
  pairId: string;
  sorted: [string, string];
} {
  const sorted: [string, string] = uidA < uidB ? [uidA, uidB] : [uidB, uidA];
  return { pairId: `${sorted[0]}_${sorted[1]}`, sorted };
}

export async function fetchPilotProfile(uid: string): Promise<OnlinePilotStanding | null> {
  if (!uid) return null;
  try {
    const snap = await getDoc(doc(db, PILOT_STATS_COLLECTION, uid));
    if (!snap.exists()) return null;
    return parsePilotDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${PILOT_STATS_COLLECTION}/${uid}`);
  }
}

export async function findPilotByCode(rawCode: string): Promise<OnlinePilotStanding | null> {
  const code = rawCode.trim().toUpperCase().replace(/\s+/g, '');
  if (!/^GLX-[A-Z0-9]{4,6}$/.test(code)) return null;
  try {
    const q = query(
      collection(db, PILOT_STATS_COLLECTION),
      where('pilotCode', '==', code),
      where('totalStars', '>=', 0),
      limit(5),
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return parsePilotDoc(d.id, d.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PILOT_STATS_COLLECTION);
  }
}

export async function fetchFriendships(myUid: string): Promise<FriendshipRecord[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !myUid) return [];
  try {
    const q = query(
      collection(db, FRIENDSHIPS_COLLECTION),
      where('memberUids', 'array-contains', myUid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const mem = Array.isArray(data.memberUids) ? data.memberUids : ['', ''];
        return {
          id: d.id,
          memberUids: [String(mem[0] ?? ''), String(mem[1] ?? '')] as [string, string],
          requesterUid: String(data.requesterUid ?? ''),
          recipientUid: String(data.recipientUid ?? ''),
          requesterName: String(data.requesterName ?? 'Explorer'),
          requesterCode: String(data.requesterCode ?? 'GLX-0000'),
          recipientName: String(data.recipientName ?? 'Explorer'),
          recipientCode: String(data.recipientCode ?? 'GLX-0000'),
          status: (data.status === 'accepted' ? 'accepted' : 'pending') as 'pending' | 'accepted',
          createdAtMs: timestampToMs(data.createdAt),
          updatedAtMs: timestampToMs(data.updatedAt),
        };
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, FRIENDSHIPS_COLLECTION);
  }
}

export async function sendFriendRequest(
  myProfile: { uid: string; pilotName: string; pilotCode: string },
  targetProfile: { uid: string; pilotName: string; pilotCode?: string },
): Promise<FriendshipRecord> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sign in with Google to add friends.');
  }
  if (targetProfile.uid === user.uid) {
    throw new Error('You cannot add your own Pilot ID.');
  }
  const { pairId, sorted } = makeFriendshipPairId(user.uid, targetProfile.uid);
  const reqName = sanitizePilotName(myProfile.pilotName);
  const reqCode = sanitizeCode(myProfile.pilotCode, user.uid);
  const recName = sanitizePilotName(targetProfile.pilotName);
  const recCode = sanitizeCode(targetProfile.pilotCode, targetProfile.uid);

  const payload = {
    memberUids: sorted,
    requesterUid: user.uid,
    recipientUid: targetProfile.uid,
    requesterName: reqName,
    requesterCode: reqCode,
    recipientName: recName,
    recipientCode: recCode,
    status: 'pending' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, FRIENDSHIPS_COLLECTION, pairId), payload);
    const now = Date.now();
    return {
      id: pairId,
      memberUids: sorted,
      requesterUid: user.uid,
      recipientUid: targetProfile.uid,
      requesterName: reqName,
      requesterCode: reqCode,
      recipientName: recName,
      recipientCode: recCode,
      status: 'pending',
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${FRIENDSHIPS_COLLECTION}/${pairId}`);
  }
}

export async function acceptFriendRequest(pairId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sign in with Google to accept friend requests.');
  }
  try {
    await updateDoc(doc(db, FRIENDSHIPS_COLLECTION, pairId), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${FRIENDSHIPS_COLLECTION}/${pairId}`);
  }
}

export async function removeFriendship(pairId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sign in with Google to manage friends.');
  }
  try {
    await deleteDoc(doc(db, FRIENDSHIPS_COLLECTION, pairId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${FRIENDSHIPS_COLLECTION}/${pairId}`);
  }
}

export async function fetchFriendsStandings(friendUids: string[]): Promise<OnlinePilotStanding[]> {
  const unique = Array.from(new Set(friendUids.filter(Boolean))).slice(0, 30);
  if (unique.length === 0) return [];
  const results = await Promise.all(
    unique.map(async (uid) => {
      try {
        const snap = await getDoc(doc(db, PILOT_STATS_COLLECTION, uid));
        if (!snap.exists()) return null;
        return parsePilotDoc(snap.id, snap.data() as Record<string, unknown>);
      } catch {
        return null;
      }
    }),
  );
  return results
    .filter((p): p is OnlinePilotStanding => p !== null)
    .sort((a, b) => b.totalStars - a.totalStars || b.bestScore - a.bestScore);
}

function safeParseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const VALID_PLANETS: PlanetId[] = ['luna', 'mars', 'europa', 'amber', 'nebula'];

function makeLevelDocId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `lvl-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function publishCommunityLevel(
  level: LevelConfig,
  description: string,
  profile: { pilotName: string; pilotCode: string; featuredBadgeId: string },
): Promise<CommunityLevelRecord> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sign in with Google to publish levels online.');
  }
  const check = validateCustomLevel(level);
  if (!check.ok) {
    throw new Error(check.error || 'Level validation failed.');
  }

  const levelId = makeLevelDocId();
  const title = level.title.trim().replace(/\s+/g, ' ').slice(0, 32) || 'Custom Sector';
  const desc = description.trim().replace(/\s+/g, ' ').slice(0, 120);
  const planetId: PlanetId = VALID_PLANETS.includes(level.planetId) ? level.planetId : 'luna';
  const creatorName = sanitizePilotName(profile.pilotName || user.displayName || 'Explorer');
  const creatorCode = sanitizeCode(profile.pilotCode, user.uid);
  const creatorBadgeId = sanitizeBadgeId(profile.featuredBadgeId);
  const rows = safeInt(level.rows, 5, 8);
  const cols = safeInt(level.cols, 5, 8);
  const moves = safeInt(level.moves, 5, 60);
  const parMoves = safeInt(level.parMoves || Math.floor(moves * 0.65), 3, 60);
  const tileTypes = level.tileTypes.slice(0, 14);
  const starThresholdsJson = JSON.stringify(level.starThresholds).slice(0, 80);
  const objectivesJson = JSON.stringify(level.objectives).slice(0, 1000);
  const layoutJson = JSON.stringify(level.layout ?? []).slice(0, 4096);

  if (layoutJson.length > 4096) {
    throw new Error('Board layout is too complex to upload.');
  }

  const payload = {
    isCommunity: true as const,
    creatorUid: user.uid,
    creatorName,
    creatorCode,
    creatorBadgeId,
    title,
    description: desc,
    planetId,
    rows,
    cols,
    moves,
    parMoves,
    tileTypes,
    starThresholdsJson,
    objectivesJson,
    layoutJson,
    plays: 0,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, COMMUNITY_LEVELS_COLLECTION, levelId), payload);
    return {
      id: levelId,
      isCommunity: true,
      creatorUid: user.uid,
      creatorName,
      creatorCode,
      creatorBadgeId,
      title,
      description: desc,
      planetId,
      rows,
      cols,
      moves,
      parMoves,
      tileTypes,
      starThresholds: level.starThresholds,
      objectives: level.objectives,
      layout: level.layout ?? [],
      plays: 0,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${COMMUNITY_LEVELS_COLLECTION}/${levelId}`);
  }
}

export async function fetchCommunityLevels(maxRows = 30): Promise<CommunityLevelRecord[]> {
  const capped = Math.max(1, Math.min(50, Math.floor(maxRows)));
  try {
    const q = query(
      collection(db, COMMUNITY_LEVELS_COLLECTION),
      where('isCommunity', '==', true),
      limit(capped),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const starThresholds = safeParseJson<[number, number, number]>(
          data.starThresholdsJson,
          [800, 1600, 2600],
        );
        const objectives = safeParseJson<LevelObjective[]>(data.objectivesJson, [
          { kind: 'score', target: 1200 },
        ]);
        const layout = safeParseJson<CellPreset[]>(data.layoutJson, []);
        const planetId: PlanetId = VALID_PLANETS.includes(data.planetId as PlanetId)
          ? (data.planetId as PlanetId)
          : 'luna';
        return {
          id: d.id,
          isCommunity: true as const,
          creatorUid: String(data.creatorUid ?? ''),
          creatorName: String(data.creatorName ?? 'Explorer'),
          creatorCode: String(data.creatorCode ?? 'GLX-0000'),
          creatorBadgeId: String(data.creatorBadgeId ?? ''),
          title: String(data.title ?? 'Community Sector'),
          description: String(data.description ?? ''),
          planetId,
          rows: safeInt(Number(data.rows ?? 7), 5, 8),
          cols: safeInt(Number(data.cols ?? 7), 5, 8),
          moves: safeInt(Number(data.moves ?? 18), 5, 60),
          parMoves: safeInt(Number(data.parMoves ?? 12), 3, 60),
          tileTypes: Array.isArray(data.tileTypes)
            ? data.tileTypes.filter((t): t is string => typeof t === 'string').map((t) => t as TileColor)
            : (['fuel', 'oxygen', 'mineral', 'flora'] as TileColor[]),
          starThresholds,
          objectives,
          layout,
          plays: safeInt(Number(data.plays ?? 0), 0, 1000000),
          createdAtMs: timestampToMs(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COMMUNITY_LEVELS_COLLECTION);
  }
}

export async function incrementCommunityLevelPlays(levelId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !levelId) return;
  try {
    await updateDoc(doc(db, COMMUNITY_LEVELS_COLLECTION, levelId), {
      plays: increment(1),
    });
  } catch {
    // Non-blocking telemetry counter
  }
}

export async function deleteCommunityLevel(levelId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sign in with Google to delete your uploaded levels.');
  }
  try {
    await deleteDoc(doc(db, COMMUNITY_LEVELS_COLLECTION, levelId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COMMUNITY_LEVELS_COLLECTION}/${levelId}`);
  }
}

export function communityRecordToLevelConfig(rec: CommunityLevelRecord): LevelConfig {
  return {
    id: `comm-${rec.id}`,
    index: -1,
    planetId: rec.planetId,
    title: rec.title,
    rows: rec.rows,
    cols: rec.cols,
    tileTypes: rec.tileTypes,
    moves: rec.moves,
    parMoves: rec.parMoves,
    starThresholds: rec.starThresholds,
    objectives: rec.objectives,
    layout: rec.layout,
    boardDesignName: `By ${rec.creatorName}`,
    tutorialHint: rec.description || undefined,
    isCustom: true,
    isCommunity: true,
    creatorName: rec.creatorName,
    creatorUid: rec.creatorUid,
    creatorCode: rec.creatorCode,
  };
}
