import { ArrowDownUp, ArrowLeft, Check, NotebookText, Plus, Search } from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { Button } from '../../components/ui/Button';
import { Swap, useDirection } from '../../components/ui/Swap';
import { Dropdown, type DropdownOption } from '../../components/ui/Dropdown';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { LinesSkeleton } from '../../components/ui/LinesSkeleton';
import { List, rowClass } from '../../components/ui/List';
import { Section } from '../../components/ui/Section';
import { cn } from '../../lib/cn';
import { pluralize } from '../../lib/pluralize';
import { useClock } from '../../lib/useClock';
import { useSyncReady, useSyncStore } from '../../services/syncStore';
import type { ClassType, LectureNote, Subject } from '../../types/models';
import { classTypeColorVar } from '../schedule/labels';
import { parseLessonLabel, type LessonKind } from '../schedule/lessons';
import { useEditMode } from '../settings/EditModeContext';
import { SubjectDrawing } from '../subjects/SubjectDrawing';
import { useSubjectsStore } from '../subjects/subjectsStore';
import { LectureNoteDialog } from './LectureNoteDialog';
import { LectureNoteRow } from './LectureNoteRow';
import { compareLessons } from './noteOrder';
import { LessonHits, noteLink } from './LessonHits';
import { lessonTitle, searchLessons } from './noteTopics';
import { firstSyncOf, isRead, noteNews, unfinished, useReadingStore } from './readingStore';
import { useLectureNoteDialog } from './useLectureNoteDialog';
import { useLectureNotesStore } from './lectureNotesStore';
import styles from './MaterialsPage.module.css';

type LectureNoteSort = 'number' | 'date' | 'name';

const SORT_LABELS: Record<LectureNoteSort, string> = {
  number: 'По номеру занятия',
  date: 'По дате',
  name: 'По названию',
};

const NOTE_FORMS: [string, string, string] = ['конспект', 'конспекта', 'конспектов'];

/**
 * Конспекты группы: предмет → папка занятия → конспекты. Конспекты 1 потока убраны (05.10.2026).
 * Конспект всегда читают в контексте конкретного предмета, так и находить проще.
 */
export function LectureNotesTab() {
  const { isEditMode } = useEditMode();
  const { today } = useClock();
  const lectureNotes = useLectureNotesStore((state) => state.lectureNotes);
  const subjects = useSubjectsStore((state) => state.subjects);
  const ready = useSyncReady();
  const dialog = useLectureNoteDialog();

  // Предмет и папка — в адресе (?s=aisd&f=Лекция 1): «Назад» и выход из конспекта возвращают сюда же, а не в начало
  const [params, setParams] = useSearchParams();
  const subjectId = params.get('s');
  // Папка занятия (Лекция_1, Практика_2, Доп_Материалы) — как в репозитории группы: по ней ищут быстрее, чем по теме
  const folder = subjectId ? params.get('f') : null;
  const setSubjectId = (value: string | null) => {
    setQuery('');
    setParams(value ? { s: value } : {});
  };
  const setFolder = (value: string | null) => setParams(value !== null ? { s: subjectId!, f: value } : { s: subjectId! });
  const [sort, setSort] = useState<LectureNoteSort>('number');
  const [query, setQuery] = useState('');
  // Глубже (предмет → папка) — листаем вправо, назад — влево
  const direction = useDirection(subjectId ? (folder !== null ? 2 : 1) : 0);

  const activeNotes = lectureNotes.filter((note) => !note.archived);
  const subject = subjectId ? subjects.find((item) => item.id === subjectId) : undefined;
  const dialogElement = <LectureNoteDialog target={dialog.target} onClose={dialog.close} />;

  if (!subject) {
    return (
      <Swap id="" direction={direction}>
        <SyncResult />
        <ContinueReading notes={activeNotes} />
        <SubjectPicker subjects={subjects} notes={activeNotes} onSelect={setSubjectId} />
        {dialogElement}
      </Swap>
    );
  }

  const subjectNotes = activeNotes.filter((note) => note.subjectId === subject.id);
  // По номеру занятия — сначала папки; по дате и названию — все конспекты подряд
  const byFolders = sort === 'number';
  const inFolder = folder !== null && byFolders;
  const sorted = subjectNotes
    .filter((note) => !inFolder || note.lectureNumber === folder)
    .sort((a, b) =>
      sort === 'number' ? compareLessons(a, b) : sort === 'name' ? a.title.localeCompare(b.title) : b.createdAt.localeCompare(a.createdAt),
    );

  const sortOptions: DropdownOption[] = (Object.keys(SORT_LABELS) as LectureNoteSort[]).map((value) => ({
    value,
    label: SORT_LABELS[value],
  }));

  return (
    <Swap id={`${subjectId}|${inFolder ? folder : ''}`} direction={direction}>
      <button type="button" className={cn('ice-quiet', styles.back)} onClick={() => (inFolder ? setFolder(null) : setSubjectId(null))}>
        <LiveIcon icon={ArrowLeft} size={16} />
        {inFolder ? subject.name : 'Все предметы'}
      </button>
      <header className={styles.subject}>
        {!inFolder && <SubjectDrawing subjectId={subject.id} name={subject.name} className={styles.drawing} />}
        <div className={styles.name}>
          <h2>{inFolder ? folder || 'Без папки' : subject.name}</h2>
          <p>{ready ? pluralize(sorted.length, NOTE_FORMS) : '—'}</p>
        </div>
        <div className={styles.controls}>
          {!inFolder && (
            <Input
              icon={Search}
              type="search"
              className={styles.search}
              placeholder="Найти тему или раздел"
              aria-label="Найти тему или раздел"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          )}
          <Dropdown
            variant="ghost"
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
      ) : !inFolder && query.trim() ? (
        <LessonHits hits={searchLessons(sorted, query)} subjectName={subject.name} />
      ) : byFolders && !inFolder ? (
        <>
          <ContinueReading notes={sorted} subjectName={subject.name} />
          <FolderList notes={sorted} subjectName={subject.name} onSelect={setFolder} />
        </>
      ) : (
        <List sheet>
          {sorted.map((note) => (
            <LectureNoteRow key={note.id} note={note} today={today} onEdit={dialog.openEdit} />
          ))}
        </List>
      )}

      {dialogElement}
    </Swap>
  );
}

