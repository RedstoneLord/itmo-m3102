import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { Link } from 'react-router';
import { SECTIONS } from '../../app/navigation';
import { buttonClass } from '../../components/ui/Button';
import { List } from '../../components/ui/List';
import { Section } from '../../components/ui/Section';
import { Swap, useDirection } from '../../components/ui/Swap';
import { addDays, formatShortDate, getWeekdayName } from '../../lib/dates';
import { pluralize } from '../../lib/pluralize';
import type { ISODate } from '../../types/models';
import { DayOccurrenceRow } from '../schedule/DayOccurrenceRow';
import { DayStrip, dayRowsClass } from '../schedule/DayStrip';
import type { OccurrenceAction } from '../schedule/OccurrenceMenuItems';
import { getOccurrencesForDate, takesPlace, type ClassOccurrence, type ScheduleData } from '../schedule/occurrences';

interface TodayScheduleProps {
  /** С какого дня показывать: сегодня, а когда пары кончились — день следующей */
  from: ISODate;
  today: ISODate;
  /** Текущее время "HH:mm" */
  time: string;
  schedule: ScheduleData;
  onAction: (action: OccurrenceAction, occurrence: ClassOccurrence) => void;
  /** Курсор на паре — время её начала: небо наверху показывает его; ушёл — null */
  onPeek?: (time: string | null) => void;
}

/** Сколько учебных дней в ленте */
const DAYS = 6;
/** Ближайшие учебные дни одной лентой: на дне видно, когда заняты часы, а под лентой — пары выбранного. Текущее занятие подсвечено. */
export function TodaySchedule({ from, today, time, schedule, onAction, onPeek }: TodayScheduleProps) {
  const days = useMemo(
    () =>
      Array.from({ length: 10 }, (_, offset) => addDays(from, offset))
        .map((date) => ({ date, occurrences: getOccurrencesForDate(date, schedule) }))
        .filter(({ occurrences }) => occurrences.length > 0)
        .slice(0, DAYS),
    [from, schedule],
  );
  const [picked, setPicked] = useState<ISODate | null>(null);
  const selected = days.find(({ date }) => date === picked) ?? days[0];
  const direction = useDirection(Date.parse(selected?.date ?? ''));
  const wait = useRef(0);
  if (!selected) return null;

  const { date, occurrences } = selected;
  const label =
    date === today
      ? 'Сегодня'
      : date === addDays(today, 1)
        ? `Завтра, ${getWeekdayName(date).toLowerCase()}`
        : `${getWeekdayName(date)}, ${formatShortDate(date, 'long')}`;

  // С задержкой: курсор, который просто едет мимо, небо не дёргает
  const peek = (next: string | null) => {
    clearTimeout(wait.current);
    wait.current = window.setTimeout(() => onPeek?.(next), next ? 220 : 500);
  };
  const onPointerOver = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse') return;
    const row = (event.target as Element).closest('li');
    const at = row ? [...row.parentElement!.children].indexOf(row) : -1;
    const start = occurrences[at]?.details.startTime;
    if (start) peek(start);
  };

  return (
    <Section
      title={label}
      meta={pluralize(occurrences.filter(takesPlace).length, ['пара', 'пары', 'пар'])}
      action={
        <Link to={SECTIONS.schedule.path} className={buttonClass('ghost', 'sm')}>
          Расписание
        </Link>
      }
    >
      <DayStrip id="home-day" label="Учебный день" days={days} selected={date} today={today} onSelect={setPicked} />
      <div className={dayRowsClass} onPointerOver={onPointerOver} onPointerLeave={() => peek(null)}>
        <Swap id={date} direction={direction}>
          <List>
            {occurrences.map((occurrence) => (
              <DayOccurrenceRow key={occurrence.key} occurrence={occurrence} today={today} time={time} onAction={onAction} />
            ))}
          </List>
        </Swap>
      </div>
    </Section>
  );
}
