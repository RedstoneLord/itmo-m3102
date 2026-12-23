import { expect, test } from 'vitest';
import { dayX, kept, keptWithout, LAST_DAY } from './memory';

test('повторение возвращает к началу, и каждый раз забывается медленнее', () => {
  for (const day of [1, 3, 7, 14]) expect(kept(day)).toBe(1);
  const before = [1, 3, 7, 14].map((day) => kept(day, true));
  expect(before).toEqual([...before].sort((a, b) => a - b));
  expect(kept(LAST_DAY)).toBeGreaterThan(0.9);
  expect(keptWithout(LAST_DAY)).toBeLessThan(0.01);
});

test('шкала дней идёт от края до края', () => {
  expect(dayX(0)).toBe(0);
  expect(dayX(LAST_DAY)).toBe(1);
});