const LESSONS: { kind: LessonKind; title: string; type: ClassType }[] = [
  { kind: 'Лекция', title: 'Лекции', type: 'lecture' },
  { kind: 'Практика', title: 'Практики', type: 'practice' },
];

interface FolderListProps {
  notes: LectureNote[];
  /** В теме занятия имя предмета лишнее */
  subjectName?: string;
  onSelect: (folder: string) => void;
}

/** «Продолжить»: конспект, который начали и не дочитали, и раздел, где остановились. Нажатие ведёт сразу туда */
function ContinueReading({ notes, subjectName }: { notes: LectureNote[]; subjectName?: string }) {
  const reads = useReadingStore((state) => state.reads);
  const subjects = useSubjectsStore((state) => state.subjects);
  const note = unfinished(notes, reads);
  if (!note) return null;
  const { done, section } = reads[note.id]!;
  const name = subjectName ?? subjects.find((subject) => subject.id === note.subjectId)?.name;
  return (
    <List tall sheet className={styles.continue}>
      <li className={rowClass}>
        <Link className="ice-open" to={noteLink(note.id, section)}>
          <span>
            <strong>Продолжить: {lessonTitle([note], name)}</strong>
            <small>{[!subjectName && name, note.lectureNumber, section].filter(Boolean).join(' · ')}</small>
          </span>
          <Progress done={done} />
        </Link>
      </li>
    </List>
  );
}

const percent = (done: number) => `${Math.max(1, Math.round(done * 100))} %`;

const Progress = ({ done }: { done: number }) => (
  <span className={styles.progress}>
    <i style={{ '--done': done } as CSSProperties} />
    {percent(done)}
  </span>
);

/**
 * Занятия предмета: лекции и практики по порядку, у каждого — номер и тема, а не слово «Лекция 7». Папки без номера
 * («Доп материалы», «Тесты») — отдельно, под практиками. Цвет номера — цвет вида пары, как в расписании.
 * Справа — только то, что отличает строку: новое, сколько прочитано, где остановились; у остальных пусто.
 * В папке один конспект — нажатие открывает его сразу: список из одной строки только добавляет лишнее нажатие.
 */
