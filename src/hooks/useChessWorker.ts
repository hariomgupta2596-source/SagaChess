import { useCallback, useEffect, useRef } from 'react';
import type { WorkerRequest, WorkerResponse } from '../engine/chessWorker';
import { BotStrength, CandidateMove, GameReviewResult } from '../engine/types';

type DistributiveOmit<T, K extends keyof never> = T extends unknown ? Omit<T, K> : never;
type WorkerPayload = DistributiveOmit<WorkerRequest, 'id'>;

interface PendingCall {
  resolve: (value: WorkerResponse) => void;
  reject: (err: Error) => void;
  onProgress?: (pct: number) => void;
}

export function useChessWorker() {
  const workerRef = useRef<Worker | null>(null);
  const nextIdRef = useRef(1);
  const pendingRef = useRef<Map<number, PendingCall>>(new Map());

  useEffect(() => {
    const worker = new Worker(new URL('../engine/chessWorker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      const entry = pendingRef.current.get(msg.id);
      if (!entry) return;

      if (msg.type === 'review_progress') {
        entry.onProgress?.(msg.progress);
        return;
      }

      pendingRef.current.delete(msg.id);
      if (msg.type === 'error') {
        entry.reject(new Error(msg.message));
      } else {
        entry.resolve(msg);
      }
    };
    worker.onerror = (err) => {
      for (const [, p] of pendingRef.current) {
        p.reject(new Error(err.message || 'Chess worker error'));
      }
      pendingRef.current.clear();
    };
    workerRef.current = worker;

    return () => {
      worker.terminate();
      workerRef.current = null;
      pendingRef.current.clear();
    };
  }, []);

  const call = useCallback(
    (payload: WorkerPayload, onProgress?: (pct: number) => void) =>
      new Promise<WorkerResponse>((resolve, reject) => {
        if (!workerRef.current) {
          reject(new Error('Worker not ready'));
          return;
        }
        const id = nextIdRef.current++;
        pendingRef.current.set(id, { resolve, reject, onProgress });
        workerRef.current.postMessage({ ...payload, id } as WorkerRequest);
      }),
    []
  );

  const requestBotMove = useCallback(
    async (fen: string, sanHistory: string[], strength: BotStrength) => {
      const res = await call({ type: 'bot_move', fen, sanHistory, strength });
      if (res.type === 'bot_move_result') return res.move;
      return null;
    },
    [call]
  );

  const analyzePosition = useCallback(
    async (
      fen: string,
      opts?: { depth?: number; timeLimitMs?: number; multiPv?: number }
    ): Promise<{ evalCp: number; mateIn: number | null; candidates: CandidateMove[] }> => {
      const res = await call({
        type: 'analyze',
        fen,
        depth: opts?.depth ?? 3,
        timeLimitMs: opts?.timeLimitMs ?? 800,
        multiPv: opts?.multiPv ?? 3,
      });
      if (res.type === 'analyze_result') {
        return { evalCp: res.evalCp, mateIn: res.mateIn, candidates: res.candidates };
      }
      return { evalCp: 0, mateIn: null, candidates: [] };
    },
    [call]
  );

  const runGameReview = useCallback(
    async (sanMoves: string[], onProgress?: (pct: number) => void): Promise<GameReviewResult | null> => {
      const res = await call({ type: 'review', sanMoves }, onProgress);
      if (res.type === 'review_result') return res.review;
      return null;
    },
    [call]
  );

  return { requestBotMove, analyzePosition, runGameReview };
}
