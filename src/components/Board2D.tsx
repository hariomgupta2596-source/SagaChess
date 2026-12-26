import React, { useMemo, useState } from 'react';
import { Chess, Square } from 'chess.js';
import {
  BOARD_THEMES,
  BoardArrow,
  BoardThemeId,
  PieceColor,
  PieceStyleId,
  PieceType,
  UNICODE_PIECES,
} from '../engine/types';
import { ChessPieceSVG } from './PieceSVGs';

interface Board2DProps {
  fen: string;
  orientation?: 'white' | 'black';
  themeId?: BoardThemeId;
  pieceStyle?: PieceStyleId;
  showCoordinates?: boolean;
  showLegalMoves?: boolean;
  interactive?: boolean;
  lastMove?: { from: string; to: string } | null;
  bestMoveTarget?: string | null;
  arrows?: BoardArrow[];
  onMove?: (from: string, to: string, promotion?: PieceType) => boolean | void;
  onSelectSquare?: (sq: string | null) => void;
  className?: string;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

function squareToCoords(sq: string, flipped: boolean): { x: number; y: number } {
  const fileIdx = FILES.indexOf(sq[0]);
  const rankIdx = RANKS.indexOf(sq[1]);
  const col = flipped ? 7 - fileIdx : fileIdx;
  const row = flipped ? 7 - rankIdx : rankIdx;
  return { x: (col + 0.5) * 12.5, y: (row + 0.5) * 12.5 };
}

export const Board2D: React.FC<Board2DProps> = ({
  fen,
  orientation = 'white',
  themeId = 'sage',
  pieceStyle = 'neo',
  showCoordinates = true,
  showLegalMoves = true,
  interactive = true,
  lastMove = null,
  bestMoveTarget = null,
  arrows = [],
  onMove,
  onSelectSquare,
  className = '',
}) => {
  const [selectedSq, setSelectedSq] = useState<string | null>(null);
  const [dragFrom, setDragFrom] = useState<string | null>(null);
  const [dragOverSq, setDragOverSq] = useState<string | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{
    from: string;
    to: string;
    color: PieceColor;
  } | null>(null);

  const theme = BOARD_THEMES[themeId] ?? BOARD_THEMES.sage;
  const flipped = orientation === 'black';

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const board = useMemo(() => chess.board(), [chess]);

  const kingInCheckSq = useMemo(() => {
    if (!chess.isCheck()) return null;
    const turn = chess.turn();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.type === 'k' && p.color === turn) {
          return `${FILES[c]}${RANKS[r]}`;
        }
      }
    }
    return null;
  }, [chess, board]);

  const legalTargets = useMemo(() => {
    if (!selectedSq || !interactive || !showLegalMoves) return new Map<string, boolean>();
    const map = new Map<string, boolean>();
    try {
      const moves = chess.moves({ square: selectedSq as Square, verbose: true });
      for (const m of moves) {
        map.set(m.to, Boolean(m.captured || m.flags.includes('e')));
      }
    } catch {
      // ignore invalid square
    }
    return map;
  }, [chess, selectedSq, interactive, showLegalMoves]);

  const attemptMove = (from: string, to: string) => {
    if (!onMove) return;
    const piece = chess.get(from as Square);
    if (!piece) return;

    const moves = chess.moves({ square: from as Square, verbose: true });
    const match = moves.find((m) => m.to === to);
    if (!match) return;

    if (match.flags.includes('p') || match.promotion) {
      setPendingPromo({ from, to, color: piece.color });
      setSelectedSq(null);
      return;
    }
    onMove(from, to);
    setSelectedSq(null);
    onSelectSquare?.(null);
  };

  const handleSquareClick = (sq: string) => {
    if (!interactive) return;
    const piece = chess.get(sq as Square);

    if (selectedSq === sq) {
      setSelectedSq(null);
      onSelectSquare?.(null);
      return;
    }

    if (selectedSq) {
      const legal = chess.moves({ square: selectedSq as Square, verbose: true });
      if (legal.some((m) => m.to === sq)) {
        attemptMove(selectedSq, sq);
        return;
      }
    }

    if (piece && piece.color === chess.turn()) {
      setSelectedSq(sq);
      onSelectSquare?.(sq);
    } else {
      setSelectedSq(null);
      onSelectSquare?.(null);
    }
  };

  const handleDragStart = (e: React.DragEvent, sq: string) => {
    if (!interactive) {
      e.preventDefault();
      return;
    }
    const piece = chess.get(sq as Square);
    if (!piece || piece.color !== chess.turn()) {
      e.preventDefault();
      return;
    }
    setDragFrom(sq);
    setSelectedSq(sq);
    e.dataTransfer.setData('text/plain', sq);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e: React.DragEvent, toSq: string) => {
    e.preventDefault();
    const fromSq = e.dataTransfer.getData('text/plain') || dragFrom;
    setDragFrom(null);
    setDragOverSq(null);
    if (fromSq && fromSq !== toSq) {
      attemptMove(fromSq, toSq);
    }
  };

  const orderedRanks = flipped ? [...RANKS].reverse() : RANKS;
  const orderedFiles = flipped ? [...FILES].reverse() : FILES;

  return (
    <div
      className={`relative aspect-square w-full select-none overflow-hidden rounded-xl border-2 border-black/45 shadow-2xl ${className}`}
      style={{ backgroundColor: theme.frame }}
    >
      <div className="grid h-full w-full grid-cols-8 grid-rows-8">
        {orderedRanks.map((rank, rIdx) =>
          orderedFiles.map((file, fIdx) => {
            const sq = `${file}${rank}`;
            const origR = RANKS.indexOf(rank);
            const origC = FILES.indexOf(file);
            const isLight = (origR + origC) % 2 === 0;
            const piece = board[origR]?.[origC] ?? null;

            const isSelected = selectedSq === sq;
            const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
            const isCheck = kingInCheckSq === sq;
            const isBestTarget = bestMoveTarget === sq;
            const isLegal = legalTargets.has(sq);
            const isCapture = legalTargets.get(sq) === true;
            const isDragTarget = dragOverSq === sq;

            const showRankLabel = showCoordinates && fIdx === 0;
            const showFileLabel = showCoordinates && rIdx === 7;

            return (
              <button
                key={sq}
                type="button"
                data-square={sq}
                aria-label={`${sq}${piece ? ` ${piece.color === 'w' ? 'white' : 'black'} ${piece.type}` : ''}`}
                onClick={() => handleSquareClick(sq)}
                onDragOver={(e) => {
                  if (!interactive) return;
                  e.preventDefault();
                  if (dragOverSq !== sq) setDragOverSq(sq);
                }}
                onDragLeave={() => {
                  if (dragOverSq === sq) setDragOverSq(null);
                }}
                onDrop={(e) => handleDrop(e, sq)}
                className="relative flex aspect-square items-center justify-center p-0 outline-none focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                style={{
                  backgroundColor: isLight ? theme.light : theme.dark,
                }}
              >
                {/* Last move / selection tint */}
                {(isLast || isSelected) && (
                  <span
                    className="pointer-events-none absolute inset-0"
                    style={{ backgroundColor: theme.highlight }}
                  />
                )}

                {/* Check glow */}
                {isCheck && (
                  <span
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(235,64,52,0.88) 0%, rgba(200,35,35,0.52) 55%, transparent 80%)',
                    }}
                  />
                )}

                {/* Drag hover ring */}
                {isDragTarget && (
                  <span className="pointer-events-none absolute inset-0 border-[3px] border-white/80" />
                )}

                {/* Game Review best-move outline */}
                {isBestTarget && (
                  <span className="pointer-events-none absolute inset-0.5 rounded-sm border-[3px] border-[#81B64C] shadow-[inset_0_0_10px_rgba(129,182,76,0.45)]" />
                )}

                {/* Coordinates */}
                {showRankLabel && (
                  <span
                    className="pointer-events-none absolute left-[5%] top-[4%] text-[10px] font-bold leading-none sm:text-[11px]"
                    style={{ color: isLight ? theme.coordOnLight : theme.coordOnDark }}
                  >
                    {rank}
                  </span>
                )}
                {showFileLabel && (
                  <span
                    className="pointer-events-none absolute bottom-[4%] right-[6%] text-[10px] font-bold leading-none sm:text-[11px]"
                    style={{ color: isLight ? theme.coordOnLight : theme.coordOnDark }}
                  >
                    {file}
                  </span>
                )}

                {/* Piece */}
                {piece && (
                  <span
                    draggable={interactive && piece.color === chess.turn()}
                    onDragStart={(e) => handleDragStart(e, sq)}
                    onDragEnd={() => {
                      setDragFrom(null);
                      setDragOverSq(null);
                    }}
                    className={`relative z-10 flex h-[86%] w-[86%] items-center justify-center transition-transform duration-150 ${
                      interactive && piece.color === chess.turn()
                        ? 'cursor-grab active:scale-105 active:cursor-grabbing'
                        : 'cursor-default'
                    } ${dragFrom === sq ? 'opacity-35' : 'opacity-100'}`}
                  >
                    {pieceStyle === 'neo' ? (
                      <ChessPieceSVG
                        color={piece.color}
                        type={piece.type}
                        className="h-full w-full drop-shadow-[0_2px_2px_rgba(0,0,0,0.28)]"
                      />
                    ) : (
                      <span
                        className={`text-[clamp(1.6rem,5vw,3.4rem)] leading-none ${
                          piece.color === 'w' ? 'chess-glyph-w' : 'chess-glyph-b'
                        }`}
                      >
                        {UNICODE_PIECES[`${piece.color}${piece.type.toUpperCase()}`]}
                      </span>
                    )}
                  </span>
                )}

                {/* Legal move dot or capture ring */}
                {isLegal && !isCapture && (
                  <span className="pointer-events-none absolute z-20 h-[26%] w-[26%] rounded-full bg-black/20" />
                )}
                {isLegal && isCapture && (
                  <span className="pointer-events-none absolute inset-[5%] z-20 rounded-full border-[5px] border-black/20" />
                )}
              </button>
            );
          })
        )}
      </div>

      {/* SVG Arrow Overlay (Best Move / Hint / Coach suggestions) */}
      {arrows.length > 0 && (
        <svg
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 z-30 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            {arrows.map((a, idx) => {
              const color = a.color ?? 'rgba(129, 182, 76, 0.88)';
              return (
                <marker
                  key={`mk-${idx}`}
                  id={`arrow-head-${idx}`}
                  markerWidth="4.2"
                  markerHeight="4.2"
                  refX="2.8"
                  refY="2.1"
                  orient="auto"
                >
                  <polygon points="0 0, 4.2 2.1, 0 4.2" fill={color} />
                </marker>
              );
            })}
          </defs>
          {arrows.map((a, idx) => {
            const p1 = squareToCoords(a.from, flipped);
            const p2 = squareToCoords(a.to, flipped);
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const len = Math.hypot(dx, dy) || 1;
            const endX = p2.x - (dx / len) * 2.8;
            const endY = p2.y - (dy / len) * 2.8;
            const color = a.color ?? 'rgba(129, 182, 76, 0.88)';
            return (
              <line
                key={`${a.from}-${a.to}-${idx}`}
                x1={p1.x}
                y1={p1.y}
                x2={endX}
                y2={endY}
                stroke={color}
                strokeWidth="2.4"
                strokeLinecap="round"
                markerEnd={`url(#arrow-head-${idx})`}
              />
            );
          })}
        </svg>
      )}

      {/* Promotion Picker Modal */}
      {pendingPromo && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-[2px]"
          onClick={() => setPendingPromo(null)}
        >
          <div
            className="animate-pop-in flex flex-col items-center gap-3 rounded-2xl border border-white/15 bg-surface p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
              Promote pawn
            </span>
            <div className="flex gap-2">
              {(['q', 'r', 'b', 'n'] as PieceType[]).map((pt) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => {
                    onMove?.(pendingPromo.from, pendingPromo.to, pt);
                    setPendingPromo(null);
                  }}
                  className="flex h-14 w-14 items-center justify-center rounded-xl border border-white/10 bg-canvas p-1.5 transition hover:scale-105 hover:border-accent hover:bg-accent/15"
                  aria-label={`Promote to ${pt}`}
                >
                  <ChessPieceSVG color={pendingPromo.color} type={pt} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
