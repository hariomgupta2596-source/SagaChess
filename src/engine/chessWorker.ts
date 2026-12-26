/// <reference lib="webworker" />
import {
  analyzePositionTopMoves,
  chooseBotMove,
  reviewFullGame,
} from './chessEngine';
import { BotStrength, CandidateMove, GameReviewResult } from './types';

export type WorkerRequest =
  | { id: number; type: 'bot_move'; fen: string; sanHistory: string[]; strength: BotStrength }
  | { id: number; type: 'analyze'; fen: string; depth?: number; timeLimitMs?: number; multiPv?: number }
  | { id: number; type: 'review'; sanMoves: string[] };

export type WorkerResponse =
  | { id: number; type: 'bot_move_result'; move: { from: string; to: string; promotion?: string; san: string; evalCp: number } | null }
  | { id: number; type: 'analyze_result'; evalCp: number; mateIn: number | null; candidates: CandidateMove[] }
  | { id: number; type: 'review_progress'; progress: number }
  | { id: number; type: 'review_result'; review: GameReviewResult }
  | { id: number; type: 'error'; message: string };

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  try {
    if (req.type === 'bot_move') {
      const move = chooseBotMove(req.fen, req.sanHistory, req.strength);
      self.postMessage({ id: req.id, type: 'bot_move_result', move } satisfies WorkerResponse);
    } else if (req.type === 'analyze') {
      const result = analyzePositionTopMoves(
        req.fen,
        req.depth ?? 3,
        req.timeLimitMs ?? 850,
        req.multiPv ?? 3
      );
      self.postMessage({
        id: req.id,
        type: 'analyze_result',
        evalCp: result.evalCp,
        mateIn: result.mateIn,
        candidates: result.candidates,
      } satisfies WorkerResponse);
    } else if (req.type === 'review') {
      const review = reviewFullGame(req.sanMoves, (progress) => {
        self.postMessage({ id: req.id, type: 'review_progress', progress } satisfies WorkerResponse);
      });
      self.postMessage({ id: req.id, type: 'review_result', review } satisfies WorkerResponse);
    }
  } catch (err) {
    self.postMessage({
      id: req.id,
      type: 'error',
      message: err instanceof Error ? err.message : 'Engine error',
    } satisfies WorkerResponse);
  }
};
