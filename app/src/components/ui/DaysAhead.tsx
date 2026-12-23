import { AnimatePresence, motion } from 'framer-motion';
import type { CSSProperties } from 'react';
import { cn } from '../../lib/cn';
import { addDays, formatShortDate, formatWeekdayDate, getDayOfMonth, getShortWeekdayName, getWeekday } from '../../lib/dates';
import { reducedMotionNow, SPRING_PLAYFUL } from '../../lib/motion';
import { pluralize } from '../../lib/pluralize';
import type { ISODate } from '../../types/models';
import styles from './DaysAhead.module.css';

const DAYS = 14;

export interface DayMark {
  id: string;
  date: ISODate;
  /** Коротко: «ИСРПО», первые слова задачи */
  label: string;
  title: string;
  hot?: boolean;
}

interface DaysAheadProps {
  today: ISODate;
  marks: DayMark[];
  /** Нажали на метку: показать её строку ниже */
  onPick: (id: string) => void;
  /** Нажали на свободное место дня: завести на него новое */
  onDay?: (date: ISODate) => void;
}

/** Две недели вперёд одной полосой: что на какой день выпало, где густо, а где свободно. Метки растут от линии дней вверх. */
export function DaysAhead({ today, marks, onPick, onDay }: DaysAheadProps) {
  const days = Array.from({ length: DAYS }, (_, at) => addDays(today, at));
  return (
    <ol className={styles.days} aria-label="Ближайшие две недели">
      {days.map((date, at) => {
        const own = marks.filter((mark) => mark.date === date);
        // Длинное название занимает и соседние свободные дни, но не дальше края недели: на телефоне там кончается строка
        let room = 1;
        while (room < 3 && (at + room) % 7 !== 0 && !marks.some((mark) => mark.date === days[at + room])) room++;
        const month = at === 0 || getDayOfMonth(date) === 1;
        return (
          <li key={date} className={cn(styles.day, at === 0 && styles.today, getWeekday(date) > 5 && styles.weekend)}>
            {onDay && (
              <button type="button" className={styles.add} onClick={() => onDay(date)} aria-label={`Новая задача на ${formatWeekdayDate(date)}`}>
                <span aria-hidden>+</span>
              </button>
            )}
            <div className={styles.marks} style={{ '--room': room } as CSSProperties}>
              <AnimatePresence initial={false} mode="popLayout">
                {own.map((mark) => (
                  <motion.button
                    key={mark.id}
                    type="button"
                    layout
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.3, y: -26, opacity: 0, transition: { duration: 0.26 } }}
                    transition={SPRING_PLAYFUL}
                    className={cn(styles.mark, mark.hot && styles.hot)}
                    onClick={() => onPick(mark.id)}
                    title={mark.title}
                    aria-label={mark.title}
                  >
                    <span>{mark.label}</span>
                  </motion.button>
                ))}
              </AnimatePresence>
            </div>
            <span className={styles.date}>
              <small data-word={at === 0 ? 'Сегодня' : undefined}>{getShortWeekdayName(date)}</small>
              <b>
                {getDayOfMonth(date)}
                {month && <em>{formatShortDate(date).replace(/^\d+\s*/, '')}</em>}
              </b>
              <span className="sr-only">{own.length ? pluralize(own.length, ['срок', 'срока', 'сроков']) : 'свободно'}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Прокрутить к строке и подсветить её на мгновение: метка в полосе и строка в списке — одно и то же */
export function showRow(id: string) {
  const mark = document.querySelector<HTMLElement>(`[data-day-row="${CSS.escape(id)}"]`);
  const row = mark?.closest<HTMLElement>('li') ?? mark;
  if (!row) return;
  row.scrollIntoView({ block: 'center', behavior: reducedMotionNow() ? 'auto' : 'smooth' });
  const ink = 'color-mix(in oklab, var(--pen) 24%, transparent)';
  row.animate(
    [
      { backgroundColor: 'transparent' },
      { backgroundColor: ink, offset: 0.2 },
      { backgroundColor: ink, offset: 0.55 },
      { backgroundColor: 'transparent' },
    ],
    1400,
  );
}
