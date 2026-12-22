import { motion } from 'framer-motion';
import type { CSSProperties, ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { formatShortDate, getDayOfMonth, getShortWeekdayName, getWeekday } from '../../lib/dates';
import { SPRING_SMOOTH, usePrefersReducedMotion } from '../../lib/motion';
import { useMediaQuery } from '../../lib/useMediaQuery';
import type { ISODate } from '../../types/models';
import { useGroupStore } from '../group/groupStore';
import { useHomeworkStore } from '../homework/homeworkStore';
import { DAY_WIDTH, daysAhead, ROAD_HEIGHT, roadPath } from './roadDays';
import styles from './RoadAhead.module.css';

/**
 * Ближайшие дни одной линией: где холм — там сдавать, и чем он выше, тем больше. По линии (data-ground) бежит ёжик — children.
 * Нарисована на листе в клетку, который лежит под всем верхом главной: день — ровно три клетки, ось — линия сетки.
 */
export function RoadAhead({ today, children }: { today: ISODate; children?: ReactNode }) {
  const narrow = useMediaQuery('(max-width: 767px)');
  const middle = useMediaQuery('(max-width: 1199px)');
  const deadlines = useGroupStore((state) => state.deadlines);
  const deadlinesDone = useGroupStore((state) => state.deadlinesDone);
  const homework = useHomeworkStore((state) => state.items);
  const still = usePrefersReducedMotion();
  const transition = still ? { duration: 0 } : SPRING_SMOOTH;
  const homeworkDone = useHomeworkStore((state) => state.done);

  const days = daysAhead(today, narrow ? 7 : middle ? 10 : 14, {
    deadlines: deadlines.filter((item) => !deadlinesDone[item.id]),
    homework: homework.filter((item) => !homeworkDone[item.id]),
  });
  const line = roadPath(days);
  const width = (days.length + 2) * DAY_WIDTH;
  const due = days.filter((day) => day.names.length);
  const label = due.length
    ? `Что сдавать: ${due.map((day) => `${formatShortDate(day.date)} — ${day.names.join(', ')}`).join('; ')}`
    : 'В ближайшие дни сдавать нечего';

  return (
    <div className={styles.road} style={{ '--days': days.length } as CSSProperties}>
      <div className={styles.sheet} aria-hidden>
        <i />
      </div>
      <div className={styles.plot} role="img" aria-label={label}>
        <svg viewBox={`0 0 ${width} ${ROAD_HEIGHT}`} preserveAspectRatio="none" key={days.length}>
          {/* Отметил сданное — холм опускается, загрузились сроки — вырастает */}
          <motion.path className={styles.fill} initial={false} animate={{ d: `${line}V${ROAD_HEIGHT}H0Z` }} transition={transition} />
          <motion.path className={styles.line} initial={false} animate={{ d: line }} transition={transition} data-ground />
        </svg>
        {days.map((day, at) => (
          <span
            key={day.date}
            className={cn(styles.day, getWeekday(day.date) > 5 && styles.weekend, day.names.length > 0 && styles.due)}
            style={{ '--at': at } as CSSProperties}
          >
            <b>{at === 0 && !narrow ? 'Сегодня' : `${getShortWeekdayName(day.date).toLowerCase()} ${getDayOfMonth(day.date)}`}</b>
            {day.names.length > 0 && <strong>{day.names[0] + (day.names.length > 1 && !narrow ? ` +${day.names.length - 1}` : '')}</strong>}
          </span>
        ))}
      </div>
      {children}
    </div>
  );
}
