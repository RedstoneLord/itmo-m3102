import { bend, clamp, disc, ease, line, loop, mix, poly, type Pen } from '../../lib/brush';

/** t — секунды показа, on — насколько он идёт: 0 — готовый рисунок, как на обложке предмета */
export interface Move {
  t: number;
  on: number;
  pen: string;
  pen2: string;
  /** Клетка бумаги под рисунком: ею закрашены узлы */
  paper: string;
}

type Point = readonly [number, number];
const LINE = 1.8;
const node = (g: Pen, ink: string, paper: string, [x, y]: Point, r = 3.6) => {
  disc(g, ink, x, y, r + LINE / 2);
  disc(g, paper, x, y, Math.max(0, r - LINE / 2));
};
const between = ([x1, y1]: Point, [x2, y2]: Point, k: number): Point => [mix(x1, x2, k), mix(y1, y2, k)];
function arrow(g: Pen, ink: string, from: Point, to: Point) {
  line(g, ink, LINE, from, to);
  const turn = Math.atan2(to[1] - from[1], to[0] - from[0]);
  line(g, ink, LINE, [to[0] - 7 * Math.cos(turn - 0.45), to[1] - 7 * Math.sin(turn - 0.45)], to, [
    to[0] - 7 * Math.cos(turn + 0.45),
    to[1] - 7 * Math.sin(turn + 0.45),
  ]);
}
function dashed(g: Pen, ink: string, from: Point, to: Point) {
  g.setLineDash([0.1, 5]);
  line(g, ink, LINE, from, to);
  g.setLineDash([]);
}

/** Матрица ведёт за собой всю плоскость: сетка, два вектора и их сумма */
function linal(g: Pen, { t, on, pen, pen2 }: Move) {
  const a = 0.5 * Math.sin(t * 1.1) * on;
  const b = 0.36 * Math.sin(t * 0.8) * on;
  const s = 1 - 0.14 * Math.sin(t * 1.4) * on;
  const at = (x: number, y: number): Point => [30 + (x + a * y) * 12 * s, 58 - (y + b * x) * 12 * s];
  g.save();
  g.globalAlpha *= 0.34 * on;
  for (let i = -3; i <= 8; i++) {
    line(g, pen, 0.7, at(i, -2), at(i, 6));
    if (i < 7) line(g, pen, 0.7, at(-4, i - 1), at(9, i - 1));
  }
  g.restore();
  const [zero, u, v, sum] = [at(0, 0), at(4, 1), at(2, 3), at(6, 4)];
  dashed(g, pen, u, sum);
  dashed(g, pen, v, sum);
  arrow(g, pen, zero, u);
  arrow(g, pen, zero, v);
  arrow(g, pen2, zero, sum);
}

/** Предел: ε-коридор сужается, а с какого-то номера точки всё равно внутри */
function matan(g: Pen, { t, on, pen, pen2, paper }: Move) {
  const eps = mix(12, 12 - 8.5 * Math.sin(loop(t, 5) * Math.PI), on);
  g.save();
  g.globalAlpha *= 0.13;
  g.fillStyle = pen2;
  g.fillRect(4, 36 - eps, 112, eps * 2);
  g.restore();
  dashed(g, pen, [6, 36], [114, 36]);
  for (const side of [-1, 1]) line(g, pen2, LINE, [4, 36 + side * eps], [116, 36 + side * eps]);
  for (let n = 1; n <= 13; n++) {
    const y = 36 + ((n % 2 ? 1 : -1) * 27) / n;
    const x = 4 + n * 8.4;
    if (Math.abs(y - 36) <= eps) disc(g, pen, x, y, 2.7);
    else node(g, pen2, paper, [x, y], 2.6);
  }
}

