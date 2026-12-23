/**
 * Ёжик на главной как маленький житель дорожки (GameHogLane): идёт сразу и почти не стоит, темп меняется плавно (шаг, бег,
 * крадётся), на пути изредка появляются вещи из игры — через камень, бревно и улитку он перепрыгивает, яблоко, ягоду и гриб
 * съедает, цветок нюхает. У края — притормозил и развернулся с подскоком. Владелец: «максимально живым, интересным и
 * реалистичным», прежние случайные трюки на постоянной скорости выглядели «пластмассово». Чистые функции — проверяются тестом.
 *
 * Земля бывает неровной (World): в гору он идёт медленнее, под гору быстрее. Двигается, как в самой игре: с длинного склона сворачивается
 * клубком и катится, а внизу с разгона взлетает и крутит сальто; через препятствия — тоже кувырком. Съезд на пузе был — владелец: «кувыркаться,
 * а не слайдить».
 * Яблоко или гриб иногда уносит на колючках. Курсор рядом — останавливается и смотрит на него: так по нему и попасть проще.
 * Ночью прыгает за светлячками (leapWalker). Зимой ловит носом снежинку, а под горящим фонарём
 * садится погреться. После кувырка отряхивается.
 */

/** Радиус рисунка ёжика, px (как у drawHog в GameHogLane) */
export const HOG_R = 20;
/** Ширина рисунка ёжика, px */
export const HOG_W = HOG_R * 3.4;

export type ThingKind = 'rock' | 'log' | 'snail' | 'apple' | 'berry' | 'mush' | 'flower' | 'badge';
export const OBSTACLES: ThingKind[] = ['rock', 'log', 'snail'];
/** Полуширина вещи на дорожке, px (в масштабе ёжика) */
export const THING_HALF: Record<ThingKind, number> = { rock: 18, log: 28, snail: 16, apple: 10, berry: 7, mush: 10, flower: 8, badge: 9 };
/** Высота прыжка через препятствие, px */
const JUMP_HEIGHT: Partial<Record<ThingKind, number>> = { rock: 30, log: 28, snail: 24 };
/** Путь за прыжок в долях «скорость × секунда»: присед 0,08×0,5 + полёт 0,45 + приземление 0,1×0,6 */
const JUMP_TRAVEL = 0.08 * 0.5 + 0.45 + 0.1 * 0.6;
/** Сколько места вокруг столба фонаря остаётся пустым, px */
const LAMP_ROOM = 70;
/** Где он садится греться: столько до столба */
const BASK_AT = 54;
/** Снежинка долетает до носа за столько секунд */
export const CATCH_SECONDS = 1.5;
/** Уклон, на котором вещь ещё лежит, а не съезжает */
const MAX_SLOPE = 0.28;
const THING_WEIGHT: Record<ThingKind, number> = { rock: 3, log: 2, snail: 1.5, apple: 2.5, berry: 2, mush: 1.2, flower: 1.5, badge: 0.5 };

export interface Thing {
  id: number;
  kind: ThingKind;
  /** Середина вещи на дорожке, px */
  x: number;
  /** 0 → 1 — появляется, 1 → 0 — исчезает (съели или долго лежит) */
  grow: number;
  /** Секунды на дорожке */
  age: number;
  /** Съедена — тает */
  gone: boolean;
  /** Цветок, который уже понюхал: второй раз к нему не идёт */
  met?: boolean;
  /** Наклон цветка, рад: тянется к носу, от чиха отлетает */
  sway?: number;
}

type Mode = 'walk' | 'jump' | 'eat' | 'sniff' | 'turn' | 'pause' | 'sneeze' | 'roll' | 'tumble' | 'leap' | 'greet' | 'shake' | 'catch' | 'bask';

/** Что вокруг ёжика; без неё — ровная дорожка */
export interface World {
  /** Высота земли над низом дорожки в точке x, px */
  height(x: number): number;
  /** Где над дорожкой курсор, px; null — далеко */
  pointer: number | null;
  /** Лежит снег: можно поймать снежинку */
  snow?: boolean;
  /** Что здесь лежит на пути; без списка — всё, что бывает в эту погоду */
  things?: ThingKind[];
  /** Фонарь: где стоит, px, и горит ли. У столба ничего не растёт и не лежит */
  lamp?: { x: number; lit: boolean } | null;
}
export const FLAT_WORLD: World = { height: () => 0, pointer: null };

