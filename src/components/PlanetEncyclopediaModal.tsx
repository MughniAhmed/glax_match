import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Film,
  Lock,
  Play,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  GALAXIES,
  TOTAL_PLANETS,
  WorldEntry,
  getAllCampaignLevels,
  getAllWorlds,
  getWorldByNumber,
} from '../game/galaxy';
import { ENCYCLOPEDIA_BG_URL } from '../game/levels';
import {
  EncyclopediaFilter,
  computeEncyclopediaSummary,
  filterEncyclopediaWorlds,
  getLoreForWorld,
  getWorldStarTotals,
  isAlienSpeciesUnlocked,
  isWorldCleared,
  isWorldUnlocked,
} from '../game/lore';
import { computeSequentialUnlockedIndex } from '../game/storage';
import { LevelConfig, SaveData } from '../game/types';
import { AlienCreature } from './AlienCreature';
import { PlanetEmblem, StarIcon } from './PlanetEmblem';

interface PlanetEncyclopediaModalProps {
  save: SaveData;
  initialWorldNumber?: number;
  initialTab?: 'lore' | 'species';
  onJumpToWorld?: (worldNumber: number) => void;
  onLaunchLevel?: (level: LevelConfig) => void;
  onWatchCutscene?: (worldNumber: number) => void;
  onClose: () => void;
}

const PAGE_SIZE = 60;

export const CornerNotches: React.FC<{ color?: string; size?: number }> = ({
  color = 'rgba(103, 212, 255, 0.45)',
  size = 10,
}) => (
  <div className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="absolute top-0 left-0"
    >
      <path d={`M0 ${size} V1 H${size}`} fill="none" stroke={color} strokeWidth="1.5" />
    </svg>
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="absolute top-0 right-0"
    >
      <path d={`M0 1 H${size - 1} V${size}`} fill="none" stroke={color} strokeWidth="1.5" />
    </svg>
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="absolute bottom-0 left-0"
    >
      <path d={`M1 0 V${size - 1} H${size}`} fill="none" stroke={color} strokeWidth="1.5" />
    </svg>
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="absolute bottom-0 right-0"
    >
      <path d={`M0 ${size - 1} H${size - 1} V0`} fill="none" stroke={color} strokeWidth="1.5" />
    </svg>
  </div>
);

