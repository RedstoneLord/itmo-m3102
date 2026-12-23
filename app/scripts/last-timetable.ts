// My ITMO не ответил — сайт выходит с расписанием, которое уже опубликовано, а не ждёт починки выгрузки:
//   tsx scripts/last-timetable.ts <куда записать>
// Нет и его (или формат не тот) — файла не будет, сайт соберётся с общим расписанием группы. Ошибкой это не считается.
// Сколько часов расписанию, пишет в GITHUB_OUTPUT: старше суток — об этом сообщит report-publish.mjs.
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseLiveTimetable } from '../classic/live-timetable';

const PUBLISHED = 'https://redstonelord.github.io/itmo-m3102/data/timetable-live.json';
const target = process.argv[2];
if (!target) throw new Error('Укажите, куда записать расписание');

let hours = '';
try {
  const response = await fetch(PUBLISHED, { cache: 'no-store', signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(String(response.status));
  const snapshot = parseLiveTimetable(await response.json());
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, JSON.stringify(snapshot));
  hours = String(Math.floor((Date.now() - Date.parse(snapshot.updatedAt)) / 3_600_000));
  console.log(`Взято опубликованное расписание, ему ${hours} ч.`);
} catch (error) {
  console.warn('Опубликованного расписания нет:', error instanceof Error ? error.message : error);
}
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `timetable-hours=${hours}\n`);
