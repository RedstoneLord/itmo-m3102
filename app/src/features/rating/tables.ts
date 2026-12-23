import { M3102_STUDENTS } from '../../data/m3102';

/** Один балл из таблицы: лаба, тест, коллоквиум. `got: null` — ещё не сдано */
export interface Part {
  name: string;
  got: number | null;
  max: number;
  /** Сколько человек группы уже получили за это баллы */
  taken: number;
}

export interface PartGroup {
  name: string;
  parts: Part[];
}

export interface Result {
  login: string;
  /** Итог из таблицы преподавателя: свою формулу не считаем — у каждого она своя и меняется */
  total: number;
  groups: PartGroup[];
}

type Column = { at: number; group: string; name: string; max: number };
type Layout = { person: number; total: number; columns: Column[] };

export interface Table {
  id: 'aisd' | 'dm' | 'op';
  name: string;
  /** Полное название — ссылка на страницу предмета ищется по нему */
  subject: string;
  sheet: string;
  gid: string;
  read: (rows: string[][]) => Layout;
}

/** «11,04» и «9.5» — число; пусто, «-», «?» — нет балла */
export function toNumber(cell: string | undefined): number | null {
  const text = (cell ?? '').trim().replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : null;
}

const lines = (cell: string) => cell.replace(/\s+/g, ' ').trim();

/** Строка заголовков — та, где есть это слово: сверху преподаватели дописывают свои строки */
function headOf(rows: string[][], word: string): number {
  const at = rows.findIndex((row) => row.some((cell) => lines(cell) === word));
  if (at < 0) throw new Error('таблица устроена иначе, чем раньше');
  return at;
}

const find = (head: string[], word: string) => {
  const at = head.findIndex((cell) => lines(cell) === word);
  if (at < 0) throw new Error('таблица устроена иначе, чем раньше');
  return at;
};

/** Строки «Лаба», «Тест» — по началу заголовка; остаток заголовка в скобках — тема */
const KINDS: [RegExp, string, (hit: RegExpExecArray) => string][] = [
  [/^ЛР\s*(\d+)\s*\(?([^)]*)\)?$/, 'Лабы', ([, number, about]) => `Лаба ${number}${about ? `, ${about}` : ''}`],
  [/^Т\s*(\d+)\s*\(?([^)]*)\)?$/, 'Тесты', ([, number, about]) => `Тест ${number}${about ? `, ${about.toLowerCase()}` : ''}`],
  [/^коллок\s*(\d+)\s*\(?([^)]*)\)?$/i, 'Коллоквиумы', ([, number, about]) => `Коллоквиум ${number}${about ? `, ${about}` : ''}`],
  [/^Лайвкодинг\s*(\d*)$/i, 'Коллоквиумы', () => 'Лайвкодинг'],
  [/^HW\s*(\d+)$/, 'Домашние', ([, number]) => `Домашнее задание ${number}`],
  [/^Test\s*(\d+)$/, 'Тесты', ([, number]) => `Тест ${number}`],
  [/^Min\s*(\d+)$/, 'Теормин', ([, number]) => `Теормин ${number}`],
  [/^Pr$/, 'Посещение', () => 'Практики'],
  [/^Lec$/, 'Посещение', () => 'Лекции'],
];

/** Столбцы между именем и итогом, у которых есть максимум */
function columnsOf(head: string[], max: string[], from: number, to: number): Column[] {
  const columns: Column[] = [];
  for (let at = from; at < to; at++) {
    const title = lines(head[at] ?? '');
    const best = toNumber(max[at]) ?? 0;
    for (const [pattern, group, name] of KINDS) {
      const hit = pattern.exec(title);
      if (hit && best > 0) columns.push({ at, group, name: name(hit), max: best });
    }
  }
  return columns;
}

