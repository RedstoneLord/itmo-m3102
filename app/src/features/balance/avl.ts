/** АВЛ-дерево из лекции 11: Δh = h(L) − h(R), высота пустого поддерева −1. Деревья не меняются на месте — старое нужно для анимации */
export interface Tree {
  key: number;
  left: Tree | null;
  right: Tree | null;
}

export type Turn = 'left' | 'right';
export interface Step {
  /** Вокруг какой вершины поворот */
  key: number;
  turn: Turn;
}

export const height = (tree: Tree | null): number => (tree ? 1 + Math.max(height(tree.left), height(tree.right)) : -1);
export const balance = (tree: Tree) => height(tree.left) - height(tree.right);
export const keys = (tree: Tree | null): number[] => (tree ? [...keys(tree.left), tree.key, ...keys(tree.right)] : []);

export function insert(tree: Tree | null, key: number): Tree {
  if (!tree) return { key, left: null, right: null };
  if (key === tree.key) return tree;
  return key < tree.key ? { ...tree, left: insert(tree.left, key) } : { ...tree, right: insert(tree.right, key) };
}

/** Малый поворот; null — поднимать нечего: с нужной стороны пусто */
function turned(tree: Tree, turn: Turn): Tree | null {
  if (turn === 'left') {
    const up = tree.right;
    return up && { ...up, left: { ...tree, right: up.left } };
  }
  const up = tree.left;
  return up && { ...up, right: { ...tree, left: up.right } };
}

export function rotate(tree: Tree, { key, turn }: Step): Tree | null {
  if (key === tree.key) return turned(tree, turn);
  const side = key < tree.key ? 'left' : 'right';
  const child = tree[side] && rotate(tree[side], { key, turn });
  return child && { ...tree, [side]: child };
}

/** Самая нижняя вершина с перевесом: на обратном пути до неё доходят первой */
export function heavy(tree: Tree | null): Tree | null {
  if (!tree) return null;
  return heavy(tree.left) ?? heavy(tree.right) ?? (Math.abs(balance(tree)) > 1 ? tree : null);
}

/** Что делать с перевесом: один поворот или два подряд */
export interface Plan {
  /** Вершина с перевесом и с какой стороны он */
  at: number;
  side: Turn;
  steps: Step[];
}

/**
 * План — сразу на оба поворота большого: после первого ниже всех перевешивает уже поднятый внук, и по одному дереву
 * не понять, что второй поворот — вокруг прежней вершины. null — дерево ровное
 */
export function plan(tree: Tree | null): Plan | null {
  const at = heavy(tree);
  if (!at) return null;
  const side = balance(at) > 0 ? 'left' : 'right';
  const back = side === 'left' ? 'right' : 'left';
  const child = at[side]!;
  // Внутренняя ветвь выше внешней — поворот большой и начинается с ребёнка
  const inner = side === 'left' ? balance(child) < 0 : balance(child) > 0;
  const last = { key: at.key, turn: back } as const;
  return { at: at.key, side, steps: inner ? [{ key: child.key, turn: side }, last] : [last] };
}

const WAY = { left: 'левый', right: 'правый' };

/** Почему нужен именно этот поворот — словами лекции. done — сколько поворотов плана уже сделано */
export function explain({ at, side, steps }: Plan, done: number): string {
  const step = steps[done]!;
  if (done > 0) return `Внутренняя ветвь поднята. Теперь ${WAY[step.turn]} поворот вокруг ${step.key}.`;
  const high = side === 'left' ? 'слева' : 'справа';
  if (steps.length === 1) return `У ${at} перевес ${high}: нужен ${WAY[step.turn]} поворот вокруг ${at}.`;
  return `У ${at} перевес ${high}, но выше внутренняя ветвь. Сначала ${WAY[step.turn]} поворот вокруг ${step.key}.`;
}

export interface Garden {
  keys: number[];
  /** Сколько поворотов понадобится всего */
  turns: number;
}

/** Числа для партии: подбираем порядок, в котором встретятся и малые, и большие повороты, иначе играть не во что */
export function garden(size: number, random: () => number = Math.random): Garden {
  let best: Garden = { keys: [], turns: -1 };
  for (let attempt = 0; attempt < 60; attempt++) {
    const pool = new Set<number>();
    while (pool.size < size) pool.add(1 + Math.floor(random() * 99));
    const order = [...pool];
    let tree: Tree | null = null;
    let turns = 0;
    let big = 0;
    for (const key of order) {
      tree = insert(tree, key);
      for (let next = plan(tree); next; next = plan(tree)) {
        if (next.steps.length > 1) big++;
        for (const step of next.steps) tree = rotate(tree, step)!;
        turns += next.steps.length;
      }
    }
    if (turns > best.turns) best = { keys: order, turns };
    // Поворот примерно на каждое второе число, и хотя бы один из них большой
    if (big && turns >= size / 2) return { keys: order, turns };
  }
  return best;
}

export interface Spot {
  x: number;
  y: number;
}
export interface Layout {
  nodes: (Spot & { key: number; delta: number; parent: number | null })[];
  /** Свободные места по порядку: at — между какими по счёту числами */
  slots: (Spot & { at: number; parent: number | null })[];
}

/** Крен балансира: чем больше перевес, тем ниже тяжёлая сторона */
const TILT = [0, 0.07, 0.24, 0.3];

/** Мобиль: по горизонтали — порядок чисел, по вертикали — глубина, и каждая перекладина кренится от своего перевеса */
export function layout(tree: Tree | null, gap: number, level: number): Layout {
  const nodes: Layout['nodes'] = [];
  const slots: Layout['slots'] = [];
  let order = 0;
  const size = keys(tree).length;
  const x = (index: number) => (index - (size - 1) / 2) * gap;
  const orderOf = new Map(keys(tree).map((key, index) => [key, index]));

  const visit = (at: Tree | null, parent: { key: number; x: number; y: number; delta: number } | null) => {
    if (!at) {
      const own = x(order - 0.5);
      slots.push({ at: order, x: own, y: parent ? drop(parent, own) : 0, parent: parent?.key ?? null });
      return;
    }
    const own = x(orderOf.get(at.key)!);
    const delta = balance(at);
    const me = { key: at.key, x: own, y: parent ? drop(parent, own) : 0, delta };
    visit(at.left, me);
    nodes.push({ ...me, parent: parent?.key ?? null });
    order++;
    visit(at.right, me);
  };
  const drop = (parent: { x: number; y: number; delta: number }, own: number) => {
    const tilt = TILT[Math.min(3, Math.abs(parent.delta))]! * Math.sign(parent.delta);
    // Длинная перекладина при том же угле ушла бы слишком далеко — крен считаем по знаку стороны, а не по длине
    return parent.y + level * (1 + tilt * Math.sign(parent.x - own));
  };
  visit(tree, null);
  return { nodes, slots };
}
