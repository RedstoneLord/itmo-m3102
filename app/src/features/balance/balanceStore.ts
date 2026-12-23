import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { localStore, storageKey } from '../../lib/storage';

export interface Best {
  misses: number;
  seconds: number;
}

interface BalanceState {
  size: number;
  /** Лучшая партия для каждого размера дерева */
  best: Record<number, Best>;
  /** Показывать Δh у вершин */
  deltas: boolean;
  setSize: (size: number) => void;
  setDeltas: (deltas: boolean) => void;
  /** true — это новый рекорд */
  finish: (size: number, result: Best) => boolean;
}

/** Меньше промахов, а при равенстве — быстрее */
export const better = (a: Best, b: Best | undefined) => !b || a.misses < b.misses || (a.misses === b.misses && a.seconds < b.seconds);

export const useBalanceStore = create<BalanceState>()(
  devtools(
    persist(
      (set, get) => ({
        size: 8,
        best: {},
        deltas: true,
        setSize: (size) => set({ size }),
        setDeltas: (deltas) => set({ deltas }),
        finish(size, result) {
          const record = better(result, get().best[size]);
          if (record) set({ best: { ...get().best, [size]: result } });
          return record;
        },
      }),
      { name: storageKey('balance'), storage: localStore },
    ),
  ),
);
