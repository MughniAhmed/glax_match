import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Copy,
  Loader2,
  Rocket,
  ShieldCheck,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  AchievementDefinition,
  computeCampaignPlanetMetrics,
  getAchievementViews,
  getPilotRank,
  isValidAchievementId,
} from '../game/achievements';
import { generatePilotCode } from '../game/storage';
import { SaveData } from '../game/types';
import { OnlinePilotStanding } from '../lib/onlineLeaderboard';
import {
  FriendshipRecord,
  acceptFriendRequest,
  fetchFriendships,
  fetchPilotProfile,
  removeFriendship,
  sendFriendRequest,
} from '../lib/social';
import { CosmicBadgeIcon } from './CosmicBadgeIcon';
import { StarIcon } from './PlanetEmblem';

export const PilotBadgeAvatar: React.FC<{
  badgeId?: string;
  className?: string;
}> = ({ badgeId, className = 'w-11 h-11' }) => {
  const def = useMemo<AchievementDefinition | undefined>(
    () =>
      badgeId && isValidAchievementId(badgeId)
        ? ACHIEVEMENTS.find((a) => a.id === badgeId)
        : undefined,
    [badgeId],
  );
  if (!def) {
    return (
      <div
        className={`${className} rounded-xl bg-gradient-to-br from-[#1f2e5d] to-[#0f1733] border border-[#f5be58]/40 flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <Rocket className="w-[52%] h-[52%] text-[#ffd670]" />
      </div>
    );
  }
  return (
    <CosmicBadgeIcon
      id={def.id}
      tier={def.tier}
      accentHex={def.accentHex}
      secondaryHex={def.secondaryHex}
      unlocked
      className={`${className} shrink-0`}
    />
  );
};

export const RankMedalBadge: React.FC<{
  rank: number;
  size?: 'sm' | 'md';
}> = ({ rank, size = 'md' }) => {
  const dim = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  if (rank === 1 || rank === 2 || rank === 3) {
    const palette =
      rank === 1
        ? { rim: '#f5be58', rimDark: '#b45309', face: '#3a2a0a', text: '#fef08a', accent: '#ffd670' }
        : rank === 2
          ? { rim: '#e2e8f0', rimDark: '#64748b', face: '#1e293b', text: '#f8fafc', accent: '#cbd5e1' }
          : { rim: '#f59e0b', rimDark: '#78350f', face: '#2b1a0c', text: '#fed7aa', accent: '#fb923c' };
    const gradId = `rank-hex-${rank}-${size}`;
    return (
      <div
        className={`${dim} relative shrink-0 flex items-center justify-center`}
        aria-label={`Rank ${rank}`}
        data-testid={`rank-medal-${rank}`}
      >
        <svg viewBox="0 0 36 36" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={palette.rim} />
              <stop offset="100%" stopColor={palette.rimDark} />
            </linearGradient>
          </defs>
          <polygon
            points="18,2 32,10 32,26 18,34 4,26 4,10"
            fill={`url(#${gradId})`}
            stroke="#080d1e"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <polygon
            points="18,5.5 29,11.8 29,24.2 18,30.5 7,24.2 7,11.8"
            fill={palette.face}
          />
          {rank === 1 && (
            <path
              d="M12.5 11.5 L15 9 L18 11 L21 9 L23.5 11.5 L22.2 13.5 H13.8 Z"
              fill={palette.accent}
            />
          )}
          {rank === 2 && (
            <circle cx="18" cy="10.8" r="2" fill={palette.accent} />
          )}
          {rank === 3 && (
            <path d="M14.5 12 L18 9.2 L21.5 12" fill="none" stroke={palette.accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          )}
          <text
            x="18"
            y={rank === 1 ? '25' : '24.5'}
            textAnchor="middle"
            fill={palette.text}
            fontSize="13.5"
            fontWeight="800"
            fontFamily="var(--font-display), sans-serif"
          >
            {rank}
          </text>
        </svg>
      </div>
    );
  }
  return (
    <div
      className={`${dim} rounded-lg bg-[#1a264d] border border-[#f4efe6]/14 text-[#e8dfcf]/85 font-display font-bold text-xs flex items-center justify-center shrink-0 tabular-nums`}
      aria-label={`Rank ${rank}`}
    >
      #{rank}
    </div>
  );
};

export const PilotRankBadge: React.FC<{
  totalStars: number;
  badgesUnlocked: number;
  compact?: boolean;
}> = ({ totalStars, badgesUnlocked, compact = false }) => {
  const rank = useMemo(
    () => getPilotRank(totalStars, badgesUnlocked),
    [totalStars, badgesUnlocked],
  );
  return (
    <span
      data-testid="pilot-rank-badge"
      className={`inline-flex items-center gap-1 rounded-md border font-display font-bold whitespace-nowrap shrink-0 ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      }`}
      style={{
        color: rank.colorHex,
        borderColor: rank.ringHex,
        backgroundColor: rank.bgHex,
      }}
      title={`Rank Tier ${rank.tierNumber}/6 · ${rank.title}`}
    >
      <svg viewBox="0 0 16 16" className={compact ? 'w-2.5 h-2.5 shrink-0' : 'w-3 h-3 shrink-0'} aria-hidden="true">
        <polygon
          points="8,1 14,4.5 14,11.5 8,15 2,11.5 2,4.5"
          fill={rank.ringHex}
          stroke="#080d1e"
          strokeWidth="1"
        />
        <text
          x="8"
          y="10.8"
          textAnchor="middle"
          fill="#0b1126"
          fontSize="7.5"
          fontWeight="900"
        >
          {rank.tierNumber}
        </text>
      </svg>
      <span>{rank.title}</span>
    </span>
  );
};

export interface PilotInspectTarget {
  uid: string;
  pilotName: string;
  pilotCode?: string;
  statusMessage?: string;
  featuredBadgeId?: string;
  totalStars?: number;
  clearedSectors?: number;
  bestScore?: number;
  badgesUnlocked?: number;
}

interface PilotIdModalProps {
  save: SaveData;
  authUser: User | null;
  target: PilotInspectTarget | 'self';
  onUpdateProfile: (patch: {
    pilotName?: string;
    statusMessage?: string;
    featuredBadgeId?: string;
  }) => Promise<void> | void;
  onSignIn: () => Promise<void>;
  onFriendshipChanged?: () => void;
  onClose: () => void;
}

export const PilotIdModal: React.FC<PilotIdModalProps> = ({
  save,
  authUser,
  target,
  onUpdateProfile,
  onSignIn,
  onFriendshipChanged,
  onClose,
}) => {
  const otherTarget = target === 'self' ? null : target;
  const isSelf = otherTarget === null || (authUser !== null && otherTarget.uid === authUser.uid);

  const [draftName, setDraftName] = useState(save.pilotName || 'Explorer');
  const [draftStatus, setDraftStatus] = useState(save.statusMessage || '');
  const [draftBadge, setDraftBadge] = useState(
    isValidAchievementId(save.featuredBadgeId) ? save.featuredBadgeId : '',
  );
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [remoteProfile, setRemoteProfile] = useState<OnlinePilotStanding | null>(null);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [friendship, setFriendship] = useState<FriendshipRecord | null>(null);
  const [friendBusy, setFriendBusy] = useState(false);

  const myMetrics = useMemo(() => computeCampaignPlanetMetrics(save), [save]);
  const myViews = useMemo(() => getAchievementViews(save), [save]);
  const unlockedBadges = useMemo(() => myViews.filter((v) => v.unlocked), [myViews]);
  const unlockedIds = useMemo(
    () => new Set<string>(unlockedBadges.map((v) => v.def.id)),
    [unlockedBadges],
  );
  const myBestScore = useMemo(() => {
    let best = save.stats?.bestLevelScore ?? 0;
    for (const r of Object.values(save.records)) {
      if (r && r.bestScore > best) best = r.bestScore;
    }
    return best;
  }, [save]);

  useEffect(() => {
    if (isSelf) {
      setDraftName(save.pilotName || 'Explorer');
      setDraftStatus(save.statusMessage || '');
      const valid =
        isValidAchievementId(save.featuredBadgeId) && unlockedIds.has(save.featuredBadgeId)
          ? save.featuredBadgeId
          : '';
      setDraftBadge(valid);
    }
    setNotice(null);
    setError(null);
  }, [isSelf, otherTarget?.uid, save.pilotName, save.statusMessage, save.featuredBadgeId, unlockedIds]);

  useEffect(() => {
    if (isSelf || !otherTarget) return;
    let active = true;
    setLoadingRemote(true);
    setRemoteProfile(null);
    setError(null);
    Promise.all([
      fetchPilotProfile(otherTarget.uid).catch(() => null),
      authUser?.uid ? fetchFriendships(authUser.uid).catch(() => []) : Promise.resolve([]),
    ])
      .then(([prof, list]) => {
        if (!active) return;
        if (prof) setRemoteProfile(prof);
        const match = list.find((f) => f.memberUids.includes(otherTarget.uid)) ?? null;
        setFriendship(match);
      })
      .finally(() => {
        if (active) setLoadingRemote(false);
      });
    return () => {
      active = false;
    };
  }, [isSelf, otherTarget?.uid, authUser?.uid]);

  const shownName = isSelf
    ? draftName || save.pilotName || 'Explorer'
    : remoteProfile?.pilotName ?? otherTarget?.pilotName ?? 'Explorer';
  const shownCode = isSelf
    ? save.pilotCode || generatePilotCode(authUser?.uid || save.pilotName)
    : remoteProfile?.pilotCode ||
      otherTarget?.pilotCode ||
      (!loadingRemote && otherTarget?.uid ? generatePilotCode(otherTarget.uid) : undefined);
  const shownStatus = isSelf
    ? draftStatus
    : remoteProfile?.statusMessage ?? otherTarget?.statusMessage;
  const rawShownBadgeId = isSelf
    ? draftBadge
    : remoteProfile?.featuredBadgeId ?? otherTarget?.featuredBadgeId;
  const shownBadgeId =
    rawShownBadgeId && isValidAchievementId(rawShownBadgeId) && (!isSelf || unlockedIds.has(rawShownBadgeId))
      ? rawShownBadgeId
      : '';
  const shownStars = isSelf
    ? myMetrics.totalStars
    : remoteProfile?.totalStars ?? otherTarget?.totalStars ?? 0;
  const shownSectors = isSelf
    ? myMetrics.clearedSectors
    : remoteProfile?.clearedSectors ?? otherTarget?.clearedSectors ?? 0;
  const shownBest = isSelf
    ? myBestScore
    : remoteProfile?.bestScore ?? otherTarget?.bestScore ?? 0;
  const shownBadgesCount = Math.min(
    ACHIEVEMENTS.length,
    isSelf
      ? unlockedBadges.length
      : remoteProfile?.badgesUnlocked ?? otherTarget?.badgesUnlocked ?? 0,
  );

  const featuredDef = shownBadgeId
    ? ACHIEVEMENTS.find((a) => a.id === shownBadgeId)
    : undefined;

  const handleCopyCode = async () => {
    if (!shownCode) return;
    try {
      await navigator.clipboard.writeText(shownCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setNotice(`Pilot ID: ${shownCode}`);
    }
  };

  const handleSaveSelf = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await onUpdateProfile({
        pilotName: draftName,
        statusMessage: draftStatus,
        featuredBadgeId: draftBadge,
      });
      setNotice(authUser ? 'Pilot ID saved and synced online.' : 'Pilot ID saved on this device.');
    } catch {
      setError('Could not sync profile online. Local changes were saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleFriendAction = async (action: 'add' | 'accept' | 'remove') => {
    if (target === 'self') return;
    if (!authUser) {
      try {
        await onSignIn();
      } catch {
        setError('Sign in with Google to add friends.');
      }
      return;
    }
    setFriendBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (action === 'add') {
        const rec = await sendFriendRequest(
          { uid: authUser.uid, pilotName: save.pilotName, pilotCode: save.pilotCode },
          { uid: target.uid, pilotName: shownName, pilotCode: shownCode },
        );
        setFriendship(rec);
        setNotice('Friend request sent!');
      } else if (action === 'accept' && friendship) {
        await acceptFriendRequest(friendship.id);
        setFriendship({ ...friendship, status: 'accepted' });
        setNotice('You are now friends!');
      } else if (action === 'remove' && friendship) {
        await removeFriendship(friendship.id);
        setFriendship(null);
        setNotice('Friend removed.');
      }
      onFriendshipChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Friend action failed.');
    } finally {
      setFriendBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 short:p-2"
      style={{ backgroundColor: 'rgba(6, 10, 24, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Pilot ID Card"
    >
      <div className="relative w-full max-w-md max-h-[92dvh] short:max-h-[95dvh] rounded-2xl bg-[#111a36] border border-[#f5be58]/30 shadow-[0_24px_64px_rgba(0,0,0,0.72)] p-5 short:p-3.5 text-[#f4efe6] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-3 short:mb-2 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#ffd670]" />
            <h2 className="font-display font-bold text-lg sm:text-xl tracking-tight">
              {isSelf ? 'Your Pilot ID' : 'Pilot ID Card'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Pilot ID"
            className="w-9 h-9 short:w-8 short:h-8 rounded-xl flex items-center justify-center bg-[#182448] border border-[#f4efe6]/18 hover:border-[#f5be58] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto cosmic-scroll space-y-3.5 pr-1">
          {/* Holographic ID Card Preview */}
          <div className="rounded-2xl p-4 short:p-3 bg-gradient-to-br from-[#192854] via-[#121c3e] to-[#0b1126] border border-[#f5be58]/35 shadow-inner">
            <div className="flex items-center gap-3.5">
              <PilotBadgeAvatar badgeId={shownBadgeId} className="w-16 h-16 short:w-12 short:h-12" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <div className="font-display font-bold text-xl short:text-base text-[#f4efe6] truncate">
                    {shownName}
                  </div>
                  <PilotRankBadge
                    totalStars={shownStars}
                    badgesUnlocked={shownBadgesCount}
                    compact
                  />
                </div>
                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                  {shownCode ? (
                    <button
                      type="button"
                      onClick={() => void handleCopyCode()}
                      data-testid="pilot-code-copy"
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#0b1126]/80 border border-[#38bdf8]/40 text-[11px] font-mono font-semibold text-[#bae6fd] hover:border-[#38bdf8] cursor-pointer"
                    >
                      <span>{shownCode}</span>
                      {copied ? (
                        <Check className="w-3 h-3 text-emerald-300" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  ) : (
                    <span className="text-[11px] text-[#e8dfcf]/50 font-mono">ID syncing…</span>
                  )}
                  {featuredDef && (
                    <span className="text-[11px] font-medium text-[#ffd670] truncate">
                      {featuredDef.title}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#e8dfcf]/78 mt-1.5 line-clamp-2 italic">
                  {shownStatus?.trim() ? `“${shownStatus.trim()}”` : 'No status set yet'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 mt-3.5 pt-3 border-t border-[#f4efe6]/12 text-center">
              <div>
                <div className="flex items-center justify-center gap-0.5 font-display font-bold text-sm text-[#ffd670] tabular-nums">
                  <StarIcon filled className="w-3.5 h-3.5" />
                  <span>{shownStars.toLocaleString()}</span>
                </div>
                <div className="text-[10px] uppercase tracking-wider text-[#e8dfcf]/55">Stars</div>
              </div>
              <div>
                <div className="font-display font-bold text-sm text-[#f4efe6] tabular-nums">
                  {shownSectors.toLocaleString()}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-[#e8dfcf]/55">Sectors</div>
              </div>
              <div>
                <div className="font-display font-bold text-sm text-[#38bdf8] tabular-nums">
                  {shownBest.toLocaleString()}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-[#e8dfcf]/55">Best</div>
              </div>
              <div>
                <div
                  className="font-display font-bold text-sm text-purple-300 tabular-nums"
                  data-testid="pilot-badge-count"
                >
                  {shownBadgesCount}/{ACHIEVEMENTS.length}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-[#e8dfcf]/55">Badges</div>
              </div>
            </div>
          </div>

          {loadingRemote && !isSelf && (
            <div className="flex items-center justify-center gap-2 py-2 text-xs text-[#e8dfcf]/70">
              <Loader2 className="w-4 h-4 animate-spin text-[#ffd670]" />
              <span>Loading pilot record…</span>
            </div>
          )}

          {notice && (
            <div className="px-3 py-2 rounded-lg bg-emerald-950/60 border border-emerald-400/35 text-xs text-emerald-200">
              {notice}
            </div>
          )}
          {error && (
            <div className="px-3 py-2 rounded-lg bg-rose-950/60 border border-rose-400/35 text-xs text-rose-200">
              {error}
            </div>
          )}

          {isSelf ? (
            <form onSubmit={(e) => void handleSaveSelf(e)} className="space-y-3">
              <div>
                <label
                  htmlFor="pid-name"
                  className="block text-[11px] uppercase tracking-wider text-[#e8dfcf]/65 mb-1"
                >
                  Pilot Callsign
                </label>
                <input
                  id="pid-name"
                  type="text"
                  maxLength={18}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0b1126] border border-[#f4efe6]/20 text-sm text-[#f4efe6] focus:outline-none focus:border-[#f5be58]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="pid-status"
                    className="text-[11px] uppercase tracking-wider text-[#e8dfcf]/65"
                  >
                    Public Status
                  </label>
                  <span className="text-[10px] text-[#e8dfcf]/50 tabular-nums">
                    {draftStatus.length}/60
                  </span>
                </div>
                <input
                  id="pid-status"
                  type="text"
                  maxLength={60}
                  placeholder="Chasing 3 stars on Mars…"
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0b1126] border border-[#f4efe6]/20 text-sm text-[#f4efe6] placeholder:text-[#e8dfcf]/35 focus:outline-none focus:border-[#f5be58]"
                />
              </div>

              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#e8dfcf]/65 mb-1.5">
                  Featured Badge ({unlockedBadges.length} unlocked)
                </div>
                <div className="grid grid-cols-5 gap-2">
                  <button
                    type="button"
                    onClick={() => setDraftBadge('')}
                    aria-label="Default emblem"
                    className={`p-1.5 rounded-xl border flex flex-col items-center justify-center cursor-pointer transition-colors ${
                      draftBadge === ''
                        ? 'bg-[#1f2e5d] border-[#f5be58]'
                        : 'bg-[#0b1126] border-[#f4efe6]/12 hover:border-[#f4efe6]/35'
                    }`}
                  >
                    <PilotBadgeAvatar badgeId="" className="w-9 h-9" />
                  </button>
                  {unlockedBadges.map((v) => (
                    <button
                      key={v.def.id}
                      type="button"
                      onClick={() => setDraftBadge(v.def.id)}
                      title={v.def.title}
                      aria-label={`Equip ${v.def.title}`}
                      className={`p-1.5 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                        draftBadge === v.def.id
                          ? 'bg-[#1f2e5d] border-[#f5be58]'
                          : 'bg-[#0b1126] border-[#f4efe6]/12 hover:border-[#f4efe6]/35'
                      }`}
                    >
                      <CosmicBadgeIcon
                        id={v.def.id}
                        tier={v.def.tier}
                        accentHex={v.def.accentHex}
                        secondaryHex={v.def.secondaryHex}
                        unlocked
                        className="w-9 h-9"
                      />
                    </button>
                  ))}
                </div>
                {unlockedBadges.length === 0 && (
                  <p className="text-[11px] text-[#e8dfcf]/55 mt-1.5">
                    Unlock Cosmic Badges by clearing tiles, planets, and daily missions to display them on your ID card.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={saving}
                data-testid="pilot-id-save"
                className="w-full py-2.5 rounded-xl bg-[#f5be58] text-[#171108] font-display font-bold text-sm hover:bg-[#ffd670] cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save Pilot ID'}
              </button>
            </form>
          ) : (
            <div className="space-y-2">
              {!friendship ? (
                <button
                  type="button"
                  disabled={friendBusy}
                  onClick={() => void handleFriendAction('add')}
                  className="w-full py-2.5 rounded-xl bg-[#f5be58] text-[#171108] font-display font-bold text-sm hover:bg-[#ffd670] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{authUser ? 'Add Friend' : 'Sign in to Add Friend'}</span>
                </button>
              ) : friendship.status === 'accepted' ? (
                <div className="flex items-center gap-2">
                  <div className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-950/60 border border-emerald-400/35 text-emerald-200 text-sm font-display font-bold flex items-center justify-center gap-1.5">
                    <UserCheck className="w-4 h-4" />
                    <span>Friends</span>
                  </div>
                  <button
                    type="button"
                    disabled={friendBusy}
                    onClick={() => void handleFriendAction('remove')}
                    className="py-2.5 px-3 rounded-xl bg-[#182448] border border-rose-400/35 text-rose-200 text-xs font-medium hover:border-rose-400 flex items-center gap-1 cursor-pointer disabled:opacity-60"
                  >
                    <UserMinus className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              ) : friendship.recipientUid === authUser?.uid ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={friendBusy}
                    onClick={() => void handleFriendAction('accept')}
                    className="flex-1 py-2.5 rounded-xl bg-[#34d399] text-[#052e16] font-display font-bold text-sm hover:bg-[#6ee7b7] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Check className="w-4 h-4" />
                    <span>Accept Request</span>
                  </button>
                  <button
                    type="button"
                    disabled={friendBusy}
                    onClick={() => void handleFriendAction('remove')}
                    className="py-2.5 px-3 rounded-xl bg-[#182448] border border-[#f4efe6]/20 text-xs cursor-pointer disabled:opacity-60"
                  >
                    Decline
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <div className="flex-1 py-2.5 px-3 rounded-xl bg-[#182448] border border-[#38bdf8]/35 text-[#bae6fd] text-xs font-medium text-center">
                    Friend request pending
                  </div>
                  <button
                    type="button"
                    disabled={friendBusy}
                    onClick={() => void handleFriendAction('remove')}
                    className="py-2.5 px-3 rounded-xl bg-[#182448] border border-[#f4efe6]/20 text-xs cursor-pointer disabled:opacity-60"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
