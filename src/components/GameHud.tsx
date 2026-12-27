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
        className="flex items-center gap-3 short:gap-2 max-w-xl short:max-w-[78vw] px-4 py-2 short:px-3 short:py-1 rounded-2xl short:rounded-xl border border-[#f4efe6]/18 shadow-lg"
        style={{ backgroundColor: 'rgba(11, 17, 38, 0.9)' }}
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
        <p className="text-xs short:text-[11px] sm:text-sm text-[#e8dfcf]/92 leading-snug">{text}</p>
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
  const lowMoves = movesLeft <= 4;

  const utilBtnClass =
    'w-9 h-9 short:w-8 short:h-8 sm:w-11 sm:h-11 rounded-xl short:rounded-lg flex items-center justify-center bg-[#121c3b]/90 border border-[#f4efe6]/20 text-[#f4efe6] hover:border-[#f5be58] hover:text-[#ffd670] active:scale-95 transition-all cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-[#f4efe6]/20 disabled:hover:text-[#f4efe6]';

  return (
    <header className="relative z-20 w-full flex flex-wrap short:flex-nowrap items-center justify-between gap-2 short:gap-2 sm:gap-3 px-3 py-2.5 short:px-3 short:py-1.5 sm:px-6 sm:py-4 shrink-0 pointer-events-none">
      {/* Left: World & Level + Score Progress */}
      <div
        className="pointer-events-auto flex items-center gap-3 short:gap-2 sm:gap-4 px-3 py-2 short:px-2.5 short:py-1 sm:px-4 sm:py-2.5 rounded-2xl short:rounded-xl border border-[#f4efe6]/18 min-w-0"
        style={{ backgroundColor: planet.frameTint }}
      >
        <button
          type="button"
          onClick={onOpenMap}
          className="text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f5be58] rounded min-w-0"
          title="Open Star Chart"
        >
          <div className="text-[10px] short:text-[9px] sm:text-[11px] uppercase tracking-wider text-[#e8dfcf]/70 group-hover:text-[#ffd670] transition-colors truncate">
            {level.isDailyQuest ? 'Daily Mission · 1 Try' : planet.name}
          </div>
          <div className="font-display font-bold text-sm short:text-xs short:leading-tight sm:text-base text-[#f4efe6] whitespace-nowrap">
            {level.title}
          </div>
        </button>

        <div className="w-px h-7 short:h-6 sm:h-8 bg-[#f4efe6]/15 shrink-0" aria-hidden="true" />

        <div className="flex flex-col min-w-[82px] short:min-w-[68px] sm:min-w-[132px]">
          <div className="flex items-baseline justify-between gap-2 short:gap-1">
            <span className="text-[10px] short:hidden sm:text-[11px] uppercase tracking-wider text-[#e8dfcf]/70">Score</span>
            <span className="font-display font-bold text-sm short:text-xs sm:text-lg text-[#ffd670] tabular-nums" data-testid="hud-score">
              {score.toLocaleString()}
            </span>
          </div>
          <div className="relative h-1.5 short:h-1 sm:h-2 w-full rounded-full bg-[#090e20] overflow-hidden mt-1 short:mt-0.5 border border-[#f4efe6]/10">
            <div
              className="h-full transition-all duration-200"
              style={{
                width: `${starPct}%`,
                backgroundColor: planet.accentHex,
              }}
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
        className="pointer-events-auto order-3 short:order-2 sm:order-2 flex items-center gap-3 short:gap-2 sm:gap-4 px-3.5 py-1.5 short:px-2.5 short:py-1 sm:px-4 sm:py-2 rounded-2xl short:rounded-xl border border-[#f4efe6]/18 shrink-0"
        style={{ backgroundColor: planet.frameTint }}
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
                  <div className="relative w-full h-full rounded-md bg-[#1e3a5f]/70">
                    <IceOverlay layers={2} />
                  </div>
                )}
                {obj.kind === 'crate' && <CrateIcon layers={1} className="w-full h-full" />}
                {obj.kind === 'score' && <StarIcon filled={done} className="w-5 h-5 short:w-4 short:h-4 sm:w-6 sm:h-6" />}
              </div>
              <span
                className={`font-display font-bold text-sm short:text-xs sm:text-base tabular-nums ${
                  done ? 'text-emerald-300' : 'text-[#f4efe6]'
                }`}
              >
                {done ? 'Done' : obj.kind === 'score' ? rem.toLocaleString() : rem}
              </span>
            </div>
          );
        })}
      </div>

      {/* Right: Moves Counter + Utility Buttons */}
      <div className="pointer-events-auto order-2 short:order-3 sm:order-3 flex items-center gap-1.5 short:gap-1 sm:gap-2.5 ml-auto short:ml-0 sm:ml-0 shrink-0">
        <div
          className={`flex flex-col items-center justify-center px-2.5 py-1 short:px-2 short:py-0.5 sm:px-3.5 sm:py-1.5 rounded-2xl short:rounded-xl border min-w-[54px] short:min-w-[44px] sm:min-w-[68px] ${
            lowMoves
              ? 'border-rose-400/80 bg-rose-950/80'
              : 'border-[#f4efe6]/18'
          }`}
          style={lowMoves ? undefined : { backgroundColor: planet.frameTint }}
        >
          <span className="text-[9px] short:text-[8px] sm:text-[10px] uppercase tracking-wider text-[#e8dfcf]/75 leading-tight">Moves</span>
          <span
            className={`font-display font-extrabold text-xl short:text-base sm:text-2xl leading-none tabular-nums ${
              lowMoves ? 'text-rose-200' : 'text-[#f4efe6]'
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