/** Сколько секунд яблоко едет на колючках */
export const CARRY_SECONDS = 16;

export interface Walker {
  /** Левый край ёжика, px */
  x: number;
  dir: 1 | -1;
  speed: number;
  /** К какой скорости стремится сейчас (шаг, бег, крадётся) */
  target: number;
  /** Через сколько секунд сменить темп */
  paceIn: number;
  mode: Mode;
  /** Секунды в нынешнем режиме */
  t: number;
  /** Фаза лап: растёт с пройденным путём — ровно настолько, чтобы лапа не скользила по земле */
  gait: number;
  things: Thing[];
  spawnIn: number;
  nextId: number;
  /** Вещь, через которую прыгает или которую ест */
  focus: number | null;
  /** Скорость прыжка: такая, чтобы всем телом перелететь препятствие */
  jumpSpeed: number;
  /** Насколько свёрнут в клубок (0–1) и на сколько повернулся, рад */
  curl: number;
  spin: number;
  /** Сальто с разгона: сколько секунд летит, сколько оборотов и где была земля при взлёте и где будет при посадке, px */
  flight: { seconds: number; turns: number; from: number; to: number };
  /** Через сколько секунд снова можно скатиться и снова поздороваться */
  rollIn: number;
  greetIn: number;
  /** Через сколько секунд снова можно ловить снежинку и греться под фонарём */
  catchIn: number;
  baskIn: number;
  /** Что несёт на колючках и сколько секунд уже */
  carry: { kind: ThingKind; age: number } | null;
  /** Вкатывается в кадр: до какого места, px */
  entry?: number;
}

export interface Pose {
  lift: number;
  /** Поворот корпуса, рад: наклон при разгоне и торможении, нюханье, сальто */
  turn: number;
  curl: number;
  roll: number;
  run: number;
  leg: number;
  sx: number;
  sy: number;
  /** 1 — смотрит по направлению движения, −1 — назад */
  face: number;
  /** Насколько закрыты глаза, 0–1 */
  eyes?: number;
}

/** Темпы ходьбы, px/с: чаще всего обычный шаг */
const PACES = [
  { speed: 120, weight: 5 },
  { speed: 190, weight: 3 },
  { speed: 70, weight: 1.5 },
];

const pick = <T>(items: T[], weight: (item: T) => number, random: () => number): T => {
  const total = items.reduce((sum, item) => sum + weight(item), 0);
  let r = random() * total;
  return items.find((item) => (r -= weight(item)) < 0) ?? items[0]!;
};

/** Начало: в случайном месте дорожки, уже идёт (а не стоит и раскачивается) */
export function startWalker(width: number, random = Math.random): Walker {
  return {
    x: random() * Math.max(0, width - HOG_W),
    dir: random() < 0.5 ? 1 : -1,
    speed: 110,
    target: 120,
    paceIn: 2 + random() * 3,
    mode: 'walk',
    t: 0,
    gait: 0,
    things: [],
    spawnIn: 1.2 + random() * 1.5,
    nextId: 1,
    focus: null,
    jumpSpeed: 0,
    curl: 0,
    spin: 0,
    flight: { seconds: 0, turns: 0, from: 0, to: 0 },
    rollIn: 1,
    greetIn: 0,
    catchIn: 7,
    baskIn: 3,
    carry: null,
  };
}

/** Выход на сцену: влетает клубком из-за левого края и раскручивается, когда докатился */
export function enterWalker(w: Walker, width: number) {
  Object.assign(w, { x: 0, dir: 1, mode: 'roll', t: 0, curl: 1, speed: 420, entry: Math.min(width * 0.36, 520), spawnIn: 4 });
}

/** Нос ёжика по направлению движения */
export const noseX = (w: Walker) => w.x + (w.dir > 0 ? HOG_W * 0.92 : HOG_W * 0.08);
/** Середина ёжика */
const midX = (w: Walker) => w.x + HOG_W / 2;

/** Вещь впереди, к которой он идёт (ближайшая по направлению, ещё не съеденная) */
function ahead(w: Walker): Thing | null {
  let best: Thing | null = null;
  for (const thing of w.things) {
    if (thing.gone || thing.met || thing.grow < 0.6) continue;
    const gap = (thing.x - midX(w)) * w.dir;
    if (gap > 0 && (!best || gap < (best.x - midX(w)) * w.dir)) best = thing;
  }
  return best;
}

