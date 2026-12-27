import React from 'react';
import { Lightbulb, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { PlanetAlienDesign } from '../game/aliens';
import { getObjectiveValue } from '../game/engine';
import { LevelConfig, ObjectiveProgress, PlanetTheme } from '../game/types';
import { AlienCreature } from './AlienCreature';
import { AstronautPortrait, StarIcon } from './PlanetEmblem';
import { CrateIcon, IceOverlay, TileIcon } from './TileIcon';

interface GameHudProps {
  level: LevelConfig;
  planet: PlanetTheme;
  score: number;
  movesLeft: number;
  collected: ObjectiveProgress;
  isMuted: boolean;
  colorblindSymbols: boolean;
  onHint: () => void;
  onReset: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenMap: () => void;
}

export const CompanionStrip: React.FC<{
  mood: 'idle' | 'happy' | 'alert';
  text: string | null | undefined;
  isHint?: boolean;
  alien?: PlanetAlienDesign | null;
}> = ({ mood, text, isHint = false, alien = null }) => {
  if (!text) return null;
  return (
    <div
      className={`relative short:fixed short:bottom-1.5 short:left-1/2 short:-translate-x-1/2 short:w-auto z-20 w-full flex items-center justify-center px-4 pb-3 short:pb-0 sm:pb-4 shrink-0 pointer-events-none ${
        isHint ? 'short:hidden' : ''
      }`}
    >
      <div
        className="flex items-center gap-3 short:gap-2 max-w-xl short:max-w-[78vw] px-4 py-2 short:px-3 short:py-1 rounded-xl border border-[#94c5ff]/22 shadow-lg"
        style={{ backgroundColor: 'rgba(6, 11, 24, 0.92)' }}
      >
        {alien ? (
          <AlienCreature
            worldNumber={alien.worldNumber}
            design={alien}
            className="w-9 h-9 short:w-6 short:h-6 sm:w-10 sm:h-10 shrink-0"
            animate
          />
        ) : (
          <AstronautPortrait mood={mood} className="w-8 h-8 short:w-6 short:h-6 sm:w-9 sm:h-9 shrink-0" />
        )}
        <p className="text-xs short:text-[11px] sm:text-sm text-[#dce5f5]/92 leading-snug">{text}</p>
      </div>
    </div>
  );
};

export const GameHud: React.FC<GameHudProps> = ({
  level,
  planet,
  score,
  movesLeft,
  collected,
  isMuted,
  colorblindSymbols,
  onHint,
  onReset,
  onToggleMute,
  onPause,
  onOpenMap,
}) => {
  const [s1, s2, s3] = level.starThresholds;
  const starPct = Math.min(100, Math.round((score / Math.max(1, s3)) * 100));
  const s1Pct = Math.min(98, Math.round((s1 / Math.max(1, s3)) * 100));
  const s2Pct = Math.min(98, Math.round((s2 / Math.max(1, s3)) * 100));
  const lowMoves = movesLeft <= 4;

  const utilBtnClass =
    'w-9 h-9 short:w-8 short:h-8 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center bg-[#080f21]/92 border border-[#94c5ff]/22 text-[#e6eefc] hover:border-[#67d4ff] hover:text-[#67d4ff] active:scale-95 transition-all cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <header className="relative z-20 w-full flex flex-wrap short:flex-nowrap items-center justify-between gap-2 short:gap-2 sm:gap-3 px-3 py-2.5 short:px-3 short:py-1.5 sm:px-6 sm:py-3.5 shrink-0 pointer-events-none">
      {/* Left: World & Level + Score Progress */}
      <div
        className="pointer-events-auto flex items-center gap-3 short:gap-2 sm:gap-4 px-3.5 py-2 short:px-2.5 short:py-1 sm:px-4 sm:py-2 rounded-xl border border-[#94c5ff]/22 min-w-0"
        style={{ backgroundColor: 'rgba(6, 11, 24, 0.9)' }}
      >
        <button
          type="button"
          onClick={onOpenMap}
          className="text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#67d4ff] rounded min-w-0"
          title="Open Star Chart"
        >
          <div className="text-[10px] short:text-[9px] sm:text-[11px] font-mono-tech text-[#67d4ff]/90 group-hover:text-[#ffd670] transition-colors truncate">
            {level.isDailyQuest ? 'DAILY · 1 TRY' : planet.name}
          </div>
          <div className="font-display font-bold text-sm short:text-xs short:leading-tight sm:text-base text-[#f2f4f8] whitespace-nowrap">
            {level.title}
          </div>
        </button>

        <div className="w-px h-7 short:h-6 sm:h-8 bg-[#94c5ff]/18 shrink-0" aria-hidden="true" />

        <div className="flex flex-col min-w-[88px] short:min-w-[70px] sm:min-w-[144px]">
          <div className="flex items-baseline justify-between gap-2 short:gap-1">
            <span className="text-[10px] short:hidden sm:text-[11px] text-[#8ea5cc]">Score</span>
            <span className="font-display font-bold text-sm short:text-xs sm:text-lg text-[#ffd670] tabular-nums" data-testid="hud-score">
              {score.toLocaleString()}
            </span>
          </div>
          <div className="relative h-1.5 short:h-1 sm:h-2 w-full rounded-full bg-[#040712] overflow-hidden mt-1 short:mt-0.5 border border-[#94c5ff]/15">
            <div
              className="h-full transition-all duration-200"
              style={{
                width: `${starPct}%`,
                backgroundColor: planet.accentHex,
              }}
            />
            <span
              className="absolute top-0 bottom-0 w-px bg-white/45 pointer-events-none"
              style={{ left: `${s1Pct}%` }}
              aria-hidden="true"
            />
            <span
              className="absolute top-0 bottom-0 w-px bg-white/45 pointer-events-none"
              style={{ left: `${s2Pct}%` }}
              aria-hidden="true"
            />
          </div>
          <div className="flex items-center justify-end gap-0.5 sm:gap-1 mt-0.5 short:hidden">
            {[s1, s2, s3].map((t, i) => (
              <StarIcon key={i} filled={score >= t} className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            ))}
          </div>
        </div>
      </div>

      {/* Center: Objectives Strip */}
      <div
        className="pointer-events-auto order-3 short:order-2 sm:order-2 flex items-center gap-3 short:gap-2 sm:gap-4 px-3.5 py-1.5 short:px-2.5 short:py-1 sm:px-4 sm:py-2 rounded-xl border border-[#94c5ff]/22 shrink-0"
        style={{ backgroundColor: 'rgba(6, 11, 24, 0.9)' }}
        aria-label="Level objectives"
      >
        {level.objectives.map((obj, idx) => {
          const val = getObjectiveValue(obj, collected, score);
          const rem = Math.max(0, obj.target - val);
          const done = rem === 0;
          return (
            <div key={idx} className="flex items-center gap-1.5 short:gap-1 sm:gap-2 shrink-0">
              <div className="relative w-6 h-6 short:w-5 short:h-5 sm:w-8 sm:h-8 flex items-center justify-center">
                {obj.kind === 'tile' && obj.tileColor && (
                  <TileIcon color={obj.tileColor} showSymbol={colorblindSymbols} className="w-full h-full" />
                )}
                {obj.kind === 'ice' && (
                  <div className="relative w-full h-full rounded-md bg-[#163457]/80">
                    <IceOverlay layers={2} />
                  </div>
                )}
                {obj.kind === 'crate' && <CrateIcon layers={1} className="w-full h-full" />}
                {obj.kind === 'score' && <StarIcon filled={done} className="w-5 h-5 short:w-4 short:h-4 sm:w-6 sm:h-6" />}
              </div>
              <span
                className={`font-display font-bold text-sm short:text-xs sm:text-base tabular-nums ${
                  done ? 'text-emerald-300' : 'text-[#f2f4f8]'
                }`}
              >
                {done ? 'Done' : obj.kind === 'score' ? rem.toLocaleString() : rem}
              </span>
            </div>
          );
        })}
      </div>

      {/* Right: Moves Counter + Utility Buttons */}
      <div className="pointer-events-auto order-2 short:order-3 sm:order-3 flex items-center gap-1.5 short:gap-1 sm:gap-2 ml-auto short:ml-0 sm:ml-0 shrink-0">
        <div
          className={`flex flex-col items-center justify-center px-3 py-1 short:px-2 short:py-0.5 sm:px-3.5 sm:py-1.5 rounded-xl border min-w-[54px] short:min-w-[44px] sm:min-w-[68px] ${
            lowMoves
              ? 'border-rose-400/80 bg-rose-950/90'
              : 'border-[#94c5ff]/22'
          }`}
          style={lowMoves ? undefined : { backgroundColor: 'rgba(6, 11, 24, 0.9)' }}
        >
          <span className="text-[9px] short:text-[8px] sm:text-[10px] font-mono-tech text-[#8ea5cc] leading-tight">MOVES</span>
          <span
            className={`font-display font-extrabold text-xl short:text-base sm:text-2xl leading-none tabular-nums ${
              lowMoves ? 'text-rose-200' : 'text-[#f2f4f8]'
            }`}
            data-testid="hud-moves"
          >
            {movesLeft}
          </span>
        </div>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onHint();
          }}
          aria-label="Show hint (H)"
          title="Hint (H)"
          className={utilBtnClass}
        >
          <Lightbulb className="w-4 h-4 short:w-3.5 short:h-3.5 sm:w-5 sm:h-5" />
        </button>

        {!level.isDailyQuest && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onReset();
            }}
            aria-label="Restart level (R)"
            title="Restart (R)"
            className={`hidden sm:flex short:hidden ${utilBtnClass}`}
          >
            <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        )}

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={isMuted ? 'Unmute audio (M)' : 'Mute audio (M)'}
          title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
          className={`hidden sm:flex short:hidden ${utilBtnClass}`}
        >
          {isMuted ? (
            <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-[#e8dfcf]/65" />
          ) : (
            <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
          )}
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          aria-label="Pause game (Esc)"
          title="Pause (Esc)"
          className={utilBtnClass}
        >
          <Pause className="w-4 h-4 short:w-3.5 short:h-3.5 sm:w-5 sm:h-5" />
        </button>
      </div>
    </header>
  );
};
