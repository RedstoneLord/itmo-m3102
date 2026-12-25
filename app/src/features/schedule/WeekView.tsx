import { CalendarDays, Plus } from 'lucide-react';
import type { CSSProperties } from 'react';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { HogSpot } from '../../components/hedgehog/HogSpot';
import { EmptyState } from '../../components/ui/EmptyState';
import { cn } from '../../lib/cn';
import { formatDuration, formatShortDate, getDayOfMonth, getShortWeekdayName, getWeekdayName, timeToMinutes } from '../../lib/dates';
import { pluralize } from '../../lib/pluralize';
import { useMediaQuery } from '../../lib/useMediaQuery';
import type { ISODate } from '../../types/models';
import { useEditMode } from '../settings/EditModeContext';
import type { OccurrenceAction } from './OccurrenceMenuItems';
import { takesPlace, type ClassOccurrence, type DaySchedule } from './occurrences';
import { WeekAgenda } from './WeekAgenda';
import { freeTimes, gridBounds, layoutDay, pairTimes, stripsOf } from './weekGrid';
import { WeekOccurrenceCard } from './WeekOccurrenceCard';
import styles from './WeekView.module.css';

interface WeekViewProps {
  days: DaySchedule[];
  today: ISODate;
  time: string;
  onOpenDay: (date: ISODate) => void;
  onAddDate: (date: ISODate) => void;
  onAction: (action: OccurrenceAction, occurrence: ClassOccurrence) => void;
}

/** Последняя пара дня, которая состоится: «до 18:40» — первое, что хочется знать о дне */
function dayNote({ occurrences }: DaySchedule): string {
  const pairs = occurrences.filter(takesPlace);
  if (pairs.length === 0) return 'пар нет';
  const end = pairs.map((item) => item.details.endTime).sort();
  return `${pluralize(pairs.length, ['пара', 'пары', 'пар'])} до ${end[end.length - 1]}`;
}

/**
 * Неделя: по высоте — время, слева подписаны сами пары, а не круглые часы, поэтому на карточках времени нет. Пустой день уступает ширину
 * остальным, окна подписаны, на линии «сейчас» стоит ёжик. Масштаб — по высоте окна: неделя видна целиком. На планшете сетка листается
 * вбок по дням, на телефоне вместо неё список.
 */
export function WeekView({ days, today, time, onOpenDay, onAddDate, onAction }: WeekViewProps) {
  const { isEditMode } = useEditMode();
  const narrow = useMediaQuery('(max-width: 767px)');
  // Воскресенье — только если в него есть пары
  const shown = days.filter((day, index) => index < 6 || day.occurrences.length > 0);
  const now = timeToMinutes(time);

  if (!isEditMode && shown.every((day) => day.occurrences.length === 0)) {
    return <EmptyState icon={CalendarDays} title="На этой неделе пар нет" description="Каникулы или неделя вне семестра." />;
  }

  // Телефон — неделя списком по дням: сетку в 6–7 колонок на узком экране приходилось листать вбок
  if (narrow) return <WeekAgenda days={days} today={today} time={time} onAddDate={onAddDate} onAction={onAction} />;

  const { from, to } = gridBounds(shown);
  const times = pairTimes(shown);
  const showNow = now >= from && now <= to && shown.some((day) => day.date === today);
  const upcoming = shown
    .flatMap((day) => day.occurrences)
    .filter((item) => takesPlace(item) && (item.date > today || (item.date === today && item.details.startTime > time)))
    .sort((a, b) => (a.date + a.details.startTime).localeCompare(b.date + b.details.startTime))[0];

  return (
    <div className={styles.scroller}>
      <div
        className={styles.grid}
        style={
          {
            '--span': to - from,
            gridTemplateColumns: `var(--gutter) ${shown.map((day) => (day.occurrences.length || isEditMode ? `minmax(calc(var(--day) + ${stripsOf(day.occurrences)} * var(--strip)), 1fr)` : 'minmax(76px, 0.42fr)')).join(' ')}`,
          } as CSSProperties
        }
      >
        <div className={styles.corner} />
        {shown.map((day) => (
          <div key={day.date} className={cn(styles.header, day.date === today && styles.headerToday)}>
            <button
              type="button"
              className={styles.dayButton}
              aria-label={`${getWeekdayName(day.date)}, ${formatShortDate(day.date, 'long')}: ${dayNote(day)}`}
              onClick={() => onOpenDay(day.date)}
            >
              <span className={styles.dayName}>
                {getShortWeekdayName(day.date)} <b>{getDayOfMonth(day.date)}</b>
                {day.occurrences.some((item) => item.sourceChange) && (
                  <i
                    className={styles.changes}
                    data-cancelled={day.occurrences.some((item) => item.sourceChange && !takesPlace(item)) || undefined}
                    role="img"
                    aria-label="Есть изменения в расписании"
                    title="Есть изменения в расписании"
                  />
                )}
              </span>
              <span className={styles.dayNote}>{dayNote(day)}</span>
            </button>
            {isEditMode && (
              <button type="button" className={styles.addButton} aria-label="Добавить пару" title="Добавить пару" onClick={() => onAddDate(day.date)}>
                <LiveIcon icon={Plus} size={13} />
              </button>
            )}
          </div>
        ))}

        <div className={styles.gutter} aria-hidden>
          {times.map((pair) => (
            <span
              key={pair.startTime}
              className={styles.pair}
              style={{ '--top': pair.start - from, '--len': pair.end - pair.start } as CSSProperties}
            >
              <b>{pair.startTime}</b>
              {pair.endTime}
            </span>
          ))}
          {showNow && (
            <span className={styles.clock} style={{ '--top': now - from } as CSSProperties}>
              {time}
            </span>
          )}
        </div>

        {shown.map((day) => {
          const isToday = day.date === today;
          const slots = layoutDay(day.occurrences);
          return (
            <div key={day.date} className={cn(styles.column, isToday && styles.columnToday)} style={{ '--now': now - from } as CSSProperties}>
              {/* Под карточками: идущую пару линия не зачёркивает — в ней прогресс показывает полоска слева */}
              {isToday && showNow && <div className={styles.now} />}
              {freeTimes(slots).map(({ start, end }) => (
                <span key={start} className={styles.free} style={{ '--top': start - from, '--len': end - start } as CSSProperties}>
                  окно {formatDuration(end - start)}
                </span>
              ))}
              {slots.map(({ occurrence, start, end, lane, lanes, strips, strip }) => (
                <div
                  key={occurrence.key}
                  className={cn(styles.slot, strip && styles.strip)}
                  style={{ '--top': start - from, '--len': end - start, '--lane': lane, '--lanes': lanes, '--strips': strips } as CSSProperties}
                >
                  <WeekOccurrenceCard
                    occurrence={occurrence}
                    today={today}
                    time={time}
                    onAction={onAction}
                    past={day.date < today || (isToday && end <= now)}
                    next={occurrence === upcoming}
                    strip={strip}
                    ownTime={!times.some((pair) => pair.start === start && pair.endTime === occurrence.details.endTime)}
                  />
                </div>
              ))}
              {isToday && showNow && <HogSpot size={10} className={styles.hog} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