/** Новая вещь впереди по пути: не у самого ёжика, не у края, не вплотную к другой. false — попалось крутое место */
function spawn(w: Walker, width: number, random: () => number, world: World): boolean {
  if (w.things.filter((thing) => !thing.gone).length >= 3) return true;
  // Цветы, грибы и улитки в снегу не живут
  const kinds =
    world.things ?? (Object.keys(THING_WEIGHT) as ThingKind[]).filter((item) => !world.snow || !['flower', 'mush', 'snail'].includes(item));
  const kind = pick(kinds, (item) => THING_WEIGHT[item], random);
  const x = midX(w) + w.dir * (150 + random() * 220);
  const half = THING_HALF[kind];
  if (world.lamp && Math.abs(x - world.lamp.x) < half + LAMP_ROOM) return false;
  if (x - half < 20 || x + half > width - 20) return true;
  if (w.things.some((thing) => Math.abs(thing.x - x) < THING_HALF[thing.kind] + half + 60)) return true;
  // На крутом склоне камень висел бы боком: вещи ложатся там, где земля почти ровная
  if (Math.abs(world.height(x + half) - world.height(x - half)) > half * MAX_SLOPE * 2) return false;
  w.things.push({ id: w.nextId++, kind, x, grow: 0, age: 0, gone: false });
  return true;
}

/** Выше room px не взлетает: чем ближе к краю холста, тем короче прыжок, а у самой земли он прежний */
export function capLift(lift: number, room: number): number {
  const top = Math.max(1, room);
  return lift / (1 + (Math.max(0, lift) / top) ** 6) ** (1 / 6);
}

const STILL: Pose = { lift: 0, turn: 0, curl: 0, roll: 0, run: 0, leg: 0, sx: 1, sy: 1, face: 1 };

/** Путь на радиан фазы лап при run = 1, px */
export const PAW = 3.2;

/** Оборот сальто, с, — как в игре */
export const TURN_SECONDS = 0.5;
/** Высота сальто на один оборот, px */
const TUMBLE_HEIGHT = 34;

/**
 * Сальто, как в игре: клубок целиком крутится вперёд, целое число оборотов за полёт. f — доля полёта; from — был ли уже клубком на взлёте.
 * Сворачивается в первой четверти, раскрывается в последней — видно, как переворачивается сам, и на землю встаёт лапами, а не боком.
 */
export function somersault(f: number, turns: number, from = 0): Pick<Pose, 'turn' | 'curl'> {
  const ease = (t: number) => t * t * (3 - 2 * t);
  const tuck = from || ease(Math.min(1, f / 0.22));
  const open = ease(Math.min(1, Math.max(0, (f - 0.74) / 0.24)));
  return { turn: Math.PI * 2 * turns * f, curl: tuck * (1 - open) };
}

/** Подпрыгнуть за светлячком; занятый ёжик не отвлекается */
export function leapWalker(w: Walker): boolean {
  if (w.mode !== 'walk') return false;
  w.mode = 'leap';
  w.t = 0;
  return true;
}

/**
 * Один шаг жизни на dt секунд. Меняет walker на месте и возвращает позу для рисования. width — ширина дорожки, px.
 */
