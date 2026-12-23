import { useMediaQuery } from '../../lib/useMediaQuery';
import type { Event, ISODate, Task } from '../../types/models';
import { getCalendarEntriesForDate, type CalendarData } from '../calendar/calendarEntries';
import { CalendarMonthView } from '../calendar/CalendarMonthView';
import { DueList } from '../calendar/DueList';
import { useOpenEntry } from '../calendar/entryLook';
import { useEventsStore } from '../calendar/eventsStore';
import { getMonthGridDates } from '../calendar/monthGrid';
import { useGroupStore } from '../group/groupStore';
import { useHomeworkStore } from '../homework/homeworkStore';
import { useTasksStore } from '../tasks/tasksStore';
import type { ScheduleData } from './occurrences';

/**
 * Пары, личные задачи и события, дедлайны группы и ДЗ вместе. Данные берутся здесь, а не на странице, чтобы неделя не перерисовывалась
 * при каждой правке задач и ДЗ.
 */
function useCalendarData(schedule: ScheduleData): CalendarData {
  const tasks = useTasksStore((state) => state.tasks);
  const events = useEventsStore((state) => state.events);
  const groupDeadlines = useGroupStore((state) => state.deadlines);
  const deadlinesDone = useGroupStore((state) => state.deadlinesDone);
  const homework = useHomeworkStore((state) => state.items);
  const homeworkDone = useHomeworkStore((state) => state.done);
  return { schedule, tasks, events, groupDeadlines, deadlinesDone, homework, homeworkDone };
}

const duesOf = (date: ISODate, data: CalendarData) => getCalendarEntriesForDate(date, data).filter((entry) => entry.kind !== 'class');

interface DuesProps {
  schedule: ScheduleData;
  onEditTask: (task: Task) => void;
  onEditEvent: (event: Event) => void;
}

/** Что сдать и что назначено на этот день — под его парами */
export function DayDues({ date, schedule, onEditTask, onEditEvent }: DuesProps & { date: ISODate }) {
  const data = useCalendarData(schedule);
  return <DueList entries={duesOf(date, data)} onSelect={useOpenEntry(onEditTask, onEditEvent)} />;
}

interface ScheduleMonthProps extends DuesProps {
  /** Любая дата внутри показанного месяца */
  anchor: ISODate;
  today: ISODate;
  onOpenDay: (date: ISODate) => void;
  onAddEvent: (date: ISODate) => void;
}

/** Месяц расписания. На телефоне под сеткой — ближайшие сроки словами: в клетке от них только точки */
export function ScheduleMonth({ anchor, today, schedule, onOpenDay, onEditTask, onEditEvent, onAddEvent }: ScheduleMonthProps) {
  const data = useCalendarData(schedule);
  const openEntry = useOpenEntry(onEditTask, onEditEvent);
  const narrow = useMediaQuery('(max-width: 767px)');
  const month = anchor.slice(0, 7);
  const ahead = narrow ? getMonthGridDates(anchor).filter((date) => date.startsWith(month) && (date >= today || month < today.slice(0, 7))) : [];

  return (
    <>
      <CalendarMonthView anchor={anchor} today={today} data={data} onOpenDay={onOpenDay} onSelectEntry={openEntry} onAddEvent={onAddEvent} />
      <DueList entries={ahead.flatMap((date) => duesOf(date, data))} onSelect={openEntry} dated />
    </>
  );
}
