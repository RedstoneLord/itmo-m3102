import { Check } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { rowClass } from '../../components/ui/List';
import { Section } from '../../components/ui/Section';
import { SegmentedControl, type SegmentedOption } from '../../components/ui/SegmentedControl';
import { cn } from '../../lib/cn';
import type { ClassType, LectureNote } from '../../types/models';
import { classTypeColorVar } from '../schedule/labels';
import { parseLessonLabel, type LessonKind } from '../schedule/lessons';
import { useLectureNotesStore } from './lectureNotesStore';
import { noteLink } from './LessonHits';
import { lessonParts, lessonTitle, newTopics, noteFormat, type LessonPart } from './noteTopics';
import { firstSyncOf, isRead, noteNews, useReadingStore } from './readingStore';
import styles from './LessonList.module.css';

const LESSONS: { kind: LessonKind; title: string; type: ClassType }[] = [
  { kind: 'Лекция', title: 'Лекции', type: 'lecture' },
  { kind: 'Практика', title: 'Практики', type: 'practice' },
];

/** «Лекция 11-12» → «11–12» */
export const lessonRange = (label: string) => label.replace(/^\D+/, '').replace('-', '–');

/** Текст последней лекции, а у предмета без лекций — последней практики */
export function latestLesson(notes: LectureNote[]): LectureNote | undefined {
  const byKind = LESSONS.map(({ kind }) =>
    notes
      .flatMap((note) => {
        const lesson = parseLessonLabel(note.lectureNumber);
        return lesson?.kind === kind ? [{ note, to: lesson.to, file: note.contentType !== 'markdown' }] : [];
      })
      .sort((a, b) => b.to - a.to || Number(a.file) - Number(b.file)),
  );
  return (byKind[0]![0] ?? byKind[1]![0])?.note;
}

const percent = (done: number) => `${Math.max(1, Math.round(done * 100))} %`;

export const Progress = ({ done }: { done: number }) => (
  <span className={styles.progress}>
    <i style={{ '--done': done } as CSSProperties} />
    {percent(done)}
  </span>
);

const NEWS = { new: 'Новый', updated: 'Обновлён' };

/** «Новый» — ещё не открывали, «Обновлён» — дописали после чтения */
export function Freshness({ note }: { note: LectureNote }) {
  const reading = useReadingStore((state) => state.reads[note.id]);
  const firstSync = useLectureNotesStore((state) => firstSyncOf(state.lectureNotes));
  const news = noteNews(note, reading, firstSync);
  return news ? (
    <span className="ice-tag" data-ice-tone="info">
      {NEWS[news]}
    </span>
  ) : null;
}

/**
 * Строка — один конспект: название, под ним разделы — тему находят глазами, не открывая. Нажатие открывает текст,
 * тот же конспект в PDF — отдельной кнопкой справа. Там же — только то, что отличает строку: новое, сколько прочитано.
 */
function NoteRow({ part, number, more, subjectName }: { part: LessonPart; number?: string; more?: boolean; subjectName?: string }) {
  const { note, copies } = part;
  const reading = useReadingStore((state) => state.reads[note.id]);
  const firstSync = useLectureNotesStore((state) => firstSyncOf(state.lectureNotes));
  const news = noteNews(note, reading, firstSync);
  const title = lessonTitle([note], subjectName);
  const topics = newTopics(note, title);
  const format = noteFormat(note);
  const read = isRead(reading);
  const started = note.contentType === 'markdown' && reading && !read;
  const state = [news && NEWS[news].toLowerCase(), read && 'прочитан', started && `прочитано ${percent(reading.done)}`];
  return (
    <li className={cn(rowClass, styles.row, more && styles.more)}>
      {number !== undefined && <b className={styles.number}>{!more && number}</b>}
      <Link
        className="ice-open"
        to={noteLink(note.id)}
        aria-label={[number ? `${note.lectureNumber}. ${title}` : title, format, ...state].filter(Boolean).join(', ')}
      >
        <span>
          <strong>{title}</strong>
          {topics.length > 0 && <small>{topics.join(' · ')}</small>}
        </span>
      </Link>
      {(news || started || read || format || copies.length > 0) && (
        <span className={styles.side}>
          <Freshness note={note} />
          {started ? <Progress done={reading.done} /> : read && <LiveIcon icon={Check} size={16} className={styles.read} />}
          {format && <span className={styles.format}>{format}</span>}
          {copies.map((copy) => (
            <Link key={copy.id} className={cn('ice-above', styles.format)} to={noteLink(copy.id)} aria-label={`${noteFormat(copy)}: ${title}`}>
              {noteFormat(copy)}
            </Link>
          ))}
        </span>
      )}
    </li>
  );
}

