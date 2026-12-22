import { expect, it } from 'vitest';
import type { HomeworkItem } from '../homework/homeworkStore';
import { dueItems, taskLine } from './dueList';

const task = (id: string, subject: string, due: string, text: string) => ({ id, subject, due, text }) as HomeworkItem;

it('дедлайны и домашка — одним списком по датам, без срока в конце', () => {
  const items = dueItems({
    deadlines: [
      { id: 'd1', name: 'ИСРПО - Плагин', deadline: '2026-10-23T23:59:00+03:00' },
      { id: 'd2', name: 'Общий сбор', deadline: '2026-10-25T12:00:00+03:00' },
    ],
    deadlinesDone: { d2: 'да' },
    homework: [task('h1', 'Линейная алгебра', '2026-10-23', 'Листок 3'), task('h2', 'Дискретная математика', '', 'Параграф')],
    homeworkDone: {},
  });
  expect(items.map((item) => [item.date, item.subject, item.text, item.done])).toEqual([
    ['2026-10-23', 'ИСРПО', 'Плагин', false],
    ['2026-10-23', 'Линал', 'Листок 3', false],
    ['2026-10-25', '', 'Общий сбор', true],
    ['', 'ДМ', 'Параграф', false],
  ]);
});

it('задание — одной строкой без разметки', () => {
  expect(taskLine('Порешать из **сборника** [на диске](https://x.y): №12, $\\det A$')).toBe('Порешать из сборника на диске: №12, det A');
  expect(taskLine('Листок 3:\n- задача 1\n- задача 2')).toBe('Листок 3: задача 1, задача 2');
});
