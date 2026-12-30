export type PieceColor = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type GameMode = 'bot' | 'pass';
export type BotStrength = 'casual' | 'club' | 'master' | 'grandmaster';
export type SideChoice = 'white' | 'black' | 'random';
export type BoardThemeId = 'sage' | 'walnut' | 'ocean' | 'midnight';
export type PieceStyleId = 'neo' | 'unicode';
export type AnimationSpeed = 'smooth' | 'crisp' | 'instant';

export interface TimeControl {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  initialSeconds: number; // 0 = untimed
  incrementSeconds: number;
}

export const BOT_TIME_CONTROLS: TimeControl[] = [
  {
    id: 'untimed',
    label: 'Untimed',
    shortLabel: 'Untimed',
    description: 'No clocks — take as long as you like on each move.',
    initialSeconds: 0,
    incrementSeconds: 0,
  },
  {
    id: 'bullet_1_0',
    label: 'Bullet 1 min',
    shortLabel: '1+0',
    description: '1 minute each — pure instinct and speed.',
    initialSeconds: 60,
    incrementSeconds: 0,
  },
  {
    id: 'blitz_3_2',
    label: 'Blitz 3+2',
    shortLabel: '3+2',
    description: '3 minutes + 2s increment per move.',
    initialSeconds: 180,
    incrementSeconds: 2,
  },
  {
    id: 'blitz_5_0',
    label: 'Blitz 5 min',
    shortLabel: '5+0',
    description: 'Blitz 5 min each — a player who runs out of time loses.',
    initialSeconds: 300,
    incrementSeconds: 0,
  },
  {
    id: 'rapid_10_0',
    label: 'Rapid 10 min',
    shortLabel: '10+0',
    description: '10 minutes each — balanced time for deeper calculation.',
    initialSeconds: 600,
    incrementSeconds: 0,
  },
  {
    id: 'classic_15_10',
    label: 'Classic 15+10',
    shortLabel: '15+10',
    description: '15 minutes + 10s increment — serious classical chess.',
    initialSeconds: 900,
    incrementSeconds: 10,
  },
];

export const PASS_TIME_CONTROLS: TimeControl[] = [
  {
    id: 'untimed',
    label: 'Untimed',
    shortLabel: 'Untimed',
    description: 'No clocks — pass the device at your own pace.',
    initialSeconds: 0,
    incrementSeconds: 0,
  },
  {
    id: 'bullet_2_0',
    label: 'Bullet 2 min',
    shortLabel: '2+0',
    description: 'Fast 2-minute showdown on one device.',
    initialSeconds: 120,
    incrementSeconds: 0,
  },
  {
    id: 'blitz_3_0',
    label: 'Blitz 3 min',
    shortLabel: '3+0',
    description: 'Sharp 3-minute blitz match.',
    initialSeconds: 180,
    incrementSeconds: 0,
  },
  {
    id: 'rapid_5_0',
    label: 'Rapid 5 min',
    shortLabel: '5+0',
    description: 'Comfortable 5-minute game for two players.',
    initialSeconds: 300,
    incrementSeconds: 0,
  },
  {
    id: 'classic_10_0',
    label: 'Classic 10 min',
    shortLabel: '10+0',
    description: 'Full 10 minutes each for thoughtful play.',
    initialSeconds: 600,
    incrementSeconds: 0,
  },
];

export interface BotConfig {
  id: BotStrength;
  name: string;
  rating: number;
  tagline: string;
  depth: number;
  timeLimitMs: number;
  blunderRate: number;
  topPoolSize: number;
}

export const BOT_CONFIGS: Record<BotStrength, BotConfig> = {
  casual: {
    id: 'casual',
    name: 'Casual',
    rating: 800,
    tagline: 'Plays fast, misses things',
    depth: 1,
    timeLimitMs: 250,
    blunderRate: 0.35,
    topPoolSize: 5,
  },
  club: {
    id: 'club',
    name: 'Club',
    rating: 1400,
    tagline: 'Punishes loose pieces',
    depth: 2,
    timeLimitMs: 550,
    blunderRate: 0.08,
    topPoolSize: 2,
  },
  master: {
    id: 'master',
    name: 'Master',
    rating: 1900,
    tagline: 'Thinks a few moves ahead',
    depth: 3,
    timeLimitMs: 1100,
    blunderRate: 0.0,
    topPoolSize: 1,
  },
  grandmaster: {
    id: 'grandmaster',
    name: 'Grandmaster',
    rating: 2300,
    tagline: 'Deep tactical calculation',
    depth: 4,
    timeLimitMs: 1900,
    blunderRate: 0.0,
    topPoolSize: 1,
  },
};

