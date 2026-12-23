import { expect, test } from 'vitest';
import { noteLines } from './noteText';

test('пункты и заголовки без значков, пустые строки не копятся', () => {
  expect(noteLines('\n# План\n\n\n- первый\n* второй\nпросто 2 - 1', 9)).toEqual([
    { kind: 'head', text: 'План' },
    { kind: 'gap', text: '' },
    { kind: 'item', text: 'первый' },
    { kind: 'item', text: 'второй' },
    { kind: 'text', text: 'просто 2 - 1' },
  ]);
});

test('на лист попадает не больше, чем помещается', () => {
  expect(noteLines('a\nb\nc\nd', 3)).toHaveLength(3);
});
