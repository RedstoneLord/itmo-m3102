import { expect, it } from 'vitest';
import { studentKhinkaliCount, totalKhinkaliCount } from './khinkali';
import { heapRows } from './KhinkaliHeap';

const student = { github: 'OMNIlos', name: 'Гулякин Илья Александрович', fact: '' };

it('в куче лежат все хинкали до одной, и ряд не шире места', () => {
  for (const [count, widest] of [
    [348, 30],
    [1, 10],
    [7, 3],
    [400, 18],
  ] as const) {
    const rows = heapRows(count, widest);
    expect(rows.reduce((sum, row) => sum + row, 0)).toBe(count);
    expect(Math.max(...rows)).toBeLessThanOrEqual(widest);
  }
});

it('счёт находится по логину без учёта регистра и по фамилии', () => {
  expect(studentKhinkaliCount({ omnilos: 15 }, student)).toBe(15);
  expect(studentKhinkaliCount({ students: { Гулякин: 4 } }, student)).toBe(4);
  expect(studentKhinkaliCount([{ nick: 'OMNIlos', count: 3 }], student)).toBe(3);
  expect(studentKhinkaliCount(null, student)).toBe(0);
  expect(totalKhinkaliCount({ OMNIlos: 2, другой: 9 }, [student])).toBe(2);
});
