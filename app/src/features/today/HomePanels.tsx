import { ChevronDown, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { SECTIONS } from '../../app/navigation';
import { AnimatedNumber } from '../../components/ui/AnimatedNumber';
import { Badge } from '../../components/ui/Badge';
import { Button, buttonClass } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { IconButton } from '../../components/ui/IconButton';
import { Input } from '../../components/ui/Input';
import { LinesSkeleton } from '../../components/ui/LinesSkeleton';
import { rowClass } from '../../components/ui/List';
import { Section } from '../../components/ui/Section';
import { DateInput } from '../../components/ui/DateInput';
import { useConfettiWhenCleared } from '../../lib/celebrate';
import { cn } from '../../lib/cn';
import { daysBetween, formatShortDate } from '../../lib/dates';
import { pluralize } from '../../lib/pluralize';
import { useSyncReady } from '../../services/syncStore';
import type { ISODate } from '../../types/models';
import { filePath, useGroupStore, type GroupDeadline } from '../group/groupStore';
import { deadlineInfo, orderDeadlines } from '../deadlines/deadlineInfo';
import { HomeworkCard } from '../homework/HomeworkCard';
import { useHomeworkStore } from '../homework/homeworkStore';
import { useLectureNotesStore } from '../materials/lectureNotesStore';
import { useMarksStore } from '../materials/marksStore';
import { resolveSubjectFolder } from '../../data/m3102';
import { deadlineSubjectId } from '../subjects/subjectStats';
import { useSubjectsStore } from '../subjects/subjectsStore';
import { useTasksStore } from '../tasks/tasksStore';
import styles from './HomePanels.module.css';

export function SectionLink({ to, children }: { to: string; children: string }) {
  return (
    <Link to={to} className={buttonClass('ghost', 'sm')}>
      {children}
    </Link>
  );
}

const dayMonth = (iso: string) => new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });

/** Строка дедлайна: клик по ней ведёт на страницу дедлайнов, а галочка отмечает выполненным — отдельно. */
function DeadlineRow({ item, done }: { item: GroupDeadline; done: boolean }) {
  const toggle = useGroupStore((state) => state.toggleDeadlineDone);
  const info = deadlineInfo(item.deadline);
  return (
    <li className={cn(rowClass, done && styles.done)}>
      <Checkbox
        celebrate
        className="ice-above"
        aria-label={`Отметить «${item.name}» выполненным`}
        checked={done}
        onChange={(event) => toggle(item.id, event.target.checked)}
      />
      <Link to={SECTIONS.deadlines.path} className="ice-open">
        <span>
          <strong>{item.name}</strong>
          <small>{item.note || 'Общий дедлайн'}</small>
        </span>
        <span className={styles.when}>
          <strong>{dayMonth(item.deadline)}</strong>
          {/* Горящий и просроченный срок — цветным бейджем, остальные — тихим текстом */}
          {!done && (info.state !== 'ok' ? <Badge tone={info.tone}>{info.label}</Badge> : <small>{info.label}</small>)}
        </span>
      </Link>
    </li>
  );
}

export function DeadlinesPanel({ subjectId }: { subjectId?: string }) {
  const allDeadlines = useGroupStore((state) => state.deadlines);
  const deadlines = subjectId ? allDeadlines.filter((item) => deadlineSubjectId(item.name) === subjectId) : allDeadlines;
  const done = useGroupStore((state) => state.deadlinesDone);
  // Ближайшие впереди, просроченные — после них (как на сайте группы)
  const active = orderDeadlines(deadlines, done).filter((item) => !done[item.id]);
  const completed = deadlines.filter((item) => done[item.id]);
  const ready = useSyncReady();
  useConfettiWhenCleared(active.length);

  return (
    <Section title="Ближайшие дедлайны" action={<SectionLink to={SECTIONS.deadlines.path}>Все дедлайны</SectionLink>}>
      {!ready ? (
        <LinesSkeleton label="Загружаем дедлайны" />
      ) : active.length === 0 ? (
        <p className={styles.empty}>{deadlines.length ? 'Все ближайшие дедлайны отмечены как выполненные.' : 'Сроков пока нет.'}</p>
      ) : (
        <ul className={cn('ice-list', styles.rows)} data-tall>
          {active.slice(0, 3).map((item) => (
            <DeadlineRow key={item.id} item={item} done={false} />
          ))}
        </ul>
      )}
      {completed.length > 0 && (
        <details className={styles.completed}>
          <summary className={buttonClass('ghost', 'sm')}>
            Выполненные дедлайны · {completed.length}
            <ChevronDown size={14} strokeWidth={1.75} aria-hidden />
          </summary>
          <ul className={cn('ice-list', styles.rows)} data-tall>
            {completed.map((item) => (
              <DeadlineRow key={item.id} item={item} done />
            ))}
          </ul>
        </details>
      )}
    </Section>
  );
}