type Shown = 'lecture' | 'practice' | 'other';

interface LessonListProps {
  notes: LectureNote[];
  /** В теме занятия имя предмета лишнее */
  subjectName?: string;
  /** Что ещё есть по предмету — блоками под папками без номера */
  children?: ReactNode;
}

/**
 * Оглавление предмета: лекции по порядку слева, практики и остальное справа. Папок нет — всё, что в них лежит, видно сразу.
 * Цвет номера — цвет вида пары, как в расписании. На телефоне это один столбец в десятки строк, поэтому там — по одному виду,
 * выбранный помнит адрес (?v=).
 */
export function LessonList({ notes, subjectName, children }: LessonListProps) {
  const [params, setParams] = useSearchParams();
  const folders = [...new Set(notes.map((note) => note.lectureNumber))];
  const rows = (folder: string, numbered: boolean) =>
    lessonParts(notes.filter((note) => note.lectureNumber === folder)).map((part, index) => (
      <NoteRow
        key={part.note.id}
        part={part}
        number={numbered ? lessonRange(folder) : undefined}
        more={numbered && index > 0}
        subjectName={subjectName}
      />
    ));
  const list = (items: ReactNode) => (
    <ul className={cn('ice-list', styles.lessons)} data-tall>
      {items}
    </ul>
  );

  const groups = LESSONS.map((group) => ({ ...group, folders: folders.filter((folder) => parseLessonLabel(folder)?.kind === group.kind) })).filter(
    (group) => group.folders.length,
  );
  const other = folders.filter((folder) => !parseLessonLabel(folder));
  const options: SegmentedOption<Shown>[] = [
    ...groups.map((group) => ({ value: group.type as Shown, label: `${group.title} ${group.folders.length}` })),
    ...(other.length || children ? [{ value: 'other' as const, label: 'Остальное' }] : []),
  ];
  const shown = options.find((option) => option.value === params.get('v'))?.value ?? options[0]?.value;
  const show = (value: Shown) =>
    setParams(
      (before) => {
        before.set('v', value);
        return before;
      },
      { replace: true },
    );

  return (
    <>
      {options.length > 1 && (
        <div className={styles.switch}>
          <SegmentedControl label="Что показать" options={options} value={shown!} onChange={show} />
        </div>
      )}
      <div className={styles.columns} data-shown={shown}>
        {groups.map((group) => (
          <Section
            key={group.kind}
            title={group.title}
            meta={group.folders.length}
            className={styles[group.type]}
            style={
              {
                '--type-color': classTypeColorVar(group.type),
                '--digits': Math.max(...group.folders.map((folder) => lessonRange(folder).length)),
              } as CSSProperties
            }
          >
            {list(group.folders.map((folder) => rows(folder, true)))}
          </Section>
        ))}
        {(other.length > 0 || children) && (
          <div className={styles.other}>
            {other.map((folder) => (
              <Section key={folder} title={folder || 'Без папки'}>
                {list(rows(folder, false))}
              </Section>
            ))}
            {children}
          </div>
        )}
      </div>
    </>
  );
}
