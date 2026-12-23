import { expect, it } from 'vitest';
import { advance, ends, retarget, type Body, type Hung } from './sway';

const hung = (id: string, x: number, y: number, parent: string | null, from: number, to = from): Hung => ({ id, x, y, parent, from, to });
const rest = (bodies: Map<string, Body>) => {
  let frames = 0;
  while (advance(bodies, 1 / 60)) if (++frames > 200) throw new Error('дерево не успокаивается');
  return frames;
};

it('новое яблоко вырастает из своей почки и доезжает до места меньше чем за секунду', () => {
  const start = retarget(new Map(), [
    hung('n10', 0, 0, null, 10),
    hung('s-Infinity', -40, 60, 'n10', -Infinity, 10),
    hung('s10', 40, 60, 'n10', 10, Infinity),
  ]);
  const after = retarget(start, [hung('n10', -30, 0, null, 10), hung('n20', 30, 68, 'n10', 20), hung('s20', 60, 130, 'n20', 20, Infinity)]);
  expect(after.get('n20')).toMatchObject({ x: 40, y: 60, tx: 30, ty: 68 });
  expect(after.get('s20')).toMatchObject({ x: 40, y: 60 });
  expect(rest(after)).toBeLessThan(60);
  expect(after.get('n20')!.x).toBeCloseTo(30, 0);
});

it('поворот не рвёт веток: средняя остаётся на месте, верхняя переезжает нижним концом, внутреннее поддерево — верхним', () => {
  const start = retarget(new Map(), [hung('n10', 0, 0, null, 10), hung('n20', 50, 68, 'n10', 20), hung('n15', 25, 136, 'n20', 15)]);
  const after = retarget(start, [hung('n20', 25, 0, null, 20), hung('n10', -25, 68, 'n20', 10), hung('n15', 0, 136, 'n10', 15)]);
  const at = (id: string) => ends(after, after.get(id)!);
  expect(at('n20')).toEqual({ top: { x: 0, y: -46 }, foot: { x: 0, y: 0 } });
  expect(at('n10')).toEqual({ top: { x: 50, y: 68 }, foot: { x: 0, y: 0 } });
  expect(at('n15')).toEqual({ top: { x: 50, y: 68 }, foot: { x: 25, y: 136 } });
  rest(after);
  expect(at('n20').foot.x).toBeCloseTo(25, 0);
  expect(at('n15').top.x).toBeCloseTo(-25, 0);
});
