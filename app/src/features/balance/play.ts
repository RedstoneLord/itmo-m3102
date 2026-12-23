import { explain, garden, insert, keys, plan, rotate, type Garden, type Plan, type Step, type Tree } from './avl';

/** Партия: повесить число на своё место, а если дерево перевесило — выровнять его поворотами */
export interface Play {
  order: number[];
  /** Сколько чисел уже висит */
  hung: number;
  tree: Tree;
  /** Есть — сейчас нужны повороты, а не новое число */
  plan: Plan | null;
  /** Сколько поворотов плана сделано */
  done: number;
  misses: number;
  turns: number;
  /** Что сказать под деревом; ошибка — wrong */
  say: string;
  wrong: boolean;
  /** Растёт с каждым ходом: по нему дерево вздрагивает и на вторую такую же ошибку подряд */
  move: number;
}

export function begin({ keys: order }: Garden): Play {
  return {
    order,
    hung: 1,
    tree: insert(null, order[0]!),
    plan: null,
    done: 0,
    misses: 0,
    turns: 0,
    say: `Первым висит ${order[0]}. Меньшие числа — слева от него, большие — справа.`,
    wrong: false,
    move: 0,
  };
}
export const start = (size: number, random?: () => number) => begin(garden(size, random));

export const next = ({ order, hung }: Play) => order[hung];
export const finished = (play: Play) => play.hung === play.order.length && !play.plan;

const miss = (play: Play, say: string): Play => ({ ...play, misses: play.misses + 1, say, wrong: true, move: play.move + 1 });
const calm = (play: Play) => (finished(play) ? 'Готово: у каждой вершины перевес не больше единицы.' : 'Ровно. Вешайте следующее.');

/** at — номер свободного места слева направо: столько чисел останется левее */
export function hang(play: Play, at: number): Play {
  const key = next(play);
  if (key === undefined || play.plan) return play;
  const all = keys(play.tree);
  const right = all.filter((item) => item < key).length;
  if (at !== right) {
    // Называем число, с которым ошиблись при сравнении: ближайшее к верному месту с той стороны, куда не дошли
    const near = at < right ? all[right - 1]! : all[right]!;
    return miss(play, `${key} ${key > near ? 'больше' : 'меньше'} ${near}: ему ${key > near ? 'правее' : 'левее'}.`);
  }
  const tree = insert(play.tree, key);
  const work = plan(tree);
  const after: Play = { ...play, tree, hung: play.hung + 1, plan: work, done: 0, wrong: false, move: play.move + 1 };
  return { ...after, say: work ? `У ${work.at} перевес в два уровня. Какую вершину повернуть и куда?` : calm(after) };
}

export function turn(play: Play, step: Step): Play {
  const work = play.plan;
  const need = work?.steps[play.done];
  if (!work || !need) return play;
  if (step.key !== need.key || step.turn !== need.turn) return miss(play, explain(work, play.done));
  const tree = rotate(play.tree, step)!;
  const done = play.done + 1;
  const over = done === work.steps.length;
  const after: Play = {
    ...play,
    tree,
    plan: over ? plan(tree) : work,
    done: over ? 0 : done,
    turns: play.turns + 1,
    wrong: false,
    move: play.move + 1,
  };
  return { ...after, say: after.plan ? 'Верно, но это половина дела: нужен ещё один поворот.' : calm(after) };
}
