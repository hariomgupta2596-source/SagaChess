import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';

const GLYPHS = ['♔', '♕', '♖', '♗', '♘', '♙', '♚', '♛', '♜', '♝', '♞', '♟'];

/**
 * Rich multi-layered chess parlor studio backdrop:
 * - Deep charcoal & warm walnut base gradient (prevents flatness)
 * - Soft breathing sage-green & warm-amber light pools
 * - Subtle perspective chessboard horizon plane along the lower edge
 * - Delicate golden dust motes & depth-blurred bokeh chess silhouettes
 * - Subtle film-grain SVG noise layer to eliminate dark-gradient banding
 *
 * Ready to layer an optional Scenario-generated `/assets/bg-studio.webp` underneath
 * automatically if added later.
 */
export const AnimatedBackground: React.FC = () => {
  const { settings } = useApp();
  const active = settings.animatedBackground && !settings.reducedMotion;

  const silhouettes = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        id: i,
        glyph: GLYPHS[(i * 2) % GLYPHS.length],
        left: `${((i * 21 + 5) % 90) + 4}%`,
        top: `${((i * 27 + 12) % 74) + 10}%`,
        size: i % 3 === 0 ? 110 + (i % 2) * 38 : 48 + (i % 3) * 18,
        blur: i % 3 === 0 ? '4px' : '1px',
        dur: 28 + (i % 4) * 8,
        delay: -(i * 4.2),
        dx: (i % 2 === 0 ? 1 : -1) * (16 + (i % 3) * 12),
        dy: -(70 + (i % 3) * 35),
        rStart: i % 2 === 0 ? -10 : 10,
        rEnd: i % 2 === 0 ? 12 : -11,
        opacity: i % 3 === 0 ? 0.042 : 0.055,
      })),
    []
  );

  const motes = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        id: i,
        left: `${((i * 17 + 3) % 96) + 2}%`,
        top: `${((i * 31 + 19) % 86) + 8}%`,
        size: 2 + (i % 3),
        dur: 12 + (i % 5) * 4,
        delay: -(i * 2.1),
        dx: (i % 2 === 0 ? 1 : -1) * (12 + (i % 4) * 9),
        dy: -(60 + (i % 4) * 32),
        color: i % 3 === 0 ? '#E8C97E' : i % 3 === 1 ? '#A3D174' : '#E8E6E3',
        alpha: 0.14 + (i % 3) * 0.1,
      })),
    []
  );

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
      style={{
        background:
          'linear-gradient(160deg, #272421 0%, #2C2925 38%, #221F1C 72%, #191714 100%)',
      }}
    >
      {/* Sage studio glow (top-left / hero balance) */}
      <div
        className={`absolute -left-32 -top-32 h-[540px] w-[540px] rounded-full blur-[120px] ${
          active ? 'ambient-orb' : ''
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(129, 182, 76, 0.16) 0%, rgba(115, 149, 82, 0.05) 50%, transparent 72%)',
        }}
      />

      {/* Warm walnut-amber parlor glow (bottom-right) */}
      <div
        className={`absolute -bottom-40 -right-24 h-[620px] w-[620px] rounded-full blur-[135px] ${
          active ? 'ambient-orb' : ''
        }`}
        style={{
          animationDelay: '-8s',
          background:
            'radial-gradient(circle, rgba(214, 169, 98, 0.14) 0%, rgba(138, 98, 52, 0.04) 52%, transparent 75%)',
        }}
      />

      {/* Subtle overhead spotlight for the active play area */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 54% at 52% 28%, rgba(255, 248, 228, 0.055) 0%, transparent 70%)',
        }}
      />

      {/* Subtle perspective wooden-studio floor plane */}
      <div className="horizon-board absolute bottom-[-16%] left-0 right-0 h-[55vh]" />

      {/* Depth-of-field bokeh chess silhouettes */}
      {active &&
        silhouettes.map((p) => (
          <span
            key={p.id}
            className="drift-piece absolute select-none text-ink"
            style={
              {
                left: p.left,
                top: p.top,
                fontSize: `${p.size}px`,
                filter: `blur(${p.blur})`,
                '--dur': `${p.dur}s`,
                '--delay': `${p.delay}s`,
                '--dx': `${p.dx}px`,
                '--dy': `${p.dy}px`,
                '--r-start': `${p.rStart}deg`,
                '--r-end': `${p.rEnd}deg`,
                '--piece-opacity': `${p.opacity}`,
              } as React.CSSProperties
            }
          >
            {p.glyph}
          </span>
        ))}

      {/* Delicate floating golden / sage ambient dust motes */}
      {active &&
        motes.map((m) => (
          <span
            key={`m-${m.id}`}
            className="dust-mote absolute rounded-full"
            style={
              {
                left: m.left,
                top: m.top,
                width: `${m.size}px`,
                height: `${m.size}px`,
                backgroundColor: m.color,
                boxShadow: `0 0 ${m.size * 3}px ${m.color}`,
                '--dur': `${m.dur}s`,
                '--delay': `${m.delay}s`,
                '--dx': `${m.dx}px`,
                '--dy': `${m.dy}px`,
                '--mote-alpha': `${m.alpha}`,
              } as React.CSSProperties
            }
          />
        ))}

      {/* Subtle anti-banding SVG grain texture */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Deep outer edge vignette framing the board */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, transparent 38%, rgba(10, 9, 8, 0.56) 100%)',
        }}
      />
    </div>
  );
};