export const TABLES: Table[] = [
  {
    id: 'aisd',
    name: 'АиСД',
    subject: 'Алгоритмы и структуры данных',
    sheet: '1hzJyFu29DUrB5FA7gqZY8xj-JyFU1SKV2E8JdSXmV2c',
    gid: '1912560175',
    read(rows) {
      const at = headOf(rows, 'ФИО');
      const head = rows[at]!;
      const [person, total] = [find(head, 'ФИО'), find(head, 'Итого')];
      return { person, total, columns: columnsOf(head, rows[at + 1] ?? [], person + 1, total) };
    },
  },
  {
    id: 'dm',
    name: 'Дискретка',
    subject: 'Дискретная математика',
    sheet: '1gzH2yBrODow3tmHrKxrl772WGJGV6vkRI2c99XTfKag',
    gid: '499068140',
    read(rows) {
      const at = headOf(rows, 'HW 1');
      const head = rows[at]!;
      const total = find(head, 'Total');
      return { person: find(head, 'Name'), total, columns: columnsOf(head, rows[at - 1] ?? [], 0, total) };
    },
  },
  {
    id: 'op',
    name: 'ОП',
    subject: 'Основы программирования',
    sheet: '1RPnkkIYz1yWKvegiurVcmc-UIvRXBZZ7OqjRtw_gI9E',
    gid: '485478744',
    read(rows) {
      const at = headOf(rows, 'ФИО');
      const head = rows[at]!;
      // У лабы пять столбцов: замечания «-», «+», D, полный балл и сам балл под номером лабы. Полный балл стоит в заголовке
      const labs = head.flatMap((cell, index): Column[] => {
        const max = toNumber(head[index - 1]);
        return /^\d$/.test(cell.trim()) && max ? [{ at: index, group: 'Лабы', name: `Лаба ${cell.trim()}`, max }] : [];
      });
      return {
        person: find(head, 'ФИО'),
        total: find(head, 'Итог'),
        columns: [...labs, { at: find(head, 'Live'), group: 'Лайвкодинг', name: 'Лайвкодинг', max: 10 }],
      };
    },
  },
];

export const tableUrl = ({ sheet, gid }: Table) => `https://docs.google.com/spreadsheets/d/${sheet}/edit?gid=${gid}#gid=${gid}`;
export const csvUrl = ({ sheet, gid }: Table) => `https://docs.google.com/spreadsheets/d/${sheet}/export?format=csv&gid=${gid}`;

/** CSV с кавычками и переносами строк внутри ячеек («Т1⏎Интро») */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i]!;
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') cell += text[++i]!;
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ',' || char === '\n') {
      rows.at(-1)!.push(cell);
      cell = '';
      if (char === '\n') rows.push([]);
    } else if (char !== '\r') cell += char;
  }
  rows.at(-1)!.push(cell);
  return rows;
}

const plain = (name: string) => name.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();

/** Строки нашей группы. Ищем по ФИО: номера ИСУ из таблиц сайт не берёт и не показывает */
export function readTable(table: Table, text: string): Result[] {
  const rows = parseCsv(text);
  const { person, total, columns } = table.read(rows);
  const byName = new Map(rows.map((row) => [plain(row[person] ?? ''), row]));
  const ours = M3102_STUDENTS.flatMap((student) => {
    const row = byName.get(plain(student.name));
    return row ? [{ login: student.github, row }] : [];
  });
  if (!ours.length) throw new Error('таблица без нашей группы');
  const taken = new Map(columns.map(({ at }) => [at, ours.filter(({ row }) => (toNumber(row[at]) ?? 0) > 0).length]));
  const names = [...new Set(columns.map(({ group }) => group))];
  return ours.map(({ login, row }) => ({
    login,
    total: toNumber(row[total]) ?? 0,
    groups: names.map((name) => ({
      name,
      parts: columns
        .filter(({ group }) => group === name)
        .map(({ at, name: part, max }) => ({ name: part, max, taken: taken.get(at)!, got: toNumber(row[at]) || null })),
    })),
  }));
}

/** Шкала ИТМО: с какого балла начинается оценка */
export const LETTERS = [
  { letter: 'E', from: 60 },
  { letter: 'D', from: 68 },
  { letter: 'C', from: 74.1 },
  { letter: 'B', from: 84 },
  { letter: 'A', from: 90.1 },
] as const;

export const letterOf = (total: number) => LETTERS.filter(({ from }) => total >= from).at(-1)?.letter;
export const nextLetter = (total: number) => LETTERS.find(({ from }) => total < from);

/** Что у группы уже есть, а у человека ещё нет: сначала то, что сдали почти все */
export function missing(result: Result, people: number): Part[] {
  return result.groups
    .flatMap(({ parts }) => parts)
    .filter(({ got, taken }) => got === null && taken >= people / 3)
    .sort((a, b) => b.taken - a.taken);
}

/** Среднее по предметам, где человек есть */
export function average(tables: Result[][]): Result[] {
  return M3102_STUDENTS.flatMap(({ github: login }) => {
    const own = tables.flatMap((table) => table.filter((item) => item.login === login));
    return own.length ? [{ login, total: own.reduce((sum, { total }) => sum + total, 0) / own.length, groups: [] }] : [];
  });
}

/** Место с учётом равных баллов: у двоих с одинаковым итогом место одно */
export const placeOf = (results: Result[], login: string) => {
  const own = results.find((item) => item.login === login);
  return own ? 1 + results.filter(({ total }) => total > own.total).length : 0;
};

export const points = (value: number) => value.toLocaleString('ru-RU', { maximumFractionDigits: 1 });
