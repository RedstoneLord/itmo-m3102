import { expect, test } from 'vitest';
import type { Task } from '../../types/models';
import { groupTasks } from './taskFilters';

const task = (id: string, deadline?: string) =>
  ({ id, title: id, type: 'homework', priority: 'normal', status: 'todo', links: [], deadline, createdAt: '', updatedAt: '' }) as Task;

test('задачи расходятся по близости срока, пустых групп нет', () => {
  const groups = groupTasks(
    [
      task('долг', '2026-10-20'),
      task('сейчас', '2026-10-22'),
      task('шестой день', '2026-10-28'),
      task('седьмой', '2026-10-29'),
      task('когда-нибудь'),
    ],
    '2026-10-22',
  );
  expect(groups.map(({ id, tasks }) => [id, ...tasks.map((item) => item.id)])).toEqual([
    ['overdue', 'долг'],
    ['today', 'сейчас'],
    ['week', 'шестой день'],
    ['later', 'седьмой'],
    ['someday', 'когда-нибудь'],
  ]);
});
