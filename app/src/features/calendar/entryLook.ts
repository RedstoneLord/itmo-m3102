import { CalendarHeart, Clock, type LucideIcon } from 'lucide-react';
import { useNavigate } from 'react-router';
import { SECTIONS } from '../../app/navigation';
import type { Event, Task } from '../../types/models';
import { plainText } from '../search/searchIndex';
import type { DueEntry } from './calendarEntries';

export interface EntryLook {
  icon: LucideIcon;
  tone: 'deadline' | 'homework' | 'event';
  title: string;
  /** Что это и до какого времени */
  note: string;
}

/** Как называется запись календаря — одинаково в клетке месяца и в списке под ним */
export function entryLook(entry: DueEntry): EntryLook {
  switch (entry.kind) {
    case 'groupDeadline':
      return { icon: Clock, tone: 'deadline', title: entry.deadline.name, note: `Дедлайн, до ${entry.dueTime}` };
    case 'deadline':
      return { icon: Clock, tone: 'deadline', title: entry.task.title, note: 'Срок вашей задачи' };
    case 'homework':
      return { icon: SECTIONS.homework.icon, tone: 'homework', title: `ДЗ · ${entry.item.subject}`, note: plainText(entry.item.text) };
    case 'event':
      return {
        icon: CalendarHeart,
        tone: 'event',
        title: entry.event.title,
        note: entry.startTime ? `Событие, ${entry.startTime}${entry.endTime ? `–${entry.endTime}` : ''}` : 'Событие, весь день',
      };
  }
}

/** Нажатие на запись: дедлайны и ДЗ открывают свой раздел, задача и событие — сразу окно правки */
export function useOpenEntry(onEditTask: (task: Task) => void, onEditEvent: (event: Event) => void) {
  const navigate = useNavigate();
  return (entry: DueEntry) => {
    if (entry.kind === 'deadline') onEditTask(entry.task);
    else if (entry.kind === 'groupDeadline') void navigate(SECTIONS.deadlines.path);
    else if (entry.kind === 'homework') void navigate(SECTIONS.homework.path);
    else onEditEvent(entry.event);
  };
}
