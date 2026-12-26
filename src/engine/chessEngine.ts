import { Chess, Move } from 'chess.js';
import { getBookMove } from './openings';
import {
  AnalyzedMove,
  BOT_CONFIGS,
  BotStrength,
  CandidateMove,
  GameReviewResult,
  MoveQuality,
  PieceColor,
  PieceType,
} from './types';

// Material values in centipawns
const MG_VALUE: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 335,
  r: 500,
  q: 920,
  k: 0,
};

// Piece-square tables from White's perspective (index 0 = a8, index 63 = h1)
const PST_P: number[] = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  12, 12, 22, 34, 34, 22, 12, 12,
  6, 6, 14, 28, 28, 14, 6, 6,
  2, 2, 6, 24, 24, 6, 2, 2,
  4, -4, -8, 4, 4, -8, -4, 4,
  6, 10, 10, -22, -22, 10, 10, 6,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const PST_N: number[] = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 4, 4, 0, -20, -40,
  -30, 4, 14, 18, 18, 14, 4, -30,
  -30, 6, 18, 24, 24, 18, 6, -30,
  -30, 2, 18, 24, 24, 18, 2, -30,
  -30, 6, 12, 16, 16, 12, 6, -30,
  -40, -20, 0, 6, 6, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

const PST_B: number[] = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 2, 8, 12, 12, 8, 2, -10,
  -10, 8, 8, 12, 12, 8, 8, -10,
  -10, 2, 12, 12, 12, 12, 2, -10,
  -10, 12, 10, 10, 10, 10, 12, -10,
  -10, 8, 0, 0, 0, 0, 8, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];

const PST_R: number[] = [
  0, 0, 2, 6, 6, 2, 0, 0,
  8, 12, 12, 12, 12, 12, 12, 8,
  -4, 0, 0, 0, 0, 0, 0, -4,
  -4, 0, 0, 0, 0, 0, 0, -4,
  -4, 0, 0, 0, 0, 0, 0, -4,
  -4, 0, 0, 0, 0, 0, 0, -4,
  -4, 0, 0, 0, 0, 0, 0, -4,
  0, 0, 2, 8, 8, 2, 0, 0,
];

const PST_Q: number[] = [
  -20, -10, -10, -5, -5, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 6, 6, 6, 6, 0, -10,
  -5, 0, 6, 6, 6, 6, 0, -5,
  -2, 0, 6, 6, 6, 6, 0, -5,
  -10, 4, 6, 6, 6, 6, 0, -10,
  -10, 0, 4, 0, 0, 0, 0, -10,
  -20, -10, -10, -5, -5, -10, -10, -20,
];

const PST_K_MG: number[] = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 22, 0, -4, -4, 0, 22, 20,
  22, 34, 10, -2, -2, 10, 34, 22,
];

const PST_K_EG: number[] = [
  -40, -30, -20, -15, -15, -20, -30, -40,
  -30, -15, 0, 8, 8, 0, -15, -30,
  -20, -4, 14, 24, 24, 14, -4, -20,
  -15, 6, 22, 32, 32, 22, 6, -15,
  -15, 6, 22, 32, 32, 22, 6, -15,
  -20, -4, 14, 24, 24, 14, -4, -20,
  -30, -15, 0, 6, 6, 0, -15, -30,
  -40, -30, -20, -15, -15, -20, -30, -40,
];

const PST: Record<Exclude<PieceType, 'k'>, number[]> = {
  p: PST_P,
  n: PST_N,
  b: PST_B,
  r: PST_R,
  q: PST_Q,
};

const MATE_SCORE = 30000;
const INF = 50000;

interface TTEntry {
  depth: number;
  score: number;
  flag: 0 | 1 | 2; // 0 = exact, 1 = lowerbound, 2 = upperbound
  bestMoveUci?: string;
}

const tt = new Map<string, TTEntry>();
const killers: string[][] = Array.from({ length: 16 }, () => []);

