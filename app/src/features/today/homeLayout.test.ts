import { describe, expect, it } from 'vitest';
import { arrangeBlocks, groupBlocks, HOME_BLOCKS, moveBlock } from './homeLayout';

describe('раскладка главной', () => {
  it('сохранённый порядок, лишнее выброшено, новые блоки — в конце', () => {
    const order = arrangeBlocks(['deadlines', 'старый-блок', 'schedule', 'deadlines']);
    // Ближайшая пара стоит на картинке вверху — всегда первая
    expect(order.slice(0, 3)).toEqual(['next', 'deadlines', 'schedule']);
    expect(order).toHaveLength(HOME_BLOCKS.length);
    expect(new Set(order).size).toBe(HOME_BLOCKS.length);
  });

  it('пустое сохранённое — порядок по умолчанию', () => {
    expect(arrangeBlocks([])).toEqual(HOME_BLOCKS.map((block) => block.id));
  });

  it('колонки идут группами подряд, широкий блок их разделяет, порядок из настроек не теряется', () => {
    expect(groupBlocks(arrangeBlocks([]))).toEqual([
      { wide: true, ids: ['next'] },
      { wide: false, ids: ['schedule', 'deadlines', 'homework', 'review', 'plan', 'queues'] },
      { wide: true, ids: ['materials'] },
      { wide: false, ids: ['notes', 'subjects', 'bookmarks'] },
    ]);
    expect(groupBlocks(['plan', 'materials', 'queues']).map((group) => group.ids)).toEqual([['plan'], ['materials'], ['queues']]);
    expect(groupBlocks([])).toEqual([]);
  });

  it('шаг вверх и вниз, за край не уходит', () => {
    const order = arrangeBlocks([]);
    expect(moveBlock(order, 'deadlines', -1).slice(1, 3)).toEqual(['deadlines', 'schedule']);
    expect(moveBlock(order, 'next', -1)).toEqual(order);
    expect(moveBlock(order, 'bookmarks', 1)).toEqual(order);
  });
});
