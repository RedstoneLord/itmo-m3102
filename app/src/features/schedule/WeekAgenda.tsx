import { ChevronDown, Plus } from 'lucide-react';
import { useState } from 'react';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { cn } from '../../lib/cn';
import { formatShortDate, getWeekdayName } from '../../lib/dates';
import type { ISODate } from '../../types/models';
import { useEditMode } from '../settings/EditModeContext';
import { hoursOf, OccurrenceList } from './DayView';
import type { OccurrenceAction } from './OccurrenceMenuItems';
import { takesPlace, type ClassOccurrence, type DaySchedule } from './occurrences';
import styles from './WeekAgenda.module.css';

interface WeekAgendaProps {
  days: DaySchedule[];
  today: ISODate;
  time: string;
  onAddDate: (date: ISODate) => void;
  onAction: (action: OccurrenceAction, occurrence: ClassOccurrence) => void;
}

/**
 * Неделя на телефоне — списком по дням сверху вниз: сетка в 7 колонок на узком экране листается вбок и не читается. Прошедшие дни
 * свёрнуты в строку — неделя открывается на сегодняшнем, а вторник можно развернуть.
 */
export function WeekAgenda({ days, today, time, onAddDate, onAction }: WeekAgendaProps) {
  const { isEditMode } = useEditMode();
  const [opened, setOpened] = useState<ReadonlySet<ISODate>>(new Set());
  // Воскресенье — только если в него есть пары
  const shown = days.filter((day, index) => index < 6 || day.occurrences.length > 0);
  // Неделя прошла целиком — её открыли, чтобы посмотреть
  const allPast = shown.every((day) => day.date < today);

  return (
    <div className={styles.agenda}>
      {shown.map((day) => {
        const { date, occurrences } = day;
        const isToday = date === today;
        const folds = date < today && !allPast && occurrences.length > 0;
        const open = !folds || opened.has(date);
        const title = (
          <>
            <b>{isToday ? 'Сегодня' : getWeekdayName(date)}</b>
            <span>{formatShortDate(date, 'long')}</span>
            {occurrences.some((item) => item.sourceChange) && (
              <i
                className={styles.changed}
                data-cancelled={occurrences.some((item) => item.sourceChange && !takesPlace(item)) || undefined}
                role="img"
                aria-label="Есть изменения в расписании"
              />
            )}
            <span className={styles.hours}>{hoursOf(day) ?? 'пар нет'}</span>
          </>
        );
        return (
          <section key={date} className={cn(styles.day, isToday && styles.today)} aria-label={getWeekdayName(date)}>
            <header className={styles.header}>
              {folds ? (
                <button
                  type="button"
                  className={styles.title}
                  aria-expanded={open}
                  onClick={() => setOpened((was) => (was.has(date) ? new Set([...was].filter((item) => item !== date)) : new Set(was).add(date)))}
                >
                  {title}
                  <ChevronDown size={16} aria-hidden />
                </button>
              ) : (
                <h2 className={styles.title}>{title}</h2>
              )}
              {isEditMode && (
                <button type="button" className={styles.add} aria-label="Добавить пару" onClick={() => onAddDate(date)}>
                  <LiveIcon icon={Plus} size={16} />
                </button>
              )}
            </header>
            {open && occurrences.length > 0 && (
              <div className={styles.sheet}>
                <OccurrenceList occurrences={occurrences} today={today} time={time} onAction={onAction} />
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
