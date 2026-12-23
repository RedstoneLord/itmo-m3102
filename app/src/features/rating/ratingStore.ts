import { create } from 'zustand';
import { csvUrl, readTable, TABLES, type Result, type Table } from './tables';

type Id = Table['id'];

interface RatingStore {
  tables: Partial<Record<Id, Result[]>>;
  errors: Partial<Record<Id, string>>;
  at: number;
  loading: boolean;
  load: () => Promise<void>;
}

/** Чаще раза в пять минут сами не спрашиваем: баллы меняются раз в несколько дней */
const FRESH = 5 * 60_000;

/** Баллы группы — только в памяти вкладки: чужие оценки не место в хранилище браузера, а в репозитории их нет вовсе */
export const useRatingStore = create<RatingStore>()((set, get) => ({
  tables: {},
  errors: {},
  at: 0,
  loading: false,
  async load() {
    if (get().loading) return;
    set({ loading: true });
    // Каждая таблица сама по себе: одну закрыли или переделали — остальные на месте
    await Promise.all(
      TABLES.map(async (table) => {
        try {
          const response = await fetch(csvUrl(table), { credentials: 'omit', signal: AbortSignal.timeout(20_000) });
          if (!response.ok) throw new Error(`таблица не открылась (${response.status})`);
          const results = readTable(table, await response.text());
          set((state) => ({ tables: { ...state.tables, [table.id]: results }, errors: { ...state.errors, [table.id]: undefined } }));
        } catch (error) {
          const known = error instanceof Error && error.message.startsWith('таблица') ? error.message : 'таблица не загрузилась';
          set((state) => ({ errors: { ...state.errors, [table.id]: known } }));
        }
      }),
    );
    set({ loading: false, at: Date.now() });
  },
}));

export const loadIfStale = () => {
  const { at, load } = useRatingStore.getState();
  if (Date.now() - at > FRESH) void load();
};
