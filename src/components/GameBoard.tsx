import React, { useRef, useState } from 'react';
import { BoosterKind, Cell, HintMove, Position } from '../game/types';
import { CrateIcon, IceLayerBadge, IceOverlay, RockIcon, TileIcon } from './TileIcon';
import { FxHandle, ParticleCanvas } from './ParticleCanvas';

interface GameBoardProps {
  board: Cell[][];
  selected: Position | null;
  cursor: Position;
  keyboardActive: boolean;
  hint: HintMove | null;
  invalidPair: [Position, Position] | null;
  isResolving: boolean;
  puzzlePhase?: string;
  isBoardShaking: boolean;
  activeBooster: BoosterKind | null;
  colorblindSymbols: boolean;
  reducedMotion: boolean;
  accentHex: string;
  fxRef: React.RefObject<FxHandle | null>;
  onCellClick: (pos: Position) => void;
  onSwipe: (from: Position, to: Position) => void;
  onHoverPos?: (pos: Position) => void;
}

export const GameBoard: React.FC<GameBoardProps> = ({
  board,
  selected,
  cursor,
  keyboardActive,
  hint,
  invalidPair,
  isResolving,
  puzzlePhase = 'idle',
  isBoardShaking,
  activeBooster,
  colorblindSymbols,
  reducedMotion,
  accentHex,
  fxRef,
  onCellClick,
  onSwipe,
  onHoverPos,
}) => {
  const rows = board.length;
  const cols = board[0]?.length ?? 0;
  const dragStartRef = useRef<{ pos: Position; x: number; y: number; moved: boolean } | null>(null);
  const pointerHandledRef = useRef<boolean>(false);
  const [draggingPos, setDraggingPos] = useState<Position | null>(null);
  const [hoverPos, setHoverPos] = useState<Position | null>(null);

  const isBoosterPreview = (r: number, c: number): boolean => {
    if (!activeBooster) return false;
    const anchor = hoverPos ?? (keyboardActive ? cursor : null);
    if (!anchor) return false;
    if (activeBooster === 'cosmic-bomb') return r === anchor.row;
    if (activeBooster === 'nova-core') {
      return Math.abs(r - anchor.row) <= 1 && Math.abs(c - anchor.col) <= 1;
    }
    if (activeBooster === 'laser-block') {
      const targetColor = board[anchor.row]?.[anchor.col]?.tile?.color;
      if (!targetColor) return false;
      return board[r]?.[c]?.tile?.color === targetColor;
    }
    return false;
  };

  const isSame = (a: Position | null, r: number, c: number) =>
    a !== null && a.row === r && a.col === c;

  const isHintCell = (r: number, c: number) =>
    hint !== null &&
    ((hint.from.row === r && hint.from.col === c) || (hint.to.row === r && hint.to.col === c));

  const isInvalidCell = (r: number, c: number) =>
    invalidPair !== null &&
    ((invalidPair[0].row === r && invalidPair[0].col === c) ||
      (invalidPair[1].row === r && invalidPair[1].col === c));

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>, pos: Position) => {
    if (isResolving) return;
    const cell = board[pos.row]?.[pos.col];
    if (!activeBooster && cell && cell.ice > 0) {
      // Allow tap feedback via onCellClick (will gently shake & warn), but block drag-swapping
      pointerHandledRef.current = false;
      dragStartRef.current = { pos, x: e.clientX, y: e.clientY, moved: false };
      return;
    }
    pointerHandledRef.current = false;
    dragStartRef.current = { pos, x: e.clientX, y: e.clientY, moved: false };
    setDraggingPos(pos);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors on synthetic clicks
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const start = dragStartRef.current;
    if (!start || start.moved || isResolving) return;
    const startCell = board[start.pos.row]?.[start.pos.col];
    if (!activeBooster && startCell && startCell.ice > 0) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const threshold = 20;
    if (Math.abs(dx) >= threshold || Math.abs(dy) >= threshold) {
      start.moved = true;
      pointerHandledRef.current = true;
      let tr = start.pos.row;
      let tc = start.pos.col;
      if (Math.abs(dx) > Math.abs(dy)) {
        tc += dx > 0 ? 1 : -1;
      } else {
        tr += dy > 0 ? 1 : -1;
      }
      if (tr >= 0 && tr < rows && tc >= 0 && tc < cols) {
        onSwipe(start.pos, { row: tr, col: tc });
      }
      dragStartRef.current = null;
      setDraggingPos(null);
    }
  };

  const handlePointerUp = (_e: React.PointerEvent<HTMLButtonElement>, pos: Position) => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    setDraggingPos(null);
    if (!start || start.moved || isResolving) return;
    pointerHandledRef.current = true;
    fxRef.current?.emitRipple(pos.row, pos.col, rows, cols, accentHex);
    onCellClick(pos);
  };

  const handleNativeClick = (pos: Position) => {
    if (isResolving) return;
    if (pointerHandledRef.current) {
      pointerHandledRef.current = false;
      return;
    }
    onCellClick(pos);
  };

  // Compute responsive square board sizing keeping >= 44px touch targets on mobile
  // and rich balanced framing on 1440x900 desktop.
  const aspectRatio = cols > 0 && rows > 0 ? `${cols} / ${rows}` : '1 / 1';

  return (
    <div
      className={`board-shell relative rounded-xl p-2 short:p-1.5 sm:p-3.5 shadow-[0_28px_72px_rgba(0,0,0,0.72)] border ${
        activeBooster ? 'border-[#f5be58]/65' : 'border-[#94c5ff]/22'
      } shrink-0 ${
        isBoardShaking && !reducedMotion ? 'anim-board-shake' : ''
      }`}
      style={{
        backgroundColor: 'rgba(6, 11, 24, 0.9)',
        aspectRatio,
        touchAction: 'none',
      }}
      data-testid="game-board"
      data-rows={rows}
      data-cols={cols}
      data-phase={puzzlePhase}
      data-armed-booster={activeBooster ?? ''}
      onPointerLeave={() => setHoverPos(null)}
      onMouseLeave={() => setHoverPos(null)}
    >
      {/* Subtle sci-fi visor corner notches */}
      <div className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
        <svg width="12" height="12" viewBox="0 0 12 12" className="absolute -top-px -left-px">
          <path d="M0.75 12 V0.75 H12" fill="none" stroke={activeBooster ? '#f5be58' : 'rgba(103, 212, 255, 0.58)'} strokeWidth="1.5" />
        </svg>
        <svg width="12" height="12" viewBox="0 0 12 12" className="absolute -top-px -right-px">
          <path d="M0 0.75 H11.25 V12" fill="none" stroke={activeBooster ? '#f5be58' : 'rgba(103, 212, 255, 0.58)'} strokeWidth="1.5" />
        </svg>
        <svg width="12" height="12" viewBox="0 0 12 12" className="absolute -bottom-px -left-px">
          <path d="M0.75 0 V11.25 H12" fill="none" stroke={activeBooster ? '#f5be58' : 'rgba(103, 212, 255, 0.58)'} strokeWidth="1.5" />
        </svg>
        <svg width="12" height="12" viewBox="0 0 12 12" className="absolute -bottom-px -right-px">
          <path d="M0 11.25 H11.25 V0" fill="none" stroke={activeBooster ? '#f5be58' : 'rgba(103, 212, 255, 0.58)'} strokeWidth="1.5" />
        </svg>
      </div>

      {/* Inner grid container */}
      <div
        className="relative w-full h-full grid gap-1 short:gap-0.5 sm:gap-1.5"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
        }}
        onPointerMove={(e) => {
          if (reducedMotion || Math.random() > 0.45) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          if (x >= 0 && y >= 0 && x <= rect.width && y <= rect.height) {
            fxRef.current?.emitPointerTrail(x, y, accentHex);
          }
        }}
      >
        {board.map((rowArr, r) =>
          rowArr.map((cell, c) => {
            const isSel = isSame(selected, r, c);
            const isCur = keyboardActive && isSame(cursor, r, c);
            const isHint = isHintCell(r, c);
            const isInv = isInvalidCell(r, c);
            const isDrag = isSame(draggingPos, r, c);
            const isPreview = isBoosterPreview(r, c);
            const checkerDark = (r + c) % 2 === 0;

            if (cell.blocked) {
              return (
                <div
                  key={`${r}-${c}`}
                  className="relative rounded-xl flex items-center justify-center p-1 opacity-90"
                  style={{ backgroundColor: 'rgba(6, 10, 22, 0.5)' }}
                  aria-label={`Row ${r + 1} Column ${c + 1} asteroid rock`}
                >
                  <RockIcon className="w-full h-full opacity-85" />
                </div>
              );
            }

            if (cell.crate > 0) {
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  disabled={!activeBooster || isResolving}
                  onPointerEnter={() => setHoverPos({ row: r, col: c })}
                  onMouseEnter={() => setHoverPos({ row: r, col: c })}
                  onClick={() => activeBooster && onCellClick({ row: r, col: c })}
                  className={`relative rounded-xl flex items-center justify-center p-0.5 border border-[#f4efe6]/10 ${
                    activeBooster ? 'cursor-crosshair' : 'cursor-default'
                  }`}
                  style={{
                    backgroundColor: isPreview
                      ? 'rgba(245, 166, 35, 0.34)'
                      : checkerDark
                        ? 'rgba(26, 36, 70, 0.72)'
                        : 'rgba(20, 29, 58, 0.72)',
                    boxShadow: isPreview ? 'inset 0 0 0 2.5px #ffd670' : undefined,
                  }}
                  aria-label={`Row ${r + 1} Column ${c + 1} cargo crate, ${cell.crate} layers`}
                >
                  <CrateIcon layers={cell.crate} className="w-full h-full" />
                </button>
              );
            }

            const tile = cell.tile;
            const isFrozen = cell.ice > 0;
            const tileLabel = tile
              ? `Row ${r + 1} Column ${c + 1}, ${tile.color}${tile.special !== 'none' ? ` ${tile.special}` : ''}${isFrozen ? `, frozen in ice layer ${cell.ice}` : ''}`
              : `Row ${r + 1} Column ${c + 1}, empty`;

            const previewColor =
              activeBooster === 'laser-block'
                ? '#38bdf8'
                : activeBooster === 'nova-core'
                  ? '#fb7185'
                  : '#ffd670';

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                aria-label={tileLabel}
                aria-pressed={isSel}
                disabled={isResolving}
                onPointerDown={(e) => handlePointerDown(e, { row: r, col: c })}
                onPointerMove={handlePointerMove}
                onPointerUp={(e) => handlePointerUp(e, { row: r, col: c })}
                onClick={() => handleNativeClick({ row: r, col: c })}
                onPointerEnter={() => {
                  setHoverPos({ row: r, col: c });
                  onHoverPos?.({ row: r, col: c });
                }}
                onMouseEnter={() => {
                  setHoverPos({ row: r, col: c });
                  onHoverPos?.({ row: r, col: c });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onCellClick({ row: r, col: c });
                  }
                }}
                className={`relative rounded-xl short:rounded-lg flex items-center justify-center p-1 short:p-0.5 sm:p-1.5 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#f5be58] ${
                  isResolving
                    ? 'cursor-default'
                    : activeBooster
                      ? 'cursor-crosshair hover:scale-[1.06]'
                      : isFrozen
                        ? 'cursor-not-allowed'
                        : 'cursor-pointer hover:scale-[1.05]'
                } ${isInv && !reducedMotion ? 'anim-shake' : ''}`}
                style={{
                  backgroundColor: isPreview
                    ? activeBooster === 'laser-block'
                      ? 'rgba(56, 189, 248, 0.28)'
                      : activeBooster === 'nova-core'
                        ? 'rgba(251, 113, 133, 0.28)'
                        : 'rgba(245, 190, 88, 0.28)'
                    : isSel
                      ? 'rgba(245, 190, 88, 0.28)'
                      : isHint
                        ? 'rgba(245, 190, 88, 0.18)'
                        : checkerDark
                          ? 'rgba(28, 40, 76, 0.72)'
                          : 'rgba(21, 31, 61, 0.72)',
                  boxShadow: isPreview
                    ? `inset 0 0 0 2.5px ${previewColor}, 0 0 12px ${previewColor}55`
                    : isSel
                      ? `inset 0 0 0 2.5px ${accentHex}, 0 0 14px rgba(245, 190, 88, 0.35)`
                      : isCur
                        ? 'inset 0 0 0 2.5px #f4efe6'
                        : isHint
                          ? 'inset 0 0 0 2.5px #ffd670'
                          : 'inset 0 1px 0 rgba(255,255,255,0.06)',
                  transform: isSel || isDrag ? 'scale(1.06)' : undefined,
                }}
              >
                {/* Tile SVG */}
                {tile && (
                  <div
                    key={tile.id}
                    className={`relative w-full h-full flex items-center justify-center ${
                      tile.isClearing
                        ? 'anim-clear'
                        : tile.isFalling && !isFrozen
                          ? 'anim-drop'
                          : tile.isNew && !isFrozen
                            ? 'anim-pop-in'
                            : isHint && !reducedMotion && !isFrozen
                              ? 'anim-hint'
                              : tile.special !== 'none' && !reducedMotion
                                ? 'anim-special-glow'
                                : ''
                    }`}
                  >
                    <TileIcon
                      color={tile.color}
                      special={tile.special}
                      showSymbol={colorblindSymbols}
                      className="w-full h-full drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
                    />
                  </div>
                )}

                {/* Frozen glacial cage rendered OVER the tile so players clearly see it cannot move until freed */}
                {isFrozen && <IceOverlay layers={cell.ice} />}
                {isFrozen && <IceLayerBadge layers={cell.ice} />}
              </button>
            );
          }),
        )}

        {/* Pooled Canvas FX overlay for beams, shock rings, sparks, and floating combo text */}
        <ParticleCanvas ref={fxRef} reducedMotion={reducedMotion} />
      </div>
    </div>
  );
};
