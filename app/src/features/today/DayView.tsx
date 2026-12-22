import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { SECTIONS } from '../../app/navigation';
import { Checkbox } from '../../components/ui/Checkbox';
import { LinesSkeleton } from '../../components/ui/LinesSkeleton';
import { cn } from '../../lib/cn';
import { addDays, daysBetween, formatDuration, formatOnWeekday, formatShortDate, getWeekdayName, minutesBetween } from '../../lib/dates';
import { pluralize } from '../../lib/pluralize';
import { useSyncReady } from '../../services/syncStore';
import type { ISODate } from '../../types/models';
import { CLASS_TYPE_LABELS, OCCURRENCE_BADGES } from '../schedule/labels';
import { getOccurrencesForDate, takesPlace, type ClassOccurrence, type ScheduleData } from '../schedule/occurrences';
import { ClassChangeAlert } from '../schedule/ScheduleSource';
import { useSubjectName } from '../subjects/subjectsStore';
import type { ClassStatus } from './classStatus';
import { useDueItems, type DueItem } from './dueList';
import { useClassNote } from './NextClassBlock';
import styles from './DayView.module.css';

interface DayViewProps {
  status: ClassStatus;
  /** Пары дня, который показываем: сегодня, а когда они кончились — день следующей пары */
  occurrences: ClassOccurrence[];
  date: ISODate;
  today: ISODate;
  time: string;
  schedule: ScheduleData;
  /** Дорожка ёжика — под листом */
  children?: ReactNode;
}

/** Перерыв длиннее обычного — «окно»: на него строят планы */
const WINDOW_MINUTES = 40;

const LOOK_AHEAD = 7;

/** Следующий за `date` день с парами — не дальше недели */
function nextStudyDay(date: ISODate, schedule: ScheduleData) {
  for (let offset = 1; offset <= LOOK_AHEAD; offset++) {
    const day = addDays(date, offset);
    const occurrences = getOccurrencesForDate(day, schedule);
    if (occurrences.some(takesPlace)) return { date: day, occurrences };
  }
  return undefined;
}

/** Главная «День»: без карточек. Слева — пары столбцом по времени, ближайшая крупно; справа — всё, что сдать, по датам */
export function DayView({ status, occurrences, date, today, time, schedule, children }: DayViewProps) {
  const after = occurrences.length > 0 ? nextStudyDay(date, schedule) : undefined;
  return (
    <>
      <div className={styles.sheet}>
        <div>
          <Classes date={date} occurrences={occurrences} today={today} time={time} status={status} />
          {after && <Classes {...after} today={today} time={time} />}
        </div>
        <DueList today={today} />
      </div>
      {children}
    </>
  );
}

interface ClassesProps {
  date: ISODate;
  occurrences: ClassOccurrence[];
  today: ISODate;
  time: string;
  /** Есть только у дня с ближайшей парой */
  status?: ClassStatus;
}

function Classes({ date, occurrences, today, time, status }: ClassesProps) {
  const focus = status?.kind === 'finished' ? status.next?.occurrence.key : status?.occurrence.key;
  const title = date === today ? 'Сегодня' : date === addDays(today, 1) ? `Завтра, ${getWeekdayName(date).toLowerCase()}` : formatOnWeekday(date);
  const held = occurrences.filter(takesPlace);
  return (
    <section className={status ? undefined : styles.after} aria-labelledby={`day-${date}`}>
      <h2 id={`day-${date}`}>{title}</h2>
      {occurrences.length === 0 ? (
        <p className={styles.empty}>В ближайшую неделю пар нет.</p>
      ) : (
        <ol>
          {occurrences.map((item) => {
            const before = held[held.indexOf(item) - 1];
            const gap = before ? minutesBetween(before.details.endTime, item.details.startTime) : 0;
            return (
              <ClassRow
                key={item.key}
                item={item}
                gap={gap}
                status={item.key === focus ? status : undefined}
                past={date === today && item.details.endTime <= time}
              />
            );
          })}
        </ol>
      )}
    </section>
  );
}

