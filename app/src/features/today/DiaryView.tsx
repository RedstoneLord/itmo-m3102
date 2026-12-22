import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { SECTIONS } from '../../app/navigation';
import { Checkbox } from '../../components/ui/Checkbox';
import { SUBJECT_SHORT_NAMES } from '../../data/m3102';
import { cn } from '../../lib/cn';
import { getDayOfMonth, getWeekday, getWeekdayName } from '../../lib/dates';
import { useMediaQuery } from '../../lib/useMediaQuery';
import type { ISODate } from '../../types/models';
import { CLASS_TYPE_LABELS } from '../schedule/labels';
import { getOccurrencesForDate, takesPlace, type ClassOccurrence, type ScheduleData } from '../schedule/occurrences';
import { useSubjectName } from '../subjects/subjectsStore';
import { diaryDay, type DiaryRow } from './diaryDays';
import { useDueItems, type DueItem } from './dueList';
import styles from './DiaryView.module.css';

interface DiaryViewProps {
  /** Дни разворота: с понедельника по субботу */
  dates: ISODate[];
  today: ISODate;
  time: string;
  schedule: ScheduleData;
  children?: ReactNode;
}

/** Меньше строк — день выглядит оборванным: в дневнике место под пары расчерчено заранее */
const MIN_ROWS = 4;

/** Главная «Дневник»: разворот школьного дневника. В строке — пара и что к ней сдать; срок группы — вторым пером, как запись учителя */
export function DiaryView({ dates, today, time, schedule, children }: DiaryViewProps) {
  const narrow = useMediaQuery('(max-width: 767px)');
  const { items, toggle } = useDueItems();
  // На телефоне прошедшие дни только отодвигали бы сегодняшний
  const shown = narrow && dates.includes(today) ? dates.filter((date) => date >= today) : dates;
  const days = shown.map((date) => ({
    date,
    rows: diaryDay(
      getOccurrencesForDate(date, schedule),
      items.filter((item) => item.date === date),
    ),
  }));
  const lines = narrow ? 0 : Math.max(MIN_ROWS, ...days.map((day) => day.rows.length));

  return (
    <>
      <div className={styles.spread} style={{ gridTemplateRows: narrow ? undefined : `repeat(${Math.ceil(days.length / 2)}, auto)` }}>
        {days.map(({ date, rows }) => (
          <section
            key={date}
            className={cn(styles.day, date === today && styles.today, date < today && styles.past)}
            aria-label={getWeekdayName(date)}
          >
            <h2>
              {getWeekdayName(date)} <span>{getDayOfMonth(date)}</span>
            </h2>
            <ol>
              {rows.map((row, index) => (
                <Line key={row.lesson?.key ?? index} row={row} now={date === today ? time : undefined} onToggle={toggle} />
              ))}
              {rows.length === 0 && narrow && <li className={styles.free}>Пар нет</li>}
              {Array.from({ length: Math.max(0, lines - rows.length) }, (_, index) => (
                <li key={`empty-${index}`} aria-hidden />
              ))}
            </ol>
          </section>
        ))}
      </div>
      {children}
    </>
  );
}

function Line({ row: { lesson, due }, now, onToggle }: { row: DiaryRow; now?: string; onToggle: (item: DueItem, done: boolean) => void }) {
  const details = lesson?.details;
  const current = Boolean(now && details && details.startTime <= now && now < details.endTime && takesPlace(lesson!));
  return (
    <li className={cn(current && styles.current, lesson && !takesPlace(lesson) && styles.off)} aria-current={current || undefined}>
      <time>{details?.startTime}</time>
      <div className={styles.subject}>{lesson ? <Lesson lesson={lesson} /> : due[0]?.subject || 'Общее'}</div>
      <div className={styles.tasks}>
        {due.map((item) => (
          <span key={item.kind + item.id} className={cn(styles.task, item.kind === 'deadline' && styles.deadline, item.done && styles.done)}>
            <Checkbox
              celebrate
              aria-label={`Отметить «${[item.subject, item.text].filter(Boolean).join(': ')}» выполненным`}
              checked={item.done}
              onChange={(event) => onToggle(item, event.target.checked)}
            />
            <Link to={item.kind === 'deadline' ? SECTIONS.deadlines.path : SECTIONS.homework.path} title={item.text}>
              {item.text}
            </Link>
          </span>
        ))}
      </div>
    </li>
  );
}

function Lesson({ lesson }: { lesson: ClassOccurrence }) {
  const { details } = lesson;
  const name = useSubjectName(details.subjectId);
  return (
    <>
      <Link to={`/subjects/${details.subjectId}`} title={name}>
        {SUBJECT_SHORT_NAMES[details.subjectId] ?? name}
      </Link>
      <small>
        {CLASS_TYPE_LABELS[details.type].toLowerCase()}
        {details.room && `, ${details.room}`}
      </small>
    </>
  );
}

/** Есть ли пары в воскресенье — тогда разворот на семь дней */
export const diaryDates = (week: ISODate[], schedule: ScheduleData) =>
  week.filter((date) => getWeekday(date) < 7 || getOccurrencesForDate(date, schedule).some(takesPlace));
