import React from 'react';
import { X } from 'lucide-react';
import { AchievementDefinition } from '../game/achievements';
import { PlanetAlienDesign } from '../game/aliens';
import { getObjectiveValue } from '../game/engine';
import { BOOSTER_META, BoosterKind, GameSettings, LevelConfig, ObjectiveProgress } from '../game/types';
import { AlienCreature } from './AlienCreature';
import { CosmicBadgeIcon } from './CosmicBadgeIcon';
import { AstronautPortrait, StarIcon } from './PlanetEmblem';
import { BoosterIcon } from './TileIcon';

const ModalShell: React.FC<{
  title: string;
  onClose?: () => void;
  children: React.ReactNode;
}> = ({ title, onClose, children }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center p-4"
    style={{ backgroundColor: 'rgba(6, 10, 24, 0.78)' }}
    role="dialog"
    aria-modal="true"
    aria-label={title}
  >
    <div className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto cosmic-scroll rounded-2xl bg-[#111a36] border border-[#f4efe6]/20 shadow-[0_24px_64px_rgba(0,0,0,0.65)] p-6 short:p-4 text-[#f4efe6]">
      <div className="flex items-center justify-between gap-4 mb-5 short:mb-3">
        <h2 className="font-display font-bold text-2xl short:text-xl tracking-tight">{title}</h2>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#182448] border border-[#f4efe6]/18 hover:border-[#f5be58] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>
      {children}
    </div>
  </div>
);

export const PauseModal: React.FC<{
  levelTitle: string;
  isDailyQuest?: boolean;
  onResume: () => void;
  onRestart: () => void;
  onSettings: () => void;
  onMap: () => void;
  onTitle: () => void;
}> = ({ levelTitle, isDailyQuest = false, onResume, onRestart, onSettings, onMap, onTitle }) => (
  <ModalShell title="Paused" onClose={onResume}>
    <p className="text-sm text-[#e8dfcf]/75 mb-5">
      {levelTitle}
      {isDailyQuest ? ' · Daily attempt in progress (no restarts)' : ''}
    </p>
    <div className="flex flex-col gap-2.5">
      <button
        type="button"
        onClick={onResume}
        className="w-full py-3 rounded-xl bg-[#f5be58] text-[#171108] font-display font-bold text-base hover:bg-[#ffd670] transition-colors cursor-pointer"
      >
        Resume
      </button>
      {!isDailyQuest && (
        <button
          type="button"
          onClick={onRestart}
          className="w-full py-3 rounded-xl bg-[#182448] border border-[#f4efe6]/18 hover:border-[#f5be58] font-display font-semibold text-base transition-colors cursor-pointer"
        >
          Restart Level
        </button>
      )}
      <button
        type="button"
        onClick={onSettings}
        className="w-full py-3 rounded-xl bg-[#182448] border border-[#f4efe6]/18 hover:border-[#f5be58] font-display font-semibold text-base transition-colors cursor-pointer"
      >
        Settings
      </button>
      <button
        type="button"
        onClick={onMap}
        className="w-full py-3 rounded-xl bg-[#182448] border border-[#f4efe6]/18 hover:border-[#f5be58] font-display font-semibold text-base transition-colors cursor-pointer"
      >
        Planet Map
      </button>
      <button
        type="button"
        onClick={onTitle}
        className="w-full py-2.5 rounded-xl text-[#e8dfcf]/80 hover:text-[#ffd670] text-sm font-medium transition-colors cursor-pointer mt-1"
      >
        Quit to Title
      </button>
    </div>
  </ModalShell>
);

export const SettingsModal: React.FC<{
  settings: GameSettings;
  onChange: (patch: Partial<GameSettings>) => void;
  onResetProgress: () => void;
  onClose: () => void;
}> = ({ settings, onChange, onResetProgress, onClose }) => {
  const [confirmReset, setConfirmReset] = React.useState(false);

  const ToggleRow: React.FC<{
    label: string;
    desc: string;
    checked: boolean;
    onToggle: () => void;
  }> = ({ label, desc, checked, onToggle }) => (
    <div className="flex items-center justify-between gap-4 py-2.5 border-b border-[#f4efe6]/10 last:border-b-0">
      <div className="min-w-0">
        <div className="text-sm font-semibold text-[#f4efe6]">{label}</div>
        <div className="text-xs text-[#e8dfcf]/65">{desc}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0 border ${
          checked
            ? 'bg-[#f5be58] border-[#f5be58]'
            : 'bg-[#0b1126] border-[#f4efe6]/25'
        }`}
      >
        <span
          className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );

  return (
    <ModalShell title="Settings" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <section>
          <h3 className="text-xs uppercase tracking-wider text-[#f5be58] font-semibold mb-2">
            Audio
          </h3>
          <ToggleRow
            label="Ambient Music"
            desc="Calm cosmic background chord pad"
            checked={settings.musicEnabled}
            onToggle={() => onChange({ musicEnabled: !settings.musicEnabled })}
          />
          <ToggleRow
            label="Sound Effects"
            desc="Match chimes, beams, and button feedback"
            checked={settings.sfxEnabled}
            onToggle={() => onChange({ sfxEnabled: !settings.sfxEnabled })}
          />
        </section>

        <section>
          <h3 className="text-xs uppercase tracking-wider text-[#f5be58] font-semibold mb-2">
            Controls & Accessibility
          </h3>
          <ToggleRow
            label="Auto Hint"
            desc="Gently pulse a valid move after 9 seconds idle"
            checked={settings.autoHint}
            onToggle={() => onChange({ autoHint: !settings.autoHint })}
          />
          <ToggleRow
            label="Colorblind Symbols"
            desc="Show distinct letters on every space item"
            checked={settings.colorblindSymbols}
            onToggle={() => onChange({ colorblindSymbols: !settings.colorblindSymbols })}
          />
          <ToggleRow
            label="Reduced Motion"
            desc="Disable tile shake, bounce, and burst animations"
            checked={settings.reducedMotion}
            onToggle={() => onChange({ reducedMotion: !settings.reducedMotion })}
          />
          <ToggleRow
            label="Story Cutscenes"
            desc="Play short intro, arrival, and world-clear scenes"
            checked={settings.cutscenesEnabled !== false}
            onToggle={() => onChange({ cutscenesEnabled: settings.cutscenesEnabled === false })}
          />
        </section>

        <div className="pt-2 flex items-center justify-between gap-3 border-t border-[#f4efe6]/12">
          {confirmReset ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-rose-300">Clear stars?</span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-lg bg-[#1a254b] text-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-xs text-[#e8dfcf]/65 hover:text-rose-300 cursor-pointer"
            >
              Reset Campaign Progress
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#f5be58] text-[#171108] font-display font-bold text-sm hover:bg-[#ffd670] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

export const CreditsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <ModalShell title="Credits" onClose={onClose}>
    <div className="flex flex-col gap-4 text-sm text-[#e8dfcf]/88 leading-relaxed">
      <div className="flex items-center gap-3">
        <AstronautPortrait mood="happy" className="w-12 h-12 shrink-0" />
        <div>
          <div className="font-display font-bold text-lg text-[#f4efe6]">glax match</div>
          <div className="text-xs text-[#e8dfcf]/65">Space Match-3 Expedition</div>
        </div>
      </div>
      <p>
        Created as a stylized single-player space puzzle expedition where every matched cluster powers your voyage from Luna Reach to the Amethyst Core.
      </p>
      <div className="text-xs text-[#e8dfcf]/70 space-y-1 border-t border-[#f4efe6]/12 pt-3">
        <div>Studio: MG Studio Interactive Design</div>
        <div>Audio: Procedural Web Audio Synthesizer</div>
        <div>Artwork: Stylized Planetary Key Art & Space-Relic SVG Tiles</div>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="w-full py-2.5 rounded-xl bg-[#f5be58] text-[#171108] font-display font-bold text-sm hover:bg-[#ffd670] cursor-pointer mt-2"
      >
        Back
      </button>
    </div>
  </ModalShell>
);

export const VictoryModal: React.FC<{
  level: LevelConfig;
  score: number;
  bestScore: number;
  stars: number;
  movesUsed: number;
  rewardBooster?: BoosterKind | null;
  unlockedBadges?: AchievementDefinition[];
  nativeAlien?: PlanetAlienDesign | null;
  hasNextLevel: boolean;
  onNext: () => void;
  onReplay: () => void;
  onMap: () => void;
}> = ({
  level,
  score,
  bestScore,
  stars,
  movesUsed,
  rewardBooster,
  unlockedBadges = [],
  nativeAlien = null,
  hasNextLevel,
  onNext,
  onReplay,
  onMap,
}) => (
  <ModalShell title="Sector Cleared">
    <div className="flex flex-col items-center text-center gap-4 short:gap-2.5">
      <div className="flex items-center gap-2">
        {[1, 2, 3].map((n) => (
          <StarIcon
            key={n}
            filled={stars >= n}
            className="w-12 h-12 short:w-9 short:h-9 drop-shadow-[0_6px_16px_rgba(245,190,88,0.35)]"
          />
        ))}
      </div>

      <p className="text-sm short:text-xs text-[#e8dfcf]/80">
        {level.title} complete. All expedition objectives secured.
      </p>

      {nativeAlien && (
        <div className="w-full flex items-center gap-3 px-3.5 py-2 short:py-1.5 rounded-xl bg-[#0b1126] border border-[#38bdf8]/30 text-left">
          <AlienCreature
            worldNumber={nativeAlien.worldNumber}
            design={nativeAlien}
            className="w-11 h-11 short:w-8 short:h-8 shrink-0"
            animate
          />
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-[#38bdf8] font-semibold">
              Discovered Species
            </div>
            <div className="font-display font-bold text-sm short:text-xs text-[#f4efe6] truncate">
              {nativeAlien.speciesName}
            </div>
          </div>
        </div>
      )}

      {rewardBooster && (
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#1a2548] border border-[#f5be58]/50 text-xs sm:text-sm text-[#ffd670]">
          <BoosterIcon kind={rewardBooster} className="w-7 h-7 shrink-0" />
          <span>Earned +1 {BOOSTER_META[rewardBooster].name}</span>
        </div>
      )}

      {unlockedBadges.length > 0 && (
        <div
          data-testid="victory-badges"
          className="w-full rounded-xl bg-[#0b1126] border border-[#f5be58]/35 p-3 flex flex-col gap-2 text-left"
        >
          <div className="text-[11px] font-semibold text-[#ffd670]">
            {unlockedBadges.length === 1
              ? 'Cosmic Badge Unlocked'
              : `${unlockedBadges.length} Cosmic Badges Unlocked`}
          </div>
          <div className="flex flex-col gap-2">
            {unlockedBadges.slice(0, 3).map((b) => (
              <div key={b.id} className="flex items-center gap-2.5">
                <CosmicBadgeIcon
                  id={b.id}
                  tier={b.tier}
                  accentHex={b.accentHex}
                  secondaryHex={b.secondaryHex}
                  unlocked
                  className="w-9 h-9 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-display font-bold text-[#f4efe6] truncate">
                    {b.title}
                  </div>
                  <div className="text-[11px] text-[#e8dfcf]/68 truncate tabular-nums">
                    +{b.creditReward} Credits
                  </div>
                </div>
              </div>
            ))}
            {unlockedBadges.length > 3 && (
              <div className="text-[11px] text-[#e8dfcf]/65">
                +{unlockedBadges.length - 3} more badge{unlockedBadges.length - 3 > 1 ? 's' : ''}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3 w-full">
        <div className="rounded-xl bg-[#0b1126] border border-[#f4efe6]/12 p-3">
          <div className="text-[11px] uppercase tracking-wider text-[#e8dfcf]/65">Score</div>
          <div className="font-display font-bold text-lg text-[#ffd670] tabular-nums mt-0.5">
            {score.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl bg-[#0b1126] border border-[#f4efe6]/12 p-3">
          <div className="text-[11px] uppercase tracking-wider text-[#e8dfcf]/65">Best</div>
          <div className="font-display font-bold text-lg text-[#f4efe6] tabular-nums mt-0.5">
            {bestScore.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl bg-[#0b1126] border border-[#f4efe6]/12 p-3">
          <div className="text-[11px] uppercase tracking-wider text-[#e8dfcf]/65">Moves / Par</div>
          <div className="font-display font-bold text-lg text-emerald-300 tabular-nums mt-0.5">
            {movesUsed}/{level.parMoves}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 w-full pt-1">
        <button
          type="button"
          data-start="true"
          onClick={level.isDailyQuest ? onMap : hasNextLevel ? onNext : onMap}
          className="w-full py-3.5 rounded-xl bg-[#f5be58] text-[#171108] font-display font-bold text-base hover:bg-[#ffd670] transition-colors cursor-pointer"
        >
          {level.isDailyQuest
            ? 'Back to Star Chart'
            : hasNextLevel
              ? 'Next Sector'
              : 'Return to Star Chart'}
        </button>
        {level.isDailyQuest ? (
          <p className="text-xs text-[#e8dfcf]/65 pt-0.5">
            Daily Mission cleared! Next mission unlocks tomorrow.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onReplay}
              className="py-2.5 rounded-xl bg-[#182448] border border-[#f4efe6]/18 hover:border-[#f5be58] font-display font-semibold text-sm cursor-pointer"
            >
              Play Again
            </button>
            <button
              type="button"
              onClick={onMap}
              className="py-2.5 rounded-xl bg-[#182448] border border-[#f4efe6]/18 hover:border-[#f5be58] font-display font-semibold text-sm cursor-pointer"
            >
              Planet Map
            </button>
          </div>
        )}
      </div>
    </div>
  </ModalShell>
);

export const GameOverModal: React.FC<{
  level: LevelConfig;
  score: number;
  bestScore: number;
  collected: ObjectiveProgress;
  onRetry: () => void;
  onMap: () => void;
}> = ({ level, score, bestScore, collected, onRetry, onMap }) => {
  const completedObj = level.objectives.filter(
    (o) => getObjectiveValue(o, collected, score) >= o.target,
  ).length;

  return (
    <ModalShell title="Out of Moves">
      <div className="flex flex-col items-center text-center gap-5">
        <AstronautPortrait mood="alert" className="w-16 h-16" />
        <p className="text-sm text-[#e8dfcf]/80">
          Energy reserves ran low on {level.title}. Try again or return to the Star Chart.
        </p>

        <div className="grid grid-cols-3 gap-3 w-full">
          <div className="rounded-xl bg-[#0b1126] border border-[#f4efe6]/12 p-3">
            <div className="text-[11px] uppercase tracking-wider text-[#e8dfcf]/65">Score</div>
            <div className="font-display font-bold text-lg text-[#ffd670] tabular-nums mt-0.5">
              {score.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl bg-[#0b1126] border border-[#f4efe6]/12 p-3">
            <div className="text-[11px] uppercase tracking-wider text-[#e8dfcf]/65">Best</div>
            <div className="font-display font-bold text-lg text-[#f4efe6] tabular-nums mt-0.5">
              {bestScore.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl bg-[#0b1126] border border-[#f4efe6]/12 p-3">
            <div className="text-[11px] uppercase tracking-wider text-[#e8dfcf]/65">Goals</div>
            <div className="font-display font-bold text-lg text-rose-300 tabular-nums mt-0.5">
              {completedObj}/{level.objectives.length}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 w-full pt-1">
          {level.isDailyQuest ? (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onMap}
                className="w-full py-3.5 rounded-xl bg-[#f5be58] text-[#171108] font-display font-bold text-base hover:bg-[#ffd670] transition-colors cursor-pointer"
              >
                Back to Star Chart
              </button>
              <p className="text-xs text-[#e8dfcf]/65 pt-0.5">
                Daily attempt used for today. Come back tomorrow for a fresh mission.
              </p>
            </>
          ) : (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onRetry}
                className="w-full py-3.5 rounded-xl bg-[#f5be58] text-[#171108] font-display font-bold text-base hover:bg-[#ffd670] transition-colors cursor-pointer"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={onMap}
                className="w-full py-2.5 rounded-xl bg-[#182448] border border-[#f4efe6]/18 hover:border-[#f5be58] font-display font-semibold text-sm cursor-pointer"
              >
                Planet Map
              </button>
            </>
          )}
        </div>
      </div>
    </ModalShell>
  );
};

export const BoosterGuideModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const kinds: BoosterKind[] = ['cosmic-bomb', 'laser-block', 'nova-core'];
  return (
    <ModalShell title="Booster Blocks" onClose={onClose}>
      <div className="flex flex-col gap-3.5">
        <p className="text-xs sm:text-sm text-[#e8dfcf]/80">
          Deploy boosters from the side dock without spending a move, or forge them directly on the board with larger matches.
        </p>

        {kinds.map((k) => {
          const meta = BOOSTER_META[k];
          return (
            <div
              key={k}
              className="flex items-center gap-3.5 p-3 rounded-xl bg-[#0b1126] border border-[#f4efe6]/12"
            >
              <BoosterIcon kind={k} className="w-11 h-11 shrink-0" />
              <div className="min-w-0">
                <div className="font-display font-bold text-sm sm:text-base text-[#f4efe6]">
                  {meta.name} <span className="text-xs font-normal text-[#e8dfcf]/60">[{meta.hotkey}]</span>
                </div>
                <div className="text-xs text-[#ffd670]">{meta.shortDesc}</div>
                <div className="text-xs text-[#e8dfcf]/65 mt-0.5">{meta.howToForge}</div>
              </div>
            </div>
          );
        })}

        <div className="text-xs text-[#e8dfcf]/75 border-t border-[#f4efe6]/12 pt-3 space-y-1">
          <div className="font-semibold text-[#f4efe6]">Special Combos</div>
          <div>Cosmic Bomb + Nova Core clears 3 rows and 3 columns.</div>
          <div>Laser Block + Cosmic Bomb or Nova clears massive energy lanes.</div>
          <div>Earn +1 bonus booster each time you achieve 3 stars on a sector.</div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-[#f5be58] text-[#171108] font-display font-bold text-sm hover:bg-[#ffd670] cursor-pointer mt-1"
        >
          Got It
        </button>
      </div>
    </ModalShell>
  );
};
