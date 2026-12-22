import { FileText, FolderOpen } from 'lucide-react';
import { useMemo, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { AnimatedNumber } from '../../components/ui/AnimatedNumber';
import { buttonClass } from '../../components/ui/Button';
import { cn } from '../../lib/cn';
import { addDays, formatDayLabel, formatDuration, formatShortDate, formatWeekdayDate, minutesBetween } from '../../lib/dates';
import { classTypeColorVar, CLASS_TYPE_LABELS } from '../schedule/labels';
import { takesPlace, type ClassOccurrence } from '../schedule/occurrences';
import type { ClassDetails, ClassType, ISODate } from '../../types/models';
import { SUBJECT_FOLDERS } from '../../data/m3102';
import { useLectureNotesStore } from '../materials/lectureNotesStore';
import { compareLessons } from '../materials/noteOrder';
import { labelMatches, lessonNumber, parseLessonLabel } from '../schedule/lessons';
import { useScheduleData } from '../schedule/scheduleStore';
import { useSubjectName } from '../subjects/subjectsStore';
import type { ClassStatus } from './classStatus';
import { LiveIcon } from '../../components/ice/LiveIcon';
import styles from './NextClassBlock.module.css';
import { ClassChangeAlert } from '../schedule/ScheduleSource';

interface NextClassBlockProps {
  status: ClassStatus;
  /** Все занятия дня, который показывает полоска (сегодня; когда пары кончились — день следующей пары) */
  occurrences: ClassOccurrence[];
  todayOccurrences?: ClassOccurrence[];
  /** День полоски */
  date: ISODate;
  today: ISODate;
  /** Текущее время "HH:mm" */
  time: string;
}

/**
 * Главная карточка страницы: что идёт сейчас или что будет дальше. Крупное время (или сколько осталось до конца пары)
 * и полоска дня с метками всех пар — наверху страницы они лежат на стеклянной панели над пейзажем дня (TodayPage, DayScene).
 */
export function NextClassBlock({ status, occurrences, todayOccurrences = occurrences, date, today, time }: NextClassBlockProps) {
  const isNow = status.kind === 'now';
  const upcoming = status.kind === 'finished' ? status.next?.occurrence : status.occurrence;
  const details = upcoming?.details;
  const found = useClassNote(upcoming);

  return (
    <section className={cn(styles.block, isNow && styles.now)} aria-label="Ближайшая пара">
      <div className={styles.window}>
        <div className={styles.status}>
          <p>
            {isNow && <span className={styles.liveDot} aria-hidden />}
            {isNow ? 'Идёт сейчас' : status.kind === 'next' ? 'Следующая пара' : 'Пар сегодня больше нет'}
          </p>
          {status.kind === 'next' && <p className="ice-tag">через {formatDuration(status.minutesUntil)}</p>}
          {status.kind === 'now' && <p className="ice-tag">до {status.occurrence.details.endTime}</p>}
          {status.kind === 'finished' && status.next && <p className="ice-tag">{status.next.dayLabel}</p>}
        </div>
        <div className={styles.main}>
          {details ? (
            <>
              <p className={styles.big}>{status.kind === 'now' ? <Remaining minutes={status.minutesLeft} /> : <span>{details.startTime}</span>}</p>
              <div className={styles.info}>
                <p className={styles.title}>
                  <SubjectName subjectId={details.subjectId} />
                </p>
                <ClassDetailsLine details={details} showTime={status.kind !== 'finished'} />
              </div>
            </>
          ) : (
            <p className={styles.title}>Нет пар в ближайшие 7 дней</p>
          )}
        </div>
        {details && (
          <div className={styles.actions}>
            {found && (
              <Link to={`/materials/notes/${found.note.id}`} className={buttonClass('secondary', 'md')}>
                <LiveIcon icon={FileText} size={14} />
                {found.exact ? 'Конспект' : `Последний конспект · ${found.note.lectureNumber}`}
              </Link>
            )}
            <Link to={`/subjects/${details.subjectId}?tab=materials`} className={buttonClass('secondary', 'md')}>
              <LiveIcon icon={FolderOpen} size={14} />
              Материалы
            </Link>
          </div>
        )}

        <DayRail occurrences={occurrences} date={date} today={today} time={time} />
      </div>

      {todayOccurrences
        .filter((item) => !takesPlace(item) && item.sourceChange)
        .map((item) => (
          <ClassChangeAlert key={item.key} occurrence={item} subject />
        ))}
      {upcoming?.sourceChange && <ClassChangeAlert occurrence={upcoming} />}
    </section>
  );
}

/**
 * Конспект к этой паре — тот же поиск, что в карточке занятия в расписании (номер пары → папка «Лекция N»).
 * Такого ещё нет — последний конспект предмета, но с честной подписью: это не материал именно этой пары.
 */
function useClassNote(occurrence: ClassOccurrence | undefined) {
  const notes = useLectureNotesStore((state) => state.lectureNotes);
  const schedule = useScheduleData();
  return useMemo(() => {
    if (!occurrence) return undefined;
    const ofSubject = notes.filter(
      (item) => item.subjectId === occurrence.details.subjectId && !item.archived && parseLessonLabel(item.lectureNumber),
    );
    const lesson = lessonNumber(occurrence, schedule);
    const exact = lesson ? ofSubject.find((item) => labelMatches(item.lectureNumber, lesson)) : undefined;
    if (exact) return { note: exact, exact: true };
    const latest = ofSubject.sort(compareLessons).at(-1);
    return latest ? { note: latest, exact: false } : undefined;
  }, [notes, schedule, occurrence]);
}

/** Отрезок на полоске дня — цвет типа пары, как в расписании */
const typeColor = (type?: ClassType) => (type ? ({ '--type-color': classTypeColorVar(type) } as CSSProperties) : undefined);

function SubjectName({ subjectId }: { subjectId: string }) {
  return <>{useSubjectName(subjectId)}</>;
}

/** Сколько осталось до конца пары: меньше часа — «38 мин», больше — «1:25» */
function Remaining({ minutes }: { minutes: number }) {
  if (minutes >= 60) {
    return (
      <>
        <span>
          {Math.floor(minutes / 60)}:{String(minutes % 60).padStart(2, '0')}
        </span>
        <small>ч до конца</small>
      </>
    );
  }
  return (
    <>
      <AnimatedNumber value={minutes} />
      <small>мин до конца</small>
    </>
  );
}

/** Короткие имена предметов — как называются папки группы: «Матан», «ДМ» */
const SHORT_NAMES: Record<string, string> = Object.fromEntries(Object.entries(SUBJECT_FOLDERS).map(([name, id]) => [id, name]));

const minutesOf = (hhmm: string) => minutesBetween('00:00', hhmm);

/**
 * Весь день одной полоской: пара — отрезок цвета её типа с коротким именем предмета, шире — длиннее. Прошедшие бледнее,
 * у текущей снизу полоска — сколько уже прошло, тонкая линия — «сейчас». Чисто для обзора: те же пары подробно перечислены в блоке «Сегодня», поэтому скрыта от скринридеров.
 */
function DayRail({ occurrences, date, today, time }: { occurrences: ClassOccurrence[]; date: ISODate; today: ISODate; time: string }) {
  const classes = occurrences.filter(takesPlace);
  if (classes.length === 0) return null;

  const starts = classes.map((item) => minutesOf(item.details.startTime));
  const ends = classes.map((item) => minutesOf(item.details.endTime));
  const from = Math.min(8 * 60, Math.floor(Math.min(...starts) / 60) * 60);
  const to = Math.max(18 * 60, Math.ceil(Math.max(...ends) / 60) * 60);
  const at = (minute: number) => `${((minute - from) / (to - from)) * 100}%`;
  // «Сейчас» и прошедшие пары — только у сегодняшнего дня; у завтрашнего все отрезки одинаковые
  const live = date === today;
  const now = live ? minutesOf(time) : -1;
  const dayLabel = date <= addDays(today, 1) ? `${formatDayLabel(date, today)}, ${formatShortDate(date)}` : formatWeekdayDate(date);
  const hours = Array.from({ length: Math.floor((to - from) / 120) + 1 }, (_, index) => from / 60 + index * 2);

  return (
    <div className={styles.rail} aria-hidden>
      <p className={styles.railDay}>{dayLabel}</p>
      <div className={styles.track}>
        {classes.map((item, index) => {
          const start = starts[index]!;
          const end = ends[index]!;
          // Сколько идущей пары уже прошло — её отрезок залит до этого места
          const passed = now >= start && now < end ? `${((now - start) / (end - start)) * 100}%` : undefined;
          return (
            <span
              key={item.key}
              className={cn(styles.segment, now >= end && styles.past)}
              style={{ left: at(start), width: `calc(${at(end)} - ${at(start)})`, ...typeColor(item.details.type) }}
            >
              <span>{SHORT_NAMES[item.details.subjectId]}</span>
              {passed && <i style={{ width: passed }} />}
            </span>
          );
        })}
        {now >= from && now <= to && <span className={styles.nowLine} style={{ left: at(now) }} />}
      </div>
      <div className={styles.ticks}>
        {hours.map((hour) => (
          <span key={hour} style={{ left: at(hour * 60) }}>
            {hour}
          </span>
        ))}
      </div>
    </div>
  );
}

interface ClassDetailsLineProps {
  details: ClassDetails;
  showTime?: boolean;
}

function ClassDetailsLine({ details, showTime = false }: ClassDetailsLineProps) {
  return (
    <p className={styles.details}>
      <span>{CLASS_TYPE_LABELS[details.type]}</span>
      {details.room && <span>Аудитория {details.room}</span>}
      {showTime && (
        <span>
          {details.startTime} — {details.endTime}
        </span>
      )}
    </p>
  );
}
