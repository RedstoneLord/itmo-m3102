import type { LectureNote } from '../../types/models';

/** Заголовки, которые ничего не говорят о теме: «Лекция 3», «Содержание», «Организационная информация», «Литература», просто «Определение» */
const GENERIC =
  /^((лекци[яи]|практик[аи]|семинар|содержание|оглавление|план|разминка|организационн\S*)(\s|$)|(литература|определени[ея]|введение|итоговый тест|тест|вопросы|ответы|задачи)$)/i;

/** Частые TeX-команды в заголовках — знаками; остальные — просто именем (\lim → lim) */
const TEX: Record<string, string> = {
  to: '→',
  infty: '∞',
  in: '∈',
  le: '≤',
  leq: '≤',
  ge: '≥',
  geq: '≥',
  ne: '≠',
  neq: '≠',
  times: '×',
  cdot: '·',
  sum: 'Σ',
  int: '∫',
};

/** Заголовок markdown → читаемый текст: формулы без TeX-разметки, без ** и ` (\mathbb{C} → C, \to → →) */
export function plainHeading(text: string): string {
  return (
    text
      .replace(/\\(?:mathbb|mathrm|mathbf|mathcal|text|operatorname)\{([^}]*)\}/g, '$1')
      // То же без скобок: \mathcal P_2 → P2
      .replace(/\\(?:mathbb|mathrm|mathbf|mathcal|text|operatorname|left|right)(?![a-zA-Z])\s*/g, '')
      .replace(/\\([a-zA-Z]+)/g, (_, name: string) => ` ${TEX[name] ?? name} `)
      .replace(/[${}*_`\\]+/g, '')
      // от «(*)» остались одни скобки
      .replace(/\(\s*\)/g, '')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

/**
 * Темы занятия по заголовкам `##` его markdown-конспектов (как у классической версии из data/lectures.json — но текст конспектов
 * у приложения уже есть, лишний запрос не нужен). Без номеров «1.», без общих слов, без повторов; у PDF тем нет.
 */
export function noteTopics(notes: LectureNote[], limit = 3): string[] {
  const topics: string[] = [];
  for (const note of notes) {
    if (note.contentType !== 'markdown') continue;
    // Блоки кода — мимо: в них `##` бывает комментарием, а не заголовком
    const text = note.content.replace(/^(```|~~~)[\s\S]*?^\1/gm, '');
    for (const match of text.matchAll(/^##\s+(.+)$/gm)) {
      const topic = plainHeading(match[1]!).replace(/^\d+(\.\d+)*\.?\s+/, '');
      if (topic.length < 3 || GENERIC.test(topic) || topics.includes(topic)) continue;
      topics.push(topic);
      if (topics.length >= limit) return topics;
    }
  }
  return topics;
}

/** Как называется занятие: по его первому конспекту, без имени предмета и слов «Лекция 10». Остались одни общие слова — первая тема из текста */
export function lessonTitle(notes: LectureNote[], subjectName = ''): string {
  const topics = noteTopics(notes, 1);
  for (const note of notes) {
    const own = note.title.toLowerCase().startsWith(subjectName.toLowerCase()) ? note.title.slice(subjectName.length) : note.title;
    const title = own
      .replace(/\((?:pdf|docx?|typ|html?)\)$/i, '')
      .replace(/(лекция|практика)\s*\d+(-\d+)?/i, '')
      .replace(/^[\s—–\-.:,]+|[\s—–\-.:,]+$/g, '');
    if (title.length > 2 && !GENERIC.test(title)) return title.charAt(0).toUpperCase() + title.slice(1);
    if (topics[0]) return topics[0];
  }
  return notes[0]?.title ?? '';
}

export interface NoteHeading {
  text: string;
  level: 2 | 3;
}

const headingsOf = new WeakMap<LectureNote, NoteHeading[]>();

/** Все разделы и подразделы конспекта из его markdown — по ним ищут внутри предмета, не открывая конспект */
export function noteHeadings(note: LectureNote): NoteHeading[] {
  let headings = headingsOf.get(note);
  if (!headings) {
    const text = note.contentType === 'markdown' ? note.content.replace(/^(```|~~~)[\s\S]*?^\1/gm, '') : '';
    headings = [...text.matchAll(/^(##|###)\s+(.+)$/gm)].map((match) => ({ text: plainHeading(match[2]!), level: match[1] === '##' ? 2 : 3 }));
    headingsOf.set(note, headings);
  }
  return headings;
}

/** Для сравнения и поиска: без регистра, «ё» и всего, кроме букв и цифр — формула в markdown и на странице записана по-разному */
export const headingKey = (text: string) =>
  text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, '');

export interface LessonHit {
  note: LectureNote;
  headings: NoteHeading[];
}

/** Поиск внутри предмета: каждое слово запроса должно найтись в названии конспекта или в его разделе. Названия — впереди */
export function searchLessons(notes: LectureNote[], query: string): LessonHit[] {
  const words = query.toLowerCase().replace(/ё/g, 'е').split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const has = (text: string) => {
    const plain = text.toLowerCase().replace(/ё/g, 'е');
    return words.every((word) => plain.includes(word));
  };
  const hits = notes.map((note) => ({
    note,
    named: has(`${note.lectureNumber} ${note.title}`),
    headings: noteHeadings(note).filter((heading) => has(heading.text)),
  }));
  return hits
    .filter((hit) => hit.named || hit.headings.length)
    .sort((a, b) => Number(b.named) - Number(a.named))
    .map(({ note, headings }) => ({ note, headings }));
}
