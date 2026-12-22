export type Sky = 'night' | 'morning' | 'day' | 'evening';

/** Небо по времени «ЧЧ:ММ» */
export function skyAt(time: string): Sky {
  const hour = Number(time.slice(0, 2));
  if (hour < 6 || hour >= 22) return 'night';
  return hour < 11 ? 'morning' : hour < 17 ? 'day' : 'evening';
}

/** Случайные числа, одинаковые для одного и того же слова */
function seeded(text: string) {
  let state = [...text].reduce((sum, char) => (Math.imul(sum, 31) + char.charCodeAt(0)) >>> 0, 7);
  return () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}

interface Land {
  width: number;
  height: number;
  /** Сколько гряд: дальние тоньше и выше, ближние крупнее */
  layers: number;
  /** Где начинается дальняя гряда, доля высоты */
  from: number;
  /** Где идёт ближняя, доля высоты */
  to?: number;
  /** Высота волн, px */
  relief: number;
}

/** Гряды холмов от дальней к ближней — тем же способом, что пейзажи витрины Ice: сумма волн разной частоты. Один seed — одна картина */
export function ridges(seed: string, { width, height, layers, from, to = 0.94, relief }: Land): string[] {
  const random = seeded(seed);
  return Array.from({ length: layers }, (_, layer) => {
    const waves = Array.from({ length: 6 }, (_, at) => ({ speed: (at + 1) * (0.6 + random() * 0.8), shift: random() * 7, size: 1 / (at + 1.4) }));
    const near = layer / Math.max(layers - 1, 1);
    const base = height * (from + (to - from) * near ** 1.15);
    const points = Array.from({ length: Math.ceil(width / 8) + 1 }, (_, at) => {
      const x = at * 8;
      const wave = waves.reduce((sum, item) => sum + Math.sin((x / 82) * item.speed + item.shift) * item.size, 0);
      return `${x},${(base + wave * relief * (1 - near * 0.45)).toFixed(1)}`;
    });
    return `M${points.join('L')}V${height}H0Z`;
  });
}
