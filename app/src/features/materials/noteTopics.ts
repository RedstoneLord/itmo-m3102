import type { LectureNote } from '../../types/models';

/** Заголовки, которые ничего не говорят о теме: «Лекция 3», «Содержание», «Организационная информация», «Литература», просто «Определение» */
const GENERIC =
  /^((лекци[яи]|практик[аи]|семинар|содержание|оглавление|план|разминка|организационн\S*)(\s|$)|(литература|определени[ея]|введение|итоги|итоговый тест|тест|вопросы|ответы|задачи|вопросы для самопроверки|чтение к следующей паре)$)/i;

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
  iff: '⇔',
  Rightarrow: '⇒',
  Leftarrow: '⇐',
  subseteq: '⊆',
  notin: '∉',
  varnothing: '∅',
  emptyset: '∅',
  sim: '~',
  mid: '|',
  dots: '…',
  sqrt: '√',
  triangle: '△',
  overline: '',
  mathbin: '',
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  Delta: 'Δ',
  epsilon: 'ε',
  varepsilon: 'ε',
  theta: 'θ',
  Theta: 'Θ',
  lambda: 'λ',
  mu: 'μ',
  pi: 'π',
  sigma: 'σ',
  varphi: 'φ',
  omega: 'ω',
  Omega: 'Ω',
};

const SUPERSCRIPT: Record<string, string> = { n: 'ⁿ', 2: '²', 3: '³' };

