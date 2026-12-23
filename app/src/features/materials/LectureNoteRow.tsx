import { Ellipsis, Pencil, Trash } from 'lucide-react';
import { Link } from 'react-router';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { ConfirmDeleteModal, useConfirmDelete } from '../../components/ui/ConfirmDeleteModal';
import { DropdownItem, DropdownMenu, DropdownSeparator } from '../../components/ui/DropdownMenu';
import { IconButton } from '../../components/ui/IconButton';
import { ListItem } from '../../components/ui/List';
import { formatDayLabel } from '../../lib/dates';
import type { ISODate, LectureNote } from '../../types/models';
import { useEditMode } from '../settings/EditModeContext';
import { useOptionalSubjectName } from '../subjects/subjectsStore';
import { LECTURE_NOTE_CONTENT_ICONS } from './labels';
import { useLectureNotesStore } from './lectureNotesStore';
import styles from './LectureNoteRow.module.css';
import { fullTitle, noteFormat } from './noteTopics';
import { cameLater, firstSyncOf } from './readingStore';

interface LectureNoteRowProps {
  note: LectureNote;
  today: ISODate;
  /** Открывает окно редактирования полей (предмет/номер/тип) — сам текст читают на отдельной странице */
  onEdit: (note: LectureNote) => void;
  /** Показать предмет в подписи — нужно там, где конспекты разных предметов вперемешку */
  showSubject?: boolean;
}

/** Строка конспекта: номер лекции + название (клик — отдельная страница чтения), дата добавления, меню. */
export function LectureNoteRow({ note, today, onEdit, showSubject = false }: LectureNoteRowProps) {
  const { isEditMode } = useEditMode();
  const deleteLectureNote = useLectureNotesStore((state) => state.deleteLectureNote);
  const subjectName = useOptionalSubjectName(note.subjectId);
  const title = [fullTitle(note, subjectName), noteFormat(note) && `(${noteFormat(note)})`].filter(Boolean).join(' ');
  const confirmDelete = useConfirmDelete<LectureNote>();
  // У пришедшего с первой синхронизацией дата — день этой синхронизации, а не конспекта: «Сегодня» стояло у всех
  const firstSync = useLectureNotesStore((state) => firstSyncOf(state.lectureNotes));
  const dated = note.source !== 'github' || cameLater(note.createdAt, firstSync);
  const ContentIcon = LECTURE_NOTE_CONTENT_ICONS[note.contentType];

  return (
    <>
      <ListItem
        leading={
          <span className={styles.icon}>
            <LiveIcon icon={ContentIcon} size={18} />
          </span>
        }
        title={
          <Link to={`/materials/notes/${note.id}`} className={styles.titleButton} data-row-action>
            {title}
          </Link>
        }
        // Почти все конспекты — из репозитория группы, поэтому помечаем только свои
        meta={[showSubject && subjectName, note.source !== 'github' && 'Добавлен на этом устройстве'].filter(Boolean).join(' · ') || undefined}
        trailing={
          <>
            {dated && <span className={styles.date}>{formatDayLabel(note.createdAt.slice(0, 10), today)}</span>}
            {isEditMode && (
              <span className="ice-above">
                <DropdownMenu align="end" trigger={(props) => <IconButton icon={Ellipsis} label="Действия с конспектом" size="sm" {...props} />}>
                  <DropdownItem icon={Pencil} onSelect={() => onEdit(note)}>
                    Изменить
                  </DropdownItem>
                  <DropdownSeparator />
                  <DropdownItem icon={Trash} onSelect={() => confirmDelete.request(note)}>
                    Удалить
                  </DropdownItem>
                </DropdownMenu>
              </span>
            )}
          </>
        }
      />
      <ConfirmDeleteModal
        open={confirmDelete.target !== null}
        title={confirmDelete.target ? title : ''}
        onCancel={confirmDelete.cancel}
        onConfirm={() => {
          if (confirmDelete.target) deleteLectureNote(confirmDelete.target.id);
          confirmDelete.cancel();
        }}
      />
    </>
  );
}
