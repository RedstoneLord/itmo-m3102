import { SearchX } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '../../components/ui/EmptyState';
import { lessonTitle, type LessonHit } from './noteTopics';
import styles from './LessonHits.module.css';

/** Ссылка на раздел конспекта: место находит сама читалка (useJumpToHeading) */
export const noteLink = (id: string, heading?: string) => `/materials/notes/${id}${heading ? `?at=${encodeURIComponent(heading)}` : ''}`;

/** Найденное в предмете: конспект и под ним разделы, где встретился запрос, — каждый открывает своё место */
export function LessonHits({ hits, subjectName }: { hits: LessonHit[]; subjectName?: string }) {
  if (!hits.length)
    return <EmptyState compact icon={SearchX} title="Ничего не нашлось" description="Поиск идёт по темам занятий и заголовкам разделов." />;
  return (
    <ul className={styles.hits}>
      {hits.map(({ note, headings }) => (
        <li key={note.id}>
          <Link className={styles.note} to={noteLink(note.id)}>
            {lessonTitle([note], subjectName)}
            <small>{note.lectureNumber}</small>
          </Link>
          {headings.map((heading, index) => (
            <Link key={index} className={styles.place} to={noteLink(note.id, heading.text)}>
              {heading.text}
            </Link>
          ))}
        </li>
      ))}
    </ul>
  );
}
