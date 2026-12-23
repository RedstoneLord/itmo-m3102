import { expect, it } from 'vitest';
import type { LectureNote } from '../../types/models';
import { stonesOf } from './stones';

const note = (id: string, lectureNumber: string, contentType = 'markdown') =>
  ({ id, lectureNumber, title: id, content: '', contentType, source: 'github', createdAt: '2026-09-01', updatedAt: '2026-09-01' }) as LectureNote;

it('занятия стоят по номерам, пропущенный номер — пустым местом, сдвоенная лекция занимает два', () => {
  const notes = [note('b', 'Лекция 4-5'), note('a', 'Лекция 1'), note('c', 'Практика 2'), note('d', 'Доп Материалы')];
  const reads = { a: { at: '2026-09-02', done: 0.5 } };
  const stones = stonesOf(notes, 'Лекция', reads, '2026-09-01');
  expect(stones.map(({ from, to, label, done }) => [from, to, label, done])).toEqual([
    [1, 1, 'Лекция 1', 0.5],
    [2, 2, '', 0],
    [3, 3, '', 0],
    [4, 5, 'Лекция 4-5', 0],
  ]);
  expect(stonesOf(notes, 'Практика', reads, '').map(({ from, label }) => [from, label])).toEqual([
    [1, ''],
    [2, 'Практика 2'],
  ]);
});
