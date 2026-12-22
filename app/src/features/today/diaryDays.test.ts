import { expect, it } from 'vitest';
import type { ClassOccurrence } from '../schedule/occurrences';
import { diaryDay } from './diaryDays';
import type { DueItem } from './dueList';

const lesson = (key: string, subjectId: string) => ({ key, details: { subjectId } }) as ClassOccurrence;
const due = (id: string, subjectId: string | undefined, subject: string) => ({ id, subjectId, subject }) as DueItem;

it('задание стоит у пары своего предмета, у первой из двух; остальное — строками ниже', () => {
  const rows = diaryDay(
    [lesson('1', 'matan'), lesson('2', 'dm'), lesson('3', 'matan')],
    [due('a', 'matan', 'Матан'), due('b', 'op', 'ОП'), due('c', 'matan', 'Матан'), due('d', undefined, ''), due('e', 'op', 'ОП')],
  );
  expect(rows.map((row) => [row.lesson?.key, row.due.map((item) => item.id)])).toEqual([
    ['1', ['a', 'c']],
    ['2', []],
    ['3', []],
    [undefined, ['b', 'e']],
    [undefined, ['d']],
  ]);
});
