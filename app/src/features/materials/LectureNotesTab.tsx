import { ArrowDownUp, ArrowLeft, NotebookText, Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { HogTrack } from '../../components/hedgehog/HogTrack';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { Button } from '../../components/ui/Button';
import { Dropdown, type DropdownOption } from '../../components/ui/Dropdown';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { LinesSkeleton } from '../../components/ui/LinesSkeleton';
import { List, rowClass } from '../../components/ui/List';
import { cn } from '../../lib/cn';
import { pluralize } from '../../lib/pluralize';
import { useClock } from '../../lib/useClock';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { useSyncReady, useSyncStore } from '../../services/syncStore';
import type { LectureNote, Subject } from '../../types/models';
import { useEditMode } from '../settings/EditModeContext';
import { SubjectDrawing } from '../subjects/SubjectDrawing';
import { useSubjectsStore } from '../subjects/subjectsStore';
import { LectureNoteDialog } from './LectureNoteDialog';
import { LectureNoteRow } from './LectureNoteRow';
import { LessonHits, noteLink } from './LessonHits';
import { Freshness, latestLesson, LessonList, percent } from './LessonList';
import { useLectureNotesStore } from './lectureNotesStore';
import { compareLessons } from './noteOrder';
import { fullTitle, searchLessons } from './noteTopics';
import { firstSyncOf, noteNews, unfinished, useReadingStore } from './readingStore';
import { SemesterMap } from './SemesterMap';
import { SubjectExtras } from './SubjectExtras';
import { useLectureNoteDialog } from './useLectureNoteDialog';
import styles from './MaterialsPage.module.css';

type LectureNoteSort = 'number' | 'date' | 'name';

const SORT_LABELS: Record<LectureNoteSort, string> = {
  number: 'По номеру занятия',
  date: 'По дате',
  name: 'По названию',
};

const NOTE_FORMS: [string, string, string] = ['конспект', 'конспекта', 'конспектов'];
const NEW_FORMS: [string, string, string] = ['новый', 'новых', 'новых'];

/**
 * Поиск по темам. Запрос живёт и в адресе (?q=): открыли найденное, вернулись «Назад» — список на месте.
 * В адрес — с задержкой: его смена перерисовывает страницу, на каждую букву это заметно.
 */
function useTopicQuery(): [string, (value: string) => void] {
  const [params, setParams] = useSearchParams();
  const saved = params.get('q') ?? '';
  const [query, setQuery] = useState(saved);
  useEffect(() => {
    if (query === saved) return undefined;
    const timer = setTimeout(() => {
      setParams(
        (before) => {
          if (query) before.set('q', query);
          else before.delete('q');
          return before;
        },
        { replace: true },
      );
    }, 250);
    return () => clearTimeout(timer);
  }, [query, saved, setParams]);
  return [query, setQuery];
}

const useActiveNotes = () => useLectureNotesStore((state) => state.lectureNotes).filter((note) => !note.archived);

/** Конспекты предмета: все занятия одним экраном, под ними — остальное по предмету */
export function SubjectNotes({ subject }: { subject: Subject }) {
  const [, setParams] = useSearchParams();
  const notes = useActiveNotes().filter((note) => note.subjectId === subject.id);
  const { isEditMode } = useEditMode();
  const { today } = useClock();
  const ready = useSyncReady();
  const dialog = useLectureNoteDialog();
  const [sort, setSort] = useState<LectureNoteSort>('number');
  const [query, setQuery] = useTopicQuery();
  const sorted = [...notes].sort((a, b) =>
    sort === 'number' ? compareLessons(a, b) : sort === 'name' ? a.title.localeCompare(b.title) : b.createdAt.localeCompare(a.createdAt),
  );
  const sortOptions: DropdownOption[] = (Object.keys(SORT_LABELS) as LectureNoteSort[]).map((value) => ({ value, label: SORT_LABELS[value] }));

  return (
    <>
      <button type="button" className={cn('ice-quiet', styles.back)} onClick={() => setParams({})}>
        <LiveIcon icon={ArrowLeft} size={16} />
        <span>Все предметы</span>
      </button>
      <header className={cn('ice-head', styles.subject)} data-ice-title="wide">
        <SubjectDrawing subjectId={subject.id} name={subject.name} className={styles.drawing} />
        <div className={styles.name}>
          <h1>{subject.name}</h1>
          <p>{ready ? pluralize(sorted.length, NOTE_FORMS) : '—'}</p>
        </div>
        <div className={styles.controls}>
          <Input
            icon={Search}
            type="search"
            className={styles.search}
            placeholder="Найти тему или раздел"
            aria-label="Найти тему или раздел"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <Dropdown
            variant="ghost"
            className={styles.sort}
            icon={ArrowDownUp}
            aria-label="Сортировка"
            options={sortOptions}
            value={sort}
            onChange={(value) => setSort(value as LectureNoteSort)}
          />
          {isEditMode && (
            <Button variant="primary" icon={Plus} onClick={() => dialog.openCreate(subject.id)}>
              Добавить конспект
            </Button>
          )}
        </div>
      </header>

      {!ready ? (
        <LinesSkeleton label="Загружаем конспекты" />
      ) : sorted.length === 0 ? (
        <EmptyState icon={NotebookText} title="Пока нет конспектов" description="Нажмите «Синхронизировать» или добавьте конспект вручную." />
      ) : query.trim() ? (
        <LessonHits hits={searchLessons(sorted, query)} subjectName={() => subject.name} />
      ) : sort === 'number' ? (
        <>
          <Shortcuts notes={sorted} subject={subject} />
          <LessonList notes={sorted} subjectName={subject.name}>
            <SubjectExtras subjectId={subject.id} />
          </LessonList>
        </>
      ) : (
        <List sheet>
          {sorted.map((note) => (
            <LectureNoteRow key={note.id} note={note} today={today} onEdit={dialog.openEdit} />
          ))}
        </List>
      )}
      <LectureNoteDialog target={dialog.target} onClose={dialog.close} />
    </>
  );
}

/** Сюда ходят чаще всего: конспект, который не дочитали (сразу на нужный раздел), и последняя лекция. Без предмета — только первое */
function Shortcuts({ notes, subject }: { notes: LectureNote[]; subject?: Subject }) {
  const reads = useReadingStore((state) => state.reads);
  const subjects = useSubjectsStore((state) => state.subjects);
  const current = unfinished(notes, reads);
  const latest = subject && latestLesson(notes);
  const nameOf = (note: LectureNote) => (subject ?? subjects.find((item) => item.id === note.subjectId))?.name ?? '';
  if (!current && !latest) return null;
  const { done, section } = current ? reads[current.id]! : { done: 0, section: '' };

  return (
    <div className={styles.shortcuts}>
      {current && (
        <Link to={noteLink(current.id, section, true)} className={styles.resume}>
          <small>
            Продолжить
            <b>{percent(done)}</b>
          </small>
          <strong>{fullTitle(current, nameOf(current))}</strong>
          <span>{[!subject && nameOf(current), section && `${subject ? 'Р' : 'р'}аздел «${section}»`].filter(Boolean).join(', ')}</span>
          <HogTrack done={done} id={current.id} />
        </Link>
      )}
      {latest && latest.id !== current?.id && (
        <Link to={noteLink(latest.id)}>
          <small>
            Последняя {latest.lectureNumber.split(' ')[0]!.toLowerCase()}
            <Freshness note={latest} />
          </small>
          <strong>{fullTitle(latest, nameOf(latest))}</strong>
        </Link>
      )}
    </div>
  );
}

/** Чем кончилась синхронизация с репозиторием группы. Сама кнопка — в шапке сайта, она видна на любой вкладке */
function SyncResult() {
  const status = useSyncStore((state) => state.status);
  const summary = useSyncStore((state) => state.summary);
  const error = useSyncStore((state) => state.error);
  const message = status === 'error' ? error : status === 'done' && summary ? `Синхронизировано: ${pluralize(summary.group, NOTE_FORMS)}` : '';
  return message ? <p className={styles.syncMessage}>{message}</p> : null;
}

/** Все предметы: на компьютере — карта семестра, на телефоне — список, где видно последнюю лекцию и сколько нового */
export function NotesShelf() {
  const [, setParams] = useSearchParams();
  const onSelect = (id: string) => setParams({ s: id });
  const notes = useActiveNotes();
  const subjects = useSubjectsStore((state) => state.subjects);
  const ready = useSyncReady();
  const reads = useReadingStore((state) => state.reads);
  const [query, setQuery] = useTopicQuery();
  // Уже — номера занятий не помещаются в ряд
  const wide = useMediaQuery('(min-width: 1100px)');
  const firstSync = firstSyncOf(notes);
  const nameOf = (note: LectureNote) => subjects.find((subject) => subject.id === note.subjectId)?.name ?? '';
  if (subjects.length === 0) {
    return (
      <EmptyState
        icon={NotebookText}
        title="Сначала добавьте предмет"
        description="Конспекты привязаны к предмету — добавьте его на странице «Предметы»."
      />
    );
  }
  const shelf = subjects.map((subject) => {
    const inside = notes.filter((note) => note.subjectId === subject.id);
    const latest = latestLesson(inside);
    const fresh = ready ? inside.filter((note) => noteNews(note, reads[note.id], firstSync)).length : 0;
    const about = latest ? (
      <Link
        className={cn('ice-above', styles.latest)}
        to={noteLink(latest.id)}
        aria-label={`${subject.name}, последняя: ${fullTitle(latest, subject.name)}`}
      >
        {fullTitle(latest, subject.name)}
      </Link>
    ) : (
      <small>{ready ? pluralize(inside.length, NOTE_FORMS) : '—'}</small>
    );
    return { subject, inside, latest, fresh, about };
  });
  // Тетради без конспектов — строкой внизу: пустая карточка среди полных только сбивает
  const [full, empty] = [shelf.filter(({ inside }) => !ready || inside.length), shelf.filter(({ inside }) => ready && !inside.length)];

  return (
    <>
      <SyncResult />
      <Input
        icon={Search}
        type="search"
        className={styles.everywhere}
        placeholder="Найти тему во всех предметах"
        aria-label="Найти тему во всех предметах"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {query.trim() ? (
        <LessonHits hits={searchLessons([...notes].sort(compareLessons), query)} subjectName={nameOf} everywhere />
      ) : (
        <>
          <Shortcuts notes={notes} />
          {wide ? (
            <SemesterMap shelf={full} reads={reads} firstSync={firstSync} currentId={unfinished(notes, reads)?.id} onSelect={onSelect} />
          ) : (
            <ul className={cn('ice-list', styles.shelf)} data-sheet data-tall>
              {full.map(({ subject, fresh, latest }) => (
                <li key={subject.id} className={rowClass}>
                  <SubjectDrawing subjectId={subject.id} name={subject.name} />
                  <button type="button" className="ice-open" onClick={() => onSelect(subject.id)}>
                    <span>
                      <strong>{subject.name}</strong>
                      <small>{ready ? latest && fullTitle(latest, subject.name) : '—'}</small>
                    </span>
                  </button>
                  {fresh > 0 && <b className={styles.fresh}>{pluralize(fresh, NEW_FORMS)}</b>}
                </li>
              ))}
            </ul>
          )}
          <div className={styles.legend}>
            {empty.length > 0 && (
              <p className={styles.without}>
                Пока без конспектов:{' '}
                {empty.map(({ subject }) => (
                  <button key={subject.id} type="button" className="ice-quiet" onClick={() => onSelect(subject.id)}>
                    {subject.name}
                  </button>
                ))}
              </p>
            )}
            {wide && <p>Заливка — сколько прочитано, точка — новое, пустая рамка — конспекта ещё нет</p>}
          </div>
        </>
      )}
    </>
  );
}
