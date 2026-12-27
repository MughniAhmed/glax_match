import React from 'react';
import { HelpCircle } from 'lucide-react';
import { BOOSTER_META, BoosterInventory, BoosterKind } from '../game/types';
import { BoosterIcon } from './TileIcon';

const BOOSTER_ORDER: BoosterKind[] = ['cosmic-bomb', 'laser-block', 'nova-core'];

interface BoosterDockProps {
  boosters: BoosterInventory;
  activeBooster: BoosterKind | null;
  disabled: boolean;
  onSelectBooster: (kind: BoosterKind) => void;
  onOpenGuide: () => void;
}

export const BoosterDock: React.FC<BoosterDockProps> = ({
  boosters,
  activeBooster,
  disabled,
  onSelectBooster,
  onOpenGuide,
}) => {
  return (
    <div
      className="flex flex-row short:flex-col lg:flex-col items-center gap-2 short:gap-1.5 p-2 short:p-1.5 rounded-2xl short:rounded-xl border border-[#f4efe6]/18 shrink-0"
      style={{ backgroundColor: 'rgba(11, 17, 38, 0.86)' }}
      aria-label="Booster blocks"
      data-testid="booster-dock"
    >
      <div className="hidden lg:block short:hidden text-[10px] uppercase tracking-wider text-[#e8dfcf]/65 pb-0.5">
        Boosters
      </div>

      {BOOSTER_ORDER.map((kind) => {
        const meta = BOOSTER_META[kind];
        const count = boosters[kind] ?? 0;
        const isActive = activeBooster === kind;
        const isDepleted = count <= 0;

        return (
          <button
            key={kind}
            type="button"
            disabled={disabled || isDepleted}
            aria-pressed={isActive}
            aria-label={`${meta.name}, ${count} left. ${meta.shortDesc}`}
            title={`${meta.name} [${meta.hotkey}] — ${meta.shortDesc}`}
            onClick={(e) => {
              e.currentTarget.blur();
              onSelectBooster(kind);
            }}
            data-testid={`booster-${kind}`}
            className={`relative flex items-center gap-2.5 short:gap-1.5 px-2.5 py-2 short:px-2 short:py-1.5 lg:w-[152px] short:w-auto rounded-xl short:rounded-lg border transition-all cursor-pointer active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#f5be58] ${
              isActive
                ? 'bg-[#2a2244] border-[#f5be58] shadow-[0_0_16px_rgba(245,190,88,0.35)]'
                : 'bg-[#141f40] border-[#f4efe6]/15 hover:border-[#f5be58]/65 hover:bg-[#1a2852]'
            }`}
          >
            <div className="relative w-8 h-8 short:w-6 short:h-6 shrink-0 flex items-center justify-center">
              <BoosterIcon kind={kind} className="w-8 h-8 short:w-6 short:h-6" />
            </div>
            <div className="hidden lg:flex short:hidden flex-col items-start min-w-0 flex-1 text-left">
              <span className="font-display font-semibold text-xs text-[#f4efe6] truncate w-full">
                {meta.name}
              </span>
              <span className="text-[10px] text-[#e8dfcf]/65 tabular-nums">
                Key {meta.hotkey} · {count} left
              </span>
            </div>
            <span
              className={`lg:hidden short:inline font-display font-bold text-xs short:text-[11px] tabular-nums ${
                isActive ? 'text-[#ffd670]' : 'text-[#e8dfcf]'
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}

      <button
        type="button"
        onClick={(e) => {
          e.currentTarget.blur();
          onOpenGuide();
        }}
        aria-label="Open booster guide"
        title="How boosters work"
        className="flex items-center justify-center gap-1.5 px-2.5 py-2 short:px-2 short:py-1.5 short:w-full lg:w-full rounded-xl short:rounded-lg bg-[#111a36] border border-[#f4efe6]/15 text-[#e8dfcf]/80 hover:text-[#ffd670] hover:border-[#f5be58]/60 text-xs font-medium transition-colors cursor-pointer shrink-0"
      >
        <HelpCircle className="w-4 h-4 shrink-0" />
        <span className="hidden lg:inline short:hidden">Booster Guide</span>
      </button>
    </div>
  );
};
