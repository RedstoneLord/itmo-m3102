import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router';
import { IceRoot } from '../../components/ice/IceRoot';
import { cn } from '../../lib/cn';
import type { LectureNote, Subject } from '../../types/models';
import { classTypeColorVar } from '../schedule/labels';
import { SubjectDrawing } from '../subjects/SubjectDrawing';
import { noteLink } from './LessonHits';
import { LESSONS, lessonRange, percent } from './LessonList';
import { fullTitle } from './noteTopics';
import type { Reading } from './readingStore';
import { stonesOf, type Stone } from './stones';
import styles from './SemesterMap.module.css';

interface SemesterMapProps {
  shelf: { subject: Subject; inside: LectureNote[]; about: ReactNode }[];
  reads: Record<string, Reading>;
  firstSync: string;
  /** Конспект, на котором остановились: его место обведено */
  currentId?: string;
  onSelect: (subjectId: string) => void;
}

/** Ссылка занятия: конспект один — сразу он, несколько — список предмета на этом занятии */
const stoneLink = (stone: Stone, subjectId: string) =>
  stone.notes.length === 1 ? noteLink(stone.notes[0]!.id) : `/materials?s=${subjectId}&n=${encodeURIComponent(stone.label)}`;

/**
 * Семестр на одном экране: строка — предмет, место — номер занятия, поэтому лекции всех предметов стоят друг под другом. Место залито
 * настолько, насколько конспект прочитан, и открывает его одним нажатием; тема — в подсказке. На телефоне вместо карты — список
 * (LectureNotesTab): в 24 места на узком экране не попасть.
 */
export function SemesterMap({ shelf, reads, firstSync, currentId, onSelect }: SemesterMapProps) {
  const rows = shelf.map((row) => ({
    ...row,
    lines: LESSONS.map((group) => ({ ...group, stones: stonesOf(row.inside, group.kind, reads, firstSync) })).filter(({ stones }) => stones.length),
  }));
  const places = Math.max(12, ...rows.flatMap(({ lines }) => lines.flatMap(({ stones }) => stones.map((stone) => stone.to))));

  // IceRoot — ради подсказок набора: одна на все места, переезжает от номера к номеру
  return (
    <IceRoot>
      <ul className={cn('ice-list', styles.map)} data-sheet style={{ '--places': places } as CSSProperties}>
        {rows.map(({ subject, about, lines }) => (
          <li key={subject.id} className={styles.row}>
            <SubjectDrawing subjectId={subject.id} name={subject.name} className={styles.drawing} />
            <div className={styles.about}>
              <button type="button" className="ice-open" onClick={() => onSelect(subject.id)}>
                {subject.name}
              </button>
              {about}
            </div>
            <div className={styles.lines}>
              {lines.map(({ kind, title, type, stones }) => (
                <div key={kind} className={styles.line} style={{ '--type-color': classTypeColorVar(type) } as CSSProperties}>
                  <span aria-hidden>{title}</span>
                  <ol aria-label={`${subject.name}, ${title.toLowerCase()}`}>
                    {stones.map((stone) => (
                      <StoneMark key={stone.from} stone={stone} kind={kind} subject={subject} currentId={currentId} />
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </IceRoot>
  );
}

function StoneMark({ stone, kind, subject, currentId }: { stone: Stone; kind: string; subject: Subject; currentId?: string }) {
  const place = { '--from': stone.from, '--span': stone.to - stone.from + 1, '--done': stone.done >= 0.97 ? 1 : stone.done } as CSSProperties;
  if (!stone.notes.length)
    return (
      <li className={styles.gap} style={place}>
        <span data-ice-tip={`${kind} ${stone.from}: конспекта пока нет`}>{stone.from}</span>
      </li>
    );
  const [first] = stone.notes;
  const name = stone.notes.length === 1 ? fullTitle(first!, subject.name) : `${stone.label.replace('-', '–')}, конспектов: ${stone.notes.length}`;
  const state = [stone.fresh && 'новое', stone.done >= 0.97 ? 'прочитано' : stone.done > 0 && `прочитано ${percent(stone.done)}`].filter(Boolean);
  const text = [name, ...state].join(', ');
  return (
    <li style={place}>
      <Link
        className={cn('ice-above', styles.stone)}
        to={stoneLink(stone, subject.id)}
        aria-label={text}
        data-ice-tip={text}
        data-fresh={stone.fresh || undefined}
        data-current={stone.notes.some((note) => note.id === currentId) || undefined}
      >
        {lessonRange(stone.label)}
      </Link>
    </li>
  );
}
