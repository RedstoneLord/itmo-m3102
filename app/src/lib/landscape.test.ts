import { describe, expect, it } from 'vitest';
import { LAND, landscape, skyAt, sunAt } from './landscape';

const sky = (date: string, time: string) => skyAt(sunAt(date, time));

describe('небо над Петербургом', () => {
  it('в декабре темнеет до вечера, а в полдень всё-таки день', () => {
    expect(sky('2026-12-22', '08:00')).toBe('night');
    expect(sky('2026-12-22', '10:00')).toBe('morning');
    expect(sky('2026-12-22', '13:00')).toBe('day');
    expect(sky('2026-12-22', '16:00')).toBe('evening');
    expect(sky('2026-12-22', '18:00')).toBe('night');
  });

  it('в белые ночи темноты нет', () => {
    for (const time of ['00:00', '01:00', '02:00', '23:30']) expect(sky('2027-06-21', time)).not.toBe('night');
    expect(sky('2027-06-21', '21:00')).toBe('day');
  });
});

describe('холмы', () => {
  it('у одного дня — одна картина, у другого — другая', () => {
    expect(landscape('2026-10-22')).toEqual(landscape('2026-10-22'));
    expect(landscape('2026-10-22')).not.toEqual(landscape('2026-10-23'));
  });

  it('ближняя гряда не вылезает за рисунок и есть откуда скатиться', () => {
    for (let day = 10; day < 30; day++) {
      const heights = landscape(`2026-10-${day}`)
        .at(-1)!
        .ridge.split('L')
        .map((point) => Number(point.split(',')[1]));
      expect(Math.max(...heights)).toBeLessThan(LAND.height - 20);
      const steepest = Math.max(...heights.slice(17).map((y, at) => (y - heights[at]!) / 136));
      expect(steepest).toBeGreaterThan(0.2);
    }
  });
});