export interface BoardTheme {
  id: BoardThemeId;
  name: string;
  light: string;
  dark: string;
  coordOnLight: string;
  coordOnDark: string;
  highlight: string;
  frame: string;
}

export const BOARD_THEMES: Record<BoardThemeId, BoardTheme> = {
  sage: {
    id: 'sage',
    name: 'Gambit Sage',
    light: '#EBECD0',
    dark: '#739552',
    coordOnLight: '#5C7742',
    coordOnDark: '#E6EAD0',
    highlight: 'rgba(246, 246, 105, 0.56)',
    frame: '#262421',
  },
  walnut: {
    id: 'walnut',
    name: 'Classic Walnut',
    light: '#F0D9B5',
    dark: '#B58863',
    coordOnLight: '#8B6242',
    coordOnDark: '#F5E6CD',
    highlight: 'rgba(255, 224, 90, 0.52)',
    frame: '#2E2118',
  },
  ocean: {
    id: 'ocean',
    name: 'Ocean Slate',
    light: '#DEE3E6',
    dark: '#5D8198',
    coordOnLight: '#426074',
    coordOnDark: '#E9EEF0',
    highlight: 'rgba(250, 232, 112, 0.5)',
    frame: '#1C2830',
  },
  midnight: {
    id: 'midnight',
    name: 'Tournament Dark',
    light: '#C8CED6',
    dark: '#4E5866',
    coordOnLight: '#363E4A',
    coordOnDark: '#DDE3EC',
    highlight: 'rgba(129, 182, 76, 0.52)',
    frame: '#1B1E24',
  },
};

export interface GameSettings {
  defaultMode: GameMode;
  defaultBotStrength: BotStrength;
  defaultSide: SideChoice;
  defaultBotTimeControl: string;
  defaultPassTimeControl: string;
  showCoordinates: boolean;
  showLegalMoves: boolean;
  showEvalBar: boolean;
  animatedBackground: boolean;
  boardTheme: BoardThemeId;
  pieceStyle: PieceStyleId;
  animationSpeed: AnimationSpeed;
  soundEnabled: boolean;
  soundVolume: number; // 0..1
  reducedMotion: boolean;
  streakRemindersEnabled: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  defaultMode: 'bot',
  defaultBotStrength: 'club',
  defaultSide: 'white',
  defaultBotTimeControl: 'untimed',
  defaultPassTimeControl: 'untimed',
  showCoordinates: true,
  showLegalMoves: true,
  showEvalBar: true,
  animatedBackground: true,
  boardTheme: 'sage',
  pieceStyle: 'neo',
  animationSpeed: 'smooth',
  soundEnabled: true,
  soundVolume: 0.7,
  reducedMotion: false,
  streakRemindersEnabled: true,
};

export type MoveQuality =
  | 'book'
  | 'brilliant'
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export interface AnalyzedMove {
  ply: number; // 1-based
  san: string;
  uci: string;
  from: string;
  to: string;
  color: PieceColor;
  fenBefore: string;
  fenAfter: string;
  evalBefore: number; // White POV centipawns
  evalAfter: number; // White POV centipawns
  cpLoss: number; // >= 0 from mover's POV
  bestUci: string;
  bestSan: string;
  bestFrom: string;
  bestTo: string;
  quality: MoveQuality;
  mateAfter?: number | null;
}

export interface GameReviewResult {
  moves: AnalyzedMove[];
  whiteAccuracy: number;
  blackAccuracy: number;
  counts: Record<MoveQuality, number>;
  whiteCounts: Record<MoveQuality, number>;
  blackCounts: Record<MoveQuality, number>;
}

export interface CandidateMove {
  uci: string;
  san: string;
  from: string;
  to: string;
  score: number; // White POV centipawns
  mateIn?: number | null;
  pv: string[]; // SAN line
}

