import type { ISODate, Note } from '../../types/models';
import { NoteSheets } from '../notes/NoteSheets';

interface SubjectNotesTabProps {
  notes: Note[];
  today: ISODate;
  onAdd: () => void;
  onEdit: (note: Note) => void;
}

/** Заметки предмета, последние изменённые — сверху. */
export function SubjectNotesTab({ notes, today, onAdd, onEdit }: SubjectNotesTabProps) {
  const sorted = [...notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return <NoteSheets notes={sorted} today={today} onAdd={onAdd} onEdit={onEdit} />;
}
