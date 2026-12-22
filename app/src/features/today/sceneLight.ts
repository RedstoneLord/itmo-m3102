import { sunAt } from '../../lib/landscape';
import type { ISODate } from '../../types/models';

export type RGB = [number, number, number];

/** Свет сцены при какой-то высоте солнца. Цвета — линейные: в них свет складывается так, как в жизни */
export interface SceneLight {
  top: RGB;
  mid: RGB;
  low: RGB;
  /** Прямой свет солнца (ночью — луны) */
  sun: RGB;
  /** Рассеянный свет неба — им освещено всё, что в тени */
  air: RGB;
}

const linear = (hex: string): RGB => {
  const at = (from: number) => {
    const value = parseInt(hex.slice(from, from + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return [at(1), at(3), at(5)];
};

const key = (height: number, top: string, mid: string, low: string, sun: string, air: string) => ({
  height,
  light: { top: linear(top), mid: linear(mid), low: linear(low), sun: linear(sun), air: linear(air) },
});

/**
 * Небо Петербурга по высоте солнца: ночь, синий час, закат, низкое зимнее солнце, полдень. Верх и середина нарочно плотные —
 * на них белые слова. Утро — та же лестница, но холоднее и розовее.
 */
const EVENING = [
  key(-16, '#04071a', '#0b1438', '#22336e', '#7f95dc', '#26356f'),
  key(-8, '#0a1138', '#262f78', '#8a5f9e', '#b07fae', '#39458f'),
  key(-2, '#151f58', '#51479a', '#ff9a6b', '#ff9b6a', '#5f61ad'),
  key(3, '#1c3f92', '#7763b0', '#ffc48c', '#ffc08a', '#8285c4'),
  key(9, '#1a55b0', '#3f7cc9', '#ffe3bd', '#ffe6c2', '#93acdf'),
  key(15, '#1757b4', '#357ecd', '#dcebff', '#fff0d8', '#9dbbe8'),
  key(26, '#1559b8', '#2f7fd0', '#cfeaff', '#fff6e4', '#a9c8ef'),
];
const MORNING = [
  EVENING[0]!,
  key(-8, '#091340', '#24398a', '#7a6db6', '#a58ac4', '#3a4b98'),
  key(-2, '#14296a', '#5355a8', '#ffa79a', '#ffab98', '#6169b6'),
  key(3, '#1b4a9e', '#6f74bf', '#ffcdb4', '#ffcaac', '#868fcc'),
  ...EVENING.slice(4),
];

const mix = (a: RGB, b: RGB, k: number) => a.map((value, at) => value + (b[at]! - value) * k) as RGB;

export function sceneLight({ height, angle }: { height: number; angle: number }): SceneLight {
  const keys = angle < 0 ? MORNING : EVENING;
  const above = keys.findIndex((item) => item.height >= height);
  if (above === 0) return keys[0]!.light;
  if (above < 0) return keys.at(-1)!.light;
  const from = keys[above - 1]!;
  const to = keys[above]!;
  const k = (height - from.height) / (to.height - from.height);
  const blend = (name: keyof SceneLight) => mix(from.light[name], to.light[name], k);
  return { top: blend('top'), mid: blend('mid'), low: blend('low'), sun: blend('sun'), air: blend('air') };
}

/** Чем покрыта земля: зимой снег, осенью рыжая трава, весной и летом зелень. Доля отражённого света */
export function groundOf(date: ISODate): { color: RGB; bare: boolean } {
  const month = Number(date.slice(5, 7));
  if (month === 12 || month <= 2) return { color: [0.93, 0.95, 1], bare: false };
  if (month >= 10) return { color: [0.66, 0.38, 0.13], bare: true };
  if (month === 3) return { color: [0.42, 0.36, 0.24], bare: true };
  return month === 9 ? { color: [0.44, 0.38, 0.12], bare: true } : { color: [0.22, 0.4, 0.13], bare: true };
}

/** Фаза луны: 0 — новолуние, 0,5 — полнолуние. Отсчёт — от новолуния 6 января 2000 года */
export const moonPhase = (date: ISODate) => ((((Date.parse(date) - Date.UTC(2000, 0, 6, 18, 14)) / 86_400_000 / 29.530588853) % 1) + 1) % 1;

/** Минуты суток → «чч:мм» для sunAt; за полночь — соседние сутки */
export const clockOf = (minutes: number) => {
  const day = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(day / 60)).padStart(2, '0')}:${String(Math.floor(day % 60)).padStart(2, '0')}`;
};

/**
 * Где на картинке светило: x — доля ширины (−1 — левый край неба, 1 — правый), y — высота над горизонтом, единицы рисунка.
 * Низкое солнце стоит у самых крыш, высокое — под облаками, но не выше слов.
 */
export function placeOf({ height, angle }: ReturnType<typeof sunAt>) {
  return { x: Math.max(-1, Math.min(1, angle / 115)), y: height < 0 ? height * 9 : 300 * (1 - Math.exp(-height / 20)) };
}
