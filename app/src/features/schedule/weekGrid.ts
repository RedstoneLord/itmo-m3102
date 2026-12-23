import { timeToMinutes } from '../../lib/dates';
import type { ClassOccurrence, DaySchedule } from './occurrences';

export interface GridSlot {
  occurrence: ClassOccurrence;
  /** Минуты от начала суток */
  start: number;
  end: number;
  /** Пары в одно время (перенос сюда и отменённая на её месте) — рядом, каждая в своей дорожке */
  lane: number;
  lanes: number;
}

/** Края сетки: от начала первой пары недели до конца последней; пустая неделя — 9:00–18:00 */
export function gridBounds(days: DaySchedule[]): { from: number; to: number } {
  const all = days.flatMap((day) => day.occurrences);
  if (all.length === 0) return { from: 9 * 60, to: 18 * 60 };
  return {
    from: Math.min(...all.map((item) => timeToMinutes(item.details.startTime))),
    to: Math.max(...all.map((item) => timeToMinutes(item.details.endTime))),
  };
}

export interface PairTime {
  startTime: string;
  endTime: string;
  start: number;
  end: number;
}

/**
 * Время пар для подписей слева: частые отрезки недели, которые не налезают друг на друга. Пара не в своё время (перенос) сюда
 * не попадает и пишет время на себе.
 */
export function pairTimes(days: DaySchedule[]): PairTime[] {
  const counts = new Map<string, PairTime & { count: number }>();
  for (const { details } of days.flatMap((day) => day.occurrences)) {
    const { startTime, endTime } = details;
    const pair = counts.get(startTime + endTime) ?? { startTime, endTime, start: timeToMinutes(startTime), end: timeToMinutes(endTime), count: 0 };
    counts.set(startTime + endTime, { ...pair, count: pair.count + 1 });
  }
  const shown: PairTime[] = [];
  for (const { count: _, ...pair } of [...counts.values()].sort((a, b) => b.count - a.count || a.start - b.start)) {
    if (shown.every((other) => pair.end <= other.start || pair.start >= other.end)) shown.push(pair);
  }
  return shown.sort((a, b) => a.start - b.start);
}

/** Окна между парами дня — от часа: короче видно и так */
export function freeTimes(slots: GridSlot[]): { start: number; end: number }[] {
  const free: { start: number; end: number }[] = [];
  let busy = slots[0]?.end ?? 0;
  for (const slot of slots) {
    if (slot.start - busy >= 60) free.push({ start: busy, end: slot.start });
    busy = Math.max(busy, slot.end);
  }
  return free;
}

/** Раскладка дня: пересекающиеся по времени пары делят ширину колонки поровну */
export function layoutDay(occurrences: ClassOccurrence[]): GridSlot[] {
  const slots = occurrences
    .map((occurrence) => ({
      occurrence,
      start: timeToMinutes(occurrence.details.startTime),
      end: Math.max(timeToMinutes(occurrence.details.endTime), timeToMinutes(occurrence.details.startTime) + 30),
      lane: 0,
      lanes: 1,
    }))
    .sort((a, b) => a.start - b.start || a.end - b.end);

  // Группа — пары, связанные пересечениями; внутри неё каждая занимает первую свободную дорожку
  let group: GridSlot[] = [];
  let groupEnd = -1;
  const close = () => {
    const lanes = Math.max(0, ...group.map((slot) => slot.lane)) + 1;
    for (const slot of group) slot.lanes = lanes;
    group = [];
  };
  for (const slot of slots) {
    if (slot.start >= groupEnd) close();
    const laneEnds = new Map<number, number>();
    for (const other of group) laneEnds.set(other.lane, Math.max(laneEnds.get(other.lane) ?? 0, other.end));
    while ((laneEnds.get(slot.lane) ?? -1) > slot.start) slot.lane++;
    group.push(slot);
    groupEnd = Math.max(groupEnd, slot.end);
  }
  close();
  return slots;
}
