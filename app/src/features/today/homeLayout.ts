/**
 * Блоки главной — в порядке по умолчанию. place — где стоит на широком экране: main — левая колонка (что происходит), side — правая
 * (что сдать), wide — во всю ширину. На телефоне колонка одна, и порядок — как здесь.
 */
export const HOME_BLOCKS = [
  { id: 'next', label: 'Сейчас и следующая пара', place: 'wide' },
  { id: 'schedule', label: 'Пары на ближайшие дни', place: 'main' },
  { id: 'deadlines', label: 'Ближайшие дедлайны', place: 'side' },
  { id: 'homework', label: 'Домашнее задание', place: 'side' },
  { id: 'review', label: 'Повторение ошибок', place: 'main' },
  { id: 'plan', label: 'Мой учебный план', place: 'main' },
  { id: 'queues', label: 'Мои очереди', place: 'main' },
  { id: 'materials', label: 'Материалы', place: 'wide' },
  { id: 'notes', label: 'Недавние конспекты', place: 'main' },
  { id: 'subjects', label: 'Предметы', place: 'side' },
  { id: 'bookmarks', label: 'Закладки', place: 'main' },
] as const satisfies readonly { id: string; label: string; place: 'main' | 'side' | 'wide' }[];

export type HomeBlockId = (typeof HOME_BLOCKS)[number]['id'];

const KNOWN = new Set<string>(HOME_BLOCKS.map((block) => block.id));
const PLACE = Object.fromEntries(HOME_BLOCKS.map((block) => [block.id, block.place])) as Record<HomeBlockId, 'main' | 'side' | 'wide'>;

/**
 * Порядок блоков с учётом сохранённого: сначала сохранённые (неизвестные — выброшены), затем блоки, которых
 * в сохранённом нет (появились в новой версии сайта) — на своих местах по умолчанию, в конце.
 */
export function arrangeBlocks(saved: readonly string[]): HomeBlockId[] {
  const kept = saved.filter((id, index) => KNOWN.has(id) && saved.indexOf(id) === index) as HomeBlockId[];
  const missing = HOME_BLOCKS.map((block) => block.id).filter((id) => !kept.includes(id));
  // Ближайшая пара написана на картинке вверху страницы — её место не меняется
  return ['next', ...[...kept, ...missing].filter((id) => id !== 'next')];
}

/**
 * Подряд идущие блоки колонок — одна группа: левая и правая колонки в ней растут независимо, и рядом с длинным блоком нет дыры.
 * Блок во всю ширину — сам себе группа. Порядок из настроек сохраняется внутри колонок, а на телефоне — целиком.
 */
export function groupBlocks(order: readonly HomeBlockId[]): { wide: boolean; ids: HomeBlockId[] }[] {
  const groups: { wide: boolean; ids: HomeBlockId[] }[] = [];
  for (const id of order) {
    const wide = PLACE[id] === 'wide';
    const last = groups.at(-1);
    if (last && !wide && !last.wide) last.ids.push(id);
    else groups.push({ wide, ids: [id] });
  }
  return groups;
}

export const isSide = (id: HomeBlockId) => PLACE[id] === 'side';

/** Сдвинуть блок на шаг вверх (-1) или вниз (+1) */
export function moveBlock(order: readonly HomeBlockId[], id: HomeBlockId, step: -1 | 1): HomeBlockId[] {
  const next = [...order];
  const at = next.indexOf(id);
  const to = at + step;
  if (at === -1 || to < 0 || to >= next.length) return next;
  [next[at], next[to]] = [next[to]!, next[at]!];
  return next;
}

/** Куда можно попасть при запуске сайта */
export const START_PAGES = [
  { value: '/today', label: 'Главная' },
  { value: '/schedule', label: 'Расписание' },
  { value: '/deadlines', label: 'Дедлайны' },
  { value: '/deadlines?tab=homework', label: 'Домашнее задание' },
  { value: '/materials', label: 'Материалы' },
  { value: '/schedule?view=month', label: 'Календарь (месяц)' },
  { value: '/review', label: 'Повторение' },
] as const;
