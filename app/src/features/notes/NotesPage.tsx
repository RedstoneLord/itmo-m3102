import { ArrowDownUp, ListFilter, Search } from 'lucide-react';
import { useState } from 'react';
import { Dropdown, type DropdownOption } from '../../components/ui/Dropdown';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { PageHeader } from '../../components/ui/PageHeader';
import { pluralize } from '../../lib/pluralize';
import { useClock } from '../../lib/useClock';
import { useSubjectsStore } from '../subjects/subjectsStore';
import { NoteDialog } from './NoteDialog';
import { searchNotes, sortNotes, type NoteSort } from './noteFilters';
import { NoteSheets } from './NoteSheets';
import { useNoteDialog } from './useNoteDialog';
import { useNotesStore } from './notesStore';
import styles from './NotesPage.module.css';

const SORT_LABELS: Record<NoteSort, string> = {
  updated: 'По дате изменения',
  title: 'По названию',
};

/**
 * Все заметки всех предметов — листы на столе; поиск, фильтр и сортировка появляются, когда листов много.
 * Без папок, тегов и вложенных страниц — заметка это заголовок и текст, не более того.
 */
export function NotesPage() {
  const { today } = useClock();
  const notes = useNotesStore((state) => state.notes);
  const subjects = useSubjectsStore((state) => state.subjects);
  const dialog = useNoteDialog();

  const [query, setQuery] = useState('');
  const [subjectId, setSubjectId] = useState('all');
  const [sort, setSort] = useState<NoteSort>('updated');

  const subjectFiltered = subjectId === 'all' ? notes : notes.filter((note) => note.subjectId === subjectId);
  const visibleNotes = sortNotes(searchNotes(subjectFiltered, query), sort);

  // Пять листов видно сразу — искать в них нечего
  const searchable = notes.length > 5 || query !== '' || subjectId !== 'all';

  const subjectOptions: DropdownOption[] = [
    { value: 'all', label: 'Все предметы' },
    ...subjects.map((subject) => ({ value: subject.id, label: subject.name })),
  ];
  const sortOptions: DropdownOption[] = (Object.keys(SORT_LABELS) as NoteSort[]).map((value) => ({
    value,
    label: SORT_LABELS[value],
  }));

  return (
    <>
      <PageHeader
        title="Заметки"
        subtitle={`${notes.length ? pluralize(notes.length, ['заметка', 'заметки', 'заметок']) : 'Пока пусто'}. Хранятся только в этом браузере`}
      />

      {searchable && (
        <div className={styles.toolbar}>
          <Input
            icon={Search}
            value={query}
            placeholder="Поиск заметок…"
            aria-label="Поиск заметок"
            className={styles.search}
            onChange={(event) => setQuery(event.target.value)}
          />

          <div className={styles.controls}>
            <Dropdown
              variant="ghost"
              icon={ListFilter}
              aria-label="Фильтр по предмету"
              options={subjectOptions}
              value={subjectId}
              onChange={setSubjectId}
            />

            <Dropdown
              variant="ghost"
              icon={ArrowDownUp}
              aria-label="Сортировка"
              options={sortOptions}
              value={sort}
              onChange={(value) => setSort(value as NoteSort)}
            />
          </div>
        </div>
      )}

      {notes.length > 0 && visibleNotes.length === 0 ? (
        <EmptyState
          title="Ничего не нашлось"
          description={query ? `Нет заметок со словами «${query.trim()}».` : 'По этому предмету заметок пока нет.'}
        />
      ) : (
        <NoteSheets notes={visibleNotes} today={today} onEdit={dialog.openEdit} onAdd={() => dialog.openCreate()} showSubject />
      )}

      <NoteDialog target={dialog.target} onClose={dialog.close} />
    </>
  );
}
