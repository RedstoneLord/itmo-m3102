import { daysBetween } from '../../lib/dates';
import type { ISODate } from '../../types/models';
import type { Scenery } from './settingsStore';

/** Виды главной по порядку: так они стоят в настройках и так сменяются в «Каждый день новом» */
export const SCENERIES: { id: Scenery; name: string }[] = [
  { id: 'hills', name: 'Холмы' },
  { id: 'quay', name: 'Набережная' },
  { id: 'roofs', name: 'Крыши' },
  { id: 'gulf', name: 'Залив' },
  { id: 'space', name: 'Космос' },
  { id: 'deep', name: 'Под водой' },
  { id: 'retro', name: 'Ретровейв' },
  { id: 'pixel', name: 'Пиксели' },
  { id: 'cyber', name: 'Киберпанк' },
  { id: 'steam', name: 'Стимпанк' },
  { id: 'anime', name: 'Аниме' },
  { id: 'plain', name: 'Минимализм' },
];

/** Какой вид показать в этот день. Незнакомое значение (сайт откатили на версию раньше) — холмы */
export function sceneryOn(choice: Scenery | 'daily', date: ISODate): Scenery {
  // Шаг 5 вместо 1: соседние дни — непохожие виды, а не две набережные подряд. У пяти и числа видов нет общего делителя — пройдут все
  const count = SCENERIES.length;
  if (choice === 'daily') return SCENERIES[(((daysBetween('2026-09-01', date) * 5) % count) + count) % count]!.id;
  return SCENERIES.some(({ id }) => id === choice) ? choice : 'hills';
}