function ttKey(chess: Chess): string {
  // Strip halfmove/fullmove clocks for better cache reuse
  const parts = chess.fen().split(' ');
  return `${parts[0]} ${parts[1]} ${parts[2]} ${parts[3]}`;
}

export function moveToUci(m: Move): string {
  return `${m.from}${m.to}${m.promotion ?? ''}`;
}

/**
 * Static evaluation from White's perspective in centipawns.
 */
export function evaluatePosition(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -MATE_SCORE : MATE_SCORE;
  }
  if (chess.isDraw()) return 0;

  const board = chess.board();
  let score = 0;
  let phase = 0;
  let wBishops = 0;
  let bBishops = 0;
  const wPawnsFile = new Int8Array(8);
  const bPawnsFile = new Int8Array(8);

  let wkR = 7, wkC = 4, bkR = 0, bkC = 4;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const idx = r * 8 + c;
      const mirrorIdx = (7 - r) * 8 + c;
      const isW = piece.color === 'w';

      if (piece.type === 'k') {
        if (isW) {
          wkR = r;
          wkC = c;
        } else {
          bkR = r;
          bkC = c;
        }
        continue;
      }

      const base = MG_VALUE[piece.type];
      const pstVal = isW ? PST[piece.type][idx] : PST[piece.type][mirrorIdx];
      score += isW ? base + pstVal : -(base + pstVal);

      if (piece.type === 'n' || piece.type === 'b') phase += 1;
      else if (piece.type === 'r') phase += 2;
      else if (piece.type === 'q') phase += 4;

      if (piece.type === 'b') {
        if (isW) wBishops++;
        else bBishops++;
      } else if (piece.type === 'p') {
        if (isW) wPawnsFile[c]++;
        else bPawnsFile[c]++;
      }
    }
  }

  // Tapered king score (midgame safety vs endgame centralization)
  const egWeight = Math.max(0, Math.min(1, 1 - phase / 24));
  const mgWeight = 1 - egWeight;

  const wKingIdx = wkR * 8 + wkC;
  const bKingIdx = (7 - bkR) * 8 + bkC;
  score += Math.round(
    (PST_K_MG[wKingIdx] - PST_K_MG[bKingIdx]) * mgWeight +
      (PST_K_EG[wKingIdx] - PST_K_EG[bKingIdx]) * egWeight
  );

  // Bishop pair bonus
  if (wBishops >= 2) score += 32;
  if (bBishops >= 2) score -= 32;

  // Doubled & isolated pawn penalties
  for (let c = 0; c < 8; c++) {
    if (wPawnsFile[c] > 1) score -= 16 * (wPawnsFile[c] - 1);
    if (bPawnsFile[c] > 1) score += 16 * (bPawnsFile[c] - 1);
    const wIso = wPawnsFile[c] > 0 && (c === 0 || wPawnsFile[c - 1] === 0) && (c === 7 || wPawnsFile[c + 1] === 0);
    const bIso = bPawnsFile[c] > 0 && (c === 0 || bPawnsFile[c - 1] === 0) && (c === 7 || bPawnsFile[c + 1] === 0);
    if (wIso) score -= 14 * wPawnsFile[c];
    if (bIso) score += 14 * bPawnsFile[c];
  }

  // Passed pawn bonus
  for (let r = 1; r <= 6; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || piece.type !== 'p') continue;
      if (piece.color === 'w') {
        let passed = true;
        for (let rr = r - 1; rr >= 0 && passed; rr--) {
          for (let cc = Math.max(0, c - 1); cc <= Math.min(7, c + 1); cc++) {
            const p2 = board[rr][cc];
            if (p2 && p2.type === 'p' && p2.color === 'b') {
              passed = false;
              break;
            }
          }
        }
        if (passed) score += [0, 75, 45, 28, 16, 10, 5, 0][r];
      } else {
        let passed = true;
        for (let rr = r + 1; rr <= 7 && passed; rr++) {
          for (let cc = Math.max(0, c - 1); cc <= Math.min(7, c + 1); cc++) {
            const p2 = board[rr][cc];
            if (p2 && p2.type === 'p' && p2.color === 'w') {
              passed = false;
              break;
            }
          }
        }
        if (passed) score -= [0, 5, 10, 16, 28, 45, 75, 0][r];
      }
    }
  }

  // Subtle tempo bonus for side to move
  score += chess.turn() === 'w' ? 8 : -8;

  return score;
}