export const PlanetEncyclopediaModal: React.FC<PlanetEncyclopediaModalProps> = ({
  save,
  initialWorldNumber = 1,
  initialTab = 'lore',
  onJumpToWorld,
  onLaunchLevel,
  onWatchCutscene,
  onClose,
}) => {
  const allWorlds = useMemo(() => getAllWorlds(), []);
  const allLevels = useMemo(() => getAllCampaignLevels(), []);
  const unlockedIndex = useMemo(() => computeSequentialUnlockedIndex(save.records), [save.records]);
  const summary = useMemo(() => computeEncyclopediaSummary(save), [save]);

  const [selectedWorldNum, setSelectedWorldNum] = useState<number>(() =>
    Math.max(1, Math.min(TOTAL_PLANETS, Math.floor(initialWorldNumber))),
  );
  const [dossierTab, setDossierTab] = useState<'lore' | 'species'>(initialTab);
  const [filter, setFilter] = useState<EncyclopediaFilter>('all');
  const [galaxyFilter, setGalaxyFilter] = useState<number | 'all'>('all');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [mobileView, setMobileView] = useState<'detail' | 'list'>('detail');

  useEffect(() => {
    setSelectedWorldNum(Math.max(1, Math.min(TOTAL_PLANETS, Math.floor(initialWorldNumber))));
    setDossierTab(initialTab);
  }, [initialWorldNumber, initialTab]);

  const filteredWorlds = useMemo(
    () =>
      filterEncyclopediaWorlds(allWorlds, save, unlockedIndex, {
        filter,
        galaxyIndex: galaxyFilter,
        query,
      }),
    [allWorlds, save, unlockedIndex, filter, galaxyFilter, query],
  );

  // Reset pagination whenever filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filter, galaxyFilter, query]);

  const activeWorld = useMemo(
    () => getWorldByNumber(selectedWorldNum),
    [selectedWorldNum],
  );
  const activeGalaxy = GALAXIES[activeWorld.galaxyIndex] ?? GALAXIES[0];
  const activeLore = useMemo(() => getLoreForWorld(activeWorld), [activeWorld]);
  const activeUnlocked = isWorldUnlocked(activeWorld, unlockedIndex);
  const activeCleared = isWorldCleared(activeWorld, save);
  const activeSpeciesUnlocked = isAlienSpeciesUnlocked(activeWorld, save, unlockedIndex);
  const activeStars = getWorldStarTotals(activeWorld, save);

  const prevRequiredSector = useMemo(() => {
    const firstIdx = activeWorld.sectors[0]?.index ?? 0;
    if (firstIdx <= 0) return null;
    return allLevels[firstIdx - 1] ?? null;
  }, [activeWorld, allLevels]);

  const launchableSector = useMemo(() => {
    const playable = activeWorld.sectors.filter((s) => s.index <= unlockedIndex);
    if (playable.length === 0) return null;
    const firstUncleared = playable.find((s) => (save.records[s.id]?.stars ?? 0) === 0);
    return firstUncleared ?? playable[0];
  }, [activeWorld, unlockedIndex, save.records]);

  const stepSelected = useCallback(
    (delta: -1 | 1) => {
      if (filteredWorlds.length === 0) return;
      const idx = filteredWorlds.findIndex((w) => w.worldNumber === selectedWorldNum);
      if (idx === -1) {
        setSelectedWorldNum(filteredWorlds[0].worldNumber);
        return;
      }
      const nextIdx = Math.max(0, Math.min(filteredWorlds.length - 1, idx + delta));
      setSelectedWorldNum(filteredWorlds[nextIdx].worldNumber);
    },
    [filteredWorlds, selectedWorldNum],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        stepSelected(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        stepSelected(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stepSelected]);

  const bannerFilter =
    activeWorld.hueShift !== 0 || activeWorld.saturate !== 1
      ? `hue-rotate(${activeWorld.hueShift}deg) saturate(${activeWorld.saturate})`
      : undefined;

  const displayedWorlds = filteredWorlds.slice(0, visibleCount);
  const hasMore = filteredWorlds.length > visibleCount;
  const discoveryPct = Math.round((summary.chartedWorlds / Math.max(1, summary.totalWorlds)) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-[#02040b]/94"
      role="dialog"
      aria-modal="true"
      aria-label="Planet Encyclopedia"
      data-testid="planet-encyclopedia-modal"
    >
      {/* Modal Shell */}
      <div className="relative w-full max-w-[1260px] h-[min(94dvh,840px)] flex flex-col rounded-xl overflow-hidden bg-[#060b18] scifi-frame">
        {/* Background Key Art */}
        <img
          src={ENCYCLOPEDIA_BG_URL}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(135deg, rgba(4, 7, 17, 0.9) 0%, rgba(5, 10, 24, 0.84) 55%, rgba(4, 8, 20, 0.92) 100%)',
          }}
        />
        <CornerNotches color="rgba(103, 212, 255, 0.5)" size={12} />

        {/* Header */}
        <header className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 px-4 py-3 sm:px-6 sm:py-4 border-b border-[#94c5ff]/15 shrink-0">
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#0d1832] border border-[#67d4ff]/35 flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-[#67d4ff]" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-bold text-base sm:text-xl text-[#f2f4f8] tracking-wide whitespace-nowrap">
                  Planet Encyclopedia
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-[#b8c7e0]/80 tabular-nums">
                  <span>{summary.unlockedWorlds.toLocaleString()} / {summary.totalWorlds.toLocaleString()} unlocked</span>
                  <span aria-hidden="true">·</span>
                  <span>{summary.chartedWorlds.toLocaleString()} charted ({discoveryPct}%)</span>
                  <span aria-hidden="true" className="hidden sm:inline">·</span>
                  <span className="hidden sm:inline text-[#67d4ff]">
                    {summary.speciesUnlocked.toLocaleString()} alien species logged
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Planet Encyclopedia"
              data-testid="encyclopedia-close-btn"
              className="sm:hidden w-9 h-9 rounded-lg flex items-center justify-center bg-[#0d1832] border border-[#94c5ff]/25 text-[#f2f4f8] hover:border-[#f5be58] hover:text-[#ffd670] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            {/* Mobile view switcher */}
            <div className="flex lg:hidden items-center p-0.5 rounded-lg bg-[#0b1328] border border-[#94c5ff]/18 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setMobileView('list')}
                className={`flex-1 sm:flex-initial px-3 py-1.5 rounded text-xs font-medium cursor-pointer whitespace-nowrap ${
                  mobileView === 'list' ? 'bg-[#67d4ff] text-[#050814]' : 'text-[#b8c7e0]'
                }`}
              >
                Index
              </button>
              <button
                type="button"
                onClick={() => setMobileView('detail')}
                className={`flex-1 sm:flex-initial px-3 py-1.5 rounded text-xs font-medium cursor-pointer whitespace-nowrap ${
                  mobileView === 'detail' ? 'bg-[#67d4ff] text-[#050814]' : 'text-[#b8c7e0]'
                }`}
              >
                Entry
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Planet Encyclopedia"
              data-testid="encyclopedia-close-btn-desktop"
              className="hidden sm:flex w-10 h-10 rounded-lg items-center justify-center bg-[#0d1832] border border-[#94c5ff]/25 text-[#f2f4f8] hover:border-[#f5be58] hover:text-[#ffd670] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Body Split */}
        <div className="relative z-10 flex-1 min-h-0 flex flex-col lg:flex-row">
          {/* Left Archive Browser */}
          <aside
            aria-label="World archive index"
            className={`${
              mobileView === 'list' ? 'flex' : 'hidden lg:flex'
            } flex-col w-full lg:w-[340px] xl:w-[360px] min-h-0 border-r border-[#94c5ff]/14 bg-[#050914]/65 shrink-0`}
          >
            {/* Controls */}
            <div className="p-3.5 sm:p-4 flex flex-col gap-2.5 border-b border-[#94c5ff]/12 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-[#8ea5cc] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search #, world, or species..."
                  aria-label="Search worlds and alien species"
                  data-testid="encyclopedia-search"
                  className="w-full bg-[#0a1328] border border-[#94c5ff]/20 rounded-lg pl-9 pr-3 py-2 text-xs sm:text-sm text-[#f2f4f8] placeholder:text-[#8ea5cc]/60 focus:outline-none focus:border-[#67d4ff]"
                />
              </div>

              <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#091124] border border-[#94c5ff]/14">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'unlocked', label: 'Open' },
                    { id: 'locked', label: 'Locked' },
                    { id: 'classic', label: 'Core 5' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`encyclopedia-filter-${item.id}`}
                    onClick={() => setFilter(item.id)}
                    className={`py-1.5 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      filter === item.id
                        ? 'bg-[#f5be58] text-[#171108]'
                        : 'text-[#b8c7e0]/80 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <select
                value={galaxyFilter === 'all' ? 'all' : String(galaxyFilter)}
                onChange={(e) => {
                  const val = e.target.value;
                  setGalaxyFilter(val === 'all' ? 'all' : Number(val));
                }}
                aria-label="Filter by galaxy"
                className="w-full bg-[#0a1328] border border-[#94c5ff]/20 rounded-lg px-3 py-2 text-xs text-[#f2f4f8] focus:outline-none focus:border-[#67d4ff] cursor-pointer"
              >
                <option value="all">All 20 Galaxies ({allWorlds.length})</option>
                {GALAXIES.map((g) => (
                  <option key={g.index} value={String(g.index)}>
                    G{g.index + 1}: {g.name} ({g.startWorld}–{g.endWorld})
                  </option>
                ))}
              </select>

              <div className="flex items-center justify-between text-[11px] text-[#8ea5cc] tabular-nums">
                <span>{filteredWorlds.length.toLocaleString()} matching worlds</span>
                <span>Arrows step entries</span>
              </div>
            </div>

            {/* Scrollable World List */}
            <div className="flex-1 min-h-0 overflow-y-auto cosmic-scroll p-2.5 flex flex-col gap-1.5">
              {filteredWorlds.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#8ea5cc]">
                  No worlds match that filter. Try clearing the search query.
                </div>
              ) : (
                <>
                  {displayedWorlds.map((w: WorldEntry) => {
                    const unlocked = isWorldUnlocked(w, unlockedIndex);
                    const speciesOpen = isAlienSpeciesUnlocked(w, save, unlockedIndex);
                    const isSelected = w.worldNumber === activeWorld.worldNumber;
                    const wStars = getWorldStarTotals(w, save);

                    return (
                      <button
                        key={w.worldNumber}
                        type="button"
                        data-testid={`encyclopedia-item-${w.worldNumber}`}
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedWorldNum(w.worldNumber);
                          setMobileView('detail');
                        }}
                        className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#122244] border border-[#67d4ff]/55'
                            : 'bg-transparent border border-transparent hover:bg-[#0d1832]/80 hover:border-[#94c5ff]/18'
                        }`}
                      >
                        <div className="relative shrink-0">
                          <PlanetEmblem
                            planetId={w.biome}
                            emblemStyle={w.emblemStyle}
                            emblemHue={w.emblemHue}
                            isClassic={w.isClassic}
                            className={`w-9 h-9 ${unlocked ? 'opacity-100' : 'opacity-65 saturate-50'}`}
                          />
                          {!unlocked && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#060b18] border border-[#94c5ff]/30 flex items-center justify-center">
                              <Lock className="w-2.5 h-2.5 text-[#8ea5cc]" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span
                              className={`font-display font-semibold text-sm truncate ${
                                isSelected ? 'text-[#ffd670]' : unlocked ? 'text-[#f2f4f8]' : 'text-[#9aaec9]'
                              }`}
                            >
                              {w.name}
                            </span>
                            <span className="font-mono-tech text-[10px] text-[#8ea5cc] shrink-0">
                              #{String(w.worldNumber).padStart(3, '0')}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px] text-[#8ea5cc]/85 mt-0.5">
                            <span className="truncate">
                              {speciesOpen ? w.alien.speciesName : 'Species uncharted'}
                            </span>
                            <span className="flex items-center gap-0.5 shrink-0 tabular-nums">
                              {unlocked ? (
                                <>
                                  <StarIcon filled={wStars.earned > 0} className="w-3 h-3" />
                                  <span>{wStars.earned}/{wStars.max}</span>
                                </>
                              ) : (
                                <span>Locked</span>
                              )}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}

                  {hasMore && (
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                      className="mt-1 py-2.5 rounded-lg border border-[#94c5ff]/20 bg-[#0b152c] text-xs font-medium text-[#67d4ff] hover:border-[#67d4ff]/55 cursor-pointer"
                    >
                      Show more ({(filteredWorlds.length - visibleCount).toLocaleString()} remaining)
                    </button>
                  )}
                </>
              )}
            </div>
          </aside>

          {/* Right Detailed World & Alien Dossier */}
          <section
            aria-label={`${activeWorld.name} archive dossier`}
            className={`${
              mobileView === 'detail' ? 'flex' : 'hidden lg:flex'
            } flex-1 min-w-0 min-h-0 flex-col overflow-hidden`}
          >
            {/* World Horizon Banner */}
            <div
              key={activeWorld.worldNumber}
              className="relative h-36 sm:h-48 shrink-0 overflow-hidden bg-[#060b18] border-b border-[#94c5ff]/14 anim-world-swap"
            >
              <img
                src={activeWorld.backgroundUrl}
                alt={activeWorld.name}
                referrerPolicy="no-referrer"
                style={bannerFilter ? { filter: bannerFilter } : undefined}
                className={`absolute inset-0 w-full h-full object-cover ${
                  activeUnlocked ? 'opacity-90' : 'opacity-40 saturate-50'
                }`}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(5, 8, 20, 0.25) 0%, rgba(6, 11, 24, 0.72) 55%, rgba(6, 11, 24, 0.98) 100%)',
                }}
              />

              {/* Prev / Next Navigation */}
              <div className="absolute top-3 right-3 sm:top-4 sm:right-5 flex items-center gap-1.5 z-10">
                <button
                  type="button"
                  onClick={() => stepSelected(-1)}
                  aria-label="Previous world entry"
                  className="w-9 h-9 rounded-lg flex items-center justify-center bg-[#060b18]/85 border border-[#94c5ff]/25 text-[#f2f4f8] hover:border-[#f5be58] hover:text-[#ffd670] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepSelected(1)}
                  aria-label="Next world entry"
                  className="w-9 h-9 rounded-lg flex items-center justify-center bg-[#060b18]/85 border border-[#94c5ff]/25 text-[#f2f4f8] hover:border-[#f5be58] hover:text-[#ffd670] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="relative z-10 h-full flex items-end justify-between gap-4 p-4 sm:p-6">
                <div className="flex items-end gap-4 min-w-0">
                  <div className="relative shrink-0 hidden sm:block">
                    <PlanetEmblem
                      planetId={activeWorld.biome}
                      emblemStyle={activeWorld.emblemStyle}
                      emblemHue={activeWorld.emblemHue}
                      isClassic={activeWorld.isClassic}
                      className={`w-20 h-20 drop-shadow-[0_12px_28px_rgba(0,0,0,0.65)] ${
                        activeUnlocked ? '' : 'opacity-65 saturate-50'
                      }`}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#67d4ff] font-mono-tech">
                      <span>WORLD {String(activeWorld.worldNumber).padStart(3, '0')} / {TOTAL_PLANETS}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans text-[#e4ecf8]/85">{activeGalaxy.name}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans text-[#f5be58]">
                        {activeCleared ? 'Charted' : activeUnlocked ? 'Reachable' : 'Locked'}
                      </span>
                    </div>
                    <h3
                      data-testid="encyclopedia-active-world"
                      className="font-display font-bold text-2xl sm:text-3xl text-[#f2f4f8] tracking-wide mt-0.5 truncate"
                    >
                      {activeWorld.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#c6d4ea]/85 mt-0.5 truncate">
                      {activeLore.classification} · {activeLore.starSystem}
                    </p>
                  </div>
                </div>

                <div className="hidden md:flex flex-col items-end shrink-0 text-right tabular-nums">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(6, activeStars.max) }).map((_, i) => (
                      <StarIcon key={i} filled={activeStars.earned > i} className="w-4 h-4" />
                    ))}
                  </div>
                  <span className="text-xs text-[#c6d4ea]/80 mt-1">
                    {activeStars.earned} / {activeStars.max} stars
                  </span>
                </div>
              </div>
            </div>

            {/* Sub-Navigation Tabs inside Dossier */}
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 pt-4 pb-2 border-b border-[#94c5ff]/12 shrink-0">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#091226] border border-[#94c5ff]/15">
                <button
                  type="button"
                  data-testid="encyclopedia-tab-lore"
                  onClick={() => setDossierTab('lore')}
                  className={`px-3.5 py-1.5 rounded text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    dossierTab === 'lore'
                      ? 'bg-[#f5be58] text-[#171108]'
                      : 'text-[#c6d4ea] hover:text-white'
                  }`}
                >
                  Planetary Lore
                </button>
                <button
                  type="button"
                  data-testid="encyclopedia-tab-species"
                  onClick={() => setDossierTab('species')}
                  className={`px-3.5 py-1.5 rounded text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                    dossierTab === 'species'
                      ? 'bg-[#67d4ff] text-[#050814]'
                      : 'text-[#c6d4ea] hover:text-white'
                  }`}
                >
                  <span>Alien Species</span>
                  {!activeSpeciesUnlocked && <Lock className="w-3 h-3" />}
                </button>
              </div>

              <span className="hidden sm:inline font-mono-tech text-[11px] text-[#8ea5cc]">
                {activeLore.coordinates}
              </span>
            </div>

            {/* Tab Content */}
            <div className="flex-1 min-h-0 overflow-y-auto cosmic-scroll p-4 sm:p-5 flex flex-col gap-4">
              {dossierTab === 'lore' ? (
                <>
                  {/* Lore Prose */}
                  <div className="flex flex-col gap-2.5 max-w-3xl">
                    <h4 className="font-display font-bold text-lg sm:text-xl text-[#ffd670]">
                      {activeLore.loreTitle}
                    </h4>
                    <p
                      data-testid="encyclopedia-lore-text"
                      className="text-sm sm:text-[15px] text-[#dce5f5]/90 leading-relaxed"
                    >
                      {activeLore.loreDescription}
                    </p>
                  </div>

                  {/* Planetary Telemetry Grid (clean hairline dividers, no card-in-card spam) */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 pt-4 border-t border-[#94c5ff]/14">
                    {[
                      { label: 'Star System', value: activeLore.starSystem },
                      { label: 'Surface Gravity', value: activeLore.gravityG },
                      { label: 'Mean Temperature', value: activeLore.surfaceTempC },
                      { label: 'Atmosphere', value: activeLore.atmosphere },
                      { label: 'Orbital Day', value: activeLore.dayLength },
                      { label: 'Hazard Profile', value: activeLore.hazardProfile },
                    ].map((metric) => (
                      <div key={metric.label} className="min-w-0">
                        <div className="text-[11px] text-[#8ea5cc]">{metric.label}</div>
                        <div className="font-display font-semibold text-sm text-[#f2f4f8] mt-0.5 tabular-nums">
                          {metric.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Expedition Field Log */}
                  <div className="pt-4 border-t border-[#94c5ff]/14 flex flex-col gap-1.5">
                    <div className="text-xs font-medium text-[#67d4ff]">Field Log Excerpt</div>
                    {activeUnlocked ? (
                      <p className="text-sm text-[#c6d4ea]/90 leading-relaxed italic">
                        “{activeLore.expeditionLog}”
                      </p>
                    ) : (
                      <div className="flex items-center gap-2.5 text-sm text-[#9aaec9]">
                        <Lock className="w-4 h-4 text-[#f5be58] shrink-0" />
                        <span>
                          Field log sealed.{' '}
                          {prevRequiredSector
                            ? `Clear Sector ${prevRequiredSector.index + 1} (${prevRequiredSector.title}) to unlock orbital survey notes.`
                            : 'Unlock this sector to read orbital survey notes.'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Compact Species Preview Row */}
                  <div className="pt-4 border-t border-[#94c5ff]/14 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-14 h-14 rounded-xl border flex items-center justify-center shrink-0 ${
                          activeSpeciesUnlocked
                            ? 'bg-[#0b1730] border-[#67d4ff]/35'
                            : 'bg-[#070c1b] border-[#94c5ff]/18'
                        }`}
                      >
                        <AlienCreature
                          worldNumber={activeWorld.alien.worldNumber}
                          design={activeWorld.alien}
                          className={`w-12 h-12 ${
                            activeSpeciesUnlocked ? '' : 'brightness-0 opacity-30'
                          }`}
                          animate={activeSpeciesUnlocked}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] text-[#8ea5cc]">Native Alien Species</div>
                        <div className="font-display font-bold text-base text-[#f2f4f8] truncate">
                          {activeSpeciesUnlocked ? activeWorld.alien.speciesName : 'Encrypted Lifeform'}
                        </div>
                        <div className="text-xs text-[#b8c7e0]/80 truncate">
                          {activeSpeciesUnlocked
                            ? activeWorld.alien.quirk
                            : 'Reach this world on the Star Chart to unlock scan'}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDossierTab('species')}
                      className="px-4 py-2 rounded-lg border border-[#67d4ff]/40 bg-[#0b1a36] text-xs font-medium text-[#67d4ff] hover:border-[#67d4ff] hover:bg-[#10264c] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Inspect Species
                    </button>
                  </div>
                </>
              ) : (
                /* Alien Species Dedicated Tab */
                <div className="flex flex-col sm:flex-row gap-6 items-start">
                  <div className="relative w-full sm:w-56 aspect-square rounded-xl border border-[#94c5ff]/22 bg-[#070e22] flex flex-col items-center justify-center p-5 shrink-0 overflow-hidden">
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background: activeSpeciesUnlocked
                          ? `radial-gradient(circle at 50% 45%, ${activeWorld.accentHex}2a 0%, transparent 68%)`
                          : 'radial-gradient(circle at 50% 45%, rgba(103,212,255,0.08) 0%, transparent 68%)',
                      }}
                    />
                    <CornerNotches
                      color={activeSpeciesUnlocked ? 'rgba(245, 190, 88, 0.5)' : 'rgba(148, 197, 255, 0.25)'}
                      size={10}
                    />
                    <AlienCreature
                      worldNumber={activeWorld.alien.worldNumber}
                      design={activeWorld.alien}
                      className={`relative z-10 w-36 h-36 ${
                        activeSpeciesUnlocked ? '' : 'brightness-0 opacity-25'
                      }`}
                      animate={activeSpeciesUnlocked}
                    />
                    {!activeSpeciesUnlocked && (
                      <div className="relative z-10 mt-1 flex items-center gap-1.5 text-xs text-[#f5be58] font-medium">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Uncharted</span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col gap-4">
                    <div>
                      <div className="text-xs text-[#67d4ff] font-medium">
                        {activeSpeciesUnlocked ? 'Cataloged Xenofauna' : 'Encrypted Bio-Signature'}
                      </div>
                      <h4
                        data-testid="encyclopedia-species-name"
                        className="font-display font-bold text-2xl text-[#f2f4f8] mt-0.5"
                      >
                        {activeSpeciesUnlocked ? activeWorld.alien.speciesName : 'Unknown Species'}
                      </h4>
                      <p className="text-xs text-[#8ea5cc] mt-0.5">
                        Native to World #{activeWorld.worldNumber} · {activeWorld.name}
                      </p>
                    </div>

                    {activeSpeciesUnlocked ? (
                      <>
                        <p className="text-sm sm:text-[15px] text-[#dce5f5]/90 leading-relaxed max-w-2xl">
                          {activeLore.alienLore}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5 pt-4 border-t border-[#94c5ff]/14">
                          <div>
                            <div className="text-[11px] text-[#8ea5cc]">Preferred Habitat</div>
                            <div className="font-display font-semibold text-sm text-[#f2f4f8] mt-0.5">
                              {activeLore.alienHabitat}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-[#8ea5cc]">Temperament</div>
                            <div className="font-display font-semibold text-sm text-[#f2f4f8] mt-0.5">
                              {activeLore.alienTemperament}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-[#8ea5cc]">Observed Diet</div>
                            <div className="font-display font-semibold text-sm text-[#f2f4f8] mt-0.5">
                              {activeLore.alienDiet}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-[#8ea5cc]">Known Quirk</div>
                            <div className="font-display font-semibold text-sm text-[#ffd670] mt-0.5">
                              {activeWorld.alien.quirk}
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#94c5ff]/14 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#9aaec9] capitalize">
                          <span>Form: {activeWorld.alien.bodyShape}</span>
                          <span aria-hidden="true">·</span>
                          <span>Optics: {activeWorld.alien.eyeStyle.replace('-', ' ')}</span>
                          <span aria-hidden="true">·</span>
                          <span>Crest: {activeWorld.alien.headgear.replace('-', ' ')}</span>
                        </div>
                      </>
                    ) : (
                      <div className="pt-4 border-t border-[#94c5ff]/14 flex flex-col gap-3 max-w-lg">
                        <p className="text-sm text-[#b8c7e0]/85 leading-relaxed">
                          Long-range sensors detect a living signal on {activeWorld.name}, but full visual anatomy and behavioral records unlock only after your expedition reaches this world.
                        </p>
                        <div className="flex items-center gap-2 text-xs text-[#f5be58]">
                          <Sparkles className="w-4 h-4 shrink-0" />
                          <span>
                            {prevRequiredSector
                              ? `Unlock requirement: Clear Sector ${prevRequiredSector.index + 1} (${prevRequiredSector.title}).`
                              : 'Reach this planet to unlock its alien species entry.'}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Action Strip */}
            <footer className="px-4 py-3 sm:px-6 sm:py-4 border-t border-[#94c5ff]/14 bg-[#050914]/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="text-xs text-[#8ea5cc] tabular-nums">
                {activeWorld.sectors.length} level node{activeWorld.sectors.length > 1 ? 's' : ''} · {activeStars.earned} / {activeStars.max} stars earned
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {onWatchCutscene && activeUnlocked && (
                  <button
                    type="button"
                    data-testid="encyclopedia-watch-cutscene-btn"
                    onClick={() => onWatchCutscene(activeWorld.worldNumber)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#94c5ff]/30 bg-[#0b152c] text-xs sm:text-sm font-medium text-[#e6edf8] hover:border-[#f5be58] hover:text-[#ffd670] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Film className="w-4 h-4" />
                    <span>Watch Scene</span>
                  </button>
                )}

                {onJumpToWorld && (
                  <button
                    type="button"
                    data-testid="encyclopedia-jump-map-btn"
                    onClick={() => onJumpToWorld(activeWorld.worldNumber)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#67d4ff]/40 bg-[#0c1a34] text-sm font-medium text-[#67d4ff] hover:border-[#67d4ff] hover:bg-[#112447] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Compass className="w-4 h-4" />
                    <span>View on Map</span>
                  </button>
                )}

                {onLaunchLevel && launchableSector && (
                  <button
                    type="button"
                    onClick={() => onLaunchLevel(launchableSector)}
                    className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#f5be58] text-[#171108] font-display font-bold text-sm hover:bg-[#ffd670] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-4 h-4" />
                    <span>Play World</span>
                  </button>
                )}
              </div>
            </footer>
          </section>
        </div>
      </div>
    </div>
  );
};
