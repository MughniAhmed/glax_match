import React, { useMemo, useState } from 'react';
import { ArrowLeft, Download, Globe2, Loader2, Play, Save, Upload } from 'lucide-react';
import { validateCustomLevel } from '../game/engine';
import { PLANET_ORDER, PLANETS } from '../game/levels';
import {
  ALL_TILE_COLORS,
  CellPreset,
  LevelConfig,
  PlanetId,
  TILE_META,
  TileColor,
} from '../game/types';
import { CrateIcon, IceOverlay, RockIcon, TileIcon } from './TileIcon';

type Brush = 'erase' | 'ice1' | 'ice2' | 'crate1' | 'crate2' | 'rock';

interface LevelEditorProps {
  initialLevel?: LevelConfig;
  isSignedIn?: boolean;
  onSignIn?: () => Promise<void>;
  onPublishCommunity?: (level: LevelConfig, description: string) => Promise<void>;
  onBack: () => void;
  onSave: (level: LevelConfig) => void;
  onPlaytest: (level: LevelConfig) => void;
}

export const LevelEditor: React.FC<LevelEditorProps> = ({
  initialLevel,
  isSignedIn = false,
  onSignIn,
  onPublishCommunity,
  onBack,
  onSave,
  onPlaytest,
}) => {
  const [title, setTitle] = useState(initialLevel?.title ?? 'Custom Sector');
  const [description, setDescription] = useState(initialLevel?.tutorialHint ?? '');
  const [publishing, setPublishing] = useState(false);
  const [planetId, setPlanetId] = useState<PlanetId>(initialLevel?.planetId ?? 'luna');
  const [rows, setRows] = useState(initialLevel?.rows ?? 7);
  const [cols, setCols] = useState(initialLevel?.cols ?? 7);
  const [moves, setMoves] = useState(initialLevel?.moves ?? 20);
  const [tileTypes, setTileTypes] = useState<TileColor[]>(
    initialLevel?.tileTypes ?? ['fuel', 'oxygen', 'mineral', 'flora', 'beacon'],
  );
  const [brush, setBrush] = useState<Brush>('ice1');
  const [cells, setCells] = useState<Map<string, CellPreset>>(() => {
    const map = new Map<string, CellPreset>();
    for (const p of initialLevel?.layout ?? []) {
      map.set(`${p.row},${p.col}`, p);
    }
    return map;
  });
  const [targetScore, setTargetScore] = useState(
    initialLevel?.objectives.find((o) => o.kind === 'score')?.target ?? 1500,
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const counts = useMemo(() => {
    let ice = 0;
    let crate = 0;
    cells.forEach((p, key) => {
      const [r, c] = key.split(',').map(Number);
      if (r >= 0 && r < rows && c >= 0 && c < cols && !p.blocked) {
        const cr = Math.max(0, Math.min(2, p.crate ?? 0));
        if (cr > 0) crate += cr;
        else ice += Math.max(0, Math.min(2, p.ice ?? 0));
      }
    });
    return { ice, crate };
  }, [cells, rows, cols]);

  const buildLevel = (): LevelConfig => {
    const layout: CellPreset[] = [];
    cells.forEach((p, key) => {
      const [r, c] = key.split(',').map(Number);
      if (r < rows && c < cols && (p.blocked || (p.ice ?? 0) > 0 || (p.crate ?? 0) > 0)) {
        layout.push({ ...p, row: r, col: c });
      }
    });

    const objectives: LevelConfig['objectives'] = [];
    if (counts.ice > 0) objectives.push({ kind: 'ice', target: counts.ice });
    if (counts.crate > 0) objectives.push({ kind: 'crate', target: counts.crate });
    if (objectives.length === 0) {
      objectives.push({ kind: 'score', target: Math.max(400, targetScore) });
    }

    const base = Math.max(600, targetScore);
    return {
      id: initialLevel?.id ?? `custom-${Date.now()}`,
      index: 99,
      planetId,
      title: title.trim() || 'Custom Sector',
      rows,
      cols,
      tileTypes,
      moves,
      parMoves: Math.max(4, Math.floor(moves * 0.65)),
      starThresholds: [base, Math.round(base * 1.7), Math.round(base * 2.5)],
      objectives,
      layout,
      isCustom: true,
    };
  };

  const applyBrush = (r: number, c: number) => {
    const key = `${r},${c}`;
    setCells((prev) => {
      const next = new Map(prev);
      if (brush === 'erase') {
        next.delete(key);
      } else if (brush === 'ice1') {
        next.set(key, { row: r, col: c, ice: 1 });
      } else if (brush === 'ice2') {
        next.set(key, { row: r, col: c, ice: 2 });
      } else if (brush === 'crate1') {
        next.set(key, { row: r, col: c, crate: 1 });
      } else if (brush === 'crate2') {
        next.set(key, { row: r, col: c, crate: 2 });
      } else if (brush === 'rock') {
        next.set(key, { row: r, col: c, blocked: true });
      }
      return next;
    });
  };

  const toggleTileType = (color: TileColor) => {
    setTileTypes((prev) => {
      if (prev.includes(color)) {
        if (prev.length <= 3) {
          setFeedback('Keep at least 3 space item types.');
          return prev;
        }
        return prev.filter((c) => c !== color);
      }
      return [...prev, color];
    });
  };

  const handleSave = () => {
    const lvl = buildLevel();
    onSave(lvl);
    setFeedback(`Saved "${lvl.title}" to Custom Levels.`);
  };

  const handlePublish = async () => {
    if (!onPublishCommunity) return;
    if (!isSignedIn) {
      if (onSignIn) {
        try {
          await onSignIn();
        } catch {
          setFeedback('Sign in with Google to publish your level online.');
        }
      } else {
        setFeedback('Sign in with Google to publish your level online.');
      }
      return;
    }
    const lvl = buildLevel();
    setPublishing(true);
    setFeedback(null);
    try {
      await onPublishCommunity(lvl, description);
      onSave(lvl);
      setFeedback(`Published "${lvl.title}"! Every player can now play it in Community Levels.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to upload level online.');
    } finally {
      setPublishing(false);
    }
  };

  const handleExport = () => {
    const lvl = buildLevel();
    const blob = new Blob([JSON.stringify(lvl, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${lvl.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'level'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('Exported level JSON.');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const res = validateCustomLevel(parsed);
        if (!res.ok) {
          setFeedback(res.error);
          return;
        }
        const lvl = res.level;
        setTitle(lvl.title);
        setPlanetId(lvl.planetId);
        setRows(lvl.rows);
        setCols(lvl.cols);
        setMoves(lvl.moves);
        setTileTypes(lvl.tileTypes);
        const map = new Map<string, CellPreset>();
        for (const p of lvl.layout ?? []) {
          map.set(`${p.row},${p.col}`, p);
        }
        setCells(map);
        setFeedback(`Imported "${lvl.title}".`);
      } catch {
        setFeedback('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const brushes: { id: Brush; label: string }[] = [
    { id: 'erase', label: 'Clear' },
    { id: 'ice1', label: 'Ice 1' },
    { id: 'ice2', label: 'Ice 2' },
    { id: 'crate1', label: 'Crate 1' },
    { id: 'crate2', label: 'Crate 2' },
    { id: 'rock', label: 'Rock' },
  ];

  return (
    <div className="relative w-full h-full bg-[#0b1126] text-[#f4efe6] flex flex-col overflow-hidden">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#f4efe6]/12 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to planet map"
            className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#152042] border border-[#f4efe6]/20 hover:border-[#f5be58] cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display font-bold text-xl">Level Editor</h1>
            <p className="text-xs text-[#e8dfcf]/65 tabular-nums">
              {rows}×{cols} · {counts.ice} ice · {counts.crate} crate layers
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#152042] border border-[#f4efe6]/20 hover:border-[#f5be58] text-xs sm:text-sm font-medium cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export</span>
          </button>
          <label className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#152042] border border-[#f4efe6]/20 hover:border-[#f5be58] text-xs sm:text-sm font-medium cursor-pointer">
            <Upload className="w-4 h-4" />
            <span className="hidden sm:inline">Import</span>
            <input type="file" accept=".json,application/json" onChange={handleImport} className="sr-only" />
          </label>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#152042] border border-[#f4efe6]/20 hover:border-[#f5be58] text-xs sm:text-sm font-medium cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span className="hidden sm:inline">Save</span>
          </button>
          {onPublishCommunity && (
            <button
              type="button"
              disabled={publishing}
              data-testid="editor-publish-btn"
              onClick={() => void handlePublish()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#182f5c] border border-[#38bdf8]/50 hover:border-[#38bdf8] text-[#bae6fd] text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {publishing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Globe2 className="w-4 h-4" />
              )}
              <span>{publishing ? 'Uploading…' : 'Publish Online'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onPlaytest(buildLevel())}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#f5be58] text-[#171108] font-display font-bold text-xs sm:text-sm hover:bg-[#ffd670] cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>Playtest</span>
          </button>
        </div>
      </header>

      {/* Main Editor Split */}
      <main className="flex-1 overflow-y-auto cosmic-scroll p-5 sm:p-8 flex flex-col lg:flex-row items-start justify-center gap-8">
        {/* Left: Painter Grid */}
        <div className="flex flex-col items-center gap-4 w-full lg:w-auto">
          <div className="flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-xl bg-[#121c3b] border border-[#f4efe6]/15">
            {brushes.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBrush(b.id)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  brush === b.id
                    ? 'bg-[#f5be58] text-[#171108]'
                    : 'text-[#e8dfcf]/80 hover:text-white'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          <div
            className="rounded-2xl p-3 bg-[#101832] border border-[#f4efe6]/20 grid gap-1.5"
            style={{
              width: 'min(90vw, 460px)',
              aspectRatio: `${cols} / ${rows}`,
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: rows }).map((_, r) =>
              Array.from({ length: cols }).map((__, c) => {
                const preset = cells.get(`${r},${c}`);
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => applyBrush(r, c)}
                    aria-label={`Paint row ${r + 1} col ${c + 1}`}
                    className={`relative rounded-lg border border-[#f4efe6]/10 hover:border-[#f5be58] flex items-center justify-center p-1 cursor-pointer transition-colors ${
                      (r + c) % 2 === 0 ? 'bg-[#1d2b54]' : 'bg-[#162142]'
                    }`}
                  >
                    {preset?.blocked ? (
                      <RockIcon className="w-full h-full" />
                    ) : preset?.crate ? (
                      <CrateIcon layers={preset.crate} className="w-full h-full" />
                    ) : preset?.ice ? (
                      <IceOverlay layers={preset.ice} />
                    ) : null}
                  </button>
                );
              }),
            )}
          </div>

          {feedback && (
            <p className="text-xs text-[#ffd670]">{feedback}</p>
          )}
        </div>

        {/* Right: Sector Parameters */}
        <aside className="w-full max-w-sm rounded-2xl bg-[#111a36] border border-[#f4efe6]/15 p-5 flex flex-col gap-5">
          <div>
            <label htmlFor="ed-title" className="block text-xs uppercase tracking-wider text-[#e8dfcf]/70 mb-1.5">
              Sector Name
            </label>
            <input
              id="ed-title"
              type="text"
              value={title}
              maxLength={32}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b1126] border border-[#f4efe6]/20 text-sm text-[#f4efe6] focus:outline-none focus:border-[#f5be58]"
            />
          </div>

          <div>
            <label htmlFor="ed-desc" className="block text-xs uppercase tracking-wider text-[#e8dfcf]/70 mb-1.5">
              Short Note (shown online)
            </label>
            <input
              id="ed-desc"
              type="text"
              value={description}
              maxLength={120}
              placeholder="Tricky frozen vault — save your blasts!"
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#0b1126] border border-[#f4efe6]/20 text-xs sm:text-sm text-[#f4efe6] placeholder:text-[#e8dfcf]/35 focus:outline-none focus:border-[#f5be58]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ed-planet" className="block text-xs uppercase tracking-wider text-[#e8dfcf]/70 mb-1.5">
                Planet Theme
              </label>
              <select
                id="ed-planet"
                value={planetId}
                onChange={(e) => setPlanetId(e.target.value as PlanetId)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#0b1126] border border-[#f4efe6]/20 text-sm text-[#f4efe6]"
              >
                {PLANET_ORDER.map((pid) => (
                  <option key={pid} value={pid}>
                    {PLANETS[pid].name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ed-moves" className="block text-xs uppercase tracking-wider text-[#e8dfcf]/70 mb-1.5">
                Moves
              </label>
              <input
                id="ed-moves"
                type="number"
                min={5}
                max={60}
                value={moves}
                onChange={(e) => setMoves(Math.max(5, Math.min(60, Number(e.target.value) || 20)))}
                className="w-full px-3 py-2.5 rounded-xl bg-[#0b1126] border border-[#f4efe6]/20 text-sm text-[#f4efe6] tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="ed-rows" className="block text-xs uppercase tracking-wider text-[#e8dfcf]/70 mb-1.5">
                Rows
              </label>
              <input
                id="ed-rows"
                type="number"
                min={5}
                max={8}
                value={rows}
                onChange={(e) => setRows(Math.max(5, Math.min(8, Number(e.target.value) || 7)))}
                className="w-full px-3 py-2 rounded-xl bg-[#0b1126] border border-[#f4efe6]/20 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="ed-cols" className="block text-xs uppercase tracking-wider text-[#e8dfcf]/70 mb-1.5">
                Cols
              </label>
              <input
                id="ed-cols"
                type="number"
                min={5}
                max={8}
                value={cols}
                onChange={(e) => setCols(Math.max(5, Math.min(8, Number(e.target.value) || 7)))}
                className="w-full px-3 py-2 rounded-xl bg-[#0b1126] border border-[#f4efe6]/20 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="ed-score" className="block text-xs uppercase tracking-wider text-[#e8dfcf]/70 mb-1.5">
                Target
              </label>
              <input
                id="ed-score"
                type="number"
                min={400}
                max={12000}
                step={100}
                value={targetScore}
                onChange={(e) =>
                  setTargetScore(Math.max(400, Math.min(12000, Number(e.target.value) || 1200)))
                }
                className="w-full px-3 py-2 rounded-xl bg-[#0b1126] border border-[#f4efe6]/20 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <div className="text-xs uppercase tracking-wider text-[#e8dfcf]/70 mb-2">
              Space Items ({tileTypes.length} active)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {ALL_TILE_COLORS.map((c) => {
                const active = tileTypes.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleTileType(c)}
                    className={`flex items-center gap-1.5 p-2 rounded-xl border text-xs cursor-pointer transition-all ${
                      active
                        ? 'bg-[#1a2850] border-[#f5be58] text-[#f4efe6]'
                        : 'bg-[#0b1126] border-[#f4efe6]/12 text-[#e8dfcf]/45 opacity-60'
                    }`}
                  >
                    <TileIcon color={c} className="w-5 h-5 shrink-0" />
                    <span className="truncate">{TILE_META[c].label.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-xs text-[#e8dfcf]/65 leading-relaxed border-t border-[#f4efe6]/10 pt-3">
            Goals automatically track painted ice and cargo crates. If none are painted, the sector uses your target score.
          </p>
        </aside>
      </main>
    </div>
  );
};
