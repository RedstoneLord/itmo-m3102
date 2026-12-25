import { describe, expect, it } from 'vitest';
import type { ClassOccurrence } from './occurrences';
import { freeTimes, gridBounds, layoutDay, pairTimes, stripsOf } from './weekGrid';

const at = (key: string, startTime: string, endTime: string, status = 'regular') =>
  ({ key, date: '2026-10-05', status, details: { startTime, endTime } }) as unknown as ClassOccurrence;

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

  it('отменённые не сужают пару, которая состоится: они — полоски сбоку', () => {
    const slots = layoutDay([
      at('off1', '09:50', '11:20', 'cancelled'),
      at('exam', '09:50', '15:00'),
      at('off2', '11:30', '13:00', 'movedAway'),
      at('off3', '15:30', '17:00', 'cancelled'),
    ]);
    expect(slots.map(({ occurrence, lane, lanes, strips, strip }) => [occurrence.key, lane, lanes, strips, strip])).toEqual([
      ['off1', 0, 1, 1, true],
      ['exam', 0, 1, 1, false],
      ['off2', 0, 1, 1, true],
      // Рядом никто не идёт — обычная карточка на всю ширину
      ['off3', 0, 1, 0, false],
    ]);
  });

  it('две отменённые в одно время и две пары подгрупп — каждая на своём месте', () => {
    const off = layoutDay([at('a', '09:50', '11:20', 'cancelled'), at('b', '09:50', '11:20', 'cancelled')]);
    expect(off.map(({ lane, lanes, strip }) => [lane, lanes, strip])).toEqual([
      [0, 2, false],
      [1, 2, false],
    ]);
    const both = layoutDay([at('x', '09:50', '11:20'), at('y', '09:50', '11:20'), at('z', '09:50', '11:20', 'cancelled')]);
    expect(both.map(({ occurrence, lane, lanes, strips }) => [occurrence.key, lane, lanes, strips])).toEqual([
      ['x', 0, 2, 1],
      ['y', 1, 2, 1],
      ['z', 0, 2, 1],
    ]);
  });

  it('день просит место под полоски: рядом с экзаменом — одна, просто отменённая пара — ни одной', () => {
    const exam = at('exam', '09:50', '15:00');
    expect(stripsOf([exam, at('off1', '09:50', '11:20', 'cancelled'), at('off2', '11:30', '13:00', 'cancelled')])).toBe(1);
    expect(stripsOf([exam, at('off1', '09:50', '11:20', 'cancelled'), at('off2', '10:00', '11:00', 'cancelled')])).toBe(2);
    expect(stripsOf([at('off', '09:50', '11:20', 'cancelled')])).toBe(0);
    expect(stripsOf([])).toBe(0);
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