const FIVE = Array.from({ length: 5 }, (_, at): Point => {
  const angle = ((at * 72 - 90) * Math.PI) / 180;
  return [60 + 29 * Math.cos(angle), 38 + 29 * Math.sin(angle)];
});
/** Эйлеров цикл в K₅: все десять рёбер, не отрывая карандаша */
const EULER = [0, 1, 2, 3, 4, 0, 2, 4, 1, 3, 0];
function dm(g: Pen, { t, on, pen, pen2, paper }: Move) {
  const passed = on > 0.02 ? loop(t, 6) * 11.4 : 10;
  for (let i = 0; i < 10; i++) {
    const [from, to] = [FIVE[EULER[i]!]!, FIVE[EULER[i + 1]!]!];
    const ink = i < 5 ? pen : pen2;
    g.save();
    g.globalAlpha *= 1 - 0.78 * on;
    line(g, ink, LINE, from, to);
    g.restore();
    const k = clamp(passed - i);
    if (k > 0 && on > 0.02) line(g, ink, LINE, from, between(from, to, k));
  }
  for (const point of FIVE) node(g, pen, paper, point);
  if (on > 0.02 && passed < 10) {
    const i = Math.floor(passed);
    const [x, y] = between(FIVE[EULER[i]!]!, FIVE[EULER[i + 1]!]!, passed - i);
    disc(g, pen2, x, y, 3.2 * on);
  }
}

const TREE: Point[] = [
  [60, 10],
  [34, 35],
  [86, 35],
  [20, 61],
  [48, 61],
  [72, 61],
  [100, 61],
];
const LEAVES = [5, 3, 6, 4];
/** Поиск в дереве: каждый раз вниз по одной ветке, остальное не трогаем */
function aisd(g: Pen, { t, on, pen, pen2, paper }: Move) {
  const step = t / 2.2;
  const leaf = on > 0.02 ? LEAVES[Math.floor(step) % 4]! : 5;
  const way = [0, leaf < 5 ? 1 : 2, leaf];
  const passed = on > 0.02 ? clamp((step % 1) * 1.5) * 2 : 2;
  for (let i = 1; i < 7; i++) line(g, pen, LINE, TREE[(i - 1) >> 1]!, TREE[i]!);
  for (let i = 0; i < 2; i++) {
    const k = clamp(passed - i);
    if (k > 0) line(g, pen2, LINE + 0.5, TREE[way[i]!]!, between(TREE[way[i]!]!, TREE[way[i + 1]!]!, k));
  }
  TREE.forEach((point, i) => {
    const depth = way.indexOf(i);
    const hit = depth >= 0 && passed >= depth;
    if (hit && depth === 2) disc(g, pen2, ...point, 4.6);
    else node(g, hit ? pen2 : pen, paper, point);
  });
}

const START = [4, 2, 6, 3, 7, 1, 5];
/** Пузырёк: кадры «кто с кем меняется» посчитаны один раз */
const SWAPS = (() => {
  const row = [...START];
  const steps: { at: number; swap: boolean; row: number[] }[] = [];
  for (let end = row.length - 1; end > 0; end--)
    for (let at = 0; at < end; at++) {
      const swap = row[at]! > row[at + 1]!;
      steps.push({ at, swap, row: [...row] });
      if (swap) [row[at], row[at + 1]] = [row[at + 1]!, row[at]!];
    }
  steps.push({ at: -1, swap: false, row: [...row] });
  return steps;
})();
function op(g: Pen, { t, on, pen, pen2, paper }: Move) {
  const time = on > 0.02 ? (t / 0.34) % (SWAPS.length + 3) : 0;
  const step = SWAPS[Math.min(SWAPS.length - 1, Math.floor(time))]!;
  const k = step.swap ? ease((time % 1) * 1.25) * on : 0;
  step.row.forEach((value, i) => {
    const shift = step.swap && i === step.at ? k : step.swap && i === step.at + 1 ? -k : 0;
    const x = 10 + (i + shift) * 14.6;
    const hop = shift ? Math.sin(Math.abs(shift) * Math.PI) * (shift > 0 ? 5 : 0) : 0;
    const h = 6 + value * 5.6;
    const mine = step.at >= 0 && (i === step.at || i === step.at + 1);
    g.beginPath();
    g.roundRect(x, 56 - h - hop, 11, h, 2);
    g.fillStyle = paper;
    g.fill();
    g.globalAlpha *= 0.2;
    g.fillStyle = mine ? pen2 : pen;
    g.fill();
    g.globalAlpha /= 0.2;
    g.strokeStyle = mine ? pen2 : pen;
    g.lineWidth = LINE;
    g.stroke();
  });
  // Указатель под парой, которую сравнивают
  if (step.at >= 0) {
    const x = 10 + step.at * 14.6 + 12.8;
    line(g, pen2, LINE, [x, 69], [x, 61]);
    line(g, pen2, LINE, [x - 3.4, 64.4], [x, 61], [x + 3.4, 64.4]);
  }
}

