import { Chess, Square } from 'chess.js';
import { formatScore } from './chessEngine';
import { detectOpening } from './openings';
import { CandidateMove, PIECE_VALUES, PieceColor, PieceType } from './types';

export interface CoachInsight {
  headline: string;
  body: string;
  bullets: string[];
  suggestedArrow?: { from: string; to: string };
}

const CENTER_SQUARES: Square[] = ['d4', 'e4', 'd5', 'e5'];

function countMaterial(chess: Chess): { w: number; b: number } {
  let w = 0;
  let b = 0;
  for (const row of chess.board()) {
    for (const piece of row) {
      if (!piece) continue;
      if (piece.color === 'w') w += PIECE_VALUES[piece.type];
      else b += PIECE_VALUES[piece.type];
    }
  }
  return { w, b };
}

function findHangingPieces(chess: Chess, side: PieceColor): string[] {
  const opp: PieceColor = side === 'w' ? 'b' : 'w';
  const hanging: string[] = [];
  const names: Record<PieceType, string> = {
    p: 'pawn',
    n: 'knight',
    b: 'bishop',
    r: 'rook',
    q: 'queen',
    k: 'king',
  };
  for (const row of chess.board()) {
    for (const sq of row) {
      if (!sq || sq.color !== side || sq.type === 'k') continue;
      const attacked = chess.isAttacked(sq.square, opp);
      const defended = chess.isAttacked(sq.square, side);
      if (attacked && !defended) {
        hanging.push(`${names[sq.type]} on ${sq.square}`);
      }
    }
  }
  return hanging;
}

function countDevelopedMinors(chess: Chess, side: PieceColor): number {
  const homeSquares: Record<PieceColor, Square[]> = {
    w: ['b1', 'c1', 'f1', 'g1'],
    b: ['b8', 'c8', 'f8', 'g8'],
  };
  let dev = 0;
  for (const sq of homeSquares[side]) {
    const p = chess.get(sq);
    if (!p || p.color !== side || (p.type !== 'n' && p.type !== 'b')) dev++;
  }
  return dev;
}

function describeLastMove(sanHistory: string[], fen: string): CoachInsight {
  if (sanHistory.length === 0) {
    return {
      headline: 'Ready for the first move',
      body: 'Claim central space immediately with **1. e4**, **1. d4**, **1. c4**, or **1. Nf3** to open lines for your bishops and queen.',
      bullets: [
        'Control d4, e4, d5, and e5 early.',
        'Develop knights and bishops before moving the queen.',
        'Castle within the first 8–10 moves to shelter your king.',
      ],
      suggestedArrow: { from: 'e2', to: 'e4' },
    };
  }
  const lastSan = sanHistory[sanHistory.length - 1];
  const opening = detectOpening(sanHistory);
  const chess = new Chess(fen);
  const mover: PieceColor = chess.turn() === 'w' ? 'b' : 'w';
  const moverName = mover === 'w' ? 'White' : 'Black';
  const bullets: string[] = [];

  if (lastSan === 'O-O' || lastSan === 'O-O-O') {
    bullets.push(`${moverName} secured the king and activated the rook.`);
  } else if (lastSan.includes('#')) {
    bullets.push(`**Checkmate!** The game ends on ${lastSan}.`);
  } else if (lastSan.includes('+')) {
    bullets.push(`${moverName} delivered a **check**, forcing an immediate response.`);
  } else if (lastSan.includes('x')) {
    bullets.push(`${moverName} captured material on **${lastSan.slice(lastSan.indexOf('x') + 1, lastSan.indexOf('x') + 3)}**.`);
  } else {
    bullets.push(`${moverName} played **${lastSan}** in the *${opening.name}* (${opening.eco}).`);
  }

  const hanging = findHangingPieces(chess, mover);
  if (hanging.length > 0) {
    bullets.push(`Watch out: your **${hanging[0]}** is currently undefended.`);
  }

  const oppHanging = findHangingPieces(chess, chess.turn());
  if (oppHanging.length > 0) {
    bullets.push(`Tactical opportunity: opponent's **${oppHanging[0]}** is hanging!`);
  }

  return {
    headline: `Last move: ${lastSan}`,
    body: `Reviewing ${moverName}'s latest choice in the **${opening.name}**.`,
    bullets,
  };
}

