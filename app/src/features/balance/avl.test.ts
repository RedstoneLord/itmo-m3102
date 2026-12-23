import { describe, expect, it } from 'vitest';
import { balance, explain, garden, height, heavy, insert, keys, layout, plan, rotate, type Tree } from './avl';

const grow = (...list: number[]) => list.reduce<Tree | null>(insert, null)!;
/** Повороты до ровного дерева словами: «5 left» */
function settle(tree: Tree) {
  const steps: string[] = [];
  // Больше двух перевесов после одной вставки не бывает: счётчик, чтобы ошибка не повесила тесты
  for (let next = plan(tree), left = 5; next; next = plan(tree)) {
    if (!left--) throw new Error('повороты не сходятся');
    for (const step of next.steps) {
      tree = rotate(tree, step)!;
      steps.push(`${step.key} ${step.turn}`);
    }
  }
  return { tree, steps };
}
/** Свой, не повторяющийся от запуска к запуску ряд */
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe('повороты из лекции 11', () => {
  it('малые: перевес по прямой чинит один поворот', () => {
    expect(settle(grow(42, 43, 50)).steps).toEqual(['42 left']);
    expect(settle(grow(50, 43, 42)).steps).toEqual(['50 right']);
  });

  it('большие: сначала ребёнок, потом сама вершина', () => {
    expect(settle(grow(10, 20, 15)).steps).toEqual(['20 right', '10 left']);
    expect(settle(grow(20, 10, 15)).steps).toEqual(['10 left', '20 right']);
    expect(explain(plan(grow(20, 10, 15))!, 0)).toBe('У 20 перевес слева, но выше внутренняя ветвь. Сначала левый поворот вокруг 10.');
  });

  it('пример лекции: вставка 9 на пути 33 → 13 → 11 → 8 нарушает баланс у 11', () => {
    const tree = grow(33, 13, 53, 11, 21, 61, 8, 9);
    expect(heavy(tree)?.key).toBe(11);
    expect(settle(tree).steps).toEqual(['8 left', '11 right']);
  });

  it('поднятый внук сам перевешивает — но второй поворот всё равно вокруг прежней вершины', () => {
    // Высокая левая ветвь у внука: по дереву после первого поворота выходило бы «крути обратно», и так без конца
    const tree = grow(50, 20, 60, 10, 40, 70, 5, 30, 45, 25);
    expect(settle(tree).steps).toEqual(['20 left', '50 right']);
  });

  it('поворот без ребёнка с нужной стороны невозможен', () => {
    expect(rotate(grow(1, 2), { key: 1, turn: 'right' })).toBeNull();
    expect(rotate(grow(1, 2), { key: 7, turn: 'left' })).toBeNull();
  });
});

describe('партия', () => {
  it.each([8, 12, 16])('из %i чисел: без повторов, поворотов хватает, в конце дерево ровное', (size) => {
    for (let seed = 1; seed < 30; seed++) {
      const game = garden(size, seeded(seed * 7919));
      expect(new Set(game.keys).size).toBe(size);
      expect(game.turns).toBeGreaterThanOrEqual(size / 2 - 1);
      let tree: Tree | null = null;
      for (const key of game.keys) tree = settle(insert(tree, key)).tree;
      expect(keys(tree)).toEqual([...game.keys].sort((a, b) => a - b));
      expect(heavy(tree)).toBeNull();
    }
  });
});

describe('раскладка', () => {
  it('числа идут слева направо по порядку, свободных мест на одно больше', () => {
    const { nodes, slots } = layout(grow(5, 3, 8, 4), 40, 60);
    expect(nodes.map(({ key }) => key)).toEqual([3, 4, 5, 8]);
    expect(slots.map(({ at }) => at)).toEqual([0, 1, 2, 3, 4]);
    expect(nodes.every(({ x }, index) => !index || x > nodes[index - 1]!.x)).toBe(true);
  });

  it('тяжёлая сторона висит ниже', () => {
    const tree = grow(5, 3, 8, 2);
    const { nodes } = layout(tree, 40, 60);
    const y = (key: number) => nodes.find((node) => node.key === key)!.y;
    expect(balance(tree)).toBe(1);
    expect(height(tree)).toBe(2);
    expect(y(3)).toBeGreaterThan(y(8));
  });
});
