import assert from 'node:assert/strict';
import { test } from 'node:test';
import { problems, report } from './report-publish.mjs';

const ok = { timetable: 'success', build: 'success', deploy: 'success', event: 'schedule', previousFailed: false, timetableHours: '' };

test('всё вышло — проблем нет', () => assert.deepEqual(problems(ok), { site: null, timetable: null }));

test('сбой по часам — со второго раза, после пуша — сразу', () => {
  const failed = { ...ok, build: 'failure', deploy: 'skipped' };
  assert.equal(problems(failed).site, undefined);
  assert.equal(problems({ ...failed, previousFailed: true }).site, 'сборка');
  assert.equal(problems({ ...failed, event: 'push' }).site, 'сборка');
  assert.equal(problems({ ...ok, deploy: 'failure', event: 'push' }).site, 'выкладка');
  assert.equal(problems({ ...ok, build: 'cancelled', deploy: 'skipped', event: 'push' }).site, undefined);
});

test('My ITMO не ответил: сайт вышел, а о расписании говорим, когда ему больше суток', () => {
  const failed = { ...ok, timetable: 'failure' };
  assert.deepEqual(problems({ ...failed, timetableHours: '3' }), { site: null, timetable: undefined });
  assert.equal(problems({ ...failed, timetableHours: '30' }).timetable, '30');
  assert.equal(problems({ ...failed, timetableHours: '' }).timetable, '');
});

test('задача одна: повторный сбой новой не создаёт, починка закрывает', async () => {
  const issues = [];
  const calls = [];
  const api = async (method, path, body) => {
    calls.push(`${method} ${path.split('?')[0]}`);
    if (method === 'GET') return issues.filter((issue) => issue.state !== 'closed');
    if (method === 'POST' && path === '/issues') issues.push({ number: 7, ...body });
    if (method === 'PATCH') Object.assign(issues[0], body);
    return {};
  };
  assert.deepEqual(await report(api, { site: 'сборка', timetable: null }, 'run'), ['открыто: Сайт не обновляется']);
  assert.deepEqual(await report(api, { site: 'сборка', timetable: undefined }, 'run'), []);
  assert.deepEqual(await report(api, { site: undefined, timetable: undefined }, 'run'), []);
  assert.equal(issues.length, 1);
  assert.deepEqual(await report(api, { site: null, timetable: null }, 'run'), ['закрыто: Сайт не обновляется']);
  assert.equal(issues[0].state, 'closed');
  assert.ok(calls.includes('POST /issues/7/comments'));
});