function scoreMoveOrder(m: Move, ply: number, ttMove?: string): number {
  const uci = moveToUci(m);
  if (ttMove && uci === ttMove) return 100000;
  let s = 0;
  if (m.captured) {
    s += 10000 + MG_VALUE[m.captured] * 10 - MG_VALUE[m.piece];
  }
  if (m.promotion) {
    s += 9000 + MG_VALUE[m.promotion];
  }
  if (m.san.includes('#')) s += 50000;
  else if (m.san.includes('+')) s += 320;
  if (killers[ply]?.includes(uci)) s += 500;
  if (m.flags.includes('k') || m.flags.includes('q')) s += 160;
  return s;
}

interface SearchState {
  deadline: number;
  aborted: boolean;
  nodes: number;
}

function quiescence(chess: Chess, alpha: number, beta: number, state: SearchState, qPly = 0): number {
  if ((state.nodes & 1023) === 0 && performance.now() > state.deadline) {
    state.aborted = true;
    return 0;
  }
  state.nodes++;

  const sign = chess.turn() === 'w' ? 1 : -1;
  const standPat = sign * evaluatePosition(chess);

  if (standPat >= beta) return beta;
  if (standPat > alpha) alpha = standPat;
  if (qPly >= 5) return standPat;

  const moves = chess.moves({ verbose: true }).filter((m) => m.captured || m.promotion);
  if (moves.length === 0) return standPat;

  moves.sort((a, b) => scoreMoveOrder(b, 0) - scoreMoveOrder(a, 0));

  for (const m of moves) {
    chess.move(m);
    const val = -quiescence(chess, -beta, -alpha, state, qPly + 1);
    chess.undo();
    if (state.aborted) return 0;
    if (val >= beta) return beta;
    if (val > alpha) alpha = val;
  }
  return alpha;
}

function negamax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  state: SearchState
): number {
  if ((state.nodes & 1023) === 0 && performance.now() > state.deadline) {
    state.aborted = true;
    return 0;
  }
  state.nodes++;

  if (ply > 0 && chess.isDraw()) return 0;
  if (chess.isCheckmate()) return -MATE_SCORE + ply;
  if (depth <= 0) return quiescence(chess, alpha, beta, state);

  const origAlpha = alpha;
  const key = ttKey(chess);
  const entry = tt.get(key);
  let ttMove: string | undefined;

  if (entry) {
    ttMove = entry.bestMoveUci;
    if (entry.depth >= depth && ply > 0) {
      if (entry.flag === 0) return entry.score;
      if (entry.flag === 1 && entry.score > alpha) alpha = entry.score;
      else if (entry.flag === 2 && entry.score < beta) beta = entry.score;
      if (alpha >= beta) return entry.score;
    }
  }

  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) {
    return chess.isCheck() ? -MATE_SCORE + ply : 0;
  }

  moves.sort((a, b) => scoreMoveOrder(b, ply, ttMove) - scoreMoveOrder(a, ply, ttMove));

  let bestScore = -INF;
  let bestMoveUci: string | undefined;

  for (const m of moves) {
    chess.move(m);
    const val = -negamax(chess, depth - 1, -beta, -alpha, ply + 1, state);
    chess.undo();

    if (state.aborted) return 0;

    if (val > bestScore) {
      bestScore = val;
      bestMoveUci = moveToUci(m);
    }
    if (val > alpha) {
      alpha = val;
    }
    if (alpha >= beta) {
      if (!m.captured && !m.promotion && ply < killers.length) {
        const uci = moveToUci(m);
        if (!killers[ply].includes(uci)) {
          killers[ply] = [uci, killers[ply][0]].filter(Boolean);
        }
      }
      break;
    }
  }

  if (tt.size > 60000) {
    tt.clear();
  }
  const flag: 0 | 1 | 2 = bestScore <= origAlpha ? 2 : bestScore >= beta ? 1 : 0;
  tt.set(key, { depth, score: bestScore, flag, bestMoveUci });

  return bestScore;
}

