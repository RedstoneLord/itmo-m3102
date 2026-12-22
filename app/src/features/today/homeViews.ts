/** Виды главной: одни и те же данные, разложенные по-разному. Выбор — «Настроить главную», хранится в этом браузере */
export const HOME_VIEWS = [
  { id: 'road', label: 'Дорога' },
  { id: 'day', label: 'День' },
  { id: 'diary', label: 'Дневник' },
] as const;

export type HomeView = (typeof HOME_VIEWS)[number]['id'];

/** Что вид показывает сам, вместо обычных блоков */
export const VIEW_BLOCKS: Record<HomeView, readonly string[]> = {
  road: [],
  day: ['next', 'schedule', 'deadlines', 'homework'],
  diary: ['next', 'schedule', 'homework'],
};
