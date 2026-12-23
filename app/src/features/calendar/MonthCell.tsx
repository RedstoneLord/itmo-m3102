import type { CSSProperties } from 'react';
import { Plus } from 'lucide-react';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { cn } from '../../lib/cn';
import { formatShortDate, getDayOfMonth } from '../../lib/dates';
import { pluralize } from '../../lib/pluralize';
import type { ISODate } from '../../types/models';
import { DayLoad } from '../schedule/DayStrip';
import type { ClassOccurrence } from '../schedule/occurrences';
import { useEditMode } from '../settings/EditModeContext';
import type { DueEntry } from './calendarEntries';
import { CalendarEntryChip } from './CalendarEntryChip';
import styles from './MonthCell.module.css';

const MAX_VISIBLE = 3;

interface MonthCellProps {
  date: ISODate;
  /** Номер клетки в сетке — задержка каскада появления */
  index: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  pairs: ClassOccurrence[];
  dues: DueEntry[];
  scheduleChange?: 'cancelled' | 'changed';
  onOpenDay: (date: ISODate) => void;
  onSelectEntry: (entry: DueEntry) => void;
  onAddEvent: (date: ISODate) => void;
}

/** День месяца: пары — полоской занятых часов, словами — то, ради чего открывают месяц: сроки, ДЗ и события. Клетка целиком открывает день. */
export function MonthCell({
  date,
  index,
  isCurrentMonth,
  isToday,
  pairs,
  dues,
  scheduleChange,
  onOpenDay,
  onSelectEntry,
  onAddEvent,
}: MonthCellProps) {
  const { isEditMode } = useEditMode();
  const visible = dues.slice(0, dues.length > MAX_VISIBLE ? MAX_VISIBLE - 1 : MAX_VISIBLE);
  const count = pairs.length ? pluralize(pairs.length, ['пара', 'пары', 'пар']) : '';

  return (
    <div
      className={cn(styles.cell, !isCurrentMonth && styles.outside, isToday && styles.today)}
      style={{ '--i': index } as CSSProperties}
      // Мышью и пальцем — вся клетка, с клавиатуры — число
      onClick={(event) => !(event.target as Element).closest('button') && onOpenDay(date)}
    >
      <div className={styles.header}>
        <button
          type="button"
          className={styles.dayNumber}
          title={[formatShortDate(date, 'long'), count].filter(Boolean).join(': ')}
          onClick={() => onOpenDay(date)}
        >
          {getDayOfMonth(date)}
        </button>
        {scheduleChange && (
          <span
            className={styles.change}
            data-cancelled={scheduleChange === 'cancelled'}
            role="img"
            aria-label="Есть изменения в расписании"
            title="Есть изменения в расписании"
          />
        )}
        <span className={styles.count}>{count}</span>
        {isEditMode && (
          <button type="button" className={styles.addButton} aria-label="Добавить событие" onClick={() => onAddEvent(date)}>
            <LiveIcon icon={Plus} size={13} />
          </button>
        )}
      </div>
      {pairs.length > 0 && <DayLoad occurrences={pairs} className={styles.load} />}

      <div className={styles.entries}>
        {visible.map((entry) => (
          <CalendarEntryChip key={entry.key} entry={entry} onSelect={onSelectEntry} />
        ))}
        {dues.length > visible.length && (
          <button type="button" className={styles.more} onClick={() => onOpenDay(date)}>
            ещё {dues.length - visible.length}
          </button>
        )}
      </div>
    </div>
  );
}