export function extractPV(fen: string, maxPlies = 5): string[] {
  const c = new Chess(fen);
  const pv: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < maxPlies; i++) {
    const key = ttKey(c);
    if (seen.has(key)) break;
    seen.add(key);
    const entry = tt.get(key);
    if (!entry?.bestMoveUci) break;
    const from = entry.bestMoveUci.slice(0, 2);
    const to = entry.bestMoveUci.slice(2, 4);
    const promotion = entry.bestMoveUci.slice(4, 5) || undefined;
    try {
      const m = c.move({ from, to, promotion });
      if (!m) break;
      pv.push(m.san);
    } catch {
      break;
    }
  }
  return pv;
}

export function formatScore(scoreCp: number, mateIn?: number | null): string {
  if (mateIn !== undefined && mateIn !== null) {
    return mateIn > 0 ? `+M${mateIn}` : `-M${Math.abs(mateIn)}`;
  }
  if (Math.abs(scoreCp) >= MATE_SCORE - 500) {
    const plies = Math.max(1, MATE_SCORE - Math.abs(scoreCp));
    const moves = Math.ceil(plies / 2);
    return scoreCp > 0 ? `+M${moves}` : `-M${moves}`;
  }
  const val = scoreCp / 100;
  return `${val > 0 ? '+' : ''}${val.toFixed(1)}`;
}

function scoreToMate(scoreCp: number): number | null {
  if (Math.abs(scoreCp) >= MATE_SCORE - 500) {
    const plies = Math.max(1, MATE_SCORE - Math.abs(scoreCp));
    const moves = Math.ceil(plies / 2);
    return scoreCp > 0 ? moves : -moves;
  }
  return null;
}

/**
 * Search top N candidate moves (White POV scores).
 */
export function analyzePositionTopMoves(
  fen: string,
  depth = 3,
  timeLimitMs = 950,
  multiPv = 3
): { evalCp: number; mateIn: number | null; candidates: CandidateMove[] } {
  const chess = new Chess(fen);
  const turnSign = chess.turn() === 'w' ? 1 : -1;

  if (chess.isGameOver()) {
    const evalCp = evaluatePosition(chess);
    return { evalCp, mateIn: scoreToMate(evalCp), candidates: [] };
  }

  const legal = chess.moves({ verbose: true });
  if (legal.length === 0) {
    const evalCp = evaluatePosition(chess);
    return { evalCp, mateIn: scoreToMate(evalCp), candidates: [] };
  }

  const state: SearchState = {
    deadline: performance.now() + timeLimitMs,
    aborted: false,
    nodes: 0,
  };

  let scoredMoves: { move: Move; whiteScore: number; pv: string[] }[] = [];

  for (let d = 1; d <= depth; d++) {
    const current: { move: Move; whiteScore: number; pv: string[] }[] = [];
    const ordered =
      scoredMoves.length > 0
        ? scoredMoves.map((s) => s.move)
        : [...legal].sort((a, b) => scoreMoveOrder(b, 0) - scoreMoveOrder(a, 0));

    for (const m of ordered) {
      chess.move(m);
      const val = -negamax(chess, d - 1, -INF, INF, 1, state);
      const followPv = state.aborted ? [] : extractPV(chess.fen(), 4);
      chess.undo();
      if (state.aborted) break;
      current.push({
        move: m,
        whiteScore: val * turnSign,
        pv: [m.san, ...followPv],
      });
    }

    if (state.aborted) {
      if (scoredMoves.length === 0 && current.length > 0) {
        scoredMoves = current;
      }
      break;
    }
    current.sort((a, b) => (turnSign === 1 ? b.whiteScore - a.whiteScore : a.whiteScore - b.whiteScore));
    scoredMoves = current;

    // Early exit on forced mate found
    if (Math.abs(scoredMoves[0].whiteScore) >= MATE_SCORE - 100) break;
  }

  if (scoredMoves.length === 0) {
    const evalCp = evaluatePosition(chess);
    const m = legal[0];
    return {
      evalCp,
      mateIn: scoreToMate(evalCp),
      candidates: [
        {
          uci: moveToUci(m),
          san: m.san,
          from: m.from,
          to: m.to,
          score: evalCp,
          mateIn: scoreToMate(evalCp),
          pv: [m.san],
        },
      ],
    };
  }

  const candidates: CandidateMove[] = scoredMoves.slice(0, multiPv).map((s) => ({
    uci: moveToUci(s.move),
    san: s.move.san,
    from: s.move.from,
    to: s.move.to,
    score: s.whiteScore,
    mateIn: scoreToMate(s.whiteScore),
    pv: s.pv,
  }));

  return {
    evalCp: candidates[0].score,
    mateIn: candidates[0].mateIn ?? null,
    candidates,
  };
}

