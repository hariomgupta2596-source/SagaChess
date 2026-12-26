import React from 'react';
import { formatScore } from '../engine/chessEngine';

interface EvalBarProps {
  evalCp: number;
  mateIn?: number | null;
  flipped?: boolean;
  className?: string;
}

function cpToWhitePercent(evalCp: number, mateIn?: number | null): number {
  if (mateIn !== undefined && mateIn !== null) {
    return mateIn > 0 ? 100 : 0;
  }
  const clamped = Math.max(-1000, Math.min(1000, evalCp));
  // Smooth logistic curve matching popular chess UIs
  const pct = 50 + 50 * (2 / (1 + Math.exp(-0.0042 * clamped)) - 1);
  return Math.max(4, Math.min(96, pct));
}

export const EvalBar: React.FC<EvalBarProps> = ({ evalCp, mateIn, flipped = false, className = '' }) => {
  const whitePct = cpToWhitePercent(evalCp, mateIn);
  const label = formatScore(evalCp, mateIn);
  const whiteLeading = mateIn !== null && mateIn !== undefined ? mateIn > 0 : evalCp >= 0;

  return (
    <div
      className={`relative flex w-7 shrink-0 select-none flex-col overflow-hidden rounded-md border border-black/40 bg-[#1F1D1A] shadow-inner ${className}`}
      title={`Position evaluation: ${label}`}
      aria-label={`Evaluation ${label}`}
    >
      {/* Top half / bottom half flips cleanly with board orientation */}
      {flipped ? (
        <>
          <div
            className="w-full bg-[#ECEBE6] transition-all duration-300 ease-out"
            style={{ height: `${whitePct}%` }}
          />
          <div className="flex-1 bg-[#262421]" />
        </>
      ) : (
        <>
          <div className="flex-1 bg-[#262421]" />
          <div
            className="w-full bg-[#ECEBE6] transition-all duration-300 ease-out"
            style={{ height: `${whitePct}%` }}
          />
        </>
      )}

      <span
        className={`absolute left-0 right-0 text-center font-mono text-[9px] font-bold tracking-tight ${
          flipped
            ? whiteLeading
              ? 'top-1.5 text-[#1F1D1A]'
              : 'bottom-1.5 text-[#E8E6E3]'
            : whiteLeading
              ? 'bottom-1.5 text-[#1F1D1A]'
              : 'top-1.5 text-[#E8E6E3]'
        }`}
      >
        {label.replace('+', '')}
      </span>
    </div>
  );
};
