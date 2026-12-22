import { Bookmark, BookmarkCheck, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '../../components/ui/EmptyState';
import { IconButton } from '../../components/ui/IconButton';
import { List, rowClass } from '../../components/ui/List';
import { cn } from '../../lib/cn';
import { useOptionalSubjectName } from '../subjects/subjectsStore';
import type { LectureNote } from '../../types/models';
import { useLectureNotesStore } from './lectureNotesStore';
import { useMarksStore, type NoteMark } from './marksStore';
import styles from './BookmarksTab.module.css';

/**
 * «Материалы → Закладки»: все закладки и пометки из всех конспектов на одной странице, как у классической версии.
 * Пометка ведёт прямо к своему месту в конспекте (`?mark=<id>`, прокручивает useJumpToMark в NoteMarks.tsx).
 */
export function BookmarksTab() {
  const notes = useLectureNotesStore((state) => state.lectureNotes);
  const bookmarks = useMarksStore((state) => state.bookmarks);
  const marks = useMarksStore((state) => state.marks);
  // Сначала — где что-то делали недавно: закладка или последняя пометка
  const touched = (note: LectureNote) =>
    [bookmarks[note.id] ?? '', ...marks.filter((mark) => mark.noteId === note.id).map((mark) => mark.at)].sort().at(-1) ?? '';
  const marked = notes
    .filter((note) => bookmarks[note.id] || marks.some((mark) => mark.noteId === note.id))
    .sort((a, b) => touched(b).localeCompare(touched(a)));

  if (!marked.length) {
    return (
      <EmptyState
        icon={Bookmark}
        title="Закладок пока нет"
        description="В конспекте нажмите на закладку рядом с заголовком или выделите текст и нажмите «Пометить» — всё соберётся здесь."
      />
    );
  }
  return (
    <List tall sheet>
      {marked.map((note) => (
        <NoteMarks key={note.id} note={note} bookmarked={Boolean(bookmarks[note.id])} marks={marks.filter((mark) => mark.noteId === note.id)} />
      ))}
    </List>
  );
}

/** Конспект и под ним пометки — подчёркнутые маркером, как в самом тексте */
function NoteMarks({ note, bookmarked, marks }: { note: LectureNote; bookmarked: boolean; marks: NoteMark[] }) {
  const subject = useOptionalSubjectName(note.subjectId);
  const removeMark = useMarksStore((state) => state.removeMark);
  const toggleBookmark = useMarksStore((state) => state.toggleBookmark);
  return (
    <li className={cn(rowClass, styles.note)}>
      <Link to={`/materials/notes/${note.id}`} className="ice-open">
        <span>
          <strong>{note.title}</strong>
          <small>{[subject, note.lectureNumber].filter(Boolean).join(' · ')}</small>
        </span>
      </Link>
      {bookmarked && (
        <IconButton className="ice-above" icon={BookmarkCheck} label="Убрать из закладок" size="sm" onClick={() => toggleBookmark(note.id)} />
      )}
      {marks.length > 0 && (
        <ul className={cn('ice-above', styles.marks)}>
          {marks.map((mark) => (
            <li key={mark.id}>
              <Link to={`/materials/notes/${note.id}?mark=${mark.id}`}>
                <mark>{mark.text}</mark>
              </Link>
              <IconButton icon={Trash2} label="Удалить пометку" size="sm" onClick={() => removeMark(mark.id)} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
