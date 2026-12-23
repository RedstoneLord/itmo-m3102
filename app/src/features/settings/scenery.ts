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
];

/** Какой вид показать в этот день. Незнакомое значение (сайт откатили на версию раньше) — холмы */
export function sceneryOn(choice: Scenery | 'daily', date: ISODate): Scenery {
  // Шаг 3 вместо 1: соседние дни — непохожие виды, а не две набережные подряд; за восемь дней проходят все
  if (choice === 'daily') return SCENERIES[(((daysBetween('2026-09-01', date) * 3) % 8) + 8) % 8]!.id;
  return SCENERIES.some(({ id }) => id === choice) ? choice : 'hills';
}
