import { expect, it } from 'vitest';
import { shortTeacher } from './labels';

it('преподаватель в строке — фамилия и инициалы, непривычная запись — как есть', () => {
  expect(shortTeacher('Бровкина Екатерина Анатольевна')).toBe('Бровкина Е.\u00a0А.');
  expect(shortTeacher('Т')).toBe('Т');
  expect(shortTeacher('Хегай М. В.')).toBe('Хегай М. В.');
  expect(shortTeacher('Влад Сергей')).toBe('Влад Сергей');
});
