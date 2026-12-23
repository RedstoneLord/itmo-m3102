import { expect, it } from 'vitest';
import { HOLIDAY_HATS } from './holidayHats';
import { holidayOn, HOLIDAYS } from './season';

const hat = (date: string) => holidayOn(date)?.hat ?? null;

it('праздничная шапка только в свои дни', () => {
  expect(hat('2026-12-19')).toBeNull();
  expect(hat('2026-12-31')).toBe('santa');
  expect(hat('2027-01-10')).toBe('santa');
  expect(hat('2027-01-11')).toBeNull();
  expect(hat('2027-03-26')).toBe('itmo');
  expect(hat('2026-09-01')).toBe('student');
  expect(hat('2026-10-31')).toBe('pumpkin');
  expect(hat('2026-10-04')).toBeNull();
});

it('праздники не накладываются, и у каждого есть рисунок', () => {
  for (let day = 0; day < 366; day++) {
    const date = new Date(Date.UTC(2028, 0, 1 + day)).toISOString().slice(0, 10);
    const now = holidayOn(date);
    if (now)
      expect(HOLIDAYS.filter((item) => item !== now && item.from <= item.to && date.slice(5) >= item.from && date.slice(5) <= item.to)).toEqual([]);
  }
  // Кепка студента ИТМО уже нарисована в игре
  for (const { hat } of HOLIDAYS) expect(hat === 'student' || hat in HOLIDAY_HATS).toBe(true);
});
