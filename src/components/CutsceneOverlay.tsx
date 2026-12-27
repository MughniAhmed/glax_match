import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FastForward, Pause, Play, Sparkles } from 'lucide-react';
import { audio } from '../game/audio';
import { CutsceneSequence } from '../game/cutscenes';
import { AlienCreature } from './AlienCreature';
import { CornerNotches } from './PlanetEncyclopediaModal';
import { AstronautPortrait, PlanetEmblem } from './PlanetEmblem';

interface CutsceneOverlayProps {
  sequence: CutsceneSequence;
  reducedMotion?: boolean;
  onComplete: () => void;
}

const WARP_STREAKS = [
  { top: '19%', width: '44%', height: '2px', delay: '0s', opacity: 0.45 },
  { top: '34%', width: '58%', height: '1.5px', delay: '0.35s', opacity: 0.32 },
  { top: '53%', width: '49%', height: '2px', delay: '0.7s', opacity: 0.38 },
  { top: '71%', width: '64%', height: '1.5px', delay: '1.05s', opacity: 0.28 },
];

export const CutsceneOverlay: React.FC<CutsceneOverlayProps> = ({
  sequence,
  reducedMotion = false,
  onComplete,
}) => {
  const [beatIndex, setBeatIndex] = useState(0);
  const [progress, setProgress] = useState(0); // 0..1 within current beat
  const [paused, setPaused] = useState(false);
  const completedRef = useRef(false);
  const startedAtRef = useRef<number>(performance.now());
  const elapsedBeforePauseRef = useRef<number>(0);

  const beat = sequence.beats[beatIndex] ?? sequence.beats[0];
  const isLastBeat = beatIndex >= sequence.beats.length - 1;
  const accent = sequence.accentHex || '#67d4ff';

  const finish = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    audio.click();
    onComplete();
  }, [onComplete]);

  const goToBeat = useCallback(
    (nextIndex: number) => {
      if (nextIndex < 0) return;
      if (nextIndex >= sequence.beats.length) {
        finish();
        return;
      }
      setBeatIndex(nextIndex);
      setProgress(0);
      elapsedBeforePauseRef.current = 0;
      startedAtRef.current = performance.now();
      audio.select();
    },
    [sequence.beats.length, finish],
  );

  // Reset when sequence changes
  useEffect(() => {
    completedRef.current = false;
    setBeatIndex(0);
    setProgress(0);
    setPaused(false);
    elapsedBeforePauseRef.current = 0;
    startedAtRef.current = performance.now();
    audio.unlockAndStartAmbient();
    audio.select();
  }, [sequence.id]);

  // Smooth auto-advance timer aligned with display frames
  useEffect(() => {
    if (paused) return;
    let rafId = 0;
    const duration = Math.max(1200, beat.durationMs);
    startedAtRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = elapsedBeforePauseRef.current + (now - startedAtRef.current);
      const pct = Math.max(0, Math.min(1, elapsed / duration));
      setProgress(pct);
      if (pct >= 1) {
        if (isLastBeat) {
          finish();
        } else {
          goToBeat(beatIndex + 1);
        }
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [beatIndex, beat.durationMs, isLastBeat, paused, finish, goToBeat]);

  const handleTogglePause = () => {
    if (!paused) {
      elapsedBeforePauseRef.current += performance.now() - startedAtRef.current;
      setPaused(true);
    } else {
      startedAtRef.current = performance.now();
      setPaused(false);
    }
  };

  // Keyboard shortcuts: Esc/S skips, Space/Enter/Right advances, Left goes back
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const lower = e.key.toLowerCase();
      if (e.key === 'Escape' || lower === 's') {
        e.preventDefault();
        e.stopPropagation();
        finish();
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        if (isLastBeat) finish();
        else goToBeat(beatIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        if (beatIndex > 0) goToBeat(beatIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [beatIndex, isLastBeat, finish, goToBeat]);

  const bgFilter =
    (beat.hueShift ?? 0) !== 0 || (beat.saturate ?? 1) !== 1
      ? `hue-rotate(${beat.hueShift ?? 0}deg) saturate(${beat.saturate ?? 1})`
      : undefined;

  const isVictory = sequence.kind === 'world-cleared';
  const bracketColor = isVictory ? 'rgba(245, 190, 88, 0.55)' : 'rgba(103, 212, 255, 0.5)';

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col bg-[#03050d] overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label={sequence.title}
      data-testid="cutscene-overlay"
    >
      {/* Top Cinema Letterbox Bar */}
      <div className="relative z-30 h-14 sm:h-16 bg-[#03050d] border-b border-[#94c5ff]/14 px-4 sm:px-7 flex items-center justify-between gap-4 shrink-0 anim-letterbox-top">
        <div className="flex items-center gap-2.5 min-w-0">
          <Sparkles className="w-4 h-4 shrink-0" style={{ color: accent }} />
          <span className="font-mono-tech text-[11px] sm:text-xs tracking-[0.18em] text-[#b8c7e0]/85 uppercase truncate">
            {sequence.title}
          </span>
          <span className="hidden sm:inline font-mono-tech text-[11px] text-[#8ea5cc]/65">
            · {beatIndex + 1}/{sequence.beats.length}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleTogglePause}
            aria-label={paused ? 'Resume cutscene' : 'Pause cutscene'}
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-[#0b1328] border border-[#94c5ff]/22 text-[#dbe6f7] hover:border-[#67d4ff] transition-colors cursor-pointer"
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            type="button"
            data-testid="cutscene-skip-btn"
            onClick={finish}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0b1328] border border-[#94c5ff]/28 text-xs sm:text-sm font-medium text-[#f2f4f8] hover:border-[#f5be58] hover:text-[#ffd670] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Skip</span>
            <FastForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Cinema Stage */}
      <div
        className="relative flex-1 min-h-0 overflow-hidden flex items-center justify-center cursor-pointer"
        onClick={() => {
          if (isLastBeat) finish();
          else goToBeat(beatIndex + 1);
        }}
      >
        {/* Background Key Art with Ken Burns drift */}
        <img
          key={`bg-${beat.id}`}
          src={beat.backgroundUrl}
          alt=""
          referrerPolicy="no-referrer"
          style={bgFilter ? { filter: bgFilter } : undefined}
          className={`absolute inset-0 w-full h-full object-cover opacity-85 ${
            reducedMotion ? '' : 'anim-ken-burns'
          }`}
        />

        {/* Subtle Starfield Layer */}
        <div className="absolute inset-0 galaxy-starfield opacity-55 pointer-events-none" aria-hidden="true" />

        {/* Cinema Scrims for strong foreground readability */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(4, 7, 18, 0.22) 0%, rgba(3, 5, 13, 0.78) 72%, rgba(3, 5, 13, 0.94) 100%)',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(3, 5, 13, 0.55) 0%, rgba(3, 5, 13, 0.12) 38%, rgba(3, 5, 13, 0.9) 100%)',
          }}
        />

        {/* Dynamic Warp Streaks for arrival / jump beats */}
        {!reducedMotion && (beat.visualMode === 'jump' || beat.visualMode === 'planet') && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
            {WARP_STREAKS.map((streak, i) => (
              <div
                key={i}
                className="absolute left-0 anim-warp-streak"
                style={{
                  top: streak.top,
                  width: streak.width,
                  height: streak.height,
                  opacity: streak.opacity,
                  animationDelay: streak.delay,
                  background: `linear-gradient(90deg, transparent 0%, ${accent} 55%, #ffffff 100%)`,
                }}
              />
            ))}
          </div>
        )}

        <CornerNotches color={bracketColor} size={16} />

        {/* Center Visual Focus (Planet Emblem / Alien First Contact) */}
        <div
          key={`stage-${beat.id}`}
          className="relative z-10 w-full max-w-4xl px-5 sm:px-10 py-6 flex flex-col items-center text-center gap-5 sm:gap-6 pointer-events-none"
        >
          {/* Visual Hero Centerpiece */}
          {(beat.showPlanetEmblem || beat.showAlien) && (
            <div className="flex items-center justify-center gap-5 sm:gap-8">
              {beat.showPlanetEmblem && sequence.planetId && (
                <div className="relative anim-creature-reveal">
                  <div
                    className="absolute -inset-6 rounded-full pointer-events-none"
                    style={{
                      background: `radial-gradient(circle, ${accent}38 0%, transparent 68%)`,
                    }}
                  />
                  {!reducedMotion && (
                    <svg
                      viewBox="0 0 140 140"
                      className="absolute -inset-4 w-[calc(100%+32px)] h-[calc(100%+32px)] anim-orbit-spin pointer-events-none"
                      aria-hidden="true"
                    >
                      <circle
                        cx="70"
                        cy="70"
                        r="64"
                        fill="none"
                        stroke={accent}
                        strokeOpacity="0.48"
                        strokeWidth="1.5"
                        strokeDasharray="10 14"
                      />
                    </svg>
                  )}
                  <PlanetEmblem
                    planetId={sequence.planetId}
                    emblemStyle={sequence.emblemStyle}
                    emblemHue={sequence.emblemHue}
                    isClassic={sequence.isClassic}
                    className="relative z-10 w-24 h-24 sm:w-32 sm:h-32 drop-shadow-[0_14px_34px_rgba(0,0,0,0.7)]"
                  />
                </div>
              )}

              {beat.showAlien && sequence.alien && (
                <div className="relative anim-creature-reveal">
                  <div
                    className="absolute -inset-5 rounded-full pointer-events-none"
                    style={{
                      background: `radial-gradient(circle, ${accent}34 0%, transparent 70%)`,
                    }}
                  />
                  <div className="relative z-10 w-24 h-24 sm:w-32 sm:h-32 rounded-2xl border border-[#94c5ff]/30 bg-[#060b18]/80 flex items-center justify-center shadow-[0_14px_34px_rgba(0,0,0,0.68)]">
                    <AlienCreature
                      worldNumber={sequence.alien.worldNumber}
                      design={sequence.alien}
                      className="w-20 h-20 sm:w-28 sm:h-28"
                      animate={!reducedMotion}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Narrative Headline & Dialogue Card */}
          <div className="flex flex-col items-center gap-2.5 max-w-2xl anim-subtitle-in">
            <span
              className="font-mono-tech text-[11px] sm:text-xs tracking-[0.2em] uppercase"
              style={{ color: accent }}
            >
              {beat.kicker}
            </span>
            <h2
              data-testid="cutscene-headline"
              className="font-display font-bold text-3xl sm:text-5xl text-[#f7f9fc] tracking-tight drop-shadow-[0_6px_24px_rgba(0,0,0,0.75)]"
            >
              {beat.headline}
            </h2>

            {/* Comms Subtitle Strip */}
            <div className="mt-2 flex items-center gap-3.5 text-left px-4 py-3 sm:px-5 sm:py-3.5 rounded-xl bg-[#050914]/90 border border-[#94c5ff]/20 max-w-xl shadow-[0_14px_36px_rgba(0,0,0,0.6)]">
              <div className="shrink-0">
                {beat.speaker === 'alien' && sequence.alien ? (
                  <AlienCreature
                    worldNumber={sequence.alien.worldNumber}
                    design={sequence.alien}
                    className="w-10 h-10 sm:w-11 sm:h-11"
                    animate={false}
                  />
                ) : (
                  <AstronautPortrait
                    mood={isVictory ? 'happy' : 'idle'}
                    className="w-10 h-10 sm:w-11 sm:h-11"
                  />
                )}
              </div>
              <div className="min-w-0">
                <div
                  className="font-mono-tech text-[10px] sm:text-[11px] tracking-[0.14em] uppercase"
                  style={{ color: beat.speaker === 'commander' ? '#ffd670' : accent }}
                >
                  {beat.speakerName}
                </div>
                <p
                  data-testid="cutscene-caption"
                  className="text-xs sm:text-sm text-[#e6edf8]/92 leading-relaxed mt-0.5"
                >
                  {beat.caption}
                </p>
              </div>
            </div>

            {beat.telemetryLine && (
              <div className="mt-1 font-mono-tech text-[10px] sm:text-[11px] tracking-[0.14em] text-[#9bb3d6]/75 uppercase">
                {beat.telemetryLine}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Cinema Letterbox Bar with Segmented Progress & Controls */}
      <div className="relative z-30 h-16 sm:h-[72px] bg-[#03050d] border-t border-[#94c5ff]/14 px-4 sm:px-7 flex flex-col justify-center gap-2.5 shrink-0 anim-letterbox-bottom">
        {/* Segmented Timeline Progress */}
        <div className="flex items-center gap-2 w-full">
          {sequence.beats.map((b, i) => {
            const fillPct = i < beatIndex ? 100 : i === beatIndex ? Math.round(progress * 100) : 0;
            return (
              <div
                key={b.id}
                className="flex-1 h-1 rounded-full bg-[#1a2645] overflow-hidden"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full transition-[width] duration-75 linear"
                  style={{
                    width: `${fillPct}%`,
                    backgroundColor: accent,
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-3">
          <div className="text-[11px] text-[#8ea5cc] hidden sm:block">
            Click stage or press Space to advance · Esc to skip
          </div>
          <div className="text-[11px] text-[#8ea5cc] sm:hidden">
            Tap stage to advance
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {sequence.beats.length > 1 && (
              <button
                type="button"
                disabled={beatIndex <= 0}
                onClick={() => goToBeat(beatIndex - 1)}
                aria-label="Previous scene"
                className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#0b1328] border border-[#94c5ff]/20 text-[#dbe6f7] hover:border-[#67d4ff] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              data-testid="cutscene-next-btn"
              onClick={() => {
                if (isLastBeat) finish();
                else goToBeat(beatIndex + 1);
              }}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer transition-colors whitespace-nowrap"
              style={{
                backgroundColor: isLastBeat ? '#f5be58' : '#0f2142',
                color: isLastBeat ? '#171108' : '#67d4ff',
                border: isLastBeat ? '1px solid #f5be58' : '1px solid rgba(103, 212, 255, 0.48)',
              }}
            >
              <span>{isLastBeat ? 'Continue' : 'Next'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
