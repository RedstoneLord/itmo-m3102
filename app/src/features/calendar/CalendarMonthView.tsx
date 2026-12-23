import type { CSSProperties } from 'react';
import { cn } from '../../lib/cn';
import type { ISODate } from '../../types/models';
import { getOccurrencesForDate, takesPlace } from '../schedule/occurrences';
import { getCalendarEntriesForDate, type CalendarData, type DueEntry } from './calendarEntries';
import { MonthCell } from './MonthCell';
import { chunkIntoWeeks, getMonthGridDates } from './monthGrid';
import styles from './CalendarMonthView.module.css';

const WEEKDAY_HEADERS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

interface CalendarMonthViewProps {
  /** Любая дата внутри показанного месяца */
  anchor: ISODate;
  today: ISODate;
  data: CalendarData;
  onOpenDay: (date: ISODate) => void;
  onSelectEntry: (entry: DueEntry) => void;
  onAddEvent: (date: ISODate) => void;
}

/** Месяц сеткой. Недели, где нет ни одного дня этого месяца, не показываем */
export function CalendarMonthView({ anchor, today, data, onOpenDay, onSelectEntry, onAddEvent }: CalendarMonthViewProps) {
  const month = anchor.slice(0, 7);
  const weeks = chunkIntoWeeks(getMonthGridDates(anchor)).filter((week) => week.some((date) => date.startsWith(month)));

  return (
    <div className={cn('glass-edge', styles.month)} style={{ '--weeks': weeks.length } as CSSProperties}>
      <div className={styles.weekdays} aria-hidden>
        {WEEKDAY_HEADERS.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>

      <div className={styles.grid}>
        {weeks.flat().map((date, index) => {
          const occurrences = getOccurrencesForDate(date, data.schedule);
          const changed = occurrences.filter((item) => item.sourceChange);
          return (
            <MonthCell
              key={date}
              date={date}
              index={index}
              isCurrentMonth={date.startsWith(month)}
              isToday={date === today}
              pairs={occurrences.filter(takesPlace)}
              dues={getCalendarEntriesForDate(date, data).filter((entry) => entry.kind !== 'class')}
              scheduleChange={changed.length === 0 ? undefined : changed.every(takesPlace) ? 'changed' : 'cancelled'}
              onOpenDay={onOpenDay}
              onSelectEntry={onSelectEntry}
              onAddEvent={onAddEvent}
            />
          );
        })}
      </div>
    </div>
  );
}
