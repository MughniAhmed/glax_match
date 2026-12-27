import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Award,
  CalendarDays,
  Check,
  Globe2,
  IdCard,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  Trophy,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS, computeCampaignPlanetMetrics } from '../game/achievements';
import { getAllWorlds } from '../game/galaxy';
import { generatePilotCode } from '../game/storage';
import { SaveData } from '../game/types';
import {
  OnlineLeaderboardRow,
  OnlinePilotStanding,
  fetchOnlineLeaderboard,
  fetchOnlinePilotStandings,
  syncOnlinePilotStats,
} from '../lib/onlineLeaderboard';
import {
  FriendshipRecord,
  acceptFriendRequest,
  fetchFriendsStandings,
  fetchFriendships,
  findPilotByCode,
  removeFriendship,
  sendFriendRequest,
} from '../lib/social';
import {
  PilotBadgeAvatar,
  PilotInspectTarget,
  PilotRankBadge,
  RankMedalBadge,
} from './PilotIdModal';
import { StarIcon } from './PlanetEmblem';

interface LeaderboardModalProps {
  save: SaveData;
  authUser: User | null;
  authReady: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onInspectPilot: (target: PilotInspectTarget | 'self') => void;
  onClose: () => void;
}

type ScopeMode = 'online' | 'local';
type OnlineTab = 'sectors' | 'daily' | 'pilots' | 'friends';
type LocalTab = 'sectors' | 'daily' | 'worlds';

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  save,
  authUser,
  authReady,
  onSignIn,
  onSignOut,
  onInspectPilot,
  onClose,
}) => {
  const [scope, setScope] = useState<ScopeMode>('online');
  const [onlineTab, setOnlineTab] = useState<OnlineTab>('sectors');
  const [localTab, setLocalTab] = useState<LocalTab>('sectors');

  const [sectorRows, setSectorRows] = useState<OnlineLeaderboardRow[]>([]);
  const [dailyRows, setDailyRows] = useState<OnlineLeaderboardRow[]>([]);
  const [pilotRows, setPilotRows] = useState<OnlinePilotStanding[]>([]);
  const [friendships, setFriendships] = useState<FriendshipRecord[]>([]);
  const [friendStandings, setFriendStandings] = useState<OnlinePilotStanding[]>([]);
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [friendBusy, setFriendBusy] = useState(false);

  const [loadingOnline, setLoadingOnline] = useState(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const [pilotMap, setPilotMap] = useState<Record<string, OnlinePilotStanding>>({});
  const myMetrics = useMemo(() => computeCampaignPlanetMetrics(save), [save]);
  const myValidBadgesCount = useMemo(
    () => ACHIEVEMENTS.filter((a) => Boolean(save.achievements?.[a.id])).length,
    [save.achievements],
  );

  const mergePilotMap = useCallback((rows: OnlinePilotStanding[]) => {
    setPilotMap((prev) => {
      const next = { ...prev };
      for (const p of rows) {
        if (p.ownerUid) next[p.ownerUid] = p;
      }
      return next;
    });
  }, []);

  const loadOnlineTab = useCallback(async (target: OnlineTab) => {
    setLoadingOnline(true);
    setOnlineError(null);
    try {
      if (target === 'sectors') {
        const [rows, pilots] = await Promise.all([
          fetchOnlineLeaderboard('sector', 25),
          fetchOnlinePilotStandings(50).catch(() => [] as OnlinePilotStanding[]),
        ]);
        setSectorRows(rows);
        if (pilots.length > 0) mergePilotMap(pilots);
      } else if (target === 'daily') {
        const [rows, pilots] = await Promise.all([
          fetchOnlineLeaderboard('daily-quest', 25),
          fetchOnlinePilotStandings(50).catch(() => [] as OnlinePilotStanding[]),
        ]);
        setDailyRows(rows);
        if (pilots.length > 0) mergePilotMap(pilots);
      } else if (target === 'pilots') {
        const rows = await fetchOnlinePilotStandings(25);
        setPilotRows(rows);
        mergePilotMap(rows);
      } else if (target === 'friends') {
        if (!authUser || !authUser.emailVerified) {
          setFriendships([]);
          setFriendStandings([]);
        } else {
          const list = await fetchFriendships(authUser.uid);
          setFriendships(list);
          const acceptedUids = list
            .filter((f) => f.status === 'accepted')
            .map((f) => (f.memberUids[0] === authUser.uid ? f.memberUids[1] : f.memberUids[0]));
          const standings = await fetchFriendsStandings([authUser.uid, ...acceptedUids]);
          setFriendStandings(standings);
          mergePilotMap(standings);
        }
      }
    } catch {
      setOnlineError('Could not reach the online leaderboard. Check your connection and try again.');
    } finally {
      setLoadingOnline(false);
    }
  }, [authUser, mergePilotMap]);

  useEffect(() => {
    if (scope === 'online') {
      void loadOnlineTab(onlineTab);
    }
  }, [scope, onlineTab, loadOnlineTab]);

  const handleSyncNow = async () => {
    if (!authUser) return;
    setAuthBusy(true);
    setSyncNotice(null);
    setOnlineError(null);
    try {
      const ok = await syncOnlinePilotStats(save);
      if (ok) {
        setSyncNotice('Pilot ID & standing synced online.');
        if (onlineTab === 'pilots' || onlineTab === 'friends') {
          await loadOnlineTab(onlineTab);
        }
      } else {
        setOnlineError('Please sign in with a verified Google account to post online.');
      }
    } catch {
      setOnlineError('Failed to sync your pilot standing. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignInClick = async () => {
    setAuthBusy(true);
    setOnlineError(null);
    try {
      await onSignIn();
      setSyncNotice('Connected to online leaderboard.');
    } catch {
      setOnlineError('Google sign-in was cancelled or blocked.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOutClick = async () => {
    setAuthBusy(true);
    setSyncNotice(null);
    try {
      await onSignOut();
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAddFriendByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser || !authUser.emailVerified) {
      setOnlineError('Sign in with Google first to add friends.');
      return;
    }
    const clean = friendCodeInput.trim().toUpperCase().replace(/\s+/g, '');
    if (!/^GLX-[A-Z0-9]{4,6}$/.test(clean)) {
      setOnlineError('Enter a valid Pilot ID code (example: GLX-7K2M9A).');
      return;
    }
    if (clean === save.pilotCode) {
      setOnlineError('That is your own Pilot ID code.');
      return;
    }
    setFriendBusy(true);
    setOnlineError(null);
    setSyncNotice(null);
    try {
      const found = await findPilotByCode(clean);
      if (!found) {
        setOnlineError(`No online pilot found for ${clean}. Ask them to press Sync Stats first.`);
        return;
      }
      await sendFriendRequest(
        { uid: authUser.uid, pilotName: save.pilotName, pilotCode: save.pilotCode },
        { uid: found.ownerUid, pilotName: found.pilotName, pilotCode: found.pilotCode },
      );
      setFriendCodeInput('');
      setSyncNotice(`Friend request sent to ${found.pilotName}!`);
      await loadOnlineTab('friends');
    } catch (err) {
      setOnlineError(err instanceof Error ? err.message : 'Could not send friend request.');
    } finally {
      setFriendBusy(false);
    }
  };

  const handleAcceptRequest = async (pairId: string) => {
    setFriendBusy(true);
    setOnlineError(null);
    try {
      await acceptFriendRequest(pairId);
      setSyncNotice('Friend request accepted!');
      await loadOnlineTab('friends');
    } catch {
      setOnlineError('Could not accept request. Please try again.');
    } finally {
      setFriendBusy(false);
    }
  };

  const handleRemoveFriendship = async (pairId: string) => {
    setFriendBusy(true);
    setOnlineError(null);
    try {
      await removeFriendship(pairId);
      await loadOnlineTab('friends');
    } catch {
      setOnlineError('Could not update friendship.');
    } finally {
      setFriendBusy(false);
    }
  };

  const incomingRequests = useMemo(
    () => friendships.filter((f) => f.status === 'pending' && f.recipientUid === authUser?.uid),
    [friendships, authUser?.uid],
  );
  const outgoingRequests = useMemo(
    () => friendships.filter((f) => f.status === 'pending' && f.requesterUid === authUser?.uid),
    [friendships, authUser?.uid],
  );

  const topSectorRuns = useMemo(
    () =>
      save.leaderboard
        .filter((e) => e.mode === 'sector')
        .sort((a, b) => b.score - a.score)
        .slice(0, 15),
    [save.leaderboard],
  );

  const topDailyRuns = useMemo(
    () =>
      save.leaderboard
        .filter((e) => e.mode === 'daily-quest' || e.mode === 'daily-math')
        .sort((a, b) => b.score - a.score || b.recordedAt - a.recordedAt)
        .slice(0, 15),
    [save.leaderboard],
  );

  const worldBests = useMemo(() => {
    const out: Array<{ id: string; label: string; score: number; stars: number; movesUsed: number }> = [];
    const customIds = new Set(save.customLevels.map((l) => l.id));
    const worlds = getAllWorlds();
    const levelMap = new Map<string, { label: string }>();
    for (const w of worlds) {
      for (const s of w.sectors) {
        levelMap.set(s.id, {
          label: w.isClassic ? `${w.name} · ${s.title}` : `#${w.worldNumber} ${w.name}`,
        });
      }
    }
    for (const [id, rec] of Object.entries(save.records)) {
      if (customIds.has(id) || !rec) continue;
      out.push({
        id,
        label: levelMap.get(id)?.label ?? id,
        score: rec.bestScore,
        stars: rec.stars,
        movesUsed: rec.bestMovesUsed,
      });
    }
    return out.sort((a, b) => b.score - a.score).slice(0, 15);
  }, [save.records, save.customLevels]);

  const buildTargetForRun = (entry: OnlineLeaderboardRow): PilotInspectTarget => {
    const prof = pilotMap[entry.ownerUid];
    return {
      uid: entry.ownerUid,
      pilotName: prof?.pilotName ?? entry.pilotName,
      pilotCode: prof?.pilotCode || generatePilotCode(entry.ownerUid),
      statusMessage: prof?.statusMessage,
      featuredBadgeId: prof?.featuredBadgeId,
      totalStars: prof?.totalStars,
      clearedSectors: prof?.clearedSectors,
      bestScore: prof?.bestScore,
      badgesUnlocked: prof?.badgesUnlocked,
    };
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 short:p-2"
      style={{ backgroundColor: 'rgba(6, 10, 24, 0.82)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Leaderboard"
    >
      <div className="relative w-full max-w-xl max-h-[92dvh] short:max-h-[94dvh] rounded-2xl bg-[#111a36] border border-[#f4efe6]/20 shadow-[0_24px_64px_rgba(0,0,0,0.68)] p-5 short:p-3.5 sm:p-6 text-[#f4efe6] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3 short:mb-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 short:w-8 short:h-8 rounded-xl bg-[#1b2750] border border-[#f5be58]/40 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5 short:w-4 short:h-4 text-[#ffd670]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-2xl short:text-lg tracking-tight leading-tight">
                Leaderboard
              </h2>
              <p className="text-xs short:text-[11px] text-[#e8dfcf]/65">
                {scope === 'online'
                  ? 'Tap any pilot to view their ID, badge, and status'
                  : 'Your saved expedition records on this device'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {scope === 'online' && (
              <button
                type="button"
                onClick={() => void loadOnlineTab(onlineTab)}
                disabled={loadingOnline}
                aria-label="Refresh online leaderboard"
                className="w-10 h-10 short:w-8 short:h-8 rounded-xl short:rounded-lg flex items-center justify-center bg-[#182448] border border-[#f4efe6]/18 hover:border-[#f5be58] cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${loadingOnline ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Leaderboard"
              className="w-10 h-10 short:w-8 short:h-8 rounded-xl short:rounded-lg flex items-center justify-center bg-[#182448] border border-[#f4efe6]/18 hover:border-[#f5be58] cursor-pointer"
            >
              <X className="w-5 h-5 short:w-4 short:h-4" />
            </button>
          </div>
        </div>

        {/* Scope Switcher: Online vs Local */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0b1126] border border-[#f4efe6]/12 mb-2.5 short:mb-1.5 shrink-0">
          <button
            type="button"
            data-testid="lb-scope-online"
            onClick={() => setScope('online')}
            className={`py-2 short:py-1 px-3 rounded-lg text-xs sm:text-sm short:text-xs font-display font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              scope === 'online'
                ? 'bg-[#f5be58] text-[#171108]'
                : 'text-[#e8dfcf]/75 hover:text-white'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5" />
            <span>Online Global</span>
          </button>
          <button
            type="button"
            data-testid="lb-scope-local"
            onClick={() => setScope('local')}
            className={`py-2 short:py-1 px-3 rounded-lg text-xs sm:text-sm short:text-xs font-display font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              scope === 'local'
                ? 'bg-[#f5be58] text-[#171108]'
                : 'text-[#e8dfcf]/75 hover:text-white'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Local Records</span>
          </button>
        </div>

        {/* Pilot ID Bar & Auth */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 short:py-1 rounded-xl bg-[#0b1126] border border-[#f4efe6]/12 mb-2.5 short:mb-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onInspectPilot('self')}
            className="flex items-center gap-2 min-w-0 hover:opacity-90 cursor-pointer text-left"
          >
            <PilotBadgeAvatar badgeId={save.featuredBadgeId} className="w-8 h-8 short:w-7 short:h-7" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-xs sm:text-sm font-display font-bold text-[#ffd670] truncate leading-tight">
                  {save.pilotName || 'Explorer'}
                </span>
                <PilotRankBadge
                  totalStars={myMetrics.totalStars}
                  badgesUnlocked={myValidBadgesCount}
                  compact
                />
              </div>
              <div className="text-[10px] font-mono text-[#bae6fd]/85 leading-tight mt-0.5">
                {save.pilotCode}
              </div>
            </div>
            <IdCard className="w-3.5 h-3.5 text-[#e8dfcf]/55 ml-1 shrink-0" />
          </button>

          {scope === 'online' && authReady && (
            authUser ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="lb-sync-btn"
                  disabled={authBusy}
                  onClick={() => void handleSyncNow()}
                  className="px-2.5 py-1 rounded-lg bg-[#182448] border border-[#38bdf8]/40 hover:border-[#38bdf8] text-xs font-medium text-[#bae6fd] flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <Upload className="w-3 h-3" />
                  <span>Sync Stats</span>
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handleSignOutClick()}
                  aria-label="Sign out"
                  className="w-7 h-7 rounded-lg bg-[#182448] border border-[#f4efe6]/18 hover:border-rose-400/60 flex items-center justify-center cursor-pointer text-[#e8dfcf]/75 hover:text-rose-300"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-testid="lb-signin-btn"
                disabled={authBusy}
                onClick={() => void handleSignInClick()}
                className="px-3 py-1 rounded-lg bg-[#f5be58] text-[#171108] hover:bg-[#ffd670] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign in to Post</span>
              </button>
            )
          )}
        </div>

        {/* Sub-tabs */}
        {scope === 'online' ? (
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#0b1126] border border-[#f4efe6]/12 mb-2.5 short:mb-1.5 shrink-0">
            {(
              [
                { id: 'sectors', label: 'Top Runs' },
                { id: 'daily', label: 'Daily' },
                { id: 'pilots', label: 'Top Pilots' },
                { id: 'friends', label: 'Friends' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                data-testid={`lb-online-tab-${t.id}`}
                onClick={() => setOnlineTab(t.id)}
                className={`py-1.5 px-1.5 rounded-lg text-[11px] sm:text-xs font-medium transition-colors cursor-pointer whitespace-nowrap relative ${
                  onlineTab === t.id
                    ? 'bg-[#1f2e5d] text-[#ffd670] border border-[#f5be58]/40'
                    : 'text-[#e8dfcf]/75 hover:text-white border border-transparent'
                }`}
              >
                {t.label}
                {t.id === 'friends' && incomingRequests.length > 0 && (
                  <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 align-middle" />
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0b1126] border border-[#f4efe6]/12 mb-2.5 short:mb-1.5 shrink-0">
            {(
              [
                { id: 'sectors', label: 'Top Runs' },
                { id: 'daily', label: 'Daily Quest' },
                { id: 'worlds', label: 'World Bests' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setLocalTab(t.id)}
                className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  localTab === t.id
                    ? 'bg-[#1f2e5d] text-[#ffd670] border border-[#f5be58]/40'
                    : 'text-[#e8dfcf]/75 hover:text-white border border-transparent'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* Inline notices */}
        {syncNotice && scope === 'online' && (
          <div className="mb-2 px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-400/35 text-xs text-emerald-200 shrink-0">
            {syncNotice}
          </div>
        )}
        {onlineError && scope === 'online' && (
          <div className="mb-2 px-3 py-1.5 rounded-lg bg-rose-950/60 border border-rose-400/35 text-xs text-rose-200 shrink-0">
            {onlineError}
          </div>
        )}

        {/* Ranked List */}
        <div className="flex-1 overflow-y-auto cosmic-scroll space-y-2 pr-1 min-h-[180px] short:min-h-[84px]">
          {scope === 'online' && loadingOnline ? (
            <div className="rounded-xl border border-[#f4efe6]/12 bg-[#0b1126] p-8 short:p-3 text-center flex flex-col items-center gap-2 short:gap-1 text-[#e8dfcf]/75">
              <Loader2 className="w-6 h-6 short:w-5 short:h-5 animate-spin text-[#ffd670]" />
              <p className="text-xs">Loading live rankings…</p>
            </div>
          ) : scope === 'online' && onlineTab === 'sectors' ? (
            sectorRows.length === 0 ? (
              <div className="rounded-xl border border-[#f4efe6]/12 bg-[#0b1126] p-8 short:p-3 text-center flex flex-col items-center gap-2 short:gap-1">
                <Globe2 className="w-7 h-7 short:w-5 short:h-5 text-[#38bdf8]/80" />
                <p className="text-sm short:text-xs font-semibold text-[#f4efe6]">No global runs posted yet</p>
                <p className="text-xs short:text-[11px] text-[#e8dfcf]/65 max-w-xs">
                  Sign in with Google and clear any sector to claim the #1 spot on the global board.
                </p>
              </div>
            ) : (
              sectorRows.map((entry, idx) => {
                const isMe = authUser?.uid === entry.ownerUid;
                const prof = pilotMap[entry.ownerUid];
                const shownCode = prof?.pilotCode || generatePilotCode(entry.ownerUid);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() =>
                      onInspectPilot(isMe ? 'self' : buildTargetForRun(entry))
                    }
                    className={`w-full text-left flex items-center gap-2.5 px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                      isMe
                        ? 'bg-[#1c2c5a] border-[#f5be58]/50 hover:border-[#ffd670]'
                        : 'bg-[#162144] border-[#f4efe6]/12 hover:border-[#38bdf8]/50'
                    }`}
                  >
                    <RankMedalBadge rank={idx + 1} />
                    <PilotBadgeAvatar badgeId={isMe ? save.featuredBadgeId : prof?.featuredBadgeId} className="w-8 h-8" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm font-display font-bold text-[#f4efe6] truncate">
                          {entry.pilotName}
                        </span>
                        {isMe && <span className="text-[10px] font-sans font-semibold text-[#ffd670] shrink-0">(You)</span>}
                        <span className="text-[10px] font-mono text-[#bae6fd]/75 shrink-0 hidden sm:inline">
                          {shownCode}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#e8dfcf]/65 truncate tabular-nums">
                        {entry.label} · {entry.dateKey} · {entry.movesUsed} moves
                      </div>
                    </div>
                    <div className="flex flex-col items-end shrink-0">
                      <span className="font-display font-bold text-sm text-[#ffd670] tabular-nums">
                        {entry.score.toLocaleString()}
                      </span>
                      <div className="flex gap-0.5 mt-0.5">
                        {[1, 2, 3].map((s) => (
                          <StarIcon key={s} filled={entry.stars >= s} className="w-3 h-3" />
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })
            )
          ) : scope === 'online' && onlineTab === 'daily' ? (
            dailyRows.length === 0 ? (
              <div className="rounded-xl border border-[#f4efe6]/12 bg-[#0b1126] p-8 short:p-3 text-center flex flex-col items-center gap-2 short:gap-1">
                <CalendarDays className="w-7 h-7 short:w-5 short:h-5 text-[#38bdf8]/85" />
                <p className="text-sm short:text-xs font-semibold text-[#f4efe6]">No global Daily Quest runs yet</p>
                <p className="text-xs short:text-[11px] text-[#e8dfcf]/65 max-w-xs">
                  Beat today’s one-attempt Daily Mission while signed in to post your score globally.
                </p>
              </div>
            ) : (
              dailyRows.map((entry, idx) => {
                const isMe = authUser?.uid === entry.ownerUid;
                const prof = pilotMap[entry.ownerUid];
                const shownCode = prof?.pilotCode || generatePilotCode(entry.ownerUid);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() =>
                      onInspectPilot(isMe ? 'self' : buildTargetForRun(entry))
                    }
                    className={`w-full text-left flex items-center gap-2.5 px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                      isMe
                        ? 'bg-[#1c2c5a] border-[#f5be58]/50 hover:border-[#ffd670]'
                        : 'bg-[#162144] border-[#f4efe6]/12 hover:border-[#38bdf8]/50'
                    }`}
                  >
                    <RankMedalBadge rank={idx + 1} />
                    <PilotBadgeAvatar badgeId={isMe ? save.featuredBadgeId : prof?.featuredBadgeId} className="w-8 h-8" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm font-display font-bold text-[#f4efe6] truncate">
                          {entry.pilotName}
                        </span>
                        {isMe && <span className="text-[10px] font-sans font-semibold text-[#ffd670] shrink-0">(You)</span>}
                        <span className="text-[10px] font-mono text-[#bae6fd]/75 shrink-0 hidden sm:inline">
                          {shownCode}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#e8dfcf]/65 truncate tabular-nums">
                        {entry.label} · {entry.dateKey} · {entry.movesUsed} moves
                      </div>
                    </div>
                    <div className="flex flex-col items-end shrink-0">
                      <span className="font-display font-bold text-sm text-[#ffd670] tabular-nums">
                        {entry.score.toLocaleString()}
                      </span>
                      <div className="flex gap-0.5 mt-0.5">
                        {[1, 2, 3].map((s) => (
                          <StarIcon key={s} filled={entry.stars >= s} className="w-3 h-3" />
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })
            )
          ) : scope === 'online' && onlineTab === 'pilots' ? (
            pilotRows.length === 0 ? (
              <div className="rounded-xl border border-[#f4efe6]/12 bg-[#0b1126] p-8 short:p-3 text-center flex flex-col items-center gap-2 short:gap-1">
                <Users className="w-7 h-7 short:w-5 short:h-5 text-[#f5be58]/80" />
                <p className="text-sm short:text-xs font-semibold text-[#f4efe6]">No pilots ranked yet</p>
                <p className="text-xs short:text-[11px] text-[#e8dfcf]/65 max-w-xs">
                  Sign in with Google and press Sync Stats to appear on the Top Pilots board.
                </p>
              </div>
            ) : (
              pilotRows.map((pilot, idx) => {
                const isMe = authUser?.uid === pilot.ownerUid;
                return (
                  <button
                    key={pilot.id}
                    type="button"
                    onClick={() =>
                      onInspectPilot(
                        isMe
                          ? 'self'
                          : {
                              uid: pilot.ownerUid,
                              pilotName: pilot.pilotName,
                              pilotCode: pilot.pilotCode,
                              statusMessage: pilot.statusMessage,
                              featuredBadgeId: pilot.featuredBadgeId,
                              totalStars: pilot.totalStars,
                              clearedSectors: pilot.clearedSectors,
                              bestScore: pilot.bestScore,
                              badgesUnlocked: pilot.badgesUnlocked,
                            },
                      )
                    }
                    className={`w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                      isMe
                        ? 'bg-[#1c2c5a] border-[#f5be58]/50 hover:border-[#ffd670]'
                        : 'bg-[#162144] border-[#f4efe6]/12 hover:border-[#38bdf8]/50'
                    }`}
                  >
                    <RankMedalBadge rank={idx + 1} />
                    <PilotBadgeAvatar badgeId={pilot.featuredBadgeId} className="w-9 h-9" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                        <span className="text-sm font-display font-bold text-[#f4efe6] truncate">
                          {pilot.pilotName}
                        </span>
                        {isMe && <span className="text-[10px] font-semibold text-[#ffd670] shrink-0">(You)</span>}
                        <PilotRankBadge
                          totalStars={pilot.totalStars}
                          badgesUnlocked={pilot.badgesUnlocked}
                          compact
                        />
                        {pilot.pilotCode && (
                          <span className="text-[10px] font-mono text-[#bae6fd]/75 shrink-0 hidden sm:inline">
                            {pilot.pilotCode}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#e8dfcf]/65 truncate italic">
                        {pilot.statusMessage?.trim()
                          ? pilot.statusMessage
                          : `${pilot.clearedSectors} sectors · ${pilot.badgesUnlocked}/${ACHIEVEMENTS.length} badges`}
                      </div>
                    </div>
                    <div className="flex flex-col items-end shrink-0 tabular-nums">
                      <div className="flex items-center gap-1 font-display font-bold text-sm text-[#ffd670]">
                        <StarIcon filled className="w-3.5 h-3.5" />
                        <span>{pilot.totalStars.toLocaleString()}</span>
                      </div>
                      <div className="text-[10px] text-[#e8dfcf]/55">
                        {pilot.badgesUnlocked} badges
                      </div>
                    </div>
                  </button>
                );
              })
            )
          ) : scope === 'online' && onlineTab === 'friends' ? (
            !authUser ? (
              <div className="rounded-xl border border-[#f4efe6]/12 bg-[#0b1126] p-6 short:p-3 text-center flex flex-col items-center gap-2.5">
                <UserPlus className="w-7 h-7 text-[#f5be58]" />
                <p className="text-sm font-display font-bold text-[#f4efe6]">Compete with Friends</p>
                <p className="text-xs text-[#e8dfcf]/68 max-w-xs">
                  Sign in with Google to add friends by Pilot ID code, accept requests, and race on your private squad leaderboard.
                </p>
                <button
                  type="button"
                  onClick={() => void handleSignInClick()}
                  className="px-4 py-2 rounded-xl bg-[#f5be58] text-[#171108] font-display font-bold text-xs hover:bg-[#ffd670] cursor-pointer"
                >
                  Sign in with Google
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Add Friend by Code */}
                <form
                  onSubmit={(e) => void handleAddFriendByCode(e)}
                  className="flex items-center gap-2 p-2 rounded-xl bg-[#0b1126] border border-[#f4efe6]/15"
                >
                  <Search className="w-4 h-4 text-[#e8dfcf]/55 ml-1.5 shrink-0" />
                  <input
                    type="text"
                    value={friendCodeInput}
                    onChange={(e) => setFriendCodeInput(e.target.value.toUpperCase())}
                    placeholder="Enter Pilot ID (e.g. GLX-7K2M9A)"
                    maxLength={10}
                    data-testid="friend-code-input"
                    className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm font-mono text-[#f4efe6] placeholder:text-[#e8dfcf]/40 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={friendBusy}
                    data-testid="friend-add-btn"
                    className="px-3 py-1.5 rounded-lg bg-[#f5be58] text-[#171108] font-display font-bold text-xs hover:bg-[#ffd670] cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    Add
                  </button>
                </form>

                {/* Pending Incoming Requests */}
                {incomingRequests.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] uppercase tracking-wider text-emerald-300 font-semibold px-1">
                      Incoming Requests ({incomingRequests.length})
                    </div>
                    {incomingRequests.map((req) => (
                      <div
                        key={req.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-950/35 border border-emerald-400/30"
                      >
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-display font-bold truncate">
                            {req.requesterName}
                          </div>
                          <div className="text-[10px] font-mono text-[#bae6fd]/80">
                            {req.requesterCode}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={friendBusy}
                            onClick={() => void handleAcceptRequest(req.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-400 text-emerald-950 font-display font-bold text-xs flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            <span>Accept</span>
                          </button>
                          <button
                            type="button"
                            disabled={friendBusy}
                            onClick={() => void handleRemoveFriendship(req.id)}
                            className="px-2.5 py-1 rounded-lg bg-[#182448] border border-[#f4efe6]/18 text-xs cursor-pointer"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Pending Outgoing */}
                {outgoingRequests.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] uppercase tracking-wider text-[#e8dfcf]/55 font-semibold px-1">
                      Sent Requests ({outgoingRequests.length})
                    </div>
                    {outgoingRequests.map((req) => (
                      <div
                        key={req.id}
                        className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#0b1126] border border-[#f4efe6]/10"
                      >
                        <div className="min-w-0 text-xs">
                          <span className="font-semibold text-[#f4efe6]">{req.recipientName}</span>{' '}
                          <span className="font-mono text-[#bae6fd]/70">{req.recipientCode}</span>
                        </div>
                        <button
                          type="button"
                          disabled={friendBusy}
                          onClick={() => void handleRemoveFriendship(req.id)}
                          className="text-[11px] text-[#e8dfcf]/60 hover:text-rose-300 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Squad Standings */}
                <div className="space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wider text-[#e8dfcf]/55 font-semibold px-1">
                    Friends Leaderboard
                  </div>
                  {friendStandings.length <= 1 ? (
                    <div className="rounded-xl border border-[#f4efe6]/10 bg-[#0b1126] p-4 text-center text-xs text-[#e8dfcf]/65">
                      Share your code <span className="font-mono text-[#bae6fd]">{save.pilotCode}</span> or enter a friend’s code above to compare stars and best scores!
                    </div>
                  ) : (
                    friendStandings.map((pilot, idx) => {
                      const isMe = authUser.uid === pilot.ownerUid;
                      return (
                        <button
                          key={pilot.id}
                          type="button"
                          onClick={() =>
                            onInspectPilot(
                              isMe
                                ? 'self'
                                : {
                                    uid: pilot.ownerUid,
                                    pilotName: pilot.pilotName,
                                    pilotCode: pilot.pilotCode,
                                    statusMessage: pilot.statusMessage,
                                    featuredBadgeId: pilot.featuredBadgeId,
                                    totalStars: pilot.totalStars,
                                    clearedSectors: pilot.clearedSectors,
                                    bestScore: pilot.bestScore,
                                    badgesUnlocked: pilot.badgesUnlocked,
                                  },
                            )
                          }
                          className={`w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                            isMe
                              ? 'bg-[#1c2c5a] border-[#f5be58]/50'
                              : 'bg-[#162144] border-[#f4efe6]/12 hover:border-[#38bdf8]/50'
                          }`}
                        >
                          <RankMedalBadge rank={idx + 1} />
                          <PilotBadgeAvatar badgeId={pilot.featuredBadgeId} className="w-9 h-9" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                              <span className="text-sm font-display font-bold text-[#f4efe6] truncate">
                                {pilot.pilotName}
                              </span>
                              {isMe && <span className="text-[10px] font-sans text-[#ffd670] shrink-0">(You)</span>}
                              <PilotRankBadge
                                totalStars={pilot.totalStars}
                                badgesUnlocked={pilot.badgesUnlocked}
                                compact
                              />
                            </div>
                            <div className="text-[11px] text-[#e8dfcf]/65 truncate italic">
                              {pilot.statusMessage?.trim() || `${pilot.clearedSectors} sectors · Best ${pilot.bestScore.toLocaleString()}`}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 font-display font-bold text-sm text-[#ffd670] tabular-nums shrink-0">
                            <StarIcon filled className="w-3.5 h-3.5" />
                            <span>{pilot.totalStars.toLocaleString()}</span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )
          ) : localTab === 'sectors' ? (
            topSectorRuns.length === 0 ? (
              <div className="rounded-xl border border-[#f4efe6]/12 bg-[#0b1126] p-8 short:p-3 text-center flex flex-col items-center gap-2 short:gap-1">
                <Award className="w-7 h-7 short:w-5 short:h-5 text-[#f5be58]/80" />
                <p className="text-sm short:text-xs font-semibold text-[#f4efe6]">No cleared runs yet</p>
                <p className="text-xs short:text-[11px] text-[#e8dfcf]/65">
                  Clear any planet sector to record your score on this device.
                </p>
              </div>
            ) : (
              topSectorRuns.map((entry, idx) => (
                <div
                  key={entry.id}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#162144] border border-[#f4efe6]/12"
                >
                  <RankMedalBadge rank={idx + 1} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-display font-bold text-[#f4efe6] truncate">
                      {entry.pilotName}{' '}
                      <span className="text-xs font-sans font-normal text-[#e8dfcf]/60">· {entry.label}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[#e8dfcf]/65 tabular-nums">
                      <span>{entry.dateKey}</span>
                      {typeof entry.movesUsed === 'number' && <span>· {entry.movesUsed} moves</span>}
                    </div>
                  </div>
                  <div className="flex flex-col items-end shrink-0">
                    <span className="font-display font-bold text-sm text-[#ffd670] tabular-nums">
                      {entry.score.toLocaleString()}
                    </span>
                    {typeof entry.stars === 'number' && (
                      <div className="flex gap-0.5 mt-0.5">
                        {[1, 2, 3].map((s) => (
                          <StarIcon key={s} filled={(entry.stars ?? 0) >= s} className="w-3 h-3" />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )
          ) : localTab === 'daily' ? (
            topDailyRuns.length === 0 ? (
              <div className="rounded-xl border border-[#f4efe6]/12 bg-[#0b1126] p-8 short:p-3 text-center flex flex-col items-center gap-2 short:gap-1">
                <CalendarDays className="w-7 h-7 short:w-5 short:h-5 text-[#38bdf8]/85" />
                <p className="text-sm short:text-xs font-semibold text-[#f4efe6]">No Daily Quest runs yet</p>
                <p className="text-xs short:text-[11px] text-[#e8dfcf]/65">
                  Launch today’s once-per-day mission to log your score, stars, and streak.
                </p>
              </div>
            ) : (
              topDailyRuns.map((entry, idx) => (
                <div
                  key={entry.id}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#162144] border border-[#f4efe6]/12"
                >
                  <RankMedalBadge rank={idx + 1} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-display font-bold text-[#f4efe6] truncate">
                      {entry.pilotName}{' '}
                      <span className="text-xs font-sans font-normal text-[#e8dfcf]/60">· {entry.label}</span>
                    </div>
                    <div className="text-[11px] text-[#e8dfcf]/65 tabular-nums">
                      {entry.dateKey}
                      {typeof entry.movesUsed === 'number'
                        ? ` · ${entry.movesUsed} moves`
                        : typeof entry.correctCount === 'number'
                          ? ` · ${entry.correctCount}/${entry.totalQuestions} correct`
                          : ''}
                    </div>
                  </div>
                  <div className="flex flex-col items-end shrink-0">
                    <span className="font-display font-bold text-sm text-[#ffd670] tabular-nums">
                      {entry.score.toLocaleString()}
                    </span>
                    {typeof entry.stars === 'number' && entry.stars > 0 && (
                      <div className="flex gap-0.5 mt-0.5">
                        {[1, 2, 3].map((s) => (
                          <StarIcon key={s} filled={(entry.stars ?? 0) >= s} className="w-3 h-3" />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )
          ) : worldBests.length === 0 ? (
            <div className="rounded-xl border border-[#f4efe6]/12 bg-[#0b1126] p-8 short:p-3 text-center flex flex-col items-center gap-2 short:gap-1">
              <Trophy className="w-7 h-7 short:w-5 short:h-5 text-[#f5be58]/80" />
              <p className="text-sm short:text-xs font-semibold text-[#f4efe6]">No planet bests recorded</p>
              <p className="text-xs short:text-[11px] text-[#e8dfcf]/65">
                Each planet you conquer adds your personal best score and star rating here.
              </p>
            </div>
          ) : (
            worldBests.map((rec, idx) => (
              <div
                key={rec.id}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#162144] border border-[#f4efe6]/12"
              >
                <RankMedalBadge rank={idx + 1} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-display font-bold text-[#f4efe6] truncate">
                    {rec.label}
                  </div>
                  <div className="text-[11px] text-[#e8dfcf]/65 tabular-nums">
                    Best {rec.movesUsed} moves
                  </div>
                </div>
                <div className="flex flex-col items-end shrink-0">
                  <span className="font-display font-bold text-sm text-[#ffd670] tabular-nums">
                    {rec.score.toLocaleString()}
                  </span>
                  <div className="flex gap-0.5 mt-0.5">
                    {[1, 2, 3].map((s) => (
                      <StarIcon key={s} filled={rec.stars >= s} className="w-3 h-3" />
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 short:py-1.5 rounded-xl bg-[#f5be58] text-[#171108] font-display font-bold text-sm hover:bg-[#ffd670] cursor-pointer mt-3 short:mt-2 shrink-0"
        >
          Close
        </button>
      </div>
    </div>
  );
};