/**
 * Pick a bot move calibrated by strength profile (uses opening book first).
 */
export function chooseBotMove(
  fen: string,
  sanHistory: string[],
  strength: BotStrength
): { from: string; to: string; promotion?: string; san: string; evalCp: number } | null {
  const cfg = BOT_CONFIGS[strength];
  const chess = new Chess(fen);
  const legal = chess.moves({ verbose: true });
  if (legal.length === 0) return null;

  // Use opening book for Club+ (and occasionally Casual)
  if (strength !== 'casual' || Math.random() < 0.5) {
    const bookSan = getBookMove(sanHistory);
    if (bookSan) {
      const match = legal.find((m) => m.san === bookSan);
      if (match) {
        return {
          from: match.from,
          to: match.to,
          promotion: match.promotion,
          san: match.san,
          evalCp: evaluatePosition(chess),
        };
      }
    }
  }

  const analysis = analyzePositionTopMoves(
    fen,
    cfg.depth,
    cfg.timeLimitMs,
    Math.max(cfg.topPoolSize, 3)
  );
  if (analysis.candidates.length === 0) return null;

  let chosen = analysis.candidates[0];
  if (cfg.blunderRate > 0 && Math.random() < cfg.blunderRate && analysis.candidates.length > 1) {
    const idx = Math.floor(Math.random() * Math.min(cfg.topPoolSize, analysis.candidates.length));
    chosen = analysis.candidates[idx];
  } else if (cfg.topPoolSize > 1 && analysis.candidates.length > 1) {
    // Only pick near-equal alternatives within 45cp for natural variety
    const bestScore = analysis.candidates[0].score;
    const pool = analysis.candidates.filter((c) => Math.abs(c.score - bestScore) <= 45);
    chosen = pool[Math.floor(Math.random() * pool.length)] ?? analysis.candidates[0];
  }

  const promotion = chosen.uci.length > 4 ? chosen.uci[4] : undefined;
  return {
    from: chosen.from,
    to: chosen.to,
    promotion,
    san: chosen.san,
    evalCp: chosen.score,
  };
}

