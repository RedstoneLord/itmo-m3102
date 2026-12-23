/** Рисунок «как возвращается вопрос»: сколько помнится через d дней, если повторять через 1, 3, 7 и 14 */
import { REVIEW_STEPS } from './quizStore';

export const LAST_DAY = 17;
/** Первые дни важнее — им больше места, чем в равномерной шкале */
export const dayX = (day: number) => Math.sqrt(Math.max(0, day) / LAST_DAY);

const STARTS = [0, ...REVIEW_STEPS];
/** За сколько дней забывается: после каждого повторения медленнее */
const HOLD = [1.15, 3, 7.5, 18, 60];

/** Доля, которая помнится на день day; before — за миг до повторения в этот день */
export function kept(day: number, before = false): number {
  let step = 0;
  while (step + 1 < STARTS.length && (before ? STARTS[step + 1]! < day : STARTS[step + 1]! <= day)) step += 1;
  return Math.exp(-(day - STARTS[step]!) / HOLD[step]!);
}
export const keptWithout = (day: number) => Math.exp(-day / HOLD[0]!);

/** Линия через точки функции, места по x — 0…1, y — 0…1 сверху вниз */
export function curve(from: number, to: number, value: (day: number) => number, width: number, height: number): string {
  const steps = 26;
  return Array.from({ length: steps + 1 }, (_, at) => {
    // Шаг ровный по рисунку, а не по дням: иначе крутое начало вышло бы ломаным
    const x = dayX(from) + ((dayX(to) - dayX(from)) * at) / steps;
    const day = Math.min(to, Math.max(from, x * x * LAST_DAY));
    return `${at ? 'L' : 'M'}${(x * width).toFixed(1)} ${((1 - value(day)) * height).toFixed(1)}`;
  }).join('');
}
