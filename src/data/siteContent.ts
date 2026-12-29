export const ANDROID_APK_URL =
  'https://github.com/hariomgupta2596-source/SagaChess/releases/download/latest/gambit-chess-debug.apk';

export const APP_VERSION = '2.0';

export interface FaqItem {
  q: string;
  a: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    q: 'Is Gambit free to play?',
    a: 'Yes — every game mode, all four rival levels, move review, the personal chess coach, daily streaks, and board themes are completely free.',
  },
  {
    q: 'Do I need an account to start playing?',
    a: 'No. You can jump straight onto the board as a guest. Creating a free account unlocks permanent saving for your rating, match history, profile picture, and daily flame streak across devices.',
  },
  {
    q: 'What rating do new players start at?',
    a: 'Every new player begins at a 700 rating and climbs or adjusts after every rated match against our Casual, Club, Master, and Grandmaster rivals.',
  },
  {
    q: 'How do daily streaks work?',
    a: 'Open Gambit and play a game each day to keep your red flame burning. Playing on consecutive days grows your streak and records your all-time best.',
  },
  {
    q: 'Can I play with a friend on the same phone or computer?',
    a: 'Yes. Choose Pass & Play from New Game to share one board with custom clocks, instant board flip, and full move review after the match.',
  },
  {
    q: 'How does the Android app work and stay updated?',
    a: 'Download the Gambit Android app directly from the website and tap to install. Once installed, new features, themes, and improvements arrive automatically the next time you open the app.',
  },
  {
    q: 'How do Game Review and the Personal Coach help me improve?',
    a: 'After any game, Review grades each move from brilliant to blunder with an evaluation chart and stronger alternatives. During or after a match, ask the Coach about threats, hanging pieces, or opening plans anytime.',
  },
];

export const ABOUT_HIGHLIGHTS = [
  {
    stat: '700',
    label: 'Starting rating',
  },
  {
    stat: '4',
    label: 'Rival levels',
  },
  {
    stat: '3D & 2D',
    label: 'Board views',
  },
  {
    stat: 'Daily',
    label: 'Flame streaks',
  },
];

export const ABOUT_PILLARS = [
  {
    title: 'Crafted for clarity',
    body: 'Warm, distraction-free boards in 3D and classic 2D with custom themes, piece sets, and crisp wooden sound feedback so every decision feels natural.',
  },
  {
    title: 'Built to help you grow',
    body: 'Start at 700, challenge progressively sharper rivals, inspect every turning point with instant Game Review, and ask your Personal Coach why a move works.',
  },
  {
    title: 'Play anywhere, seamlessly',
    body: 'Use the full experience on the web or install the dedicated Android app — your rating, profile picture, saved games, and daily streak stay with your account.',
  },
];
