/** Гора рейтинга: высота — баллы, поэтому y считается от балла, а место по ширине — чтобы лица не закрывали друг друга */

export const TOP = 58;
const FOOT = 34;

export const heightOf = (total: number, height: number) => height - FOOT - (Math.min(100, Math.max(0, total)) / 100) * (height - FOOT - TOP);

/** Половина ширины горы на этой высоте (0 — подножие, 1 — вершина) */
export const halfAt = (t: number, width: number) => width * (0.47 * (1 - t) ** 0.92 + 0.012);

/** Изломы склона: одни и те же при каждом открытии */
const jag = (index: number, seed: number) => {
  const value = Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453;
  return value - Math.floor(value) - 0.5;
};

const STEPS = 11;

export interface Peak {
  body: string;
  shade: string;
  snow: string;
  snowShade: string;
  far: string;
}

export function peak(width: number, height: number): Peak {
  const middle = width / 2;
  const y = (t: number) => height - FOOT - t * (height - FOOT - TOP + 6);
  const side = (sign: 1 | -1) =>
    Array.from({ length: STEPS + 1 }, (_, index) => {
      const t = index / STEPS;
      const rough = index === 0 || index === STEPS ? 0 : jag(index, sign + 3) * width * 0.045 * (1 - t * 0.6);
      return [middle + sign * (halfAt(t, width) + rough), y(t)] as const;
    });
  const spine = Array.from({ length: STEPS + 1 }, (_, index) => {
    const t = index / STEPS;
    return [middle + (index === STEPS ? 0 : jag(index, 9) * width * 0.11 * (1 - t) + (1 - t) * width * 0.05), y(t)] as const;
  });
  const path = (points: (readonly [number, number])[]) => `M${points.map(([px, py]) => `${px.toFixed(1)} ${py.toFixed(1)}`).join('L')}Z`;
  const [left, right] = [side(-1), side(1)];
  const base = [
    [width * 1.02, height],
    [-width * 0.02, height],
  ] as const;

  // Снег — от вершины до линии B, нижний край зубцами
  const line = 0.8;
  const teeth = 7;
  const edge = Array.from({ length: teeth + 1 }, (_, index) => {
    const at = index / teeth;
    const t = line + (index % 2 ? -0.05 : 0.035) + jag(index, 5) * 0.03;
    return [middle + (at * 2 - 1) * halfAt(t, width) * 0.98, y(t)] as const;
  });
  const top = [middle, y(1)] as const;
  const ridge = (peaks: [number, number][]) => path([...peaks.map(([px, t]) => [px * width, y(t)] as const), [width, height], [0, height]]);
  return {
    body: path([...left, ...[...right].reverse(), ...base]),
    shade: path([...spine, ...[...left].reverse(), [-width * 0.02, height], [spine[0]![0], height]]),
    snow: path([top, ...edge]),
    snowShade: path([top, ...edge.slice(0, 4), [middle + width * 0.004, y(line - 0.01)]]),
    far: ridge([
      [0, 0],
      [0.03, 0.2],
      [0.07, 0.36],
      [0.13, 0.3],
      [0.21, 0.52],
      [0.29, 0.38],
      [0.4, 0.2],
      [0.6, 0.18],
      [0.7, 0.34],
      [0.77, 0.45],
      [0.84, 0.3],
      [0.91, 0.38],
      [0.96, 0.18],
      [1, 0],
    ]),
  };
}

export interface Climber {
  login: string;
  total: number;
  /** Радиус вместе с просветом */
  r: number;
}

/** Каждый стоит на высоте своих баллов; тесно — отходит в сторону, а не выше или ниже. Первым ставится первый в списке */
export function spread(climbers: Climber[], width: number, height: number): Map<string, { x: number; y: number }> {
  const placed: { x: number; y: number; r: number }[] = [];
  const spots = new Map<string, { x: number; y: number }>();
  climbers.forEach(({ login, total, r }, order) => {
    const y = heightOf(total, height);
    const reach = Math.max(r, halfAt(total / 100, width) - r * 0.6);
    const near = placed.filter((item) => Math.abs(item.y - y) < item.r + r);
    const room = (x: number) => Math.min(Infinity, ...near.map((item) => Math.hypot(item.x - x, item.y - y) - item.r - r));
    let best = 0;
    let bestRoom = -Infinity;
    // По очереди в обе стороны от середины: соседи по списку расходятся, а не строятся в один бок
    for (let step = 0; step <= reach; step += 3) {
      for (const x of order % 2 ? [step, -step] : [-step, step]) {
        const free = room(x);
        if (free > bestRoom + 0.01) [best, bestRoom] = [x, free];
        if (free >= 0) step = Infinity;
        if (free >= 0) break;
      }
    }
    placed.push({ x: best, y, r });
    spots.set(login, { x: width / 2 + best, y });
  });
  return spots;
}