export function FolderList({ notes, subjectName, onSelect }: FolderListProps) {
  const navigate = useNavigate();
  const reads = useReadingStore((state) => state.reads);
  const allNotes = useLectureNotesStore((state) => state.lectureNotes);
  const firstSync = firstSyncOf(allNotes);
  const folders = [...new Set(notes.map((note) => note.lectureNumber))];

  const row = (folder: string) => {
    const inside = notes.filter((note) => note.lectureNumber === folder);
    const lesson = parseLessonLabel(folder);
    const title = lesson ? lessonTitle(inside, subjectName) : folder || 'Без папки';
    const texts = inside.filter((note) => note.contentType === 'markdown');
    const read = texts.length > 0 && texts.every((note) => isRead(reads[note.id]));
    const current = unfinished(inside, reads);
    const news = inside.map((note) => noteNews(note, reads[note.id], firstSync));
    const fresh = news.includes('new') ? 'Новый' : news.includes('updated') ? 'Обновлён' : '';
    const state = [fresh, read && 'прочитан', current && `прочитано ${percent(reads[current.id]!.done)}`].filter(Boolean).join(', ').toLowerCase();
    return (
      <li key={folder} className={rowClass}>
        <button
          type="button"
          className="ice-open"
          aria-label={[lesson ? `${folder}. ${title}` : title, state].filter(Boolean).join(', ')}
          onClick={() => (inside.length === 1 && inside[0] ? navigate(`/materials/notes/${inside[0].id}`) : onSelect(folder))}
        >
          {lesson && <b className={styles.number}>{folder.replace(/^\D+/, '').replace('-', '–')}</b>}
          <span>
            <strong>{title}</strong>
          </span>
          {inside.length > 1 && <small>{pluralize(inside.length, NOTE_FORMS)}</small>}
          {fresh && (
            <span className="ice-tag" data-ice-tone="info">
              {fresh}
            </span>
          )}
          {current ? <Progress done={reads[current.id]!.done} /> : read && <LiveIcon icon={Check} size={16} className={styles.read} />}
        </button>
      </li>
    );
  };

  const list = (items: ReactNode) => <ul className={cn('ice-list', styles.lessons)}>{items}</ul>;
  const groups = LESSONS.map((group) => ({ ...group, folders: folders.filter((folder) => parseLessonLabel(folder)?.kind === group.kind) }));
  const other = folders.filter((folder) => !parseLessonLabel(folder));

  return (
    <div className={styles.columns}>
      {groups.map(
        (group) =>
          group.folders.length > 0 && (
            <Section
              key={group.kind}
              title={group.title}
              meta={group.folders.length}
              className={styles[group.type]}
              style={{ '--type-color': classTypeColorVar(group.type) } as CSSProperties}
            >
              {list(group.folders.map(row))}
            </Section>
          ),
      )}
      {other.length > 0 && <Section title="Вне занятий">{list(other.map(row))}</Section>}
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

interface SubjectPickerProps {
  subjects: Subject[];
  notes: LectureNote[];
  onSelect: (subjectId: string) => void;
}

/** Полка тетрадей: предмет, сколько в нём конспектов и сколько из них новых */
function SubjectPicker({ subjects, notes, onSelect }: SubjectPickerProps) {
  const ready = useSyncReady();
  const reads = useReadingStore((state) => state.reads);
  const firstSync = firstSyncOf(notes);
  if (subjects.length === 0) {
    return (
      <EmptyState
        icon={NotebookText}
        title="Сначала добавьте предмет"
        description="Конспекты привязаны к предмету — добавьте его на странице «Предметы»."
      />
    );
  }

  return (
    <ul className={cn('ice-tiles', styles.shelf)}>
      {subjects.map((subject) => {
        const inside = notes.filter((note) => note.subjectId === subject.id);
        const fresh = inside.filter((note) => noteNews(note, reads[note.id], firstSync)).length;
        return (
          <li key={subject.id} className="ice-tile">
            <SubjectDrawing subjectId={subject.id} name={subject.name} />
            <button type="button" className="ice-open" onClick={() => onSelect(subject.id)}>
              {subject.name}
            </button>
            <small>
              {ready ? pluralize(inside.length, NOTE_FORMS) : '—'}
              {ready && fresh > 0 && <b className={styles.fresh}>{pluralize(fresh, ['новый', 'новых', 'новых'])}</b>}
            </small>
          </li>
        );
      })}
    </ul>
  );
}
