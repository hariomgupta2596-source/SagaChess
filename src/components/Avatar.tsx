import React from 'react';

export interface AvatarPreset {
  id: string;
  label: string;
  glyph: string;
  bg: string;
  fg: string;
  ring: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'preset:sage-knight',
    label: 'Sage Knight',
    glyph: '♞',
    bg: 'linear-gradient(135deg, #324a21 0%, #1d2c14 100%)',
    fg: '#a4dc68',
    ring: 'rgba(129, 182, 76, 0.45)',
  },
  {
    id: 'preset:ivory-queen',
    label: 'Ivory Queen',
    glyph: '♛',
    bg: 'linear-gradient(135deg, #3d3932 0%, #24211c 100%)',
    fg: '#f3efe4',
    ring: 'rgba(243, 239, 228, 0.35)',
  },
  {
    id: 'preset:amber-king',
    label: 'Amber King',
    glyph: '♚',
    bg: 'linear-gradient(135deg, #5a3f18 0%, #2d1f0d 100%)',
    fg: '#facc15',
    ring: 'rgba(250, 204, 21, 0.4)',
  },
  {
    id: 'preset:slate-rook',
    label: 'Slate Rook',
    glyph: '♜',
    bg: 'linear-gradient(135deg, #273c4d 0%, #17232d 100%)',
    fg: '#93c5fd',
    ring: 'rgba(147, 197, 253, 0.38)',
  },
  {
    id: 'preset:crimson-bishop',
    label: 'Crimson Bishop',
    glyph: '♝',
    bg: 'linear-gradient(135deg, #542326 0%, #2c1315 100%)',
    fg: '#fda4af',
    ring: 'rgba(253, 164, 175, 0.38)',
  },
  {
    id: 'preset:violet-pawn',
    label: 'Royal Pawn',
    glyph: '♟',
    bg: 'linear-gradient(135deg, #3b2c57 0%, #1f172e 100%)',
    fg: '#c4b5fd',
    ring: 'rgba(196, 181, 253, 0.38)',
  },
  {
    id: 'preset:emerald-king',
    label: 'Emerald King',
    glyph: '♔',
    bg: 'linear-gradient(135deg, #1b4338 0%, #0e241e 100%)',
    fg: '#6ee7b7',
    ring: 'rgba(110, 231, 183, 0.38)',
  },
  {
    id: 'preset:copper-knight',
    label: 'Copper Knight',
    glyph: '♘',
    bg: 'linear-gradient(135deg, #5a3420 0%, #2c1a10 100%)',
    fg: '#fdba74',
    ring: 'rgba(253, 186, 116, 0.38)',
  },
];

interface AvatarProps {
  name: string;
  avatarUrl?: string | null;
  sizeClass?: string;
  textClass?: string;
  roundedClass?: string;
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  name,
  avatarUrl,
  sizeClass = 'h-9 w-9',
  textClass = 'text-sm',
  roundedClass = 'rounded-xl',
  className = '',
}) => {
  const preset = avatarUrl ? AVATAR_PRESETS.find((p) => p.id === avatarUrl) : undefined;

  if (preset) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center border border-white/10 font-normal leading-none ${sizeClass} ${roundedClass} ${textClass} ${className}`}
        style={{ background: preset.bg, color: preset.fg, boxShadow: `inset 0 0 0 1px ${preset.ring}` }}
        aria-label={name}
      >
        <span className="translate-y-[-1px]">{preset.glyph}</span>
      </div>
    );
  }

  if (avatarUrl && (avatarUrl.startsWith('http') || avatarUrl.startsWith('data:image/'))) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`shrink-0 border border-white/15 object-cover ${sizeClass} ${roundedClass} ${className}`}
        referrerPolicy="no-referrer"
      />
    );
  }

  const initial = (name.trim().slice(0, 1) || 'P').toUpperCase();
  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-accent/20 font-display font-bold text-accent ${sizeClass} ${roundedClass} ${textClass} ${className}`}
      aria-label={name}
    >
      {initial}
    </div>
  );
};