/** 5 ближайших невыполненных заданий группы */
export function HomeworkPanel({ today, subjectId }: { today: ISODate; subjectId?: string }) {
  const items = useHomeworkStore((state) => state.items);
  const done = useHomeworkStore((state) => state.done);
  const open = items.filter((item) => !done[item.id] && (!subjectId || resolveSubjectFolder(item.subject) === subjectId));
  const ready = useSyncReady();
  useConfettiWhenCleared(open.length);
  const active = open.sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999')).slice(0, 5);

  return (
    <Section title="Домашнее задание" action={<SectionLink to={SECTIONS.homework.path}>Все задания</SectionLink>}>
      {!ready ? (
        <LinesSkeleton label="Загружаем задания" />
      ) : active.length === 0 ? (
        <p className={styles.empty}>Актуальных заданий пока нет.</p>
      ) : (
        active.map((item) => <HomeworkCard key={item.id} item={item} today={today} compact />)
      )}
    </Section>
  );
}

const FOLDERS = [
  { name: 'Записи лекций', desc: 'Аудио прошедших занятий' },
  { name: 'Лабораторные', desc: 'Задания и отчёты' },
  { name: 'Материалы', desc: 'Учебники и полезные файлы' },
];

/**
 * Конспекты — главное, крупно и с числом; папки — строками под ними.
 */
