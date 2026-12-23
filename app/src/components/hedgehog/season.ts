import type { ISODate } from '../../types/models';

export type HolidayHat =
  'santa' | 'grad' | 'crown' | 'hearts' | 'ushanka' | 'tulips' | 'pi' | 'itmo' | 'jester' | 'cosmos' | 'tricorne' | 'student' | 'headset' | 'pumpkin';

export interface Holiday {
  hat: HolidayHat;
  name: string;
  /** Первый и последний день, «мм-дд». Новый год переходит через границу года */
  from: string;
  to: string;
  /** Чем ёжик поздравляет на первое нажатие */
  word: string;
}

/**
 * Праздники ёжика: в эти дни он сам надевает праздничную шапку, а потом возвращается к своей. Дней немного: шапку замечают,
 * потому что она не всегда. Порядок — по календарю; новый праздник — строка здесь и рисунок в holidayHats.ts.
 */
export const HOLIDAYS: Holiday[] = [
  { hat: 'santa', name: 'Новый год', from: '12-20', to: '01-10', word: 'С Новым годом! Сессия подождёт.' },
  { hat: 'grad', name: 'День студента', from: '01-24', to: '01-25', word: 'С Днём студента! Зачёт автоматом?' },
  { hat: 'crown', name: 'День ежа', from: '02-02', to: '02-02', word: 'Сегодня мой день! Фыр!' },
  { hat: 'hearts', name: 'День влюблённых', from: '02-14', to: '02-14', word: 'Осторожно, обнимаю колючками.' },
  { hat: 'ushanka', name: 'День защитника', from: '02-22', to: '02-23', word: 'С праздником! Иголки начищены.' },
  { hat: 'tulips', name: 'Женский день', from: '03-07', to: '03-08', word: 'С 8 Марта! Цветы не ел. Почти.' },
  { hat: 'pi', name: 'День числа пи', from: '03-14', to: '03-14', word: 'Три целых, четырнадцать ягод.' },
  { hat: 'itmo', name: 'День рождения ИТМО', from: '03-26', to: '03-26', word: 'С днём рождения, ИТМО!' },
  { hat: 'jester', name: 'День смеха', from: '04-01', to: '04-01', word: 'Пары отменили! …Шучу.' },
  { hat: 'cosmos', name: 'День космонавтики', from: '04-12', to: '04-12', word: 'Поехали!' },
  { hat: 'tricorne', name: 'День города', from: '05-27', to: '05-27', word: 'С днём рождения, Петербург!' },
  { hat: 'student', name: 'День знаний', from: '09-01', to: '09-03', word: 'С Днём знаний! Кто первый в библиотеку?' },
  { hat: 'headset', name: 'День программиста', from: '09-12', to: '09-13', word: 'Сегодня я не сплю, я компилируюсь.' },
  { hat: 'pumpkin', name: 'Хэллоуин', from: '10-29', to: '11-01', word: 'Сладость или пересдача?' },
];

export function holidayOn(date: ISODate): Holiday | null {
  const day = date.slice(5);
  return HOLIDAYS.find(({ from, to }) => (from <= to ? day >= from && day <= to : day >= from || day <= to)) ?? null;
}
