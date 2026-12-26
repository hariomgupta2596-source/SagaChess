import React from 'react';
import { AnalyzedMove, RatingPoint } from '../engine/types';

export const EvalSparkline: React.FC<{
  moves: AnalyzedMove[];
  activePly: number;
  onSelectPly: (ply: number) => void;
}> = ({ moves, activePly, onSelectPly }) => {
  if (moves.length === 0) return null;
  const w = 320;
  const h = 68;
  const mid = h / 2;

  const points = [
    { ply: 0, cp: 20 },
    ...moves.map((m) => ({ ply: m.ply, cp: Math.max(-700, Math.min(700, m.evalAfter)) })),
  ];

  const xFor = (i: number) => (points.length <= 1 ? 0 : (i / (points.length - 1)) * w);
  const yFor = (cp: number) => mid - (cp / 700) * (mid - 4);

  const lineD = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(p.cp).toFixed(1)}`)
    .join(' ');
  const areaD = `${lineD} L ${w} ${mid} L 0 ${mid} Z`;

  const activeIdx = Math.min(points.length - 1, Math.max(0, activePly));

  return (
    <div className="relative w-full overflow-hidden rounded-lg border border-black/40 bg-[#1B1A17] p-1">
      <svg viewBox={`0 0 ${w} ${h}`} className="h-16 w-full cursor-pointer" preserveAspectRatio="none">
        <line x1={0} y1={mid} x2={w} y2={mid} stroke="rgba(255,255,255,0.12)" strokeDasharray="3 3" />
        <path d={areaD} fill="rgba(232,230,227,0.22)" />
        <path d={lineD} fill="none" stroke="#E8E6E3" strokeWidth="1.6" />
        {/* Clickable hit zones */}
        {points.map((p, i) => (
          <rect
            key={p.ply}
            x={Math.max(0, xFor(i) - w / (points.length * 2))}
            y={0}
            width={Math.max(4, w / points.length)}
            height={h}
            fill="transparent"
            onClick={() => onSelectPly(p.ply)}
          />
        ))}
        <circle
          cx={xFor(activeIdx)}
          cy={yFor(points[activeIdx].cp)}
          r={3.5}
          fill="#81B64C"
          stroke="#1B1A17"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
};

export const RatingHistoryChart: React.FC<{ points: RatingPoint[] }> = ({ points }) => {
  if (points.length < 2) {
    return (
      <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-white/10 bg-[#1D1B18] text-sm text-ink-muted">
        Play a rated bot game to start plotting your rating curve.
      </div>
    );
  }

  const w = 640;
  const h = 180;
  const padX = 42;
  const padY = 20;
  const vals = points.map((p) => p.rating);
  const minVal = Math.floor((Math.min(...vals) - 40) / 20) * 20;
  const maxVal = Math.ceil((Math.max(...vals) + 40) / 20) * 20;
  const span = Math.max(40, maxVal - minVal);

  const xFor = (i: number) => padX + (i / (points.length - 1)) * (w - padX - 18);
  const yFor = (v: number) => padY + (1 - (v - minVal) / span) * (h - padY * 2);

  const pathD = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(p.rating).toFixed(1)}`)
    .join(' ');
  const fillD = `${pathD} L ${xFor(points.length - 1).toFixed(1)} ${h - padY} L ${padX} ${h - padY} Z`;

  const gridTicks = [minVal, Math.round((minVal + maxVal) / 2), maxVal];

  return (
    <div className="w-full overflow-hidden rounded-xl border border-black/40 bg-[#1C1B18] p-3">
      <svg viewBox={`0 0 ${w} ${h}`} className="h-44 w-full">
        <defs>
          <linearGradient id="ratingFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#81B64C" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#81B64C" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {gridTicks.map((t) => (
          <g key={t}>
            <line
              x1={padX}
              y1={yFor(t)}
              x2={w - 18}
              y2={yFor(t)}
              stroke="rgba(255,255,255,0.08)"
              strokeDasharray="3 4"
            />
            <text
              x={padX - 8}
              y={yFor(t) + 4}
              textAnchor="end"
              fill="#9E9B95"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
            >
              {t}
            </text>
          </g>
        ))}
        <path d={fillD} fill="url(#ratingFill)" />
        <path d={pathD} fill="none" stroke="#81B64C" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <circle
            key={`${p.date}-${i}`}
            cx={xFor(i)}
            cy={yFor(p.rating)}
            r={i === points.length - 1 ? 4.5 : 2.8}
            fill="#81B64C"
            stroke="#1C1B18"
            strokeWidth="1.5"
          />
        ))}
      </svg>
    </div>
  );
};
