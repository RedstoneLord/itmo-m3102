import { expect, it } from 'vitest';
import { heightOf, spread } from './peak';

it('стоят на высоте своих баллов и не закрывают друг друга', () => {
  const climbers = Array.from({ length: 22 }, (_, index) => ({ login: `s${index}`, total: 30 + (index % 6) * 2.5, r: 14 }));
  const spots = spread(climbers, 640, 480);
  expect(spots.size).toBe(22);
  climbers.forEach(({ login, total }) => expect(spots.get(login)!.y).toBe(heightOf(total, 480)));
  const all = [...spots.values()];
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(27.9)));
  expect(spots.get('s0')!.x).toBe(320);
});

it('выше баллы — выше на горе, за края не выходит', () => {
  expect(heightOf(90, 480)).toBeLessThan(heightOf(60, 480));
  expect(heightOf(130, 480)).toBe(heightOf(100, 480));
});
