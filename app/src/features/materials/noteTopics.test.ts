import { describe, expect, it } from 'vitest';
import type { LectureNote } from '../../types/models';
import { bodyOf, fullTitle, headingKey, lessonParts, lessonTitle, noteHeadings, noteTopics, plainHeading, searchLessons } from './noteTopics';

const note = (content: string, contentType: LectureNote['contentType'] = 'markdown') => ({ content, contentType }) as LectureNote;

it('темы — заголовки ## без номеров, общих слов и повторов; у PDF тем нет', () => {
  const notes = [
    note('# Лекция 2\n## Содержание\n## 1. Поле $\\mathbb{C}$\n### мелкое\n## 2. **Модуль** и аргумент\n```\n## не заголовок?\n```'),
    note('## 1. Поле $\\mathbb{C}$\n## Формула Муавра\n## Корни'),
    note('## Из PDF', 'pdf'),
  ];
  expect(noteTopics(notes)).toEqual(['Поле C', 'Модуль и аргумент', 'Формула Муавра']);
  expect(noteTopics([note('## Лекция 3'), note('## Практика')])).toEqual([]);
  const generic = ['Литература', 'Определение', 'Организационная информация', 'Итоговый тест', 'Определение матрицы'];
  expect(noteTopics([note(generic.map((heading) => `## ${heading}`).join('\n'))])).toEqual(['Определение матрицы']);
});

it('заголовок с формулой читается обычным текстом', () => {
  expect(plainHeading('Предел $\\lim_{n \\to \\infty} a_n$')).toBe('Предел lim n → ∞ an');
  expect(plainHeading('Нормы и углы в $\\mathcal P_2(\\mathbb R)$')).toBe('Нормы и углы в P2(R)');
});

describe('lessonTitle', () => {
  const named = (title: string, content = '') => ({ title, content, contentType: 'markdown' }) as LectureNote;

  it('тема — из названия конспекта, без имени предмета и формата файла', () => {
    expect(lessonTitle([named('Линейная алгебра Основные алгебраические структуры')], 'Линейная алгебра')).toBe('Основные алгебраические структуры');
    expect(lessonTitle([{ ...named('Рекурсия (PDF)'), contentType: 'pdf' }], 'АиСД')).toBe('Рекурсия');
    expect(lessonTitle([named('Массивы и указатели'), named('Структуры')])).toBe('Массивы и указатели');
  });

  it('у файла нет запятых, а внутри тот же заголовок с ними — берётся он; о другом — остаётся имя файла', () => {
    const file = 'Предел непрерывность и дифференцируемость функций нескольких переменных';
    const own = 'Предел, непрерывность и дифференцируемость функций нескольких переменных';
    const lecture = { ...named(file, `# ${own}\n\n## Раздел\n`), lectureNumber: 'Лекция 22' };
    expect(fullTitle(lecture)).toBe(`Лекция 22. ${own}`);
    // Название уже стоит над текстом — второй раз не нужно
    expect(bodyOf(lecture)).toBe('## Раздел\n');
    const other = named('Множества и операции над ними', '# Теория множеств и отображения\n');
    expect(lessonTitle([other])).toBe('Множества и операции над ними');
    expect(bodyOf(other)).toBe(other.content);
    expect(lessonTitle([named('Локальные экстремумы и пространство Rn', '# Локальные экстремумы и пространство $\\mathbb{R}^n$')])).toBe(
      'Локальные экстремумы и пространство Rⁿ',
    );
    expect(lessonTitle([named('Функции Отображения и образ', '# Функции\n')])).toBe('Функции. Отображения и образ');
    expect(lessonTitle([named('Пирамидальные сортировки и кучи', '# Пирамидальные сортировки\n')])).toBe('Пирамидальные сортировки и кучи');
  });

  it('в названии только «Лекция 10» — первая тема из текста, а без неё название как есть', () => {
    expect(lessonTitle([named('Линейная алгебра — Лекция 10', '## Перестановки\n')], 'Линейная алгебра')).toBe('Перестановки');
    expect(lessonTitle([named('Лекция 10')])).toBe('Лекция 10');
  });
});

it('PDF того же конспекта — копия, а с лишним словом в названии — отдельный', () => {
  const file = (title: string, contentType: LectureNote['contentType'], content = '') => ({ title, content, contentType }) as LectureNote;
  const parts = lessonParts([
    file('Поле комплексных чисел', 'markdown'),
    file('Отображения и числа', 'markdown', '# Отображения. Множество натуральных чисел'),
    file('Поле комплексных чисел (PDF)', 'pdf'),
    file('Поле комплексных чисел (углуб) (PDF)', 'pdf'),
    file('Множество натуральных чисел (PDF)', 'pdf'),
  ]);
  expect(parts.map(({ note: main, copies }) => [main.title, copies.map((copy) => copy.title)])).toEqual([
    ['Поле комплексных чисел', ['Поле комплексных чисел (PDF)']],
    ['Отображения и числа', ['Множество натуральных чисел (PDF)']],
    ['Поле комплексных чисел (углуб) (PDF)', []],
  ]);
});

describe('поиск внутри предмета', () => {
  const lesson = (lectureNumber: string, title: string, content: string) =>
    ({ id: title, lectureNumber, title, content, contentType: 'markdown' }) as LectureNote;
  const notes = [
    lesson('Лекция 5', 'Отношение порядка', '## Частичный порядок\n### Строгий порядок\n```\n## код\n```\n## Счётность $\\mathbb{N}$'),
    lesson('Лекция 7', 'Счётность', '## Теорема Кантора'),
  ];

  it('разделы и подразделы без блоков кода', () => {
    expect(noteHeadings(notes[0]!)).toEqual([
      { text: 'Частичный порядок', level: 2 },
      { text: 'Строгий порядок', level: 3 },
      { text: 'Счётность N', level: 2 },
    ]);
  });

  it('находит по названию и по разделу, «ё» и регистр не важны; название — впереди', () => {
    const hits = searchLessons(notes, 'СЧЕТНОСТЬ');
    expect(hits.map((hit) => [hit.note.title, hit.headings.map((heading) => heading.text)])).toEqual([
      ['Счётность', []],
      ['Отношение порядка', ['Счётность N']],
    ]);
    expect(searchLessons(notes, 'кантор теорема')[0]?.headings[0]?.text).toBe('Теорема Кантора');
    expect(searchLessons(notes, 'лекция 7')).toHaveLength(1);
    expect(searchLessons(notes, '  ')).toEqual([]);
    expect(searchLessons(notes, 'интеграл')).toEqual([]);
  });

  it('один и тот же заголовок в markdown и на странице — одинаковый ключ', () => {
    expect(headingKey(plainHeading('Поле $\\mathbb{C}$: счётное?'))).toBe(headingKey('Поле C : счетное'));
  });
});
