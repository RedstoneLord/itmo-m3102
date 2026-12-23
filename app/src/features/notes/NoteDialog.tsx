import { Trash } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { ConfirmDeleteModal } from '../../components/ui/ConfirmDeleteModal';
import { Modal } from '../../components/ui/Modal';
import type { ID, Note } from '../../types/models';
import { NoteForm, type NoteFormValues } from './NoteForm';
import { useNotesStore } from './notesStore';
import modalStyles from '../../components/ui/Modal.module.css';
import styles from './NoteDialog.module.css';

/** Что открыто в окне: новая заметка (можно заранее задать предмет) или редактирование существующей */
export type NoteDialogTarget = { mode: 'create'; defaultSubjectId?: ID } | { mode: 'edit'; note: Note };

const FORM_ID = 'note-form';

interface NoteDialogProps {
  target: NoteDialogTarget | null;
  onClose: () => void;
}

/** Создание и редактирование заметки в одном модальном окне — тот же лист, что лежал на столе, только поднесли ближе. */
export function NoteDialog({ target, onClose }: NoteDialogProps) {
  const addNote = useNotesStore((state) => state.addNote);
  const updateNote = useNotesStore((state) => state.updateNote);
  const deleteNote = useNotesStore((state) => state.deleteNote);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  // Пока лист ложится обратно на стол, на нём ещё видно написанное
  const last = useRef(target);
  if (target) last.current = target;
  const shown = target ?? last.current;
  const isEditing = shown?.mode === 'edit';
  const count = useRef(0);
  if (target?.mode === 'create' && !count.current) count.current = useNotesStore.getState().notes.length + 1;

  /** Лист, из которого выросло окно. Новая заметка после «Создать» ложится уже своим листом */
  function source(): Element | null {
    if (shown?.mode === 'edit') return document.querySelector(`[data-note="${shown.note.id}"]`);
    const { notes } = useNotesStore.getState();
    const created = !target && notes.length >= count.current ? notes[0] : undefined;
    if (!target) count.current = 0;
    return (created && document.querySelector(`[data-note="${created.id}"]`)) ?? document.querySelector('[data-note-blank]');
  }

  function handleSubmit(values: NoteFormValues) {
    if (!target) return;
    const draft = {
      title: values.title.trim(),
      subjectId: values.subjectId || undefined,
      content: values.content.trim(),
    };

    if (target.mode === 'edit') updateNote(target.note.id, draft);
    else addNote(draft);
    onClose();
  }

  function handleDelete() {
    if (target?.mode === 'edit') deleteNote(target.note.id);
    setConfirmingDelete(false);
    onClose();
  }

  return (
    <>
      <Modal
        open={target !== null}
        onClose={onClose}
        title={isEditing ? 'Изменить заметку' : 'Новая заметка'}
        bare="center"
        from={source}
        footer={
          <>
            {isEditing && (
              <Button variant="danger" icon={Trash} className={modalStyles.delete} onClick={() => setConfirmingDelete(true)}>
                Удалить
              </Button>
            )}
            <Button variant="ghost" onClick={onClose}>
              Отмена
            </Button>
            <Button variant="primary" type="submit" form={FORM_ID}>
              {isEditing ? 'Сохранить' : 'Создать заметку'}
            </Button>
          </>
        }
      >
        {shown && (
          <div className={styles.scroll}>
            <NoteForm id={FORM_ID} initialValues={getInitialValues(shown)} onSubmit={handleSubmit} />
          </div>
        )}
      </Modal>
      <ConfirmDeleteModal
        open={confirmingDelete}
        title={target?.mode === 'edit' ? target.note.title : ''}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={handleDelete}
      />
    </>
  );
}

function getInitialValues(target: NoteDialogTarget): NoteFormValues {
  if (target.mode === 'edit') {
    return {
      title: target.note.title,
      subjectId: target.note.subjectId ?? '',
      content: target.note.content,
    };
  }
  return { title: '', subjectId: target.defaultSubjectId ?? '', content: '' };
}
