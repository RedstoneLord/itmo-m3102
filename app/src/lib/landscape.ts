import { daysBetween, minutesBetween } from './dates';
import type { ISODate } from '../types/models';

export type Sky = 'night' | 'morning' | 'day' | 'evening';

const RAD = Math.PI / 180;
/** Петербург: широта и полдень по московскому времени, ч */
const LATITUDE = 59.94;
const NOON = 12.98;

/** Солнце над Петербургом: высота над горизонтом и сколько прошло от полудня, градусы. Зимой низко и недолго, в июне почти не садится */
export function sunAt(date: ISODate, time: string) {
  const day = daysBetween(`${date.slice(0, 4)}-01-01`, date);
  const tilt = -23.44 * Math.cos(((day + 10) / 365) * 2 * Math.PI);
  const angle = (minutesBetween('00:00', time) / 60 - NOON) * 15;
  const sine = Math.sin(LATITUDE * RAD) * Math.sin(tilt * RAD) + Math.cos(LATITUDE * RAD) * Math.cos(tilt * RAD) * Math.cos(angle * RAD);
  return { height: Math.asin(sine) / RAD, angle };
}

/** Небо по высоте солнца */
export function skyAt({ height, angle }: ReturnType<typeof sunAt>): Sky {
  if (height > 5) return 'day';
  if (height < -7) return 'night';
  return angle < 0 ? 'morning' : 'evening';
}

export const isWinter = (date: ISODate) => /-(12|01|02)-/.test(date);

/** Случайные числа, одинаковые для одного и того же слова */
export function seeded(text: string) {
  let state = [...text].reduce((sum, char) => (Math.imul(sum, 31) + char.charCodeAt(0)) >>> 0, 7);
  return () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}

/** Размер рисунка, px: шире любого экрана, середина стоит под серединой окна */
export const LAND = { width: 3600, height: 420 };
export const STEP = 8;

interface Layer {
  /** Средняя высота гряды, px от верха рисунка */
  base: number;
  /** Волны: [размах, длина], px. Длинные и плавные — это холмы, а не рябь */
  waves: [number, number][];
  /** Рост ёлок, px: от и до */
  trees?: [number, number];
  /** Где у первой волны низина, px от середины: туда смотрит город на горизонте */
  dip?: number;
  /** Где у первой волны вершина, px от середины: там стоит фонарь */
  crest?: number;
}

const LAYERS: Layer[] = [
  {
    base: 160,
    waves: [
      [22, 1080],
      [7, 330],
    ],
    dip: 210,
  },
  {
    base: 216,
    waves: [
      [26, 760],
      [8, 250],
    ],
    trees: [11, 26],
    dip: 230,
  },
  {
    base: 274,
    waves: [
      [30, 690],
      [9, 270],
    ],
    trees: [26, 56],
  },
  {
    base: 340,
    waves: [
      [42, 660],
      [9, 310],
    ],
    trees: [50, 108],
    crest: 390,
  },
];

/** Ель: три яруса лап */
function spruce(x: number, y: number, h: number) {
  const at = (side: number, up: number) => `${(x + side * h).toFixed(1)},${(y - up * h).toFixed(1)}`;
  return `M${at(0, 1)}L${at(0.13, 0.66)}L${at(0.07, 0.66)}L${at(0.19, 0.34)}L${at(0.1, 0.34)}L${at(0.25, 0)}V${(y + 12).toFixed(1)}H${(x - 0.25 * h).toFixed(1)}L${at(-0.25, 0)}L${at(-0.1, 0.34)}L${at(-0.19, 0.34)}L${at(-0.07, 0.66)}L${at(-0.13, 0.66)}Z`;
}

/**
 * Гряды от дальней к ближней. heights — высота над низом рисунка через каждые STEP px, ridge — та же линия для SVG, trees — ельник на ней.
 * Один день — одна картина: завтра холмы уже другие.
 */
export function landscape(seed: string): { heights: number[]; ridge: string; trees: string }[] {
  const random = seeded(seed);
  return LAYERS.map(({ base, waves, trees, dip, crest }) => {
    const shape = waves.map(([size, length]) => ({ size, length: length * (0.88 + random() * 0.24), shift: random() * 7 }));
    if (dip) shape[0]!.shift = Math.PI / 2 - ((LAND.width / 2 + dip) / shape[0]!.length) * 2 * Math.PI + (random() - 0.5) * 0.9;
    if (crest) shape[0]!.shift = -Math.PI / 2 - ((LAND.width / 2 + crest) / shape[0]!.length) * 2 * Math.PI + (random() - 0.5) * 0.7;
    const y = (x: number) => base + shape.reduce((sum, wave) => sum + Math.sin((x / wave.length) * 2 * Math.PI + wave.shift) * wave.size, 0);
    const heights = Array.from({ length: LAND.width / STEP + 1 }, (_, at) => LAND.height - y(at * STEP));
    const points = heights.map((height, at) => `${at * STEP},${(LAND.height - height).toFixed(1)}`);
    let forest = '';
    if (trees) {
      const [low, high] = trees;
      const shift = random() * 7;
      // Рощами: в глубине ёлки выше и стоят плотно, к опушке — ниже и реже; между рощами — поляны
      for (let x = random() * high; x < LAND.width;) {
        const thick = Math.sin(x / (high * 3.1) + shift) + Math.sin(x / (high * 7.3) + shift * 2) - 0.45;
        const height = low + (high - low) * Math.min(1, Math.max(0, thick)) * (0.45 + random() * 0.55);
        if (thick > 0) forest += spruce(x, y(x) + height * 0.06, height);
        x += height * (0.14 + random() * (thick > 0.35 ? 0.2 : 0.5));
      }
    }
    return { heights, ridge: points.join('L'), trees: forest };
  });
}
