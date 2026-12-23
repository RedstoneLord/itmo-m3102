import { useState } from 'react';
import { Link } from 'react-router';
import { cn } from '../../lib/cn';
import { addDays, formatDayLabel, formatShortDate, formatWeekdayDate } from '../../lib/dates';
import { pluralize } from '../../lib/pluralize';
import { useClock } from '../../lib/useClock';
import { useSyncReady } from '../../services/syncStore';
import type { Subject } from '../../types/models';
import { useGroupStore } from '../group/groupStore';
import { useLectureNotesStore } from '../materials/lectureNotesStore';
import { useMaterialsStore } from '../materials/materialsStore';
import { CLASS_TYPE_LABELS } from '../schedule/labels';
import { nextOccurrence } from '../schedule/occurrences';
import { useScheduleData } from '../schedule/scheduleStore';
import { useTasksStore } from '../tasks/tasksStore';
import { getNextDeadline, getOpenTasks, getOverdueCount } from './subjectStats';
import { SubjectScene } from './SubjectScene';
import styles from './SubjectRow.module.css';

/** Предмет крупно: живой чертёж, название, когда следующая пара и ближайший срок. Чертёж оживает под курсором. */
export function SubjectRow({ subject }: { subject: Subject }) {
  const { today, time } = useClock();
  const ready = useSyncReady();
  const schedule = useScheduleData();
  const tasks = useTasksStore((state) => state.tasks);
  const materials = useMaterialsStore((state) => state.materials);
  const lectureNotes = useLectureNotesStore((state) => state.lectureNotes);
  const deadlines = useGroupStore((state) => state.deadlines);
  const done = useGroupStore((state) => state.deadlinesDone);
  const [play, setPlay] = useState(false);

  const next = nextOccurrence(subject.id, today, time, schedule);
  const openTaskCount = getOpenTasks(tasks, subject.id).length;
  // Как вкладка «Материалы» предмета: файлы без ссылок + конспекты
  const materialCount =
    materials.filter((material) => material.subjectId === subject.id && material.type !== 'link').length +
    lectureNotes.filter((note) => note.subjectId === subject.id && !note.archived).length;
  const nextDeadline = getNextDeadline(tasks, subject.id, today, { deadlines, done });
  const overdue = getOverdueCount(tasks, subject.id, today, { deadlines, done });
  const counts = [
    openTaskCount > 0 && pluralize(openTaskCount, ['задача', 'задачи', 'задач']),
    ready && materialCount > 0 && pluralize(materialCount, ['материал', 'материала', 'материалов']),
  ].filter(Boolean);

  return (
    <li
      className={styles.row}
      data-morph-scope
      onPointerEnter={(event) => event.pointerType === 'mouse' && setPlay(true)}
      onPointerLeave={() => setPlay(false)}
      onFocus={(event) => event.target.matches(':focus-visible') && setPlay(true)}
      onBlur={() => setPlay(false)}
    >
      <span data-morph-art className={styles.art}>
        <SubjectScene subjectId={subject.id} name={subject.name} play={play} />
      </span>
      <div className={styles.what}>
        <Link to={`/subjects/${subject.id}`} className={styles.name} data-morph>
          {subject.name}
        </Link>
        <span className={styles.teacher}>{subject.teacherPrimary ?? 'Преподаватель не указан'}</span>
      </div>
      <div className={styles.when}>
        {next ? (
          <>
            <strong>
              {next.date <= addDays(today, 1) ? formatDayLabel(next.date, today) : formatWeekdayDate(next.date)}, {next.details.startTime}
            </strong>
            <span>
              {CLASS_TYPE_LABELS[next.details.type]}
              {next.details.room && ` в ${next.details.room}`}
            </span>
          </>
        ) : (
          <span>Пар пока нет</span>
        )}
      </div>
      <div className={styles.due}>
        <strong className={cn(overdue > 0 ? styles.overdue : !nextDeadline && styles.none)}>
          {overdue > 0 ? `Просрочено: ${overdue}` : nextDeadline ? `Срок ${formatShortDate(nextDeadline)}` : ready ? 'Сроков нет' : '—'}
        </strong>
        {counts.length > 0 && <span>{counts.join(', ')}</span>}
      </div>
    </li>
  );
}
