import { addDays } from '../../lib/dates';
import type { ISODate, Task } from '../../types/models';
import { PRIORITIES } from './labels';

export type TaskTab = 'all' | 'today' | 'week' | 'overdue' | 'completed';
export type TaskSort = 'deadline' | 'priority';

/** Задача ещё не выполнена (Todo или In progress) */
export function isOpenTask(task: Task): boolean {
  return task.status !== 'done';
}

export function filterTasks(tasks: Task[], tab: TaskTab, today: ISODate): Task[] {
  const weekEnd = addDays(today, 7);

  switch (tab) {
    case 'all':
      return tasks.filter(isOpenTask);
    case 'today':
      return tasks.filter((task) => isOpenTask(task) && task.deadline === today);
    case 'week':
      return tasks.filter((task) => isOpenTask(task) && task.deadline !== undefined && task.deadline >= today && task.deadline < weekEnd);
    case 'overdue':
      return tasks.filter((task) => isOpenTask(task) && task.deadline !== undefined && task.deadline < today);
    case 'completed':
      return tasks.filter((task) => task.status === 'done');
  }
}

export function sortTasks(tasks: Task[], sort: TaskSort): Task[] {
  const byDeadline = (a: Task, b: Task) => (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999');
  const byPriority = (a: Task, b: Task) => PRIORITIES[a.priority].order - PRIORITIES[b.priority].order;

  return [...tasks].sort((a, b) => (sort === 'priority' ? byPriority(a, b) || byDeadline(a, b) : byDeadline(a, b) || byPriority(a, b)));
}

export interface TaskGroup {
  id: 'overdue' | 'today' | 'tomorrow' | 'week' | 'later' | 'someday';
  title: string;
  tasks: Task[];
}

/** Открытые задачи по близости срока; пустых групп нет. Порядок внутри — как пришли */
export function groupTasks(tasks: Task[], today: ISODate): TaskGroup[] {
  const tomorrow = addDays(today, 1);
  const weekEnd = addDays(today, 7);
  const groupOf = ({ deadline }: Task): TaskGroup['id'] => {
    if (!deadline) return 'someday';
    if (deadline < today) return 'overdue';
    if (deadline === today) return 'today';
    if (deadline === tomorrow) return 'tomorrow';
    return deadline < weekEnd ? 'week' : 'later';
  };
  const titles: [TaskGroup['id'], string][] = [
    ['overdue', 'Просрочено'],
    ['today', 'Сегодня'],
    ['tomorrow', 'Завтра'],
    ['week', 'На этой неделе'],
    ['later', 'Позже'],
    ['someday', 'Без срока'],
  ];
  return titles.map(([id, title]) => ({ id, title, tasks: tasks.filter((task) => groupOf(task) === id) })).filter((group) => group.tasks.length);
}
