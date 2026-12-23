import { CalendarDays } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { HogSpot } from '../../components/hedgehog/HogSpot';
import { List } from '../../components/ui/List';
import { Section } from '../../components/ui/Section';
import { Swap, useDirection } from '../../components/ui/Swap';
import { cn } from '../../lib/cn';
import { addDays, formatDuration, formatShortDate, getWeekdayName, minutesBetween } from '../../lib/dates';
import { pluralize } from '../../lib/pluralize';
import { Fragment, useRef, type TouchEvent } from 'react';
import type { ISODate } from '../../types/models';
import { DayOccurrenceRow, timelineClass } from './DayOccurrenceRow';
import { DayStrip, dayRowsClass } from './DayStrip';
import type { OccurrenceAction } from './OccurrenceMenuItems';
import { nowMarkerIndex, takesPlace, type ClassOccurrence, type DaySchedule } from './occurrences';
import styles from './DayView.module.css';
import { ScheduleChanges } from './ScheduleSource';

interface DayViewProps {
  days: DaySchedule[];
  selectedDate: ISODate;
  today: ISODate;
  time: string;
  onSelectDate: (date: ISODate) => void;
  onAction: (action: OccurrenceAction, occurrence: ClassOccurrence) => void;
}

/** Один день: лента дней недели и пары выбранного */
export function DayView({ days, selectedDate, today, time, onSelectDate, onAction }: DayViewProps) {
  const selected = days.find((day) => day.date === selectedDate) ?? days[0]!;
  const direction = useDirection(Date.parse(selected.date));
  const swipe = useSwipe((step) => onSelectDate(addDays(selected.date, step)));
  const { date, occurrences } = selected;

  return (
    // Свайп влево-вправо — следующий/предыдущий день; за край недели — соседняя неделя
    <div className={styles.swipe} onTouchStart={swipe.start} onTouchEnd={swipe.end}>
      <Section
        title={date === today ? `Сегодня, ${getWeekdayName(date).toLowerCase()}` : `${getWeekdayName(date)}, ${formatShortDate(date, 'long')}`}
        meta={hoursOf(selected)}
      >
        <DayStrip id="schedule-day" label="День недели" days={days} selected={date} today={today} onSelect={onSelectDate} week />
        <ScheduleChanges occurrences={occurrences} />
        <div className={dayRowsClass}>
          <Swap id={date} direction={direction}>
            {occurrences.length === 0 ? (
              <EmptyState compact icon={CalendarDays} title="В этот день пар нет" />
            ) : (
              <OccurrenceList occurrences={occurrences} today={today} time={time} onAction={onAction} />
            )}
          </Swap>
        </div>
      </Section>
    </div>
  );
}

/** «3 пары, 09:50–17:00» — или ничего, если пар нет */
export function hoursOf({ occurrences }: DaySchedule): string | undefined {
  const pairs = occurrences.filter(takesPlace);
  if (pairs.length === 0) return undefined;
  const start = pairs.map((item) => item.details.startTime).sort()[0];
  const end = pairs
    .map((item) => item.details.endTime)
    .sort()
    .at(-1);
  return `${pluralize(pairs.length, ['пара', 'пары', 'пар'])}, ${start}–${end}`;
}

/** Горизонтальный свайп: заметно вбок и больше вбок, чем вниз — чтобы не мешать прокрутке страницы */
function useSwipe(onSwipe: (step: 1 | -1) => void) {
  const origin = useRef<{ x: number; y: number } | null>(null);
  return {
    start: (event: TouchEvent) => {
      const touch = event.touches[0];
      origin.current = event.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY } : null;
    },
    end: (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      if (!origin.current || !touch) return;
      const dx = touch.clientX - origin.current.x;
      const dy = touch.clientY - origin.current.y;
      origin.current = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) onSwipe(dx < 0 ? 1 : -1);
    },
  };
}

interface OccurrenceListProps {
  occurrences: ClassOccurrence[];
  today: ISODate;
  time: string;
  onAction: (action: OccurrenceAction, occurrence: ClassOccurrence) => void;
}

/** Пары одного дня: слева линия дня цветами занятий, на ней ёжик там, где сейчас. Общий для «Дня» и «Недели» на телефоне. */
export function OccurrenceList({ occurrences, today, time, onAction }: OccurrenceListProps) {
  const nowAt = occurrences[0]?.date === today ? nowMarkerIndex(occurrences, time) : undefined;
  return (
    <List className={timelineClass}>
      {occurrences.map((occurrence, index) => (
        <Fragment key={occurrence.key}>
          {nowAt === index ? <NowMarker time={time} next={occurrence} /> : <BreakRow previous={occurrences[index - 1]} next={occurrence} />}
          <DayOccurrenceRow occurrence={occurrence} today={today} time={time} onAction={onAction} />
        </Fragment>
      ))}
      {nowAt === occurrences.length && <NowMarker key="now" time={time} />}
    </List>
  );
}

/** Сейчас между парами: ёжик на линии дня, время и сколько осталось до следующей */
function NowMarker({ time, next }: { time: string; next?: ClassOccurrence }) {
  return (
    <li className={styles.now}>
      <HogSpot size={10} className={styles.hog} />
      <b>{time}</b>
      <span>{next ? `через ${formatDuration(minutesBetween(time, next.details.startTime))} пара` : 'пары закончились'}</span>
    </li>
  );
}

/** Между парами — «перемена 10 мин» или «окно 1 ч 30 мин»: сразу видно, где свободное время */
function BreakRow({ previous, next }: { previous?: ClassOccurrence; next: ClassOccurrence }) {
  if (!previous || !takesPlace(previous) || !takesPlace(next)) return null;
  const minutes = minutesBetween(previous.details.endTime, next.details.startTime);
  if (minutes <= 0) return null;
  return (
    <li className={cn(styles.break, minutes >= 60 && styles.window)}>
      {minutes >= 60 ? 'окно' : 'перемена'} {formatDuration(minutes)}
    </li>
  );
}
