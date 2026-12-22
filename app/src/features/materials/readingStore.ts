import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { localStore, storageKey } from '../../lib/storage';
import type { LectureNote } from '../../types/models';

/** Где остановились в конспекте — только в этом браузере, как закладки и пометки */
export interface Reading {
  /** Когда открывали в последний раз */
  at: string;
  /** Какая часть текста уже была на экране, 0–1; назад не уменьшается. У PDF и ссылок её нет — своего текста на странице нет */
  done: number;
  /** Раздел, который был на экране последним */
  section?: string;
}

interface ReadingStore {
  reads: Record<string, Reading>;
  /** at — когда читали; done меньше сохранённого не портит его */
  saveReading: (noteId: string, reading: Reading) => void;
}

export const useReadingStore = create<ReadingStore>()(
  persist(
    (set) => ({
      reads: {},
      saveReading: (noteId, reading) =>
        set((state) => ({ reads: { ...state.reads, [noteId]: { ...reading, done: Math.max(reading.done, state.reads[noteId]?.done ?? 0) } } })),
    }),
    { name: storageKey('reading'), storage: localStore },
  ),
);

/** До конца доходят редко: последний абзац остаётся под нижним краем */
export const isRead = (reading: Reading | undefined) => (reading?.done ?? 0) >= 0.97;

type NoteTimes = Pick<LectureNote, 'id' | 'source' | 'createdAt' | 'updatedAt'>;

const HOUR = 3_600_000;
const FRESH_DAYS = 14;

/**
 * Что изменилось с прошлого раза: 'new' — конспект появился в репозитории группы за последние две недели и его не открывали,
 * 'updated' — его дописали после чтения. Время конспекта — когда его увидел этот браузер, поэтому всё, что пришло
 * с самой первой синхронизацией (firstSync), новым не считается: иначе новым было бы всё.
 */
export function noteNews(note: NoteTimes, reading: Reading | undefined, firstSync: string, now = Date.now()): 'new' | 'updated' | undefined {
  if (note.source !== 'github') return undefined;
  if (reading) return note.updatedAt > reading.at ? 'updated' : undefined;
  const seen = Date.parse(note.createdAt);
  return seen - Date.parse(firstSync) > HOUR && now - seen < FRESH_DAYS * 24 * HOUR ? 'new' : undefined;
}

/** Когда этот браузер скачал конспекты впервые */
export const firstSyncOf = (notes: NoteTimes[]) =>
  notes.reduce((first, note) => (note.source === 'github' && (!first || note.createdAt < first) ? note.createdAt : first), '');

/** Начатый, но не дочитанный конспект, который открывали последним */
export function unfinished(notes: LectureNote[], reads: Record<string, Reading>): LectureNote | undefined {
  return notes
    .filter((note) => !note.archived && note.contentType === 'markdown' && reads[note.id] && !isRead(reads[note.id]))
    .sort((a, b) => reads[b.id]!.at.localeCompare(reads[a.id]!.at))[0];
}