/** История в git едет влево: ветки отходят и вливаются обратно */
function isrpo(g: Pen, { t, on, pen, pen2, paper }: Move) {
  const shift = on > 0.02 ? (t * 15) % 72 : 0;
  g.save();
  g.beginPath();
  g.rect(2, 0, 116, 72);
  g.clip();
  line(g, pen, LINE, [-10, 48], [130, 48]);
  for (let i = -1; i < 3; i++) {
    const x = 18 + i * 72 - shift;
    g.strokeStyle = pen2;
    g.lineWidth = LINE;
    g.beginPath();
    g.moveTo(x, 48);
    g.bezierCurveTo(x + 9, 48, x + 8, 24, x + 18, 24);
    g.lineTo(x + 38, 24);
    g.bezierCurveTo(x + 48, 24, x + 50, 48, x + 60, 48);
    g.stroke();
    for (const [dx, y, ink] of [
      [0, 48, pen],
      [30, 48, pen],
      [60, 48, pen],
      [20, 24, pen2],
      [36, 24, pen2],
    ] as const) {
      // Новый коммит появляется у правого края
      const grown = mix(1, ease((116 - (x + dx)) / 12), on);
      if (grown > 0.02) node(g, ink, paper, [x + dx, y], 3.6 * grown);
    }
  }
  g.restore();
}

const ROAD: Point[] = [
  [12, 56],
  [30, 20],
  [54, 68],
  [74, 34],
  [100, 24],
];
const onRoad = (k: number): Point => {
  // Катмулл — Ром через точки маршрута
  const at = clamp(k) * (ROAD.length - 1);
  const i = Math.min(ROAD.length - 2, Math.floor(at));
  const f = at - i;
  const p = (n: number) => ROAD[Math.max(0, Math.min(ROAD.length - 1, n))]!;
  const axis = (n: 0 | 1) => {
    const [a, b, c, d] = [p(i - 1)[n], p(i)[n], p(i + 1)[n], p(i + 2)[n]];
    return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3);
  };
  return [axis(0), axis(1)];
};
/** Ознакомительная практика — прогулка по карте до флажка */
function practice(g: Pen, { t, on, pen, pen2, paper }: Move) {
  const passed = on > 0.02 ? clamp(loop(t, 4.5) * 1.2) : 1;
  for (let i = 0; i <= 34; i++) {
    const [x, y] = onRoad(i / 34);
    g.save();
    g.globalAlpha *= i / 34 <= passed ? 1 : 0.25;
    disc(g, pen, x, y, 1.3);
    g.restore();
  }
  node(g, pen, paper, ROAD[0]!);
  const wave = Math.sin(t * 6) * 1.6 * on;
  line(g, pen2, LINE, [100, 24], [100, 4]);
  poly(g, pen2, [100, 4], [114, 8 + wave], [100, 13]);
  if (on > 0.02) disc(g, pen2, ...onRoad(passed), 3.4 * on);
  bend(g, pen, LINE, [94, 26], [100, 22], [106, 26]);
}

export const MOVES: Record<string, (g: Pen, move: Move) => void> = { linal, matan, dm, aisd, op, isrpo, 'intro-practice': practice };
