import type { ClassOccurrence } from '../schedule/occurrences';
import type { DueItem } from './dueList';

export interface DiaryRow {
  lesson?: ClassOccurrence;
  due: DueItem[];
}

/**
 * Строки одного дня: пары по порядку, к каждой — что по этому предмету сдать в этот день. Две пары по предмету — задание
 * у первой. Чего нет ни на одной паре (срок в день без предмета), — отдельными строками ниже.
 */
export function diaryDay(lessons: ClassOccurrence[], due: DueItem[]): DiaryRow[] {
  const left = [...due];
  const rows: DiaryRow[] = lessons.map((lesson) => {
    const own = left.filter((item) => item.subjectId === lesson.details.subjectId);
    for (const item of own) left.splice(left.indexOf(item), 1);
    return { lesson, due: own };
  });
  const others = new Map<string, DueItem[]>();
  for (const item of left) others.set(item.subject, [...(others.get(item.subject) ?? []), item]);
  return [...rows, ...[...others.values()].map((items) => ({ due: items }))];
}
