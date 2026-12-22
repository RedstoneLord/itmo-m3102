import { resolveSubjectFolder, SUBJECT_SHORT_NAMES } from '../../data/m3102';
import { addDays } from '../../lib/dates';
import type { ISODate } from '../../types/models';
import type { GroupDeadline } from '../group/groupStore';
import type { HomeworkItem } from '../homework/homeworkStore';
import { deadlineSubjectId } from '../subjects/subjectStats';

export interface RoadDay {
  date: ISODate;
  /** Что сдавать в этот день: короткие имена предметов, без повторов */
  names: string[];
  /** Насколько день тяжёлый: дедлайн — 1, домашка — половина */
  load: number;
}

/** Высота дороги над осью, px */
export const ROAD_HEIGHT = 70;
/** Сколько px рисунка приходится на день: по ширине он потом растягивается под страницу */
export const DAY_WIDTH = 60;

/** Дни вперёд, начиная с сегодняшнего: что сдавать в каждый. Выполненное и прошедшее дорогу не поднимает */
export function daysAhead(
  today: ISODate,
  count: number,
  { deadlines, homework }: { deadlines: GroupDeadline[]; homework: HomeworkItem[] },
): RoadDay[] {
  return Array.from({ length: count }, (_, at) => {
    const date = addDays(today, at);
    const due = deadlines.filter((item) => item.deadline.slice(0, 10) === date);
    const tasks = homework.filter((item) => item.due === date);
    const names = [
      ...due.map((item) => SUBJECT_SHORT_NAMES[deadlineSubjectId(item.name) ?? ''] ?? item.name),
      ...tasks.map((item) => SUBJECT_SHORT_NAMES[resolveSubjectFolder(item.subject) ?? ''] ?? item.subject),
    ];
    return { date, names: [...new Set(names)], load: due.length + tasks.length / 2 };
  });
}

/** Высота дороги в точке x (в днях от начала сегодняшнего): холм на каждый день со сдачей; чем больше сдавать, тем он выше, но не выше края */
export function roadHeight(days: RoadDay[], x: number): number {
  const load = days.reduce((sum, day, at) => sum + day.load * Math.exp(-(((x - at - 0.5) / 0.48) ** 2) / 2), 0);
  return (ROAD_HEIGHT - 6) * (1 - Math.exp(-load));
}

/** Линия дороги: с запасом в день с обеих сторон, чтобы холм у края не обрывался */
export function roadPath(days: RoadDay[]): string {
  const step = 4;
  const points = Array.from({ length: ((days.length + 2) * DAY_WIDTH) / step + 1 }, (_, at) => {
    const x = at * step;
    return `${x},${(ROAD_HEIGHT - roadHeight(days, x / DAY_WIDTH - 1)).toFixed(1)}`;
  });
  return `M${points.join('L')}`;
}
