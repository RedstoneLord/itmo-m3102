import type { LectureNote } from '../../types/models';
import { parseLessonLabel, type LessonKind } from '../schedule/lessons';
import { lessonParts } from './noteTopics';
import { noteNews, type Reading } from './readingStore';

/** Занятие на карте семестра: место по номеру, ширина — сколько номеров занимает («Лекция 23-24» — два) */
export interface Stone {
  from: number;
  to: number;
  /** Папка конспектов: «Лекция 23-24». Пусто — конспекта этого занятия у группы нет */
  label: string;
  /** Разные конспекты занятия, без копий в PDF */
  notes: LectureNote[];
  /** Сколько прочитано, 0–1 */
  done: number;
  fresh: boolean;
}

/** Занятия вида по порядку. Пропущенные номера — отдельными местами без конспекта: видно, чего нет, и номера стоят друг под другом */
export function stonesOf(notes: LectureNote[], kind: LessonKind, reads: Record<string, Reading>, firstSync: string): Stone[] {
  const folders = new Map<string, LectureNote[]>();
  for (const note of notes)
    if (parseLessonLabel(note.lectureNumber)?.kind === kind) folders.set(note.lectureNumber, [...(folders.get(note.lectureNumber) ?? []), note]);

  const lessons = [...folders]
    .map(([label, inside]): Stone => {
      const { from, to } = parseLessonLabel(label)!;
      const parts = lessonParts(inside).map((part) => part.note);
      return {
        from,
        to,
        label,
        notes: parts,
        done: parts.reduce((sum, note) => sum + (reads[note.id]?.done ?? 0), 0) / parts.length,
        fresh: parts.some((note) => noteNews(note, reads[note.id], firstSync)),
      };
    })
    .sort((a, b) => a.from - b.from || a.to - b.to);

  const stones: Stone[] = [];
  let next = 1;
  for (const lesson of lessons) {
    for (; next < lesson.from; next += 1) stones.push({ from: next, to: next, label: '', notes: [], done: 0, fresh: false });
    stones.push(lesson);
    next = Math.max(next, lesson.to + 1);
  }
  return stones;
}