function ClassRow({ item, gap, status, past }: { item: ClassOccurrence; gap: number; status?: ClassStatus; past: boolean }) {
  const { details } = item;
  const name = useSubjectName(details.subjectId);
  const found = useClassNote(status ? item : undefined);
  const off = !takesPlace(item);
  const badge = OCCURRENCE_BADGES[item.status];
  const when =
    status?.kind === 'now'
      ? `ещё ${formatDuration(status.minutesLeft)}`
      : status?.kind === 'next'
        ? `через ${formatDuration(status.minutesUntil)}`
        : '';

  return (
    <>
      {gap >= WINDOW_MINUTES && !off && <li className={styles.window}>окно {formatDuration(gap)}</li>}
      <li
        className={cn(styles.class, status && styles.focus, past && styles.past, off && styles.off)}
        aria-current={status?.kind === 'now' || undefined}
      >
        <time>{details.startTime}</time>
        <div>
          <h3>
            <Link to={`/subjects/${details.subjectId}`}>{name}</Link>
          </h3>
          <p>
            {CLASS_TYPE_LABELS[details.type]}
            {details.room && `, ауд. ${details.room}`}
            {`, до ${details.endTime}`}
            {badge && <em> {badge.label.toLowerCase()}</em>}
          </p>
          {found && (
            <p className={styles.links}>
              <Link to={`/materials/notes/${found.note.id}`}>
                {found.exact ? 'Конспект этой пары' : `Последний конспект, ${found.note.lectureNumber}`}
              </Link>
              <Link to={`/subjects/${details.subjectId}?tab=materials`}>Все материалы</Link>
            </p>
          )}
          {item.sourceChange && <ClassChangeAlert occurrence={item} />}
        </div>
        {when && <strong className={styles.when}>{when}</strong>}
      </li>
    </>
  );
}

const SHOWN = 7;

/** «Сдать»: дедлайны и домашка вместе, по датам. Просроченное свёрнуто — оно уже не про сегодня */
function DueList({ today }: { today: ISODate }) {
  const { items, toggle } = useDueItems();
  const ready = useSyncReady();
  const open = items.filter((item) => !item.done);
  const ahead = open.filter((item) => !item.date || item.date >= today);
  const late = open.filter((item) => item.date && item.date < today).reverse();

  const row = (item: DueItem, index: number, list: DueItem[]) => (
    <li key={item.kind + item.id} className={styles.due}>
      {/* Дата — один раз на день */}
      <span className={styles.date}>{list[index - 1]?.date !== item.date && (item.date ? formatShortDate(item.date) : 'без срока')}</span>
      <Checkbox
        celebrate
        aria-label={`Отметить «${[item.subject, item.text].filter(Boolean).join(': ')}» выполненным`}
        checked={item.done}
        onChange={(event) => toggle(item, event.target.checked)}
      />
      <Link to={item.kind === 'deadline' ? SECTIONS.deadlines.path : SECTIONS.homework.path}>
        {item.subject && <b>{item.subject}</b>} {item.text}
      </Link>
      {item.date >= today && daysBetween(today, item.date) <= 2 && (
        <strong className={styles.soon}>{['сегодня', 'завтра', 'послезавтра'][daysBetween(today, item.date)]}</strong>
      )}
    </li>
  );

  return (
    <section aria-labelledby="day-due">
      <h2 id="day-due">Сдать</h2>
      {!ready ? (
        <LinesSkeleton label="Загружаем дедлайны" />
      ) : (
        <>
          {ahead.length > 0 ? <ul>{ahead.slice(0, SHOWN).map(row)}</ul> : <p className={styles.empty}>Впереди сроков нет.</p>}
          {ahead.length > SHOWN && (
            <Link className={styles.more} to={SECTIONS.deadlines.path}>
              Ещё {ahead.length - SHOWN}
            </Link>
          )}
          {late.length > 0 && (
            <details className={styles.late}>
              <summary>Просрочено: {pluralize(late.length, ['дело', 'дела', 'дел'])}</summary>
              <ul>{late.map(row)}</ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