export function MaterialsPanel() {
  const notes = useLectureNotesStore((state) => state.lectureNotes.filter((note) => !note.archived).length);
  const files = useGroupStore((state) => state.files);
  const ready = useSyncReady();
  const count = (folder: string) => files.filter((file) => file.path.startsWith(`${folder}/`)).length;

  return (
    <Section title="Материалы" action={<SectionLink to="/materials?tab=materials">Все материалы</SectionLink>}>
      <Link to={SECTIONS.materials.path} className={cn('ice-stat', styles.stat)}>
        <strong>
          {/* Пока конспекты не загрузились, «0» было бы враньём — прочерк */}
          {ready ? <AnimatedNumber value={notes} /> : <span>—</span>}{' '}
          <small>{pluralize(notes, ['конспект', 'конспекта', 'конспектов']).split(' ')[1]}</small>
        </strong>
        <small>Лекции и практики по предметам</small>
      </Link>
      <ul className={cn('ice-list', styles.rows)} data-tall>
        {FOLDERS.map((folder) => (
          <li key={folder.name} className={rowClass}>
            <Link to={filePath(folder.name)} className="ice-open">
              <span>
                <strong>{folder.name}</strong>
                <small>{folder.desc}</small>
              </span>
              {count(folder.name) > 0 && <small>{count(folder.name)}</small>}
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** «Мой учебный план» — личные задачи (раздел «Учебный план»): быстро добавить, отметить, удалить */
export function StudyPlanPanel({ today }: { today: ISODate }) {
  const tasks = useTasksStore((state) => state.tasks);
  const addTask = useTasksStore((state) => state.addTask);
  const toggleDone = useTasksStore((state) => state.toggleDone);
  const deleteTask = useTasksStore((state) => state.deleteTask);
  const [hideCompleted, setHideCompleted] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');

  const sorted = [...tasks]
    .filter((task) => !hideCompleted || task.status !== 'done')
    .sort((a, b) => (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999'));

  function add(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    addTask({ title: title.trim(), type: 'other', priority: 'normal', status: 'todo', deadline: date || undefined, links: [] });
    setTitle('');
    setDate('');
  }

  return (
    <Section
      title="Мой учебный план"
      action={<Checkbox label="Скрыть выполненные" checked={hideCompleted} onChange={(event) => setHideCompleted(event.target.checked)} />}
    >
      <form className={styles.planForm} onSubmit={add}>
        <Input
          value={title}
          maxLength={120}
          placeholder="Добавить свою задачу…"
          aria-label="Новая задача"
          onChange={(event) => setTitle(event.target.value)}
        />
        <DateInput value={date} aria-label="Срок задачи" onChange={(value) => setDate(value)} />
        <Button type="submit" variant="secondary" disabled={!title.trim()}>
          Добавить
        </Button>
      </form>
      {sorted.length === 0 ? (
        <p className={styles.empty}>Пока задач нет. Добавьте первую задачу.</p>
      ) : (
        <ul className="ice-list">
          {sorted.map((task) => {
            const done = task.status === 'done';
            const overdue = !done && task.deadline !== undefined && daysBetween(today, task.deadline) < 0;
            return (
              <li key={task.id} className={cn(rowClass, styles.task, done && styles.done)}>
                <Checkbox celebrate label={task.title} checked={done} onChange={() => toggleDone(task.id)} />
                {task.deadline && <small className={cn(overdue && styles.overdue)}>{formatShortDate(task.deadline)}</small>}
                <IconButton icon={Trash2} label={`Удалить задачу «${task.title}»`} size="sm" onClick={() => deleteTask(task.id)} />
              </li>
            );
          })}
        </ul>
      )}
      <p className={styles.hint}>Личные задачи и отметки хранятся в этом браузере.</p>
    </Section>
  );
}

/** Последние добавленные конспекты обеих папок */
export function RecentNotesPanel() {
  const notes = useLectureNotesStore((state) => state.lectureNotes);
  const subjects = useSubjectsStore((state) => state.subjects);
  const ready = useSyncReady();
  const recent = notes
    .filter((note) => !note.archived)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);

  return (
    <Section title="Недавние конспекты" action={<SectionLink to={SECTIONS.materials.path}>Все конспекты</SectionLink>}>
      {!ready ? (
        <LinesSkeleton label="Загружаем конспекты" />
      ) : recent.length === 0 ? (
        <p className={styles.empty}>Пока нет конспектов.</p>
      ) : (
        <ul className={cn('ice-list', styles.rows, styles.notes)} data-tall>
          {recent.map((note) => (
            <li key={note.id} className={rowClass}>
              <Link to={`/materials/notes/${note.id}`} className="ice-open">
                <span>
                  <strong>{note.title}</strong>
                  <small>
                    {subjects.find((subject) => subject.id === note.subjectId)?.name ?? 'Прочее'} · {note.lectureNumber} ·{' '}
                    {new Date(note.createdAt).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                  </small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

/** Закладки и пометки в конспектах — быстро вернуться к нужному месту; без них панели нет */
export function BookmarksPanel() {
  const notes = useLectureNotesStore((state) => state.lectureNotes);
  const bookmarks = useMarksStore((state) => state.bookmarks);
  const marks = useMarksStore((state) => state.marks);
  const marked = notes
    .filter((note) => bookmarks[note.id] || marks.some((mark) => mark.noteId === note.id))
    .sort((a, b) => (bookmarks[b.id] ?? '').localeCompare(bookmarks[a.id] ?? ''));
  if (!marked.length) return null;

  return (
    <Section title="Закладки и пометки" action={<SectionLink to="/materials?tab=bookmarks">Все закладки</SectionLink>}>
      <ul className={cn('ice-list', styles.rows, styles.notes)} data-tall>
        {marked.map((note) => {
          const count = marks.filter((mark) => mark.noteId === note.id).length;
          return (
            <li key={note.id} className={rowClass}>
              <Link to={`/materials/notes/${note.id}`} className="ice-open">
                <span>
                  <strong>{note.title}</strong>
                  <small>
                    {bookmarks[note.id] ? 'В закладках' : 'Пометки'}
                    {count > 0 && ` · ${pluralize(count, ['пометка', 'пометки', 'пометок'])}`}
                  </small>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
