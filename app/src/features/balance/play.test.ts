import { expect, it } from 'vitest';
import { keys } from './avl';
import { begin, finished, hang, next, turn } from './play';

const game = (...order: number[]) => begin({ keys: order, turns: 0 });

it('число висит только на своём месте, ошибка объясняется сравнением', () => {
  const play = game(20, 10, 15);
  const wrong = hang(play, 1);
  expect(wrong).toMatchObject({ misses: 1, wrong: true, say: '10 меньше 20: ему левее.', hung: 1 });
  const right = hang(wrong, 0);
  expect(right).toMatchObject({ misses: 1, wrong: false, hung: 2 });
  expect(keys(right.tree)).toEqual([10, 20]);
});

it('большой поворот: два шага по порядку, лишний поворот — промах с подсказкой', () => {
  let play = hang(hang(game(20, 10, 15), 0), 1);
  expect(play.plan?.at).toBe(20);
  // Пока дерево не ровное, новое число не вешается
  expect(hang(play, 0)).toBe(play);
  play = turn(play, { key: 20, turn: 'right' });
  expect(play).toMatchObject({ misses: 1, turns: 0 });
  expect(play.say).toContain('Сначала левый поворот вокруг 10');
  play = turn(play, { key: 10, turn: 'left' });
  expect(finished(play)).toBe(false);
  play = turn(play, { key: 20, turn: 'right' });
  expect(finished(play)).toBe(true);
  expect(play).toMatchObject({ turns: 2, misses: 1 });
  expect(play.tree.key).toBe(15);
  expect(next(play)).toBeUndefined();
});
