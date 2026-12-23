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
  /** Сколько абзацев от заголовка раздела (2,4 — третий, 40 %): «Продолжить» возвращает к строке, а не к началу раздела */
  within?: number;
}

/** Как показывать текст конспекта */
export interface TextLook {
  /** Множитель размера букв */
  size: number;
  width: 'narrow' | 'normal' | 'wide';
}

interface ReadingStore {
  reads: Record<string, Reading>;
  text: TextLook;
  setText: (patch: Partial<TextLook>) => void;
  /** at — когда читали; done меньше сохранённого не портит его */
  saveReading: (noteId: string, reading: Reading) => void;
}

export const useReadingStore = create<ReadingStore>()(
  persist(
    (set) => ({
      reads: {},
      text: { size: 1, width: 'normal' },
      setText: (patch) => set((state) => ({ text: { ...state.text, ...patch } })),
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
  return cameLater(note.createdAt, firstSync) && now - Date.parse(note.createdAt) < FRESH_DAYS * 24 * HOUR ? 'new' : undefined;
}

/** Появилось в репозитории группы уже после первой синхронизации этого браузера — значит, дата что-то говорит */
export const cameLater = (createdAt: string, firstSync: string) => Date.parse(createdAt) - Date.parse(firstSync) > HOUR;

/** Когда этот браузер скачал конспекты (или файлы) группы впервые */
export const firstSyncOf = (synced: { id: string; createdAt: string; source?: string }[]) =>
  synced.reduce(
    (first, item) => ((item.source === 'github' || item.id.startsWith('gh:')) && (!first || item.createdAt < first) ? item.createdAt : first),
    '',
  );

/** Начатый, но не дочитанный конспект, который открывали последним */
export function unfinished(notes: LectureNote[], reads: Record<string, Reading>): LectureNote | undefined {
  return notes
    .filter((note) => !note.archived && note.contentType === 'markdown' && reads[note.id] && !isRead(reads[note.id]))
    .sort((a, b) => reads[b.id]!.at.localeCompare(reads[a.id]!.at))[0];
}