export function generateCoachResponse(
  prompt: string,
  fen: string,
  sanHistory: string[],
  evalCp: number,
  candidates: CandidateMove[],
  mateIn?: number | null
): CoachInsight {
  const q = prompt.toLowerCase();
  const chess = new Chess(fen);
  const turn = chess.turn();
  const sideName = turn === 'w' ? 'White' : 'Black';
  const opening = detectOpening(sanHistory);
  const mat = countMaterial(chess);
  const matDiff = mat.w - mat.b;
  const best = candidates[0];

  if (q.includes('last move') || q.includes('why')) {
    const base = describeLastMove(sanHistory, fen);
    if (best && !chess.isGameOver()) {
      base.bullets.push(
        `Best follow-up for ${sideName}: **${best.san}** (${formatScore(best.score, best.mateIn)}).`
      );
      base.suggestedArrow = { from: best.from, to: best.to };
    }
    return base;
  }

  if (q.includes('opening') || q.includes('plan')) {
    const devW = countDevelopedMinors(chess, 'w');
    const devB = countDevelopedMinors(chess, 'b');
    const bullets = [
      `Current line: **${opening.name}** (${opening.eco}).`,
      `Minor pieces developed — White: **${devW}/4**, Black: **${devB}/4**.`,
    ];
    if (sanHistory.length < 14) {
      bullets.push('Focus on completing development, connecting your rooks, and challenging the center.');
    } else {
      bullets.push('You are out of the opening phase — target weak pawns, open files, and king safety.');
    }
    if (best) {
      bullets.push(`Recommended plan starts with **${best.san}** → \`${best.pv.slice(0, 4).join(' ')}\`.`);
    }
    return {
      headline: `${opening.name} (${opening.eco})`,
      body: `Strategic roadmap for **${sideName}** on move ${Math.floor(sanHistory.length / 2) + 1}.`,
      bullets,
      suggestedArrow: best ? { from: best.from, to: best.to } : undefined,
    };
  }

  if (q.includes('tactic') || q.includes('threat') || q.includes('blunder') || q.includes('hang')) {
    const myHanging = findHangingPieces(chess, turn);
    const oppHanging = findHangingPieces(chess, turn === 'w' ? 'b' : 'w');
    const checks = chess
      .moves({ verbose: true })
      .filter((m) => m.san.includes('+') || m.san.includes('#'))
      .slice(0, 4)
      .map((m) => m.san);
    const captures = chess
      .moves({ verbose: true })
      .filter((m) => Boolean(m.captured))
      .slice(0, 4)
      .map((m) => m.san);

    const bullets: string[] = [];
    if (oppHanging.length > 0) {
      bullets.push(`Undefended enemy pieces: **${oppHanging.join(', ')}**.`);
    } else {
      bullets.push('No completely undefended enemy pieces right now.');
    }
    if (myHanging.length > 0) {
      bullets.push(`Defend your own: **${myHanging.join(', ')}**.`);
    }
    if (checks.length > 0) {
      bullets.push(`Forcing checks available: \`${checks.join(', ')}\`.`);
    }
    if (captures.length > 0) {
      bullets.push(`Key captures to calculate: \`${captures.join(', ')}\`.`);
    }
    if (best) {
      bullets.push(`Engine's sharpest move: **${best.san}** (${formatScore(best.score, best.mateIn)}).`);
    }
    return {
      headline: `Tactical scan for ${sideName}`,
      body: chess.isCheck()
        ? `**${sideName} is in check!** Resolve the check first before counter-attacking.`
        : 'Checking forcing moves: checks, captures, and loose pieces.',
      bullets,
      suggestedArrow: best ? { from: best.from, to: best.to } : undefined,
    };
  }

  // Default comprehensive position analysis
  const centerControlW = CENTER_SQUARES.filter((s) => chess.isAttacked(s, 'w')).length;
  const centerControlB = CENTER_SQUARES.filter((s) => chess.isAttacked(s, 'b')).length;
  const devW = countDevelopedMinors(chess, 'w');
  const devB = countDevelopedMinors(chess, 'b');

  const evalLabel =
    mateIn !== null && mateIn !== undefined
      ? `Forced mate (${formatScore(evalCp, mateIn)})`
      : evalCp > 120
        ? `White has a clear advantage (${formatScore(evalCp)})`
        : evalCp < -120
          ? `Black has a clear advantage (${formatScore(evalCp)})`
          : evalCp > 40
            ? `White is slightly better (${formatScore(evalCp)})`
            : evalCp < -40
              ? `Black is slightly better (${formatScore(evalCp)})`
              : `Roughly equal position (${formatScore(evalCp)})`;

  const bullets: string[] = [
    `**Material**: ${matDiff === 0 ? 'Even' : matDiff > 0 ? `White +${matDiff}` : `Black +${Math.abs(matDiff)}`}`,
    `**Center control**: White attacks ${centerControlW}/4 · Black attacks ${centerControlB}/4 central squares.`,
    `**Development**: White ${devW}/4 · Black ${devB}/4 minor pieces out.`,
  ];

  const myHanging = findHangingPieces(chess, turn);
  if (myHanging.length > 0) {
    bullets.push(`**Alert**: ${sideName}'s ${myHanging[0]} is hanging.`);
  }

  if (candidates.length > 0) {
    const topStr = candidates
      .slice(0, 3)
      .map((c, idx) => `${idx + 1}. **${c.san}** (${formatScore(c.score, c.mateIn)})`)
      .join(' · ');
    bullets.push(`**Top ideas**: ${topStr}`);
  }

  return {
    headline: evalLabel,
    body: best
      ? `In the **${opening.name}**, **${sideName}**'s best move is **${best.san}** — line: \`${best.pv.slice(0, 4).join(' ')}\`.`
      : `Current phase: **${opening.name}**.`,
    bullets,
    suggestedArrow: best ? { from: best.from, to: best.to } : undefined,
  };
}
