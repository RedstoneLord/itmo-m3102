import { describe, expect, it } from 'vitest';
import { addDays } from '../../lib/dates';
import { SCENERIES, sceneryOn } from './scenery';

describe('вид на день', () => {
  it('выбранный вид не меняется', () => {
    expect(sceneryOn('space', '2026-10-22')).toBe('space');
  });

  it('«каждый день новый» показывает все виды по разу и только потом повторяется', () => {
    const week = SCENERIES.map((_, day) => sceneryOn('daily', addDays('2026-10-22', day)));
    expect(new Set(week).size).toBe(SCENERIES.length);
  });

  it('до начала семестра тоже есть вид', () => {
    expect(SCENERIES.map(({ id }) => id)).toContain(sceneryOn('daily', '2026-03-05'));
  });

  it('незнакомое значение — холмы', () => {
    expect(sceneryOn('moon' as 'space', '2026-10-22')).toBe('hills');
  });
});
