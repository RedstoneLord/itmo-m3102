import { expect, it } from 'vitest';
import { placeAt } from './readingPlace';

const blocks = [
  { top: -500, bottom: -100 },
  { top: 100, bottom: 500 },
  { top: 520, bottom: 700 },
];

it('место — абзац на линии взгляда и доля, которая уже выше неё', () => {
  expect(placeAt(blocks, 300)).toEqual({ index: 1, share: 0.5 });
  expect(placeAt(blocks, 520)).toEqual({ index: 2, share: 0 });
});

it('линия между абзацами — конец верхнего, выше первого — места ещё нет', () => {
  expect(placeAt(blocks, 0)).toEqual({ index: 0, share: 0.99 });
  expect(placeAt(blocks, -600)).toBeUndefined();
  expect(placeAt([], 300)).toBeUndefined();
});
