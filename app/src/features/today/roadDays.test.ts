import { describe, expect, it } from 'vitest';
import type { HomeworkItem } from '../homework/homeworkStore';
import { daysAhead, roadHeight, roadPath, ROAD_HEIGHT } from './roadDays';

const deadline = (name: string, day: string) => ({ id: name, name, deadline: `${day}T23:59:00+03:00` });
const task = (subject: string, due: string) => ({ id: subject + due, subject, due }) as HomeworkItem;

const days = daysAhead('2026-10-22', 7, {
  deadlines: [deadline('ИСРПО - Плагин', '2026-10-23'), deadline('Общий сбор', '2026-10-25'), deadline('АИСД - Лаба', '2026-10-20')],
  homework: [task('Линейная алгебра', '2026-10-23'), task('Линейная алгебра', '2026-10-23'), task('Матан', '')],
});

describe('дорога к сдачам', () => {
  it('раскладывает дедлайны и домашку по дням, прошедшее и без срока не берёт', () => {
    expect(days.map((day) => day.names)).toEqual([[], ['ИСРПО', 'Линал'], [], ['Общий сбор'], [], [], []]);
    expect(days[1]!.load).toBe(2);
    expect(days[0]!.date).toBe('2026-10-22');
  });

  it('холм стоит на дне сдачи, между сдачами дорога у оси, выше края не поднимается', () => {
    expect(roadHeight(days, 1.5)).toBeGreaterThan(roadHeight(days, 3.5));
    expect(roadHeight(days, 5.5)).toBeLessThan(1);
    const heavy = daysAhead('2026-10-22', 7, { deadlines: Array.from({ length: 9 }, (_, at) => deadline(`Лаба ${at}`, '2026-10-23')), homework: [] });
    expect(roadHeight(heavy, 1.5)).toBeLessThan(ROAD_HEIGHT);
  });

  it('линия начинается и кончается на оси — дальше она идёт ровно', () => {
    const points = [...roadPath(days).matchAll(/([\d.]+),([\d.]+)/g)].map((match) => Number(match[2]));
    expect(points[0]).toBe(ROAD_HEIGHT);
    expect(points.at(-1)).toBe(ROAD_HEIGHT);
  });
});