function clampWinProb(cp: number): number {
  const clamped = Math.max(-1800, Math.min(1800, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
}

function classifyMove(
  cpLoss: number,
  isBest: boolean,
  isBook: boolean,
  wasSacrifice: boolean,
  winProbLoss: number
): MoveQuality {
  if (isBook) return 'book';
  if (wasSacrifice && isBest && winProbLoss <= 2) return 'brilliant';
  if (isBest || cpLoss <= 10) return 'best';
  if (cpLoss <= 30 && winProbLoss <= 3) return 'excellent';
  if (cpLoss <= 75 && winProbLoss <= 7) return 'good';
  if (cpLoss <= 150) return 'inaccuracy';
  if (cpLoss <= 290) return 'mistake';
  return 'blunder';
}

function moveAccuracyFromWinProbLoss(wpl: number): number {
  if (wpl <= 0) return 100;
  return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * wpl) - 3.1669));
}

function emptyCounts(): Record<MoveQuality, number> {
  return {
    book: 0,
    brilliant: 0,
    best: 0,
    excellent: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  };
}

export function reviewFullGame(sanMoves: string[], onProgress?: (pct: number) => void): GameReviewResult {
  const chess = new Chess();
  const analyzed: AnalyzedMove[] = [];
  const counts = emptyCounts();
  const whiteCounts = emptyCounts();
  const blackCounts = emptyCounts();
  const whiteAccs: number[] = [];
  const blackAccs: number[] = [];

  for (let i = 0; i < sanMoves.length; i++) {
    const fenBefore = chess.fen();
    const color: PieceColor = chess.turn();
    const preAnalysis = analyzePositionTopMoves(fenBefore, 2, 220, 1);
    const best = preAnalysis.candidates[0];
    const evalBefore = preAnalysis.evalCp;

    const playedMove = chess.move(sanMoves[i]);
    if (!playedMove) break;
    const fenAfter = chess.fen();

    const playedUci = moveToUci(playedMove);
    const isBest = best ? playedUci === best.uci : true;
    const postEvalRaw = isBest
      ? evalBefore
      : analyzePositionTopMoves(fenAfter, 2, 160, 1).evalCp;
    const evalAfter = postEvalRaw;

    const cpLoss = Math.max(
      0,
      color === 'w' ? evalBefore - evalAfter : evalAfter - evalBefore
    );

    const wpBefore = color === 'w' ? clampWinProb(evalBefore) : 100 - clampWinProb(evalBefore);
    const wpAfter = color === 'w' ? clampWinProb(evalAfter) : 100 - clampWinProb(evalAfter);
    const wpLoss = Math.max(0, wpBefore - wpAfter);

    // Heuristic book check for first 4 plies if opening book knows it
    const isBook = i < 4 && getBookMove(sanMoves.slice(0, i)) !== null && cpLoss <= 25;
    const wasSacrifice =
      Boolean(playedMove.captured && MG_VALUE[playedMove.piece] > MG_VALUE[playedMove.captured]) &&
      !isBook;

    const quality = classifyMove(cpLoss, isBest, isBook, wasSacrifice, wpLoss);
    const acc = moveAccuracyFromWinProbLoss(wpLoss);

    counts[quality]++;
    if (color === 'w') {
      whiteCounts[quality]++;
      whiteAccs.push(acc);
    } else {
      blackCounts[quality]++;
      blackAccs.push(acc);
    }

    analyzed.push({
      ply: i + 1,
      san: playedMove.san,
      uci: playedUci,
      from: playedMove.from,
      to: playedMove.to,
      color,
      fenBefore,
      fenAfter,
      evalBefore,
      evalAfter,
      cpLoss,
      bestUci: best?.uci ?? playedUci,
      bestSan: best?.san ?? playedMove.san,
      bestFrom: best?.from ?? playedMove.from,
      bestTo: best?.to ?? playedMove.to,
      quality,
      mateAfter: scoreToMate(evalAfter),
    });

    onProgress?.(Math.round(((i + 1) / sanMoves.length) * 100));
  }

  const avg = (arr: number[]) =>
    arr.length === 0 ? 100 : Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10;

  return {
    moves: analyzed,
    whiteAccuracy: avg(whiteAccs),
    blackAccuracy: avg(blackAccs),
    counts,
    whiteCounts,
    blackCounts,
  };
}
