import { AnimatePresence, motion } from 'framer-motion';
import { Ellipsis, Pencil, Plus, Trash } from 'lucide-react';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { ConfirmDeleteModal, useConfirmDelete } from '../../components/ui/ConfirmDeleteModal';
import { DropdownItem, DropdownMenu, DropdownSeparator } from '../../components/ui/DropdownMenu';
import { IconButton } from '../../components/ui/IconButton';
import { cn } from '../../lib/cn';
import { formatDayLabel } from '../../lib/dates';
import { SPRING_SMOOTH } from '../../lib/motion';
import type { ISODate, Note } from '../../types/models';
import { SubjectScene } from '../subjects/SubjectScene';
import { useOptionalSubjectName } from '../subjects/subjectsStore';
import { noteLines } from './noteText';
import { useNotesStore } from './notesStore';
import paper from './paper.module.css';
import styles from './NoteSheets.module.css';

interface NoteSheetsProps {
  notes: Note[];
  today: ISODate;
  onEdit: (note: Note) => void;
  onAdd: () => void;
  /** Подписать предмет — где заметки разных предметов вперемешку */
  showSubject?: boolean;
}

/** Заметки как листы на столе: видно, что написано, а не только заголовок. Первый лист — чистый. */
export function NoteSheets({ notes, today, onEdit, onAdd, showSubject = false }: NoteSheetsProps) {
  const deleteNote = useNotesStore((state) => state.deleteNote);
  const confirmDelete = useConfirmDelete<Note>();
  return (
    <>
      <ul className={styles.desk}>
        <li>
          <button type="button" className={styles.blank} onClick={onAdd} data-note-blank>
            <LiveIcon icon={Plus} size={22} />
            Новая заметка
          </button>
        </li>
        <AnimatePresence initial={false} mode="popLayout">
          {notes.map((note) => (
            <NoteSheet key={note.id} note={note} today={today} onEdit={onEdit} onDelete={confirmDelete.request} showSubject={showSubject} />
          ))}
        </AnimatePresence>
      </ul>
      <ConfirmDeleteModal
        open={confirmDelete.target !== null}
        title={confirmDelete.target?.title ?? ''}
        onCancel={confirmDelete.cancel}
        onConfirm={() => {
          if (confirmDelete.target) deleteNote(confirmDelete.target.id);
          confirmDelete.cancel();
        }}
      />
    </>
  );
}

interface NoteSheetProps {
  note: Note;
  today: ISODate;
  onEdit: (note: Note) => void;
  onDelete: (note: Note) => void;
  showSubject: boolean;
  ref?: React.Ref<HTMLLIElement>;
}

function NoteSheet({ note, today, onEdit, onDelete, showSubject, ref }: NoteSheetProps) {
  const subjectName = useOptionalSubjectName(note.subjectId);
  return (
    <motion.li
      ref={ref}
      layout
      transition={SPRING_SMOOTH}
      // Удалённый лист падает со стола, остальные сдвигаются на его место
      exit={{ opacity: 0, y: 90, rotate: 9, transition: { duration: 0.28, ease: [0.5, 0, 0.9, 0.6] } }}
      className={styles.place}
    >
      <article className={cn(paper.paper, note.subjectId && paper.squared, styles.sheet)} data-note={note.id}>
        <h3 className={paper.title}>
          <button type="button" className={styles.open} onClick={() => onEdit(note)}>
            {note.title}
          </button>
        </h3>
        <div className={cn(paper.text, styles.text)}>
          {noteLines(note.content, 8).map((line, at) => (
            <p key={at} data-kind={line.kind}>
              {line.text}
            </p>
          ))}
        </div>
        <footer className={styles.foot}>
          <span className={styles.about}>
            {showSubject && subjectName && <strong>{subjectName}</strong>}
            <time dateTime={note.updatedAt}>{formatDayLabel(note.updatedAt.slice(0, 10), today)}</time>
          </span>
          {showSubject && note.subjectId && subjectName && <SubjectScene subjectId={note.subjectId} name={subjectName} className={styles.drawing} />}
        </footer>
      </article>
      <div className={styles.menu}>
        <DropdownMenu align="end" trigger={(props) => <IconButton icon={Ellipsis} label="Действия с заметкой" size="sm" {...props} />}>
          <DropdownItem icon={Pencil} onSelect={() => onEdit(note)}>
            Изменить
          </DropdownItem>
          <DropdownSeparator />
          <DropdownItem icon={Trash} onSelect={() => onDelete(note)}>
            Удалить
          </DropdownItem>
        </DropdownMenu>
      </div>
    </motion.li>
  );
}
