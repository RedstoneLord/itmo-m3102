import { describe, expect, it } from 'vitest';
import type { LectureNote } from '../../types/models';
import { firstSyncOf, isRead, noteNews, unfinished, useReadingStore } from './readingStore';

const note = (id: string, createdAt: string, extra: Partial<LectureNote> = {}) =>
  ({ id, source: 'github', contentType: 'markdown', archived: false, createdAt, updatedAt: createdAt, ...extra }) as LectureNote;

const FIRST = '2026-10-01T10:00:00.000Z';
const NOW = Date.parse('2026-10-22T10:00:00.000Z');

describe('что нового', () => {
  const news = (item: LectureNote, reading?: { at: string; done: number }) => noteNews(item, reading, FIRST, NOW);

  it('первая синхронизация новой не считается, появившееся позже — новое, пока не открыли', () => {
    expect(news(note('a', FIRST))).toBeUndefined();
    expect(news(note('b', '2026-10-20T10:00:00.000Z'))).toBe('new');
    expect(news(note('b', '2026-10-20T10:00:00.000Z'), { at: '2026-10-21T10:00:00.000Z', done: 0.1 })).toBeUndefined();
    expect(news(note('c', '2026-10-03T10:00:00.000Z'))).toBeUndefined();
  });

  it('дописали после чтения — «обновлён»; свои конспекты не помечаются', () => {
    const changed = note('a', FIRST, { updatedAt: '2026-10-20T10:00:00.000Z' });
    expect(news(changed, { at: '2026-10-10T10:00:00.000Z', done: 1 })).toBe('updated');
    expect(news(changed, { at: '2026-10-21T10:00:00.000Z', done: 1 })).toBeUndefined();
    expect(news(note('d', '2026-10-20T10:00:00.000Z', { source: 'manual' }))).toBeUndefined();
  });

  it('первая синхронизация — самый ранний конспект группы, свои не в счёт', () => {
    const own = note('d', '2026-09-01T10:00:00.000Z', { source: 'manual' });
    expect(firstSyncOf([note('b', '2026-10-20T10:00:00.000Z'), own, note('a', FIRST)])).toBe(FIRST);
    expect(firstSyncOf([])).toBe('');
  });
});

it('прочитанное не уменьшается, а раздел — последний', () => {
  const { saveReading } = useReadingStore.getState();
  saveReading('a', { at: '1', done: 0.6, section: 'Б' });
  saveReading('a', { at: '2', done: 0.2, section: 'А' });
  expect(useReadingStore.getState().reads.a).toEqual({ at: '2', done: 0.6, section: 'А' });
});

it('«Продолжить» — последний начатый, но не дочитанный', () => {
  const notes = [note('a', FIRST), note('b', FIRST), note('c', FIRST), note('pdf', FIRST, { contentType: 'pdf' })];
  const reads = { a: { at: '2', done: 0.4 }, b: { at: '3', done: 1 }, c: { at: '1', done: 0.2 }, pdf: { at: '4', done: 0 } };
  expect(unfinished(notes, reads)?.id).toBe('a');
  expect(unfinished(notes, {})).toBeUndefined();
  expect(isRead(reads.b)).toBe(true);
});
