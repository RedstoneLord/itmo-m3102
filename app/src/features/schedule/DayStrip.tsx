import { motion } from 'framer-motion';
import type { CSSProperties } from 'react';
import { cn } from '../../lib/cn';
import { formatShortDate, getDayOfMonth, getShortWeekdayName, getWeekdayName, minutesBetween } from '../../lib/dates';
import { SPRING_SNAPPY } from '../../lib/motion';
import { pluralize } from '../../lib/pluralize';
import { onRovingKeyDown } from '../../lib/rovingKeys';
import type { ISODate } from '../../types/models';
import { classTypeColorVar } from './labels';
import { takesPlace, type ClassOccurrence, type DaySchedule } from './occurrences';
import styles from './DayStrip.module.css';

/** Края учебного дня на полоске загрузки */
const OPENS = '08:00';
const CLOSES = 13 * 60;

const share = (time: string) => `${Math.max(0, Math.min(100, (minutesBetween(OPENS, time) / CLOSES) * 100)).toFixed(1)}%`;

/** Учебный день полоской: какие часы заняты и чем. Рисунок — словами то же говорит подпись рядом */
export function DayLoad({ occurrences, className }: { occurrences: ClassOccurrence[]; className?: string }) {
  return (
    <span className={cn(styles.load, className)} aria-hidden>
      {occurrences.map((item) => (
        <i
          key={item.key}
          style={
            {
              left: share(item.details.startTime),
              right: `calc(100% - ${share(item.details.endTime)})`,
              '--type-color': classTypeColorVar(item.details.type),
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}

/** Обёртка строк под лентой: они занимают лист от края до края */
export const dayRowsClass = styles.rows;

interface DayStripProps {
  /** Своё имя у каждой ленты: по нему переезжает подложка выбранного дня */
  id: string;
  label: string;
  days: DaySchedule[];
  selected: ISODate;
  today: ISODate;
  onSelect: (date: ISODate) => void;
  /** Вся неделя сразу, даже на телефоне: день недели над числом */
  week?: boolean;
}

/** Лента дней — верх листа: под числом видно, какие часы заняты и чем */
export function DayStrip({ id, label, days, selected, today, onSelect, week = false }: DayStripProps) {
  return (
    <div
      className={cn(styles.strip, week && styles.week)}
      role="tablist"
      aria-label={label}
      data-ice-fade
      onKeyDown={(event) =>
        onRovingKeyDown(
          event,
          days.map((day) => day.date),
          selected,
          onSelect,
        )
      }
    >
      {days.map(({ date, occurrences }) => {
        const pairs = occurrences.filter(takesPlace);
        const changed = occurrences.some((item) => item.sourceChange);
        return (
          <button
            key={date}
            type="button"
            role="tab"
            aria-selected={date === selected}
            aria-label={`${getWeekdayName(date)}, ${formatShortDate(date, 'long')}: ${pairs.length ? pluralize(pairs.length, ['пара', 'пары', 'пар']) : 'пар нет'}${changed ? ', есть изменения' : ''}`}
            title={changed ? 'Есть изменения в расписании' : undefined}
            tabIndex={date === selected ? 0 : -1}
            className={cn(styles.day, date === today && styles.today, pairs.length === 0 && styles.free)}
            onClick={() => onSelect(date)}
          >
            {date === selected && <motion.span layoutId={id} className={styles.pick} transition={SPRING_SNAPPY} />}
            <span className={styles.name}>
              <span>{getShortWeekdayName(date)}</span> <b>{getDayOfMonth(date)}</b>
              {changed && <i className={styles.changed} data-cancelled={pairs.length < occurrences.length || undefined} />}
            </span>
            <DayLoad occurrences={pairs} />
          </button>
        );
      })}
    </div>
  );
}
