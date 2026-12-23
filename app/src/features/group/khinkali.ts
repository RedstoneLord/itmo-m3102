import { useEffect, useState } from 'react';
import { M3102_STUDENTS, type Student } from '../../data/m3102';
import { REPO_URL } from '../../services/github';

/** 1 хинкалина, 2 хинкали, 5 хинкалей */
export const KHINKALI: [string, string, string] = ['хинкалина', 'хинкали', 'хинкалей'];
export const KHINKALI_URL = `${REPO_URL}/blob/master/data/khinkali.json`;

export type RawKhinkaliData = Record<string, unknown> | Array<{ nick?: string; github?: string; name?: string; count?: number; khinkali?: number }>;

export function studentKhinkaliCount(data: RawKhinkaliData | null, student: { github: string; name: string }): number {
  if (!data) return 0;
  const map: unknown =
    (data as { students?: unknown }).students && typeof (data as { students?: unknown }).students === 'object'
      ? (data as { students: unknown }).students
      : data;
  if (Array.isArray(map)) {
    const nickLow = student.github.toLowerCase();
    const nameLow = student.name.toLowerCase();
    const hit = map.find((x: { nick?: string; github?: string; name?: string; count?: number; khinkali?: number }) => {
      const k = String(x?.nick ?? x?.github ?? x?.name ?? '').toLowerCase();
      return k === nickLow || k === nameLow;
    });
    return hit ? Number(hit.count ?? hit.khinkali ?? 0) || 0 : 0;
  }
  if (map && typeof map === 'object') {
    const nickLow = student.github.toLowerCase();
    const nameLow = student.name.toLowerCase();
    const surnameLow = student.name.split(' ')[0]?.toLowerCase() ?? '';
    for (const [k, v] of Object.entries(map as Record<string, unknown>)) {
      const kl = k.toLowerCase();
      if (kl === nickLow || kl === nameLow || kl === surnameLow) {
        return Number(v) || 0;
      }
    }
  }
  return 0;
}

export function totalKhinkaliCount(data: RawKhinkaliData | null, students: Student[] = M3102_STUDENTS): number {
  if (data && typeof (data as { total?: unknown }).total === 'number') {
    return (data as { total: number }).total;
  }
  return students.reduce((sum, s) => sum + studentKhinkaliCount(data, s), 0);
}

const SOURCES = [
  './data/khinkali.json',
  './classic/data/khinkali.json',
  '/data/khinkali.json',
  'https://raw.githubusercontent.com/RedstoneLord/itmo-m3102/master/data/khinkali.json',
];
let loaded: Promise<RawKhinkaliData | null> | undefined;

async function load(): Promise<RawKhinkaliData | null> {
  for (const url of SOURCES) {
    try {
      const response = await fetch(url);
      if (response.ok) return (await response.json()) as RawKhinkaliData;
    } catch {
      // Нет по этому адресу — пробуем следующий
    }
  }
  // Не вышло — в следующий раз попробуем снова
  loaded = undefined;
  return null;
}

/** Счёт хинкалей группы; null — ещё не загружен. Один запрос на страницу и профиль */
export function useKhinkali(): RawKhinkaliData | null {
  const [data, setData] = useState<RawKhinkaliData | null>(null);
  useEffect(() => {
    let alive = true;
    void (loaded ??= load()).then((next) => alive && setData(next));
    return () => {
      alive = false;
    };
  }, []);
  return data;
}