export interface SavedGame {
  id: string;
  date: string; // ISO string
  mode: GameMode;
  playerColor: PieceColor;
  opponentName: string;
  opponentRating: number | null;
  botStrength?: BotStrength;
  timeControlLabel: string;
  result: 'win' | 'loss' | 'draw';
  resultReason: string;
  ratingBefore: number;
  ratingAfter: number;
  ratingDelta: number;
  movesCount: number;
  pgn: string;
  sanMoves: string[];
  openingName: string;
  accuracy?: number;
}

export interface RatingPoint {
  date: string;
  rating: number;
  gameId?: string;
}

export interface UserProfile {
  name: string;
  avatarUrl?: string | null;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  currentStreak: number;
  bestStreak: number;
  dailyStreak: number;
  bestDailyStreak: number;
  lastActiveDate: string | null;
  activeDays: string[];
  notificationPrompted?: boolean;
  highestRating: number;
  ratingHistory: RatingPoint[];
}

export const STARTING_RATING = 700;

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Player',
  avatarUrl: null,
  rating: STARTING_RATING,
  wins: 0,
  losses: 0,
  draws: 0,
  currentStreak: 0,
  bestStreak: 0,
  dailyStreak: 0,
  bestDailyStreak: 0,
  lastActiveDate: null,
  activeDays: [],
  notificationPrompted: false,
  highestRating: STARTING_RATING,
  ratingHistory: [{ date: new Date().toISOString(), rating: STARTING_RATING }],
};

export interface ActiveGameConfig {
  mode: GameMode;
  botStrength: BotStrength;
  playerColor: PieceColor;
  timeControlId: string;
  timeControlLabel: string;
  initialSeconds: number;
  incrementSeconds: number;
}

export interface PieceEducation {
  type: PieceType;
  name: string;
  points: string;
  shortRole: string;
  description: string;
  tip: string;
}

export const PIECE_EDUCATION: Record<PieceType, PieceEducation> = {
  p: {
    type: 'p',
    name: 'Pawn',
    points: '1 POINT',
    shortRole: 'Foot soldier',
    description:
      'Steps one square straight ahead — or two squares on its very first move. It captures one square diagonally forward and promotes when reaching the far rank.',
    tip: 'Controls center squares and can capture en passant on the fifth rank.',
  },
  n: {
    type: 'n',
    name: 'Knight',
    points: '3 POINTS',
    shortRole: 'L-shaped jumper',
    description:
      'Leaps in an L-shape (two squares one way, then one square perpendicular). It is the only piece that can jump right over other pieces.',
    tip: 'Strongest on central outposts where it forks high-value targets.',
  },
  b: {
    type: 'b',
    name: 'Bishop',
    points: '3 POINTS',
    shortRole: 'Diagonal sniper',
    description:
      'Slides any distance diagonally, staying on its own colour of square for the whole game. Two bishops together control every square on the board.',
    tip: 'Loves open diagonals with few blocked pawns.',
  },
  r: {
    type: 'r',
    name: 'Rook',
    points: '5 POINTS',
    shortRole: 'Rank & file tower',
    description:
      'Slides any distance horizontally or vertically along ranks and files. Partners with your King during castling to tuck the King safely away.',
    tip: 'Claim open files and double up on the seventh rank.',
  },
  q: {
    type: 'q',
    name: 'Queen',
    points: '9 POINTS',
    shortRole: 'Supreme piece',
    description:
      'Combines the power of a Rook and a Bishop — gliding any distance straight or diagonally. Worth guarding carefully during the opening.',
    tip: 'Bring her out too early and smaller pieces can chase her for tempo.',
  },
  k: {
    type: 'k',
    name: 'King',
    points: 'ROYAL',
    shortRole: 'Heart of the army',
    description:
      'Moves one square in any direction, and can castle two squares toward an unmoved Rook for safety. If your King is trapped in check, the game is over.',
    tip: 'Shelter early behind pawns, then centralize in the endgame.',
  },
};

export interface BoardArrow {
  from: string;
  to: string;
  color?: string;
}

export const PIECE_VALUES: Record<PieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export const UNICODE_PIECES: Record<string, string> = {
  wK: '♔',
  wQ: '♕',
  wR: '♖',
  wB: '♗',
  wN: '♘',
  wP: '♙',
  bK: '♚',
  bQ: '♛',
  bR: '♜',
  bB: '♝',
  bN: '♞',
  bP: '♟',
};
