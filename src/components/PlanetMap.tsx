import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Compass,
  Gift,
  Globe2,
  Loader2,
  Lock,
  PencilRuler,
  Play,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  GALAXIES,
  TOTAL_CHARTS,
  TOTAL_PLANETS,
  TOTAL_SECTORS,
  WorldEntry,
  getAllCampaignLevels,
  getWorldByNumber,
  getWorldForLevel,
  getWorldsInChart,
  searchWorlds,
} from '../game/galaxy';
import { PLANETS, STARMAP_BG_URL } from '../game/levels';
import { getLoreForWorld } from '../game/lore';
import { computeSequentialUnlockedIndex } from '../game/storage';
import { LevelConfig, SaveData } from '../game/types';
import {
  CommunityLevelRecord,
  communityRecordToLevelConfig,
  deleteCommunityLevel,
  fetchCommunityLevels,
  incrementCommunityLevelPlays,
} from '../lib/social';
import { AlienCreature } from './AlienCreature';
import { PilotBadgeAvatar, PilotInspectTarget } from './PilotIdModal';
import { CornerNotches } from './PlanetEncyclopediaModal';
import { AstronautPortrait, PlanetEmblem, StarIcon } from './PlanetEmblem';
import { CrateIcon, IceOverlay, TileIcon } from './TileIcon';

interface PlanetMapProps {
  save: SaveData;
  currentUid?: string | null;
  jumpToWorldNumber?: number | null;
  onConsumeJumpWorld?: () => void;
  onSelectLevel: (level: LevelConfig) => void;
  onPlayCommunityLevel?: (level: LevelConfig) => void;
  onInspectPilot?: (target: PilotInspectTarget | 'self') => void;
  onBack: () => void;
  onOpenEditor: (level?: LevelConfig) => void;
  onDeleteCustom: (id: string) => void;
  onOpenEncyclopedia: (worldNumber: number, tab?: 'lore' | 'species') => void;
  onOpenDailyQuest: () => void;
  onOpenLoginBonus: () => void;
  onOpenLeaderboard: () => void;
  onOpenAchievements: () => void;
  dailyAvailable: boolean;
  loginBonusAvailable: boolean;
}

// 5 node positions along the sweeping orbital flight path
const SLOT_COORDS = [
  { x: 14, y: 72 },
  { x: 33, y: 34 },
  { x: 52, y: 66 },
  { x: 72, y: 30 },
  { x: 88, y: 58 },
];

const ORBIT_PATH_D =
  'M 140 360 C 210 210, 260 175, 330 170 C 410 165, 450 320, 520 330 C 600 340, 640 160, 720 150 C 790 140, 835 235, 880 290';

const ORBIT_PATH_4_D =
  'M 140 360 C 210 210, 260 175, 330 170 C 410 165, 450 320, 520 330 C 600 340, 640 160, 720 150';

function countCampaignStarsAndCleared(save: SaveData): { totalStars: number; clearedCount: number } {
  const customIds = new Set(save.customLevels.map((l) => l.id));
  let totalStars = 0;
  let clearedCount = 0;
  for (const [id, rec] of Object.entries(save.records)) {
    if (customIds.has(id)) continue;
    if (rec && rec.stars > 0) {
      totalStars += rec.stars;
      clearedCount += 1;
    }
  }
  return { totalStars, clearedCount };
}

