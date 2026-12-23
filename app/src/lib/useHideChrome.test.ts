import { expect, it } from 'vitest';
import { chromeAway } from './useHideChrome';

it('уезжает на чтении вниз, возвращается на движении вверх, у начала страницы всегда на месте', () => {
  expect(chromeAway(false, 10, 900)).toBe(false);
  expect(chromeAway(false, 30, 900)).toBe(true);
  expect(chromeAway(true, -5, 900)).toBe(true);
  expect(chromeAway(true, -20, 900)).toBe(false);
  expect(chromeAway(true, 200, 100)).toBe(false);
});
