import { LAND, STEP } from '../../../lib/landscape';
import type { Layer } from './view';

/** Линия вида по функции высоты: x — от середины рисунка, px; ответ — высота над его низом */
export function line(height: (x: number) => number, trees = ''): Layer {
  const heights = Array.from({ length: LAND.width / STEP + 1 }, (_, at) => height(at * STEP - LAND.width / 2));
  return { heights, ridge: heights.map((value, at) => `${at * STEP},${(LAND.height - value).toFixed(1)}`).join('L'), trees };
}