export const PlanetMap: React.FC<PlanetMapProps> = ({
  save,
  currentUid = null,
  jumpToWorldNumber = null,
  onConsumeJumpWorld,
  onSelectLevel,
  onPlayCommunityLevel,
  onInspectPilot,
  onBack,
  onOpenEditor,
  onDeleteCustom,
  onOpenEncyclopedia,
  onOpenDailyQuest,
  onOpenLoginBonus,
  onOpenLeaderboard,
  onOpenAchievements,
  dailyAvailable,
  loginBonusAvailable,
}) => {
  const [tab, setTab] = useState<'campaign' | 'custom' | 'community'>('campaign');
  const [communityLevels, setCommunityLevels] = useState<CommunityLevelRecord[]>([]);
  const [communityLoading, setCommunityLoading] = useState(false);
  const [communityError, setCommunityError] = useState<string | null>(null);
  const [communitySearch, setCommunitySearch] = useState('');
  const [communitySort, setCommunitySort] = useState<'newest' | 'popular'>('newest');

  const loadCommunity = useCallback(async () => {
    setCommunityLoading(true);
    setCommunityError(null);
    try {
      const rows = await fetchCommunityLevels(40);
      setCommunityLevels(rows);
    } catch {
      setCommunityError('Could not load community levels right now.');
    } finally {
      setCommunityLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'community') {
      void loadCommunity();
    }
  }, [tab, loadCommunity]);

  const filteredCommunity = useMemo(() => {
    const q = communitySearch.trim().toLowerCase();
    const list = q
      ? communityLevels.filter(
          (l) =>
            l.title.toLowerCase().includes(q) ||
            l.creatorName.toLowerCase().includes(q) ||
            l.description.toLowerCase().includes(q),
        )
      : [...communityLevels];
    if (communitySort === 'popular') {
      list.sort((a, b) => b.plays - a.plays || b.createdAtMs - a.createdAtMs);
    } else {
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
    }
    return list;
  }, [communityLevels, communitySearch, communitySort]);

  // Strictly sequential unlocked frontier derived from cleared sector records
  const unlockedIndex = useMemo(
    () => computeSequentialUnlockedIndex(save.records),
    [save.records],
  );

  // Identify player's current unlocked frontier world efficiently
  const frontierWorld = useMemo<WorldEntry>(() => {
    const allLevels = getAllCampaignLevels();
    const clampedIdx = Math.min(unlockedIndex, allLevels.length - 1);
    const lvl = allLevels[clampedIdx];
    return getWorldForLevel(lvl) ?? getWorldByNumber(1);
  }, [unlockedIndex]);

  const [chartIndex, setChartIndex] = useState<number>(frontierWorld.chartIndex);
  const [selectedWorldNum, setSelectedWorldNum] = useState<number>(frontierWorld.worldNumber);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showResults, setShowResults] = useState<boolean>(false);

  // Sync external jump requests (e.g. from Planet Encyclopedia "View on Map")
  useEffect(() => {
    if (jumpToWorldNumber === null || jumpToWorldNumber === undefined) return;
    const target = getWorldByNumber(jumpToWorldNumber);
    setTab('campaign');
    setChartIndex(target.chartIndex);
    setSelectedWorldNum(target.worldNumber);
    onConsumeJumpWorld?.();
  }, [jumpToWorldNumber, onConsumeJumpWorld]);

  const { totalStars, clearedCount } = useMemo(
    () => countCampaignStarsAndCleared(save),
    [save],
  );
  const maxStars = TOTAL_SECTORS * 3;

  const chartWorlds = useMemo(() => getWorldsInChart(chartIndex), [chartIndex]);
  const activeWorld = useMemo(
    () => getWorldByNumber(selectedWorldNum),
    [selectedWorldNum],
  );
  const activeLore = useMemo(() => getLoreForWorld(activeWorld), [activeWorld]);
  const activeGalaxy = GALAXIES[activeWorld.galaxyIndex] ?? GALAXIES[0];
  const currentGalaxy = GALAXIES[chartWorlds[0]?.galaxyIndex ?? 0] ?? GALAXIES[0];
  const frontierGalaxyIndex = frontierWorld.galaxyIndex;

  const activeStars = activeWorld.sectors.reduce(
    (sum, l) => sum + (save.records[l.id]?.stars ?? 0),
    0,
  );
  const activeMaxStars = activeWorld.sectors.length * 3;
  const activeUnlocked = activeWorld.sectors.some((l) => l.index <= unlockedIndex);

  const prevLevel = useMemo(() => {
    const minIdx = activeWorld.sectors[0]?.index ?? 0;
    if (minIdx <= 0) return null;
    return getAllCampaignLevels()[minIdx - 1] ?? null;
  }, [activeWorld]);

  const searchMatches = useMemo(
    () => (searchQuery.trim() ? searchWorlds(searchQuery, 8) : []),
    [searchQuery],
  );

  const jumpToWorld = (world: WorldEntry) => {
    setChartIndex(world.chartIndex);
    setSelectedWorldNum(world.worldNumber);
    setSearchQuery('');
    setShowResults(false);
  };

  const handleGoChart = (nextChart: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_CHARTS - 1, nextChart));
    setChartIndex(clamped);
    const worlds = getWorldsInChart(clamped);
    if (worlds[0]) setSelectedWorldNum(worlds[0].worldNumber);
  };

  const stepWorld = useCallback(
    (delta: -1 | 1) => {
      setSelectedWorldNum((prev) => {
        const nextNum = Math.max(1, Math.min(TOTAL_PLANETS, prev + delta));
        if (nextNum !== prev) {
          const target = getWorldByNumber(nextNum);
          setChartIndex(target.chartIndex);
        }
        return nextNum;
      });
    },
    [],
  );

  // Smooth keyboard navigation across planets when browsing the Star Chart
  useEffect(() => {
    if (tab !== 'campaign') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepWorld(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepWorld(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tab, stepWorld]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchMatches.length > 0) {
      jumpToWorld(searchMatches[0]);
      return;
    }
    const asNum = Number(searchQuery.trim().replace(/^#/, ''));
    if (Number.isFinite(asNum) && asNum >= 1 && asNum <= TOTAL_PLANETS) {
      jumpToWorld(getWorldByNumber(Math.floor(asNum)));
    }
  };

  const bannerFilter =
    activeWorld.hueShift !== 0 || activeWorld.saturate !== 1
      ? `hue-rotate(${activeWorld.hueShift}deg) saturate(${activeWorld.saturate})`
      : undefined;

  const firstW = chartWorlds[0]?.worldNumber ?? 1;
  const lastW = chartWorlds[chartWorlds.length - 1]?.worldNumber ?? firstW;
  const selectedSlotIdx = chartWorlds.findIndex((w) => w.worldNumber === activeWorld.worldNumber);
  const shuttleCoords = selectedSlotIdx >= 0 ? (SLOT_COORDS[selectedSlotIdx] ?? SLOT_COORDS[0]) : null;
  const chartClearedCount = chartWorlds.reduce(
    (sum, w) => sum + w.sectors.filter((l) => (save.records[l.id]?.stars ?? 0) > 0).length,
    0,
  );
  const chartTotalSectors = chartWorlds.reduce((sum, w) => sum + w.sectors.length, 0);
  const chartStars = chartWorlds.reduce(
    (sum, w) => sum + w.sectors.reduce((s, l) => s + (save.records[l.id]?.stars ?? 0), 0),
    0,
  );
  const chartMaxStars = chartTotalSectors * 3;
  const isViewingFrontier = activeWorld.worldNumber === frontierWorld.worldNumber;

  return (
    <div className="relative w-full h-full bg-[#040711] text-[#f2f4f8] overflow-hidden flex flex-col">
      {/* Cinematic Deep-Space Galaxy Backdrop */}
      <img
        src={STARMAP_BG_URL}
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 25% 75%, rgba(245, 190, 88, 0.08) 0%, transparent 45%), radial-gradient(ellipse at 70% 30%, rgba(103, 212, 255, 0.09) 0%, transparent 48%), linear-gradient(180deg, rgba(4, 7, 17, 0.82) 0%, rgba(4, 7, 17, 0.56) 48%, rgba(4, 7, 17, 0.88) 100%)',
        }}
      />

      {/* Header Bar */}
      <header className="relative z-30 flex flex-col short:flex-row sm:flex-row sm:items-center sm:justify-between short:items-center short:justify-between gap-2.5 short:gap-2 sm:gap-4 px-3.5 py-2.5 short:px-4 short:py-2 sm:px-8 sm:py-3.5 border-b border-[#94c5ff]/14 shrink-0 bg-[#050914]/90">
        <div className="flex items-center justify-between gap-2 short:gap-2 min-w-0">
          <div className="flex items-center gap-2.5 short:gap-2.5 sm:gap-3.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to title"
              className="w-9 h-9 short:w-8 short:h-8 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center bg-[#0b152c] border border-[#94c5ff]/22 hover:border-[#67d4ff] hover:text-[#67d4ff] transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#67d4ff]"
            >
              <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-lg sm:text-xl short:text-base short:leading-tight tracking-wide whitespace-nowrap">
                Star Chart
              </h1>
              <p className="text-[11px] sm:text-xs text-[#9eb4d6] tabular-nums whitespace-nowrap truncate">
                {TOTAL_PLANETS.toLocaleString()} worlds{' '}
                <span className="hidden sm:inline short:hidden">
                  · {clearedCount.toLocaleString()} / {TOTAL_SECTORS.toLocaleString()} cleared{' '}
                </span>
                <span className="hidden sm:inline">
                  · {totalStars.toLocaleString()} / {maxStars.toLocaleString()} stars
                </span>
              </p>
            </div>
          </div>

          <div className="sm:hidden flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onOpenEncyclopedia(activeWorld.worldNumber, 'lore')}
              aria-label="Open Planet Encyclopedia"
              className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#0b152c] border border-[#67d4ff]/35 hover:border-[#67d4ff] cursor-pointer shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#67d4ff]" />
            </button>
            <button
              type="button"
              onClick={onOpenLoginBonus}
              aria-label="Open Daily Login Bonus"
              className="relative w-8 h-8 rounded-lg flex items-center justify-center bg-[#0b152c] border border-[#94c5ff]/22 hover:border-[#f5be58]/60 cursor-pointer shrink-0"
            >
              <Gift className="w-3.5 h-3.5 text-[#67d4ff]" />
              {loginBonusAvailable && (
                <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#67d4ff]" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenDailyQuest}
              aria-label="Open Daily Quest"
              className="relative w-8 h-8 rounded-lg flex items-center justify-center bg-[#0b152c] border border-[#94c5ff]/22 hover:border-[#f5be58]/60 cursor-pointer shrink-0"
            >
              <CalendarDays className="w-3.5 h-3.5 text-[#ffd670]" />
              {dailyAvailable && (
                <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#f5be58]" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenAchievements}
              aria-label="Open Cosmic Badges"
              className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#0b152c] border border-[#94c5ff]/22 hover:border-[#f5be58]/60 cursor-pointer shrink-0"
            >
              <Award className="w-3.5 h-3.5 text-[#ffd670]" />
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              aria-label="Open Leaderboard"
              className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#0b152c] border border-[#94c5ff]/22 hover:border-[#f5be58]/60 cursor-pointer shrink-0"
            >
              <Trophy className="w-3.5 h-3.5 text-[#ffd670]" />
            </button>
            <button
              type="button"
              onClick={() => onOpenEditor()}
              aria-label="Open Level Editor"
              className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#0b152c] border border-[#94c5ff]/22 hover:border-[#f5be58]/60 cursor-pointer shrink-0"
            >
              <PencilRuler className="w-3.5 h-3.5 text-[#f5be58]" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 short:gap-1.5 shrink-0">
          <div className="flex-1 sm:flex-initial grid grid-cols-3 sm:flex items-center gap-1 p-1 short:p-0.5 rounded-lg bg-[#080f21] border border-[#94c5ff]/16">
            <button
              type="button"
              onClick={() => setTab('campaign')}
              className={`px-3 py-1.5 short:px-2 short:py-1 rounded text-xs sm:text-sm short:text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 text-center ${
                tab === 'campaign'
                  ? 'bg-[#f5be58] text-[#171108]'
                  : 'text-[#c6d4ea]/85 hover:text-white'
              }`}
            >
              Worlds
            </button>
            <button
              type="button"
              data-testid="map-tab-community"
              onClick={() => setTab('community')}
              className={`px-3 py-1.5 short:px-2 short:py-1 rounded text-xs sm:text-sm short:text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 text-center ${
                tab === 'community'
                  ? 'bg-[#f5be58] text-[#171108]'
                  : 'text-[#c6d4ea]/85 hover:text-white'
              }`}
            >
              Community
            </button>
            <button
              type="button"
              onClick={() => setTab('custom')}
              className={`px-3 py-1.5 short:px-2 short:py-1 rounded text-xs sm:text-sm short:text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 text-center ${
                tab === 'custom'
                  ? 'bg-[#f5be58] text-[#171108]'
                  : 'text-[#c6d4ea]/85 hover:text-white'
              }`}
            >
              Custom ({save.customLevels.length})
            </button>
          </div>

          <button
            type="button"
            data-testid="map-encyclopedia-btn"
            onClick={() => onOpenEncyclopedia(activeWorld.worldNumber, 'lore')}
            title="Planet Encyclopedia"
            aria-label="Open Planet Encyclopedia"
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 short:w-8 short:h-8 short:px-0 short:py-0 short:justify-center rounded-lg bg-[#0b1834] border border-[#67d4ff]/38 text-[#67d4ff] hover:border-[#67d4ff] hover:bg-[#102247] text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4 short:w-3.5 short:h-3.5" />
            <span className="hidden lg:inline short:hidden">Encyclopedia</span>
          </button>

          <button
            type="button"
            data-testid="map-login-bonus-btn"
            onClick={onOpenLoginBonus}
            title="Daily Login Bonus"
            aria-label="Open Daily Login Bonus"
            className="hidden sm:flex relative items-center justify-center w-10 h-10 short:w-8 short:h-8 rounded-lg bg-[#0b152c] border border-[#94c5ff]/22 hover:border-[#67d4ff]/60 hover:bg-[#122042] transition-colors cursor-pointer shrink-0"
          >
            <Gift className="w-4 h-4 short:w-3.5 short:h-3.5 text-[#67d4ff]" />
            {loginBonusAvailable && (
              <span className="absolute top-2 right-2 short:top-1 short:right-1 w-2 h-2 rounded-full bg-[#67d4ff]" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenDailyQuest}
            title="Daily Quest"
            aria-label="Open Daily Quest"
            className="hidden sm:flex relative items-center justify-center w-10 h-10 short:w-8 short:h-8 rounded-lg bg-[#0b152c] border border-[#94c5ff]/22 hover:border-[#f5be58]/60 hover:bg-[#122042] transition-colors cursor-pointer shrink-0"
          >
            <CalendarDays className="w-4 h-4 short:w-3.5 short:h-3.5 text-[#ffd670]" />
            {dailyAvailable && (
              <span className="absolute top-2 right-2 short:top-1 short:right-1 w-2 h-2 rounded-full bg-[#f5be58]" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAchievements}
            title="Cosmic Badges"
            aria-label="Open Cosmic Badges"
            className="hidden sm:flex items-center justify-center w-10 h-10 short:w-8 short:h-8 rounded-lg bg-[#0b152c] border border-[#94c5ff]/22 hover:border-[#f5be58]/60 hover:bg-[#122042] transition-colors cursor-pointer shrink-0"
          >
            <Award className="w-4 h-4 short:w-3.5 short:h-3.5 text-[#ffd670]" />
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            title="Leaderboard"
            aria-label="Open Leaderboard"
            className="hidden sm:flex items-center justify-center w-10 h-10 short:w-8 short:h-8 rounded-lg bg-[#0b152c] border border-[#94c5ff]/22 hover:border-[#f5be58]/60 hover:bg-[#122042] transition-colors cursor-pointer shrink-0"
          >
            <Trophy className="w-4 h-4 short:w-3.5 short:h-3.5 text-[#ffd670]" />
          </button>

          <button
            type="button"
            onClick={() => onOpenEditor()}
            aria-label="Open Level Editor"
            className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 short:w-8 short:h-8 short:px-0 short:py-0 short:justify-center rounded-lg bg-[#0b152c] border border-[#94c5ff]/22 hover:border-[#f5be58]/60 hover:bg-[#122042] text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <PencilRuler className="w-4 h-4 short:w-3.5 short:h-3.5 text-[#f5be58]" />
            <span className="hidden lg:inline short:hidden">Editor</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 overflow-y-auto cosmic-scroll min-h-0">
        {tab === 'campaign' ? (
          <div className="sm:h-full short:h-full max-w-[1400px] mx-auto px-4 py-3.5 short:px-3 short:py-2 sm:px-8 sm:py-4 flex flex-col gap-3 short:gap-2">
            {/* Compact Galaxy Jump Rail + Navigation Controls */}
            <div className="relative z-20 flex flex-wrap short:flex-nowrap items-center justify-between gap-2.5 short:gap-2 px-3 py-2 short:px-2.5 short:py-1.5 sm:px-4 rounded-xl bg-[#070d1e]/92 border border-[#94c5ff]/16 shrink-0">
              {/* Galaxy Dropdown */}
              <div className="flex items-center gap-2 min-w-0 flex-1 sm:flex-initial">
                <label htmlFor="galaxy-select" className="sr-only">
                  Choose Galaxy
                </label>
                <select
                  id="galaxy-select"
                  value={currentGalaxy.index}
                  onChange={(e) => {
                    const g = GALAXIES[Number(e.target.value)];
                    if (g) handleGoChart(g.startChart);
                  }}
                  className="bg-[#152042] text-[#f4efe6] border border-[#f4efe6]/18 rounded-xl short:rounded-lg px-3 py-2 short:px-2 short:py-1.5 text-xs sm:text-sm short:text-xs font-medium focus:outline-none focus:border-[#f5be58] cursor-pointer max-w-full truncate"
                >
                  {GALAXIES.map((g) => (
                    <option key={g.index} value={g.index}>
                      G{g.index + 1}: {g.name} ({g.startWorld}–{g.endWorld})
                    </option>
                  ))}
                </select>

                {!isViewingFrontier ? (
                  <button
                    type="button"
                    onClick={() => jumpToWorld(frontierWorld)}
                    title="Jump to Frontier World"
                    className="flex items-center gap-1.5 px-2.5 py-2 short:px-2 short:py-1 rounded-xl short:rounded-lg bg-[#152042] border border-[#f5be58]/40 hover:border-[#f5be58] text-xs font-medium text-[#ffd670] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline short:hidden">Frontier</span>
                    <span className="tabular-nums">#{frontierWorld.worldNumber}</span>
                  </button>
                ) : (
                  <div className="hidden md:flex short:hidden items-center gap-2 px-2.5 py-1.5 text-xs text-[#e8dfcf]/80 shrink-0 whitespace-nowrap">
                    <AstronautPortrait mood="happy" className="w-6 h-6 shrink-0" />
                    <span className="tabular-nums">
                      On Frontier · {clearedCount}/{TOTAL_SECTORS} cleared
                    </span>
                  </div>
                )}
              </div>

              {/* Search / Jump to World # */}
              <form
                onSubmit={handleSearchSubmit}
                className="relative flex items-center w-full sm:w-56 md:w-64 short:w-56 order-3 short:order-2 sm:order-2"
              >
                <Search className="w-4 h-4 short:w-3.5 short:h-3.5 text-[#e8dfcf]/55 absolute left-3 short:left-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowResults(true);
                  }}
                  onFocus={() => setShowResults(true)}
                  onBlur={() => window.setTimeout(() => setShowResults(false), 160)}
                  placeholder="Jump to #1–999 or name..."
                  aria-label="Search or jump to planet number"
                  className="w-full bg-[#152042] border border-[#f4efe6]/18 rounded-xl short:rounded-lg pl-9 short:pl-8 pr-3 py-2 short:py-1.5 text-xs sm:text-sm short:text-xs text-[#f4efe6] placeholder:text-[#e8dfcf]/45 focus:outline-none focus:border-[#f5be58]"
                />
                {showResults && searchQuery.trim().length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1.5 z-40 rounded-xl bg-[#111a36] border border-[#f4efe6]/20 shadow-[0_16px_38px_rgba(0,0,0,0.65)] overflow-hidden max-h-64 short:max-h-44 overflow-y-auto cosmic-scroll">
                    {searchMatches.length === 0 ? (
                      <div className="px-3.5 py-3 text-xs text-[#e8dfcf]/65">
                        No matching planet found (try 1–999).
                      </div>
                    ) : (
                      searchMatches.map((w) => (
                        <button
                          key={w.worldNumber}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            jumpToWorld(w);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-[#1a2750] transition-colors cursor-pointer"
                        >
                          <PlanetEmblem
                            planetId={w.biome}
                            emblemStyle={w.emblemStyle}
                            emblemHue={w.emblemHue}
                            isClassic={w.isClassic}
                            className="w-7 h-7 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-display font-bold text-[#f4efe6] truncate">
                              #{w.worldNumber} {w.name}
                            </div>
                            <div className="text-[10px] text-[#e8dfcf]/60 truncate">
                              {GALAXIES[w.galaxyIndex]?.name}
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </form>

              {/* Chart Pagination */}
              <div className="flex items-center gap-1.5 shrink-0 order-2 short:order-3 sm:order-3">
                <button
                  type="button"
                  disabled={chartIndex <= 0}
                  aria-label="Previous star chart"
                  onClick={() => handleGoChart(chartIndex - 1)}
                  className="w-9 h-9 short:w-8 short:h-8 rounded-xl short:rounded-lg flex items-center justify-center bg-[#152042] border border-[#f4efe6]/18 hover:border-[#f5be58]/60 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2 short:px-1 text-xs sm:text-sm short:text-xs font-medium tabular-nums text-[#e8dfcf]/90 whitespace-nowrap">
                  {firstW}–{lastW}{' '}
                  <span className="text-[#e8dfcf]/50 hidden md:inline short:hidden">
                    ({chartIndex + 1}/{TOTAL_CHARTS})
                  </span>
                </span>
                <button
                  type="button"
                  disabled={chartIndex >= TOTAL_CHARTS - 1}
                  aria-label="Next star chart"
                  onClick={() => handleGoChart(chartIndex + 1)}
                  className="w-9 h-9 short:w-8 short:h-8 rounded-xl short:rounded-lg flex items-center justify-center bg-[#152042] border border-[#f4efe6]/18 hover:border-[#f5be58]/60 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Interactive 20-Galaxy Warp Rail */}
            <div
              className="hidden sm:flex short:hidden items-center gap-1.5 overflow-x-auto cosmic-scroll pb-0.5 shrink-0"
              aria-label="Galaxy jump gates"
              data-testid="galaxy-warp-rail"
            >
              {GALAXIES.map((g) => {
                const isCurrentG = g.index === currentGalaxy.index;
                const isReachedG = g.index <= frontierGalaxyIndex;
                return (
                  <button
                    key={g.index}
                    type="button"
                    onClick={() => handleGoChart(g.startChart)}
                    title={`${g.name} (Worlds ${g.startWorld}–${g.endWorld})`}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono-tech transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                      isCurrentG
                        ? 'bg-[#12264a] border-[#67d4ff] text-[#67d4ff]'
                        : isReachedG
                          ? 'bg-[#0b162d]/85 border-[#f5be58]/35 text-[#ffd670] hover:border-[#f5be58]'
                          : 'bg-[#070d1e]/75 border-[#94c5ff]/12 text-[#8ea5cc]/75 hover:text-[#e6eefc] hover:border-[#94c5ff]/35'
                    }`}
                  >
                    G{g.index + 1}
                  </button>
                );
              })}
            </div>

            {/* Map + Inspector Split */}
            <div className="flex-1 min-h-0 flex flex-col short:flex-row lg:flex-row gap-4 short:gap-3 sm:gap-6 items-stretch">
              {/* MOBILE & SHORT LANDSCAPE: Clean Horizontal Orbital Strip */}
              <section
                aria-label="Planetary orbital selector"
                className="sm:hidden short:flex short:flex-col short:flex-1 short:min-w-0 short:justify-between isolate relative rounded-2xl short:rounded-xl border border-[#f4efe6]/15 bg-[#0c132a] px-3 py-4 short:px-3 short:py-3 overflow-hidden"
              >
                <div className="overflow-x-auto pb-1 short:my-auto cosmic-scroll snap-x">
                  <div className="relative flex items-start justify-between gap-2 short:gap-1 min-w-max short:min-w-0 short:w-full px-1">
                    <div
                      className="pointer-events-none absolute top-[38px] left-10 right-10 h-[2px] border-t-2 border-dashed border-[#f5be58]/35"
                      aria-hidden="true"
                    />
                    {chartWorlds.map((world) => {
                      const starsEarned = world.sectors.reduce(
                        (sum, l) => sum + (save.records[l.id]?.stars ?? 0),
                        0,
                      );
                      const maxPStars = world.sectors.length * 3;
                      const unlocked = world.sectors.some((l) => l.index <= unlockedIndex);
                      const isSelected = selectedWorldNum === world.worldNumber;
                      const isFrontier = frontierWorld.worldNumber === world.worldNumber;

                      return (
                        <button
                          key={world.worldNumber}
                          type="button"
                          aria-label={`${world.name}, World ${world.worldNumber}, ${starsEarned} of ${maxPStars} stars, ${unlocked ? 'unlocked' : 'locked'}`}
                          aria-pressed={isSelected}
                          onClick={() => setSelectedWorldNum(world.worldNumber)}
                          className="relative z-10 flex flex-col items-center gap-1.5 shrink-0 w-[86px] short:w-[78px] snap-center pt-3 cursor-pointer"
                        >
                          {isFrontier && (
                            <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 pointer-events-none">
                              <svg viewBox="0 0 36 24" className="w-5 h-3.5" aria-hidden="true">
                                <path d="M18 2 L25 18 L18 15 L11 18 Z" fill="#f4efe6" stroke="#0b1126" strokeWidth="2" strokeLinejoin="round" />
                                <path d="M16 18 L18 23 L20 18" fill="#f5a623" />
                              </svg>
                            </div>
                          )}
                          <div
                            className={`relative rounded-full p-1 transition-transform ${
                              isSelected
                                ? 'ring-2 ring-[#f5be58] bg-[#f5be58]/15'
                                : 'bg-[#0b1126]/65'
                            }`}
                          >
                            <PlanetEmblem
                              planetId={world.biome}
                              emblemStyle={world.emblemStyle}
                              emblemHue={world.emblemHue}
                              isClassic={world.isClassic}
                              className={`w-11 h-11 short:w-10 short:h-10 ${
                                unlocked ? 'opacity-100' : 'opacity-78 saturate-[0.75]'
                              }`}
                            />
                            {!unlocked && (
                              <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#0b1126] border border-[#f4efe6]/25 flex items-center justify-center">
                                <Lock className="w-2.5 h-2.5 text-[#f4efe6]/85" />
                              </div>
                            )}
                          </div>
                          <span
                            className={`font-display font-bold text-[11px] leading-tight text-center ${
                              isSelected
                                ? 'text-[#ffd670]'
                                : unlocked
                                  ? 'text-[#f4efe6]'
                                  : 'text-[#c4cee3]'
                            }`}
                          >
                            {world.name}
                          </span>
                          <div className="flex flex-col items-center gap-0.5">
                            {unlocked ? (
                              <div className="flex items-center gap-0.5" aria-hidden="true">
                                {world.sectors.length === 1 ? (
                                  [1, 2, 3].map((n) => (
                                    <StarIcon
                                      key={n}
                                      filled={starsEarned >= n}
                                      className="w-3 h-3"
                                    />
                                  ))
                                ) : (
                                  <>
                                    <StarIcon filled={starsEarned > 0} className="w-3 h-3" />
                                    <span className="text-[10px] text-[#e8dfcf]/85 tabular-nums">
                                      {starsEarned}/{maxPStars}
                                    </span>
                                  </>
                                )}
                              </div>
                            ) : (
                              <span className="text-[10px] text-[#9aa5bd] tabular-nums">
                                #{world.worldNumber} · Locked
                              </span>
                            )}
                            {unlocked && (
                              <span className="text-[9px] text-[#9aa5bd] tabular-nums">
                                #{world.worldNumber}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="mt-2 pt-2 border-t border-[#f4efe6]/10 flex items-center justify-between text-[11px] text-[#e8dfcf]/65">
                  <span>{currentGalaxy.name}</span>
                  <span className="tabular-nums">Chart {chartIndex + 1}/{TOTAL_CHARTS}</span>
                </div>
              </section>

              {/* TABLET & DESKTOP: Sweeping 5-Planet Orbital Constellation Canvas */}
              <section
                key={`chart-${chartIndex}`}
                aria-label="Planetary orbital map"
                className="hidden sm:block short:hidden isolate relative flex-1 min-h-[400px] lg:min-h-[460px] rounded-xl overflow-hidden border border-[#94c5ff]/18 bg-[#050a18]/78 anim-warp-in"
              >
                <CornerNotches color="rgba(103, 212, 255, 0.42)" size={12} />
                <svg
                  viewBox="0 0 1000 500"
                  preserveAspectRatio="xMidYMid slice"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  <circle cx="500" cy="700" r="680" fill="none" stroke="rgba(103,212,255,0.06)" strokeWidth="1.5" />
                  <circle cx="500" cy="700" r="520" fill="none" stroke="rgba(103,212,255,0.06)" strokeWidth="1.5" />
                  <circle cx="500" cy="700" r="360" fill="none" stroke="rgba(245,190,88,0.06)" strokeWidth="1.5" />

                  {[
                    [60, 80, 1.8], [180, 120, 1.2], [290, 55, 2], [430, 90, 1.4], [580, 62, 1.8],
                    [760, 85, 1.5], [910, 120, 2], [95, 240, 1.3], [220, 420, 1.6], [390, 390, 1.2],
                    [610, 430, 1.9], [810, 410, 1.4], [940, 360, 1.6], [470, 220, 1.1], [660, 260, 1.3],
                    [130, 180, 1.1], [350, 270, 1.4], [790, 195, 1.2], [55, 420, 1.7], [930, 210, 1.4],
                  ].map(([cx, cy, r], i) => (
                    <circle
                      key={i}
                      cx={(cx + chartIndex * 73) % 980 + 10}
                      cy={(cy + chartIndex * 41) % 470 + 15}
                      r={r}
                      fill={i % 3 === 0 ? '#bae6fd' : '#fff4cf'}
                      opacity={0.38 + (i % 4) * 0.16}
                    />
                  ))}

                  <path
                    d={chartWorlds.length === 4 ? ORBIT_PATH_4_D : ORBIT_PATH_D}
                    fill="none"
                    stroke="rgba(103, 212, 255, 0.25)"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d={chartWorlds.length === 4 ? ORBIT_PATH_4_D : ORBIT_PATH_D}
                    fill="none"
                    stroke="rgba(245, 190, 88, 0.48)"
                    strokeWidth="2.5"
                    strokeDasharray="10 10"
                    strokeLinecap="round"
                  />
                </svg>

                {/* Smooth Astronaut Shuttle tracking the selected world along the orbit */}
                {shuttleCoords && (
                  <div
                    className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ease-out"
                    style={{
                      left: `${shuttleCoords.x}%`,
                      top: `calc(${shuttleCoords.y}% - 82px)`,
                    }}
                    aria-hidden="true"
                  >
                    <div className="anim-float flex flex-col items-center">
                      <div className="w-9 h-9 rounded-full bg-[#0b1126]/90 border border-[#f5be58]/60 flex items-center justify-center shadow-[0_6px_16px_rgba(0,0,0,0.6)]">
                        <AstronautPortrait
                          mood={activeUnlocked ? 'happy' : 'idle'}
                          className="w-7 h-7"
                        />
                      </div>
                      <svg viewBox="0 0 18 10" className="w-3.5 h-2 -mt-0.5">
                        <path d="M9 10 L1 0 L17 0 Z" fill="#f5be58" />
                      </svg>
                    </div>
                  </div>
                )}

                {chartWorlds.map((world, slotIdx) => {
                  const coords = SLOT_COORDS[slotIdx] ?? SLOT_COORDS[0];
                  const starsEarned = world.sectors.reduce(
                    (sum, l) => sum + (save.records[l.id]?.stars ?? 0),
                    0,
                  );
                  const maxPStars = world.sectors.length * 3;
                  const unlocked = world.sectors.some((l) => l.index <= unlockedIndex);
                  const allCleared = world.sectors.every((l) => (save.records[l.id]?.stars ?? 0) > 0);
                  const isSelected = selectedWorldNum === world.worldNumber;
                  const isFrontier = frontierWorld.worldNumber === world.worldNumber;

                  return (
                    <div
                      key={world.worldNumber}
                      style={{
                        left: `${coords.x}%`,
                        top: `${coords.y}%`,
                      }}
                      className="absolute z-10 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1.5"
                    >
                      <button
                        type="button"
                        data-testid={`planet-node-${world.worldNumber}`}
                        aria-label={`${world.name}, World ${world.worldNumber}, ${starsEarned} of ${maxPStars} stars, ${unlocked ? 'unlocked' : 'locked'}`}
                        aria-pressed={isSelected}
                        onClick={() => setSelectedWorldNum(world.worldNumber)}
                        className="relative flex flex-col items-center gap-1.5 group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#67d4ff] rounded-full"
                      >
                        {isFrontier && !isSelected && (
                          <div className="absolute -top-6 left-1/2 -translate-x-1/2 pointer-events-none text-[10px] font-mono-tech font-semibold tracking-wider text-[#ffd670] whitespace-nowrap">
                            NEXT
                          </div>
                        )}

                        <div
                          className={`relative rounded-full p-1.5 transition-transform duration-200 ${
                            isSelected
                              ? 'scale-110 ring-2 ring-[#67d4ff] shadow-[0_0_32px_rgba(103,212,255,0.42)]'
                              : 'group-hover:scale-105'
                          }`}
                          style={{
                            backgroundColor: isSelected ? 'rgba(103, 212, 255, 0.14)' : 'rgba(5, 9, 20, 0.6)',
                          }}
                        >
                          {isSelected && (
                            <svg
                              viewBox="0 0 120 120"
                              className="pointer-events-none absolute -inset-2.5 w-[calc(100%+20px)] h-[calc(100%+20px)] anim-orbit-spin"
                              aria-hidden="true"
                            >
                              <circle
                                cx="60"
                                cy="60"
                                r="56"
                                fill="none"
                                stroke="rgba(245, 190, 88, 0.55)"
                                strokeWidth="1.4"
                                strokeDasharray="8 12"
                              />
                            </svg>
                          )}
                          <PlanetEmblem
                            planetId={world.biome}
                            emblemStyle={world.emblemStyle}
                            emblemHue={world.emblemHue}
                            isClassic={world.isClassic}
                            className={`w-16 h-16 lg:w-20 lg:h-20 transition-opacity ${
                              unlocked ? 'opacity-100' : 'opacity-78 saturate-[0.7]'
                            }`}
                          />
                          {!unlocked && (
                            <div className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#060b18] border border-[#94c5ff]/30 flex items-center justify-center shadow-md">
                              <Lock className="w-3 h-3 text-[#c6d4ea]" />
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col items-center text-center pointer-events-none px-2.5 py-0.5 rounded-lg bg-[#050914] border border-[#94c5ff]/18 shadow-[0_6px_18px_rgba(0,0,0,0.65)]">
                          <span
                            className={`font-display font-bold text-xs sm:text-sm whitespace-nowrap ${
                              isSelected
                                ? 'text-[#ffd670]'
                                : unlocked
                                  ? 'text-[#f2f4f8]'
                                  : 'text-[#9eb4d6]'
                            }`}
                          >
                            {world.name}
                          </span>
                          <div className="flex items-center gap-1 mt-0.5 whitespace-nowrap">
                            {unlocked ? (
                              world.sectors.length === 1 ? (
                                <div className="flex items-center gap-0.5">
                                  {[1, 2, 3].map((n) => (
                                    <StarIcon key={n} filled={starsEarned >= n} className="w-3 h-3" />
                                  ))}
                                  <span className="ml-1 font-mono-tech text-[10px] text-[#67d4ff]/85">
                                    #{world.worldNumber}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-[10px] font-mono-tech text-[#c6d4ea]/85">
                                  {allCleared ? 'CLEARED' : `${starsEarned}/${maxPStars} ★`} · #{world.worldNumber}
                                </span>
                              )
                            ) : (
                              <span className="font-mono-tech text-[10px] text-[#8ea5cc]">
                                #{world.worldNumber} · Locked
                              </span>
                            )}
                          </div>
                        </div>
                      </button>

                      {/* Individual clickable level nodes directly on the map */}
                      {world.sectors.length > 1 && (
                        <div className="flex items-center gap-1.5 mt-0.5" aria-label={`${world.name} level nodes`}>
                          {world.sectors.map((sec, sIdx) => {
                            const secUnlocked = sec.index <= unlockedIndex;
                            const secStars = save.records[sec.id]?.stars ?? 0;
                            return (
                              <button
                                key={sec.id}
                                type="button"
                                data-testid={`map-level-node-${sec.index}`}
                                title={
                                  secUnlocked
                                    ? `${sec.title} · ${secStars}/3 stars — Click to launch`
                                    : `Locked — Clear Sector ${sec.index}`
                                }
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedWorldNum(world.worldNumber);
                                  if (secUnlocked) onSelectLevel(sec);
                                }}
                                className={`px-2 py-0.5 rounded-md font-mono-tech text-[10px] flex items-center gap-1 border transition-colors cursor-pointer ${
                                  secUnlocked
                                    ? secStars > 0
                                      ? 'bg-[#1a2234]/95 border-[#f5be58]/60 text-[#ffd670] hover:bg-[#2a2f44]'
                                      : 'bg-[#0b1834]/95 border-[#67d4ff]/55 text-[#f2f4f8] hover:border-[#f5be58]'
                                    : 'bg-[#060b18]/85 border-[#94c5ff]/18 text-[#7d91b3] cursor-not-allowed'
                                }`}
                              >
                                {secUnlocked ? (
                                  <>
                                    <span>L{sIdx + 1}</span>
                                    <StarIcon filled={secStars > 0} className="w-2.5 h-2.5" />
                                  </>
                                ) : (
                                  <>
                                    <Lock className="w-2.5 h-2.5" />
                                    <span>L{sIdx + 1}</span>
                                  </>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#e8dfcf]/75 pointer-events-none">
                  <span>
                    {currentGalaxy.name} · Worlds {firstW}–{lastW} · {chartClearedCount}/{chartTotalSectors} cleared
                  </span>
                  <span className="tabular-nums">
                    {chartStars}/{chartMaxStars} chart stars · Arrows switch worlds
                  </span>
                </div>
              </section>

              {/* RIGHT: Docked Selected Planet Inspector Card */}
              <aside
                aria-label={`${activeWorld.name} sectors`}
                className="isolate relative w-full short:w-[300px] lg:w-[390px] xl:w-[420px] shrink-0 rounded-xl overflow-hidden short:overflow-y-auto cosmic-scroll border border-[#94c5ff]/20 bg-[#080f21]/95 flex flex-col short:min-h-0"
              >
                <CornerNotches color="rgba(245, 190, 88, 0.42)" size={10} />
                {/* Illustrated Horizon Banner (hue-tinted per world) with Prev/Next world step controls */}
                <div
                  key={activeWorld.worldNumber}
                  className="relative h-36 short:h-20 sm:h-40 shrink-0 overflow-hidden bg-[#0e162e] anim-world-swap"
                >
                  <img
                    src={activeWorld.backgroundUrl}
                    alt={activeWorld.name}
                    referrerPolicy="no-referrer"
                    style={bannerFilter ? { filter: bannerFilter } : undefined}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-300"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(11, 17, 38, 0.25) 0%, rgba(16, 25, 51, 0.96) 100%)',
                    }}
                  />
                  {/* Smooth Prev / Next World Buttons */}
                  <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={activeWorld.worldNumber <= 1}
                      onClick={() => stepWorld(-1)}
                      aria-label="Previous planet"
                      data-testid="prev-world-btn"
                      className="w-8 h-8 short:w-7 short:h-7 rounded-lg flex items-center justify-center bg-[#0b1126]/92 border border-[#f4efe6]/30 text-[#f4efe6] hover:border-[#f5be58] hover:text-[#ffd670] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={activeWorld.worldNumber >= TOTAL_PLANETS}
                      onClick={() => stepWorld(1)}
                      aria-label="Next planet"
                      data-testid="next-world-btn"
                      className="w-8 h-8 short:w-7 short:h-7 rounded-lg flex items-center justify-center bg-[#0b1126]/92 border border-[#f4efe6]/30 text-[#f4efe6] hover:border-[#f5be58] hover:text-[#ffd670] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="relative z-10 h-full flex flex-col justify-end p-5 short:p-2.5">
                    <div className="flex items-center gap-2 text-xs short:text-[10px] text-[#ffd670] font-medium tabular-nums">
                      <span>World {activeWorld.worldNumber} / {TOTAL_PLANETS}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{activeGalaxy.name}</span>
                    </div>
                    <h2
                      data-testid="active-world-name"
                      className="font-display font-bold text-2xl short:text-lg short:leading-tight text-[#f4efe6] truncate"
                    >
                      {activeWorld.name}
                    </h2>
                    <p className="text-xs sm:text-sm short:hidden text-[#e8dfcf]/80 mt-0.5 line-clamp-1">
                      {activeWorld.subtitle}
                    </p>
                  </div>
                </div>

                {/* Sectors List */}
                <div className="flex-1 p-4 short:p-2.5 sm:p-4 flex flex-col gap-3 short:gap-2 bg-[#080f21]/95 overflow-y-auto cosmic-scroll">
                  {/* Native Alien Creature Card (clickable to open Encyclopedia Species dossier) */}
                  {activeWorld.alien && (
                    <button
                      type="button"
                      data-testid="inspector-alien-lore-btn"
                      onClick={() => onOpenEncyclopedia(activeWorld.worldNumber, 'species')}
                      className="w-full text-left flex items-center gap-3 short:gap-2 px-3 py-2 short:px-2 short:py-1.5 rounded-lg bg-[#050a18]/90 border border-[#94c5ff]/16 hover:border-[#67d4ff]/55 transition-colors cursor-pointer group"
                    >
                      <AlienCreature
                        worldNumber={activeWorld.alien.worldNumber}
                        design={activeWorld.alien}
                        className={`w-11 h-11 short:w-8 short:h-8 shrink-0 ${
                          activeUnlocked ? '' : 'brightness-0 opacity-35'
                        }`}
                        animate={activeUnlocked}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-mono-tech text-[#67d4ff] leading-tight">
                          {activeUnlocked ? 'NATIVE ALIEN · VIEW LORE' : 'BIO-SIGNAL LOCKED'}
                        </div>
                        <div className="font-display font-bold text-sm short:text-xs text-[#f2f4f8] group-hover:text-[#ffd670] transition-colors truncate">
                          {activeUnlocked ? activeWorld.alien.speciesName : 'Unknown Species'}
                        </div>
                        <div className="text-[11px] short:hidden text-[#9eb4d6] truncate">
                          {activeUnlocked ? activeWorld.alien.quirk : activeLore.classification}
                        </div>
                      </div>
                      <BookOpen className="w-4 h-4 text-[#67d4ff]/70 group-hover:text-[#ffd670] shrink-0" />
                    </button>
                  )}

                  <div className="flex items-center justify-between text-xs short:text-[11px] text-[#e8dfcf]/70 px-1 tabular-nums">
                    <span>{activeWorld.sectors.length} sector{activeWorld.sectors.length > 1 ? 's' : ''}</span>
                    <span>{activeStars} / {activeMaxStars} stars</span>
                  </div>

                  {!activeUnlocked && prevLevel && (
                    <div className="flex items-center gap-2.5 short:gap-2 px-3.5 py-2.5 short:px-2.5 short:py-1.5 rounded-xl short:rounded-lg bg-[#0b1126] border border-[#f4efe6]/12 text-xs short:text-[10px] text-[#e8dfcf]/80">
                      <Lock className="w-4 h-4 short:w-3.5 short:h-3.5 text-[#f5be58] shrink-0" />
                      <span className="leading-snug">
                        Locked. Complete Sector {prevLevel.index + 1} to unlock.
                      </span>
                    </div>
                  )}

                  {activeWorld.sectors.map((lvl) => {
                    const unlocked = lvl.index <= unlockedIndex;
                    const record = save.records[lvl.id];
                    const stars = record?.stars ?? 0;

                    return (
                      <div
                        key={lvl.id}
                        className={`rounded-xl short:rounded-lg border p-4 short:p-2.5 flex flex-col gap-3 short:gap-2 ${
                          unlocked
                            ? 'bg-[#162144] border-[#f4efe6]/18'
                            : 'bg-[#111932] border-[#f4efe6]/10'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3 short:gap-2">
                          <div className="min-w-0">
                            <div className="text-xs short:text-[10px] text-[#e8dfcf]/65 tabular-nums">
                              Sector {lvl.index + 1} · {lvl.moves} moves · Par {lvl.parMoves}
                              {lvl.boardDesignName && (
                                <span className="short:hidden"> · {lvl.boardDesignName}</span>
                              )}
                            </div>
                            <h3
                              className={`font-display font-bold text-lg short:text-sm truncate mt-0.5 ${
                                unlocked ? 'text-[#f4efe6]' : 'text-[#c4cee3]'
                              }`}
                            >
                              {lvl.title}
                            </h3>
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0 pt-0.5">
                            {unlocked ? (
                              [1, 2, 3].map((n) => (
                                <StarIcon key={n} filled={stars >= n} className="w-5 h-5 short:w-4 short:h-4" />
                              ))
                            ) : (
                              <div className="w-7 h-7 short:w-6 short:h-6 rounded-lg bg-[#0b1126] border border-[#f4efe6]/15 flex items-center justify-center">
                                <Lock className="w-3.5 h-3.5 short:w-3 short:h-3 text-[#9aa5bd]" />
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Mini objective icons preview */}
                        <div
                          className={`flex flex-wrap items-center gap-3 short:gap-2 text-xs short:text-[11px] ${
                            unlocked ? 'text-[#e8dfcf]/80' : 'text-[#9aa5bd]/80'
                          }`}
                        >
                          {lvl.objectives.map((obj, oIdx) => (
                            <div key={oIdx} className="flex items-center gap-1.5 short:gap-1 tabular-nums">
                              <div className="relative w-5 h-5 short:w-4 short:h-4 flex items-center justify-center">
                                {obj.kind === 'tile' && obj.tileColor && (
                                  <TileIcon color={obj.tileColor} className="w-full h-full" />
                                )}
                                {obj.kind === 'ice' && (
                                  <div className="relative w-full h-full rounded bg-[#1e3a5f]/80">
                                    <IceOverlay layers={2} />
                                  </div>
                                )}
                                {obj.kind === 'crate' && <CrateIcon layers={1} className="w-full h-full" />}
                                {obj.kind === 'score' && <StarIcon filled className="w-4 h-4 short:w-3.5 short:h-3.5" />}
                              </div>
                              <span>{obj.kind === 'score' ? obj.target.toLocaleString() : obj.target}</span>
                            </div>
                          ))}
                          {record && (
                            <span className="ml-auto text-[#ffd670] font-medium tabular-nums">
                              Best {record.bestScore.toLocaleString()}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={!unlocked}
                          aria-disabled={!unlocked}
                          data-testid={`sector-btn-${lvl.index}`}
                          onClick={() => {
                            if (unlocked) onSelectLevel(lvl);
                          }}
                          className={`w-full py-2.5 short:py-1.5 rounded-xl short:rounded-lg font-display font-bold text-sm short:text-xs flex items-center justify-center gap-2 transition-colors ${
                            unlocked
                              ? 'bg-[#f5be58] text-[#171108] hover:bg-[#ffd670] cursor-pointer active:scale-[0.99]'
                              : 'bg-[#0b1126] text-[#9aa5bd] border border-[#f4efe6]/12 cursor-not-allowed'
                          }`}
                        >
                          {unlocked ? (
                            <>
                              <Play className="w-4 h-4 short:w-3.5 short:h-3.5" />
                              <span>{stars > 0 ? 'Replay Sector' : 'Launch Sector'}</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-4 h-4 short:w-3.5 short:h-3.5" />
                              <span>Locked · Clear Sector {lvl.index}</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </aside>
            </div>
          </div>
        ) : tab === 'community' ? (
          <div className="max-w-4xl mx-auto px-5 py-6 sm:px-8 sm:py-8 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-xl flex items-center gap-2">
                  <Globe2 className="w-5 h-5 text-[#38bdf8]" />
                  <span>Community Levels</span>
                </h2>
                <p className="text-xs sm:text-sm text-[#e8dfcf]/70">
                  Play puzzle sectors uploaded by explorers around the galaxy.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loadCommunity()}
                  disabled={communityLoading}
                  aria-label="Refresh community levels"
                  className="w-10 h-10 rounded-xl bg-[#152042] border border-[#f4efe6]/20 hover:border-[#f5be58] flex items-center justify-center cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${communityLoading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenEditor()}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#f5be58] text-[#171108] font-display font-semibold text-sm hover:bg-[#ffd670] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Upload Level</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-4 h-4 text-[#e8dfcf]/50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={communitySearch}
                  onChange={(e) => setCommunitySearch(e.target.value)}
                  placeholder="Search levels or creator…"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#121b36] border border-[#f4efe6]/18 text-xs sm:text-sm text-[#f4efe6] placeholder:text-[#e8dfcf]/45 focus:outline-none focus:border-[#f5be58]"
                />
              </div>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#121b36] border border-[#f4efe6]/15">
                {(['newest', 'popular'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setCommunitySort(s)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                      communitySort === s
                        ? 'bg-[#f5be58] text-[#171108]'
                        : 'text-[#e8dfcf]/75 hover:text-white'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {communityError && (
              <div className="px-3.5 py-2.5 rounded-xl bg-rose-950/60 border border-rose-400/35 text-xs text-rose-200">
                {communityError}
              </div>
            )}

            {communityLoading ? (
              <div className="rounded-2xl border border-[#f4efe6]/15 bg-[#121b36] p-10 flex flex-col items-center gap-2 text-[#e8dfcf]/70">
                <Loader2 className="w-6 h-6 animate-spin text-[#ffd670]" />
                <p className="text-xs">Loading community sectors…</p>
              </div>
            ) : filteredCommunity.length === 0 ? (
              <div className="rounded-2xl border border-[#f4efe6]/15 bg-[#121b36] p-10 text-center flex flex-col items-center gap-3">
                <Globe2 className="w-8 h-8 text-[#38bdf8]/80" />
                <h3 className="font-display font-semibold text-lg">No community sectors yet</h3>
                <p className="text-sm text-[#e8dfcf]/70 max-w-sm">
                  Be the first explorer to design a board in the Level Editor and press Publish Online!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredCommunity.map((rec) => {
                  const planet = PLANETS[rec.planetId];
                  const isMine = currentUid !== null && currentUid === rec.creatorUid;
                  return (
                    <div
                      key={rec.id}
                      className="rounded-2xl border border-[#f4efe6]/15 bg-[#121b36] p-4 flex flex-col gap-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <PlanetEmblem planetId={rec.planetId} className="w-10 h-10 shrink-0" />
                          <div className="min-w-0">
                            <h3 className="font-display font-bold text-base truncate text-[#f4efe6]">
                              {rec.title}
                            </h3>
                            <p className="text-[11px] text-[#e8dfcf]/65 tabular-nums">
                              {planet.name} · {rec.rows}×{rec.cols} · {rec.moves} moves · {rec.plays.toLocaleString()} plays
                            </p>
                          </div>
                        </div>
                      </div>

                      {rec.description && (
                        <p className="text-xs text-[#e8dfcf]/80 line-clamp-2">{rec.description}</p>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          onInspectPilot?.(
                            isMine
                              ? 'self'
                              : {
                                  uid: rec.creatorUid,
                                  pilotName: rec.creatorName,
                                  pilotCode: rec.creatorCode,
                                  featuredBadgeId: rec.creatorBadgeId,
                                },
                          )
                        }
                        className="flex items-center gap-2 text-left hover:opacity-90 cursor-pointer"
                      >
                        <PilotBadgeAvatar badgeId={rec.creatorBadgeId} className="w-6 h-6" />
                        <span className="text-xs font-medium text-[#ffd670] truncate">
                          {rec.creatorName}
                        </span>
                        <span className="text-[10px] font-mono text-[#bae6fd]/75 shrink-0">
                          {rec.creatorCode}
                        </span>
                      </button>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            const cfg = communityRecordToLevelConfig(rec);
                            void incrementCommunityLevelPlays(rec.id);
                            setCommunityLevels((prev) =>
                              prev.map((x) => (x.id === rec.id ? { ...x, plays: x.plays + 1 } : x)),
                            );
                            if (onPlayCommunityLevel) onPlayCommunityLevel(cfg);
                            else onSelectLevel(cfg);
                          }}
                          className="flex-1 py-2.5 rounded-xl bg-[#f5be58] text-[#171108] font-display font-bold text-sm hover:bg-[#ffd670] flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Play className="w-4 h-4" />
                          <span>Play</span>
                        </button>
                        {isMine && (
                          <button
                            type="button"
                            aria-label={`Delete uploaded level ${rec.title}`}
                            onClick={async () => {
                              try {
                                await deleteCommunityLevel(rec.id);
                                setCommunityLevels((prev) => prev.filter((x) => x.id !== rec.id));
                              } catch {
                                setCommunityError('Could not delete this uploaded level.');
                              }
                            }}
                            className="w-10 h-10 rounded-xl bg-[#18244a] border border-[#f4efe6]/20 hover:border-rose-400 hover:text-rose-300 flex items-center justify-center cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="max-w-4xl mx-auto px-5 py-6 sm:px-8 sm:py-8 flex flex-col gap-5">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-[#e8dfcf]/75">
                Build, test, export, and publish your own custom puzzle sectors online.
              </p>
              <button
                type="button"
                onClick={() => onOpenEditor()}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#f5be58] text-[#171108] font-display font-semibold text-sm hover:bg-[#ffd670] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>New Level</span>
              </button>
            </div>

            {save.customLevels.length === 0 ? (
              <div className="rounded-2xl border border-[#f4efe6]/15 bg-[#121b36] p-10 text-center flex flex-col items-center gap-3">
                <PencilRuler className="w-8 h-8 text-[#f5be58]/80" />
                <h3 className="font-display font-semibold text-lg">No custom sectors yet</h3>
                <p className="text-sm text-[#e8dfcf]/70 max-w-sm">
                  Open the Level Editor to paint ice panels, cargo crates, and asteroid cutouts, then playtest immediately.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenEditor()}
                  className="mt-2 px-5 py-2.5 rounded-xl bg-[#f5be58] text-[#171108] font-display font-semibold text-sm hover:bg-[#ffd670] cursor-pointer"
                >
                  Open Level Editor
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {save.customLevels.map((lvl) => {
                  const planet = PLANETS[lvl.planetId];
                  const record = save.records[lvl.id];
                  return (
                    <div
                      key={lvl.id}
                      className="rounded-2xl border border-[#f4efe6]/15 bg-[#121b36] p-4 flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <PlanetEmblem planetId={lvl.planetId} className="w-10 h-10 shrink-0" />
                          <div className="min-w-0">
                            <h3 className="font-display font-semibold text-base truncate">
                              {lvl.title}
                            </h3>
                            <p className="text-xs text-[#e8dfcf]/70 tabular-nums">
                              {planet.name} · {lvl.rows}×{lvl.cols} · {lvl.moves} moves
                            </p>
                          </div>
                        </div>
                        {record && (
                          <div className="flex items-center gap-0.5 shrink-0">
                            {[1, 2, 3].map((n) => (
                              <StarIcon key={n} filled={record.stars >= n} className="w-4 h-4" />
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onSelectLevel(lvl)}
                          className="flex-1 py-2.5 rounded-xl bg-[#f5be58] text-[#171108] font-display font-semibold text-sm hover:bg-[#ffd670] cursor-pointer"
                        >
                          Play
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenEditor(lvl)}
                          className="px-4 py-2.5 rounded-xl bg-[#18244a] border border-[#f4efe6]/20 hover:border-[#f5be58]/60 text-sm font-medium cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${lvl.title}`}
                          onClick={() => onDeleteCustom(lvl.id)}
                          className="w-10 h-10 rounded-xl bg-[#18244a] border border-[#f4efe6]/20 hover:border-rose-400 hover:text-rose-300 flex items-center justify-center cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
