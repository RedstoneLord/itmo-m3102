import { describe, expect, it } from 'vitest';
import type { ClassOccurrence } from './occurrences';
import { freeTimes, gridBounds, layoutDay, pairTimes } from './weekGrid';

const at = (key: string, startTime: string, endTime: string) =>
  ({ key, date: '2026-10-05', status: 'regular', details: { startTime, endTime } }) as unknown as ClassOccurrence;

describe('сетка недели', () => {
  it('пары подряд — по одной дорожке, пересекающиеся — рядом', () => {
    const slots = layoutDay([at('b', '10:00', '11:30'), at('a', '08:20', '09:50'), at('c', '10:00', '11:30'), at('d', '11:40', '13:10')]);
    expect(slots.map((slot) => [slot.occurrence.key, slot.lane, slot.lanes])).toEqual([
      ['a', 0, 1],
      ['b', 0, 2],
      ['c', 1, 2],
      ['d', 0, 1],
    ]);
  });

  const day = (...occurrences: ClassOccurrence[]) => ({ date: '2026-10-05', occurrences });

  it('края — от первой пары до последней', () => {
    expect(gridBounds([day(at('a', '08:20', '09:50'), at('b', '15:20', '16:50'))])).toEqual({ from: 8 * 60 + 20, to: 16 * 60 + 50 });
    expect(gridBounds([day()])).toEqual({ from: 9 * 60, to: 18 * 60 });
  });

  it('слева — обычное время пар: перенесённая на ходу подписи не сбивает', () => {
    const week = [day(at('a', '09:50', '11:20'), at('b', '11:30', '13:00')), day(at('c', '11:30', '13:00'), at('d', '12:00', '13:30'))];
    expect(pairTimes(week).map((pair) => pair.startTime)).toEqual(['09:50', '11:30']);
  });

  it('окно — от часа между парами', () => {
    const slots = layoutDay([at('a', '09:50', '11:20'), at('b', '11:30', '13:00'), at('c', '15:30', '17:00')]);
    expect(freeTimes(slots)).toEqual([{ start: 13 * 60, end: 15 * 60 + 30 }]);
  });
});
