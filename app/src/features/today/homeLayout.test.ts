import { describe, expect, it } from 'vitest';
import { arrangeBlocks, groupBlocks, HOME_BLOCKS, moveBlock } from './homeLayout';

describe('раскладка главной', () => {
  it('сохранённый порядок, лишнее выброшено, новые блоки — в конце', () => {
    const order = arrangeBlocks(['deadlines', 'старый-блок', 'schedule', 'deadlines']);
    expect(order.slice(0, 2)).toEqual(['deadlines', 'schedule']);
    expect(order).toHaveLength(HOME_BLOCKS.length);
    expect(new Set(order).size).toBe(HOME_BLOCKS.length);
  });

  it('пустое сохранённое — порядок по умолчанию', () => {
    expect(arrangeBlocks([])).toEqual(HOME_BLOCKS.map((block) => block.id));
  });

  it('крупные блоки и плитки — группами подряд, порядок из настроек не теряется', () => {
    expect(groupBlocks(arrangeBlocks([]))).toEqual([
      { feature: true, ids: ['next', 'deadlines', 'review'] },
      { feature: false, ids: ['schedule', 'homework', 'plan', 'queues'] },
      { feature: true, ids: ['materials'] },
      { feature: false, ids: ['notes', 'subjects', 'bookmarks'] },
    ]);
    expect(groupBlocks(['schedule', 'next', 'homework']).map((group) => group.ids)).toEqual([['schedule'], ['next'], ['homework']]);
    expect(groupBlocks([])).toEqual([]);
  });

  it('шаг вверх и вниз, за край не уходит', () => {
    const order = arrangeBlocks([]);
    expect(moveBlock(order, 'deadlines', -1).slice(0, 2)).toEqual(['deadlines', 'next']);
    expect(moveBlock(order, 'next', -1)).toEqual(order);
    expect(moveBlock(order, 'bookmarks', 1)).toEqual(order);
  });
});
