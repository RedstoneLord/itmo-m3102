// Сообщает о сбое публикации задачей (issue) в репозитории и закрывает её, когда всё снова работает. Запускает
// последний шаг deploy-pages.yml. Раньше сбой был виден только в Actions: в декабре 2026 сайт не обновлялся четыре дня.
import { pathToFileURL } from 'node:url';

const STALE_HOURS = 24;
const BOT = 'github-actions[bot]';

/**
 * Что сейчас не так. `null` — всё в порядке, `undefined` — неясно, задачу не трогаем.
 * Один сбой по часам — ещё не новость: через час сайт попробует снова. Сообщаем со второго подряд, а после пуша — сразу.
 */
export function problems({ timetable, build, deploy, event, previousFailed, timetableHours }) {
  const published = build === 'success' && deploy === 'success';
  const failed = build === 'failure' || deploy === 'failure';
  const old = Number(timetableHours);
  return {
    site: published ? null : failed && (event === 'push' || previousFailed) ? (build === 'failure' ? 'сборка' : 'выкладка') : undefined,
    timetable: timetable === 'success' ? null : timetable === 'failure' && build === 'success' && (timetableHours === '' || old >= STALE_HOURS) ? timetableHours : undefined,
  };
}

const TEXTS = {
  site: {
    title: 'Сайт не обновляется',
    body: (what, run) =>
      `Не прошла ${what}: [журнал запуска](${run}).\n\nСайт открывается, но в прежнем виде: новые правки и расписание на него не попадают. Конспекты и дедлайны приложение берёт из репозитория само, поэтому они свежие.\n\nЗадача закроется сама, когда сайт снова обновится.`,
  },
  timetable: {
    title: 'Расписание My ITMO не обновляется',
    body: (hours, run) =>
      `Выгрузка из My ITMO не работает: [журнал запуска](${run}).${hours ? ` На сайте расписание, которому ${hours} ч.` : ' На сайте общее расписание группы, без замен.'}\n\nЧаще всего истёк вход: как обновить — в [MY_ITMO_TIMETABLE_API_SETUP.md](../blob/master/docs/MY_ITMO_TIMETABLE_API_SETUP.md).\n\nЗадача закроется сама, когда выгрузка заработает.`,
  },
};

/** @param {(method: string, path: string, body?: object) => Promise<any>} api */
export async function report(api, state, run) {
  const issues = await api('GET', `/issues?state=open&creator=${encodeURIComponent(BOT)}&per_page=100`);
  const done = [];
  for (const [kind, { title, body }] of Object.entries(TEXTS)) {
    const problem = state[kind];
    const open = issues.find((issue) => issue.title === title && !issue.pull_request);
    if (problem === undefined || Boolean(open) === (problem !== null)) continue;
    if (open) {
      await api('POST', `/issues/${open.number}/comments`, { body: `Снова работает: [журнал запуска](${run}).` });
      await api('PATCH', `/issues/${open.number}`, { state: 'closed' });
      done.push(`закрыто: ${title}`);
    } else {
      await api('POST', '/issues', { title, body: body(problem, run) });
      done.push(`открыто: ${title}`);
    }
  }
  return done;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { GITHUB_REPOSITORY, GITHUB_TOKEN, GITHUB_RUN_ID, GITHUB_SERVER_URL, GITHUB_EVENT_NAME } = process.env;
  const base = `https://api.github.com/repos/${GITHUB_REPOSITORY}`;
  const api = async (method, path, body) => {
    const response = await fetch(base + path, {
      method,
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${GITHUB_TOKEN}` },
      body: body && JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`${method} ${path}: ${response.status}`);
    return response.json();
  };
  const { workflow_runs: runs } = await api('GET', '/actions/workflows/deploy-pages.yml/runs?branch=master&status=completed&per_page=1');
  const state = problems({
    timetable: process.env.TIMETABLE,
    build: process.env.BUILD,
    deploy: process.env.DEPLOY,
    timetableHours: process.env.TIMETABLE_HOURS ?? '',
    event: GITHUB_EVENT_NAME,
    previousFailed: runs[0]?.conclusion === 'failure',
  });
  const done = await report(api, state, `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`);
  console.log(done.join('\n') || 'Сообщать не о чем');
}