/** Заголовок markdown → читаемый текст: формулы без TeX-разметки, без ** и ` (\mathbb{C} → C, \to → →) */
export function plainHeading(text: string): string {
  return (
    text
      .replace(/\\(?:mathbb|mathrm|mathbf|mathcal|text|operatorname)\{([^}]*)\}/g, '$1')
      // То же без скобок: \mathcal P_2 → P2
      .replace(/\\(?:mathbb|mathrm|mathbf|mathcal|text|operatorname|left|right)(?![a-zA-Z])\s*/g, '')
      .replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2')
      .replace(/\\([a-zA-Z]+)/g, (_, name: string) => ` ${TEX[name] ?? name} `)
      .replace(/\^\{?([n23])\}?/g, (_, power: string) => SUPERSCRIPT[power]!)
      .replace(/[${}*_`\\]+/g, '')
      // знаки стояли отдельно от скобок: N( ε ) → N(ε)
      .replace(/\(\s+/g, '(')
      .replace(/\s+(?=[),:])/g, '')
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

/** Первый заголовок конспекта: `# …` до первого раздела */
const ownHeading = (note: LectureNote) =>
  note.contentType === 'markdown' ? plainHeading(/^\uFEFF?\s*#\s+(.+)$/m.exec(note.content.slice(0, 600))?.[1] ?? '') : '';

/** Без формата файла, имени предмета и слов «Лекция 10» */
function bareName(title: string, subjectName: string): string {
  const own = title.toLowerCase().startsWith(subjectName.toLowerCase()) ? title.slice(subjectName.length) : title;
  return own
    .replace(/\((?:pdf|docx?|typ|html?)\)$/i, '')
    .replace(/(лекция|практика)\s*\d+(-\d+)?/i, '')
    .replace(/^[\s—–\-.:,]+|[\s—–\-.:,]+$/g, '')
    .replace(/(\S)\(/g, '$1 (');
}

/** Слова, которые есть у файла, но ничего не говорят о теме */
const EMPTY_WORDS = /^(markdown|конспект)/;

/** Основы слов — сравнить названия с разными окончаниями: «монотонные функции» и «свойства монотонных функций» */
const stemsOf = (title: string) =>
  (
    title
      .toLowerCase()
      .replace(/ё/g, 'е')
      .match(/[\p{L}\p{N}]+/gu) ?? []
  )
    .filter((word) => word.length > 2 || /\d/.test(word))
    .filter((word) => !EMPTY_WORDS.test(word))
    .map((word) => word.slice(0, word.length > 6 ? 5 : 4));

/**
 * Название конспекта для людей. Файлы группа называет без знаков препинания («Предел непрерывность и дифференцируемость»),
 * а внутри у конспекта тот же заголовок с запятыми — берём его, если он о том же. Заголовок внутри короче и с него
 * начинается имя файла («Функции Отображения…») — между ними ставим точку. Иначе — имя файла как есть.
 */
export function noteName(note: LectureNote, subjectName = ''): string {
  const file = bareName(note.title, subjectName);
  const own = bareName(ownHeading(note), subjectName);
  let name = file;
  if (own) {
    const words = stemsOf(file);
    const inside = new Set(stemsOf(own));
    if (words.length && words.filter((word) => inside.has(word)).length >= words.length * 0.8) name = own;
    else if (file.toLowerCase().startsWith(`${own.toLowerCase()} `) && /^\p{Lu}/u.test(file.slice(own.length + 1)))
      name = `${own}. ${file.slice(own.length + 1)}`;
  }
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** Как называется занятие: по его первому конспекту. Остались одни общие слова — первая тема из текста */
export function lessonTitle(notes: LectureNote[], subjectName = ''): string {
  for (const note of notes) {
    const name = noteName(note, subjectName);
    if (name.length > 2 && (!GENERIC.test(name) || stemsOf(name).length > 2)) return name;
    const [topic] = noteTopics([note], 1);
    if (topic) return topic;
  }
  return notes[0]?.title ?? '';
}

/** «Лекция 22. Предел, непрерывность…»; у папок без номера («Тесты», «Семинары») приставку не пишем — дублирует название */
export function fullTitle(note: LectureNote, subjectName = ''): string {
  const name = lessonTitle([note], subjectName);
  return note.lectureNumber && /\d/.test(note.lectureNumber) && name !== note.lectureNumber
    ? `${note.lectureNumber.replace('-', '–')}. ${name}`
    : name;
}

/** Текст без первого заголовка, если он повторяет название: оно и так стоит над текстом */
export function bodyOf(note: LectureNote, subjectName = ''): string {
  const own = bareName(ownHeading(note), subjectName).toLowerCase();
  return own === noteName(note, subjectName).toLowerCase() ? note.content.replace(/^\uFEFF?\s*#\s+.+(\r?\n)*/, '') : note.content;
}

/** Разделы, которые добавляют что-то к названию: «Производная композиции» под «Производная композиции и обратной функции» — повтор */
export function newTopics(note: LectureNote, title: string, limit = 6): string[] {
  const known = new Set(stemsOf(title));
  return noteTopics([note], limit * 2)
    .filter((topic) => !stemsOf(topic).every((word) => known.has(word)))
    .slice(0, limit);
}

export interface LessonPart {
  note: LectureNote;
  /** Тот же конспект другим файлом: PDF, исходник */
  copies: LectureNote[];
}

/** Конспекты одной папки: файл, все слова названия которого есть у текстового конспекта, — его копия, а не ещё один конспект */
export function lessonParts(notes: LectureNote[]): LessonPart[] {
  const parts: LessonPart[] = notes.filter((note) => note.contentType === 'markdown').map((note) => ({ note, copies: [] }));
  const texts = parts
    .map((part) => ({ part, words: new Set(stemsOf(`${part.note.title} ${ownHeading(part.note)}`)) }))
    .sort((a, b) => a.words.size - b.words.size);
  for (const file of notes) {
    if (file.contentType === 'markdown') continue;
    const words = stemsOf(bareName(file.title, ''));
    const twin = words.length > 0 && texts.find((text) => words.every((word) => text.words.has(word)));
    if (twin) twin.part.copies.push(file);
    else parts.push({ note: file, copies: [] });
  }
  return parts;
}

/** Формат файла словом: PDF, DOCX. У текста и своих ссылок — пусто */
export const noteFormat = (note: LectureNote) =>
  note.contentType === 'markdown' ? '' : (/\.(\w+)$/.exec(note.sourceRef ?? '')?.[1] ?? (note.contentType === 'pdf' ? 'pdf' : '')).toUpperCase();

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

/** Для сравнения и поиска: без регистра, «ё», степеней и всего, кроме букв и цифр — формула в markdown и на странице записана по-разному */
export const headingKey = (text: string) =>
  text
    .normalize('NFKC')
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
