import { SearchX } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '../../components/ui/EmptyState';
import type { LectureNote } from '../../types/models';
import { lessonTitle, noteFormat, type LessonHit } from './noteTopics';
import styles from './LessonHits.module.css';

/** Ссылка на раздел конспекта: место находит сама читалка (useJumpToHeading) */
/** `here` — не к заголовку раздела, а к строке, на которой остановились */
export const noteLink = (id: string, heading?: string, here = false) =>
  `/materials/notes/${id}${heading ? `?at=${encodeURIComponent(heading)}${here ? '&here' : ''}` : ''}`;

interface LessonHitsProps {
  hits: LessonHit[];
  subjectName: (note: LectureNote) => string;
  /** По всем предметам: у названия — предмет, у конспекта — первые совпавшие разделы, иначе один длинный конспект занимает весь экран */
  everywhere?: boolean;
}

const PLACES = 4;

/** Найденное: конспект и под ним разделы, где встретился запрос, — каждый открывает своё место */
export function LessonHits({ hits, subjectName, everywhere = false }: LessonHitsProps) {
  if (!hits.length)
    return <EmptyState compact icon={SearchX} title="Ничего не нашлось" description="Поиск идёт по темам занятий и заголовкам разделов." />;
  return (
    <ul className={styles.hits}>
      {hits.map(({ note, headings }) => (
        <li key={note.id}>
          <Link className={styles.note} to={noteLink(note.id)}>
            {lessonTitle([note], subjectName(note))}
            <small>{[everywhere && subjectName(note), note.lectureNumber, noteFormat(note)].filter(Boolean).join(' · ')}</small>
          </Link>
          {headings.slice(0, everywhere ? PLACES : undefined).map((heading, index) => (
            <Link key={index} className={styles.place} to={noteLink(note.id, heading.text)}>
              {heading.text}
            </Link>
          ))}
        </li>
      ))}
    </ul>
  );
}