export function stepWalker(w: Walker, dt: number, width: number, random = Math.random, world: World = FLAT_WORLD): Pose {
  const span = Math.max(0, width - HOG_W);
  w.t += dt;
  w.rollIn -= dt;
  w.greetIn -= dt;
  w.catchIn -= dt;
  w.baskIn -= dt;
  if (w.mode !== 'roll') w.curl = Math.max(0, w.curl - dt * 6);
  if (w.carry && (w.carry.age += dt) > CARRY_SECONDS) w.carry = null;
  /** Насколько земля поднимается по ходу движения на следующих ahead px: >0 — в гору */
  const climb = (ahead: number) => (world.height(midX(w) + w.dir * ahead) - world.height(midX(w))) / ahead;

  // Вещи: появляются, тают съеденные, давно лежащие и оставшиеся позади — тоже
  for (const thing of w.things) {
    thing.age += dt;
    const behind = (thing.x - midX(w)) * w.dir < -HOG_W * 2;
    if (thing.sway && thing.id !== w.focus) thing.sway *= Math.max(0, 1 - dt * 5);
    const fade = thing.gone || thing.age > 22 || (behind && thing.age > 8);
    thing.grow = fade ? Math.max(0, thing.grow - dt * 2.5) : Math.min(1, thing.grow + dt * 3);
  }
  w.things = w.things.filter((thing) => thing.grow > 0 || !(thing.gone || thing.age > 1));
  w.spawnIn -= dt;
  if (w.spawnIn <= 0) {
    // Место не подошло — пробует снова через миг, а не через несколько секунд
    w.spawnIn = spawn(w, width, random, world) ? 2.5 + random() * 3.5 : 0.4;
  }

  const prev = w.speed;
  // Размах лапы — около 3 px × run. На столько же за радиан фазы он и проходит — тогда лапа на земле стоит, а не едет
  const stride = () => 0.75 + 0.75 * Math.min(1, w.speed / 190);
  const legs = () => -w.gait;
  // Наклон: разгоняется — носом вперёд, тормозит — назад
  const lean = (accel: number) => Math.max(-0.12, Math.min(0.12, accel * 0.0006));
  const move = (dx: number) => {
    const before = w.x;
    w.x = Math.max(0, Math.min(span, w.x + w.dir * dx));
    w.gait += Math.abs(w.x - before) / (PAW * stride());
  };

  switch (w.mode) {
    case 'walk': {
      w.paceIn -= dt;
      if (w.paceIn <= 0) {
        w.target = pick(PACES, (pace) => pace.weight, random).speed;
        w.paceIn = 2 + random() * 4;
        // Изредка коротко замирает и оглядывается — но ненадолго
        if (random() < 0.12) {
          w.mode = 'pause';
          w.t = 0;
        }
      }
      const room = w.dir > 0 ? span - w.x : w.x;
      const next = ahead(w);
      const gap = next ? Math.abs(next.x - noseX(w)) - THING_HALF[next.kind] : Infinity;
      // Перед краем, едой и цветком — тормозит заранее, у препятствия — держит скорость для прыжка
      const slope = climb(24);
      let goal = w.target * (1 - Math.max(-0.4, Math.min(0.45, slope * 1.1)));
      if (room < 70) goal = Math.min(goal, 40 + room);
      if (next && !OBSTACLES.includes(next.kind) && gap < 60) goal = Math.min(goal, 30 + gap * 1.5);
      // Впереди свет фонаря — замедляется и садится, не доходя до столба
      const warm = world.lamp?.lit && w.baskIn <= 0 && !w.carry ? (world.lamp.x - midX(w)) * w.dir - BASK_AT : Infinity;
      if (warm > -8 && warm < 80) goal = Math.min(goal, 34 + warm * 1.2);
      if (next && OBSTACLES.includes(next.kind)) goal = Math.max(goal, gap < 120 ? 150 : goal);
      w.speed += (goal - w.speed) * Math.min(1, dt * 3);
      move(w.speed * dt);
      const accel = (w.speed - prev) / Math.max(dt, 1e-3);

      if (room < 6) {
        w.mode = 'turn';
        w.t = 0;
      } else if (world.pointer !== null && w.greetIn <= 0 && Math.abs(world.pointer - midX(w)) < 64) {
        w.mode = 'greet';
        w.t = 0;
      } else if (warm > -8 && warm < 4) {
        w.mode = 'bask';
        w.t = 0;
      } else if (w.rollIn <= 0 && room > 200 && gap > 200 && climb(90) < -0.17) {
        // Впереди длинный свободный склон — клубком быстрее
        w.mode = 'roll';
        w.t = 0;
        w.spin = 0;
      } else if (world.snow && w.catchIn <= 0 && gap > 120 && room > 120 && Math.abs(slope) < 0.14 && warm === Infinity) {
        w.mode = 'catch';
        w.t = 0;
      } else if (next && OBSTACLES.includes(next.kind) && gap < 26) {
        w.mode = 'jump';
        w.t = 0;
        w.focus = next.id;
        // Перелететь всем телом: до препятствия + само препятствие + длина ёжика; за прыжок проходит 0,6 с полной скорости
        w.jumpSpeed = (gap + THING_HALF[next.kind] * 2 + HOG_W + 16) / JUMP_TRAVEL;
      } else if (next && !OBSTACLES.includes(next.kind) && gap < 4) {
        w.mode = next.kind === 'flower' ? 'sniff' : 'eat';
        w.t = 0;
        w.focus = next.id;
      }
      const brisk = Math.min(1, w.speed / 190);
      // Семенит: туловище чуть переваливается с лапы на лапу, а не подскакивает
      return {
        ...STILL,
        curl: w.curl,
        roll: w.spin,
        run: stride(),
        leg: legs(),
        lift: (0.5 + 0.5 * Math.cos(2 * w.gait)) * (0.4 + 0.7 * brisk),
        turn: lean(accel) + Math.sin(w.gait) * (0.012 + 0.014 * brisk),
      };
    }

    case 'jump': {
      // Присел (0,08 с) → полёт (0,45 с, скорость не теряет) → приземлился и спружинил (0,1 с)
      const thing = w.things.find((item) => item.id === w.focus);
      const height = JUMP_HEIGHT[thing?.kind ?? 'rock'] ?? 28;
      const speed = w.jumpSpeed || Math.max(w.speed, 170);
      if (w.t < 0.08) {
        move(speed * dt * 0.5);
        const s = w.t / 0.08;
        return { ...STILL, leg: legs(), run: 0.3, sx: 1 + 0.08 * s, sy: 1 - 0.12 * s, turn: 0.06 * s };
      }
      if (w.t < 0.53) {
        move(speed * dt);
        const a = (w.t - 0.08) / 0.45;
        const air = Math.sin(Math.PI * a);
        // Перелетает кувырком: свернулся, полный оборот вперёд, раскрылся к самой земле
        return { ...STILL, ...somersault(a, 1), lift: air * height, leg: legs(), run: 0.1 };
      }
      if (w.t < 0.63) {
        move(speed * dt * 0.6);
        const s = Math.sin(((w.t - 0.53) / 0.1) * Math.PI);
        return { ...STILL, leg: legs(), run: 0.3, sx: 1 + 0.1 * s, sy: 1 - 0.14 * s };
      }
      w.mode = 'walk';
      w.t = 0;
      w.focus = null;
      w.speed = Math.min(220, speed * 0.75);
      return { ...STILL, leg: legs(), run: 0.4 };
    }

    case 'eat': {
      // Ест 1,4 с: наклонился, жуёт (кивки), угощение тает; потом идёт дальше
      const thing = w.things.find((item) => item.id === w.focus);
      if (thing && !thing.gone && w.t > 0.5) {
        thing.gone = true;
        // Каждое второе яблоко или гриб — не съел, а наколол на спину и понёс
        if (thing.kind === 'badge') w.carry = { kind: 'badge', age: 0 };
        else if (!w.carry && (thing.kind === 'apple' || thing.kind === 'mush') && random() < 0.5) w.carry = { kind: thing.kind, age: 0 };
      }
      w.speed = 0;
      if (w.t > 1.4) {
        w.mode = 'walk';
        w.t = 0;
        w.focus = null;
        w.speed = 40;
      }
      const down = Math.min(1, w.t * 6, (1.4 - w.t) * 6);
      const chew = Math.max(0, Math.sin(w.t * 18)) * down;
      return { ...STILL, turn: 0.22 * down - 0.04 * chew, sy: 1 - 0.04 * chew, sx: 1 + 0.03 * chew };
    }

    case 'sniff': {
      // Нюхает цветок 1,2 с: цветок тянется к носу. Потом идёт дальше мимо него — или чихает
      const flower = w.things.find((item) => item.id === w.focus);
      w.speed = 0;
      const down = Math.min(1, w.t * 5, (1.2 - w.t) * 5);
      if (flower) flower.sway = -w.dir * 0.3 * Math.max(0, down);
      if (w.t > 1.2) {
        if (flower) flower.met = true;
        w.mode = random() < 0.6 ? 'sneeze' : 'walk';
        w.t = 0;
        w.speed = 0;
        if (w.mode === 'walk') w.focus = null;
      }
      return { ...STILL, turn: 0.13 * down + Math.sin(w.t * 26) * 0.03 * down };
    }

    case 'sneeze': {
      // Апчхи: набрал воздуха, откинувшись назад (0,4 с), — и клюнул носом так, что цветок отлетел
      const flower = w.things.find((item) => item.id === w.focus);
      if (w.t < 0.4) return { ...STILL, turn: -0.24 * Math.sin((w.t / 0.4) * (Math.PI / 2)), sy: 1 + 0.05 * (w.t / 0.4) };
      const kick = Math.max(0, 1 - (w.t - 0.4) / 0.4);
      if (flower) flower.sway = w.dir * 0.8 * kick * Math.cos((w.t - 0.4) * 22);
      if (w.t > 0.85) {
        w.mode = 'walk';
        w.t = 0;
        w.focus = null;
        w.speed = 30;
      }
      return { ...STILL, turn: 0.26 * kick, lift: 5 * Math.sin(Math.PI * kick), sx: 1 + 0.06 * kick, sy: 1 - 0.1 * kick };
    }

    case 'roll': {
      // Свернулся (0,14 с) и катится: чем круче, тем быстрее; на ровном месте, у края и перед вещью разворачивается
      w.curl = Math.min(1, w.curl + dt / 0.14);
      const slope = climb(24);
      const entering = w.entry !== undefined && w.x < w.entry;
      const goal = entering ? 380 : Math.max(130, Math.min(340, 190 - slope * 420));
      w.speed += (goal - w.speed) * Math.min(1, dt * 4);
      const from = w.x;
      move(w.speed * dt);
      w.spin += Math.abs(w.x - from) / (HOG_R * 1.1);
      const room = w.dir > 0 ? span - w.x : w.x;
      const next = ahead(w);
      const gap = next ? Math.abs(next.x - noseX(w)) - THING_HALF[next.kind] : Infinity;
      if (!entering && ((w.t > 0.6 && slope > -0.04) || w.t > 2.6 || room < 80 || gap < 90)) {
        w.entry = undefined;
        w.t = 0;
        w.paceIn = 1.5;
        w.target = PACES[1]!.speed;
        w.rollIn = 2.5 + random() * 4;
        // Внизу с разгона взлетает, как с бугра в игре; места мало — просто раскрывается
        const turns = w.speed > 260 ? 2 : 1;
        const seconds = turns * TURN_SECONDS;
        const clear = w.speed * seconds + 70;
        if (w.speed > 150 && room > clear && gap > clear) {
          w.mode = 'tumble';
          w.flight = { seconds, turns, from: world.height(midX(w)), to: world.height(midX(w) + w.dir * w.speed * seconds) };
        } else {
          w.mode = room < 80 || gap < 90 ? 'walk' : 'shake';
          w.speed = Math.min(w.speed, 200);
        }
      }
      return { ...STILL, curl: w.curl, roll: w.spin };
    }

    case 'tumble': {
      // Летит по дуге: земля под ним уходит вниз или поднимается, а он — по своей траектории
      const { seconds, turns, from, to } = w.flight;
      move(w.speed * dt);
      const f = Math.min(1, w.t / seconds);
      const path = from + (to - from) * f + 4 * TUMBLE_HEIGHT * turns * f * (1 - f);
      if (f >= 1) {
        // Приземлился на лапы и бежит дальше; иногда ещё и отряхивается
        w.mode = random() < 0.4 ? 'shake' : 'walk';
        w.t = 0;
        w.curl = 0;
        w.speed = Math.min(w.speed, 200);
        return { ...STILL, leg: legs(), run: 0.4, sx: 1.1, sy: 0.88 };
      }
      return { ...STILL, ...somersault(f, turns, 1), roll: w.spin, lift: Math.max(0, path - world.height(midX(w))), leg: legs(), run: 0.1 };
    }

    case 'shake': {
      // Отряхивается всем телом — волна гаснет к концу
      w.speed *= Math.max(0, 1 - dt * 7);
      move(w.speed * dt);
      const k = w.t < 0.22 ? 0 : Math.max(0, 1 - (w.t - 0.22) / 0.6);
      if (w.t > 0.95) {
        w.mode = 'walk';
        w.t = 0;
        w.speed = 30;
      }
      const wave = Math.sin(w.t * 46);
      return {
        ...STILL,
        curl: w.curl,
        roll: w.spin,
        leg: legs(),
        run: 0.4,
        turn: wave * 0.11 * k,
        lift: Math.abs(wave) * 1.6 * k,
        sx: 1 + 0.05 * Math.abs(wave) * k,
        sy: 1 - 0.05 * Math.abs(wave) * k,
        eyes: k > 0.15 ? 1 : 0,
      };
    }

    case 'catch': {
      // Увидел снежинку: остановился, тянется носом вверх, она садится на нос — и щекочет
      w.speed *= Math.max(0, 1 - dt * 9);
      const up = Math.min(1, w.t * 3);
      const landed = w.t - CATCH_SECONDS;
      if (landed > 0.5) {
        w.mode = random() < 0.6 ? 'sneeze' : 'walk';
        w.t = 0;
        w.focus = null;
        w.speed = w.mode === 'walk' ? 30 : 0;
        w.catchIn = 14 + random() * 16;
      }
      const tickle = landed > 0 ? Math.sin(landed * 40) * 0.025 : Math.sin(w.t * 5) * 0.012;
      return { ...STILL, turn: -0.27 * up + tickle, sy: 1 + 0.03 * up, eyes: landed > 0.12 ? 0.6 : 0 };
    }

    case 'bask': {
      // Под фонарём тепло: присел, поднял нос к свету, зажмурился и дышит; потом встряхнулся и пошёл
      w.speed *= Math.max(0, 1 - dt * 7);
      move(w.speed * dt);
      const sit = Math.min(1, w.t / 0.5) * Math.min(1, Math.max(0, (5.4 - w.t) / 0.4));
      const breath = Math.sin(w.t * 2.6);
      if (w.t > 5.4 || !world.lamp?.lit) {
        w.mode = 'shake';
        w.t = 0.1;
        w.baskIn = 24 + random() * 24;
        w.catchIn = Math.max(w.catchIn, 9);
      }
      return {
        ...STILL,
        turn: (-0.2 + 0.02 * Math.sin(w.t * 1.3)) * sit,
        lift: -1.6 * sit,
        sx: 1 + (0.045 + 0.008 * breath) * sit,
        sy: 1 - (0.07 - 0.018 * breath) * sit,
        eyes: w.t > 0.9 && w.t < 4.7 ? 1 : 0,
      };
    }

    case 'leap': {
      // За светлячком: присел, подпрыгнул носом вверх, приземлился
      move(w.speed * dt * 0.7);
      if (w.t > 0.62) {
        w.mode = 'walk';
        w.t = 0;
      }
      if (w.t < 0.1) return { ...STILL, leg: legs(), sx: 1 + 0.8 * w.t, sy: 1 - 1.2 * w.t };
      const air = Math.sin(Math.PI * Math.min(1, (w.t - 0.1) / 0.52));
      return { ...STILL, lift: air * 30, leg: legs(), run: 0.2, turn: -0.32 * air, sx: 1 - 0.04 * air, sy: 1 + 0.07 * air };
    }

    case 'greet': {
      // Курсор рядом: остановился, повернулся к нему и принюхивается
      w.speed *= Math.max(0, 1 - dt * 10);
      const away = world.pointer === null ? Infinity : world.pointer - midX(w);
      if (w.t > 3 || Math.abs(away) > 120) {
        w.mode = 'walk';
        w.t = 0;
        w.speed = 40;
        w.greetIn = 5;
      } else if (w.t > 0.15 && Math.abs(away) > 10 && Math.sign(away) !== w.dir) w.dir = away > 0 ? 1 : -1;
      const sniff = Math.max(0, Math.sin(w.t * 9));
      return { ...STILL, turn: -0.09 * Math.min(1, w.t * 6) - 0.03 * sniff, sy: 1 + 0.015 * sniff };
    }

    case 'turn': {
      // Развернулся с подскоком: взгляд меняется в верхней точке, без «тонкого» кадра
      w.speed = 0;
      const f = Math.min(1, w.t / 0.32);
      if (f >= 1) {
        w.dir = w.dir > 0 ? -1 : 1;
        w.mode = 'walk';
        w.t = 0;
        w.speed = 50;
        return { ...STILL, run: 0.3 };
      }
      const air = Math.sin(Math.PI * f);
      return { ...STILL, lift: air * 7, face: f < 0.5 ? 1 : -1, sx: 1 - 0.04 * air, sy: 1 + 0.06 * air };
    }

    case 'pause': {
      // Короткая остановка: поднял нос, понюхал воздух и пошёл
      w.speed *= Math.max(0, 1 - dt * 8);
      const done = w.t > 0.9;
      if (done) {
        w.mode = 'walk';
        w.t = 0;
      }
      const up = Math.min(1, w.t * 5, Math.max(0, (0.9 - w.t) * 6));
      return { ...STILL, turn: (-0.13 + Math.sin(w.t * 24) * 0.022) * up, sy: 1 + 0.015 * up };
    }
  }
}
