import { HOG_R, HOG_W, type Pose } from './hogWalker';

/**
 * «Ёжик вырвался на свободу»: носится по всей главной — вкатывается на холм, прыгает на перекладину фонаря, на цифры времени, на
 * карточки, дальние прыжки — кувырком. На узком месте присаживается и принюхивается, на холм приземляется клубком и катится дальше.
 * Прокрутили страницу — догоняет то, что видно. Чистые функции — проверяются тестом.
 */

/** Место, где он может стоять: верхний край карточки, перекладины, цифр — или неровный край холма */
export interface Ledge {
  left: number;
  right: number;
  top: number;
  /** Холм: насколько земля выше top в точке x от левого края */
  ground?: (x: number) => number;
}

export interface Ledges<Key> {
  /** Где это место сейчас; null — его больше нет */
  at(key: Key): Ledge | null;
  /** Места, на которых ёжика видно целиком */
  visible(): Key[];
}

export interface Runner<Key> {
  mode: 'run' | 'roll' | 'jump' | 'flip' | 'look';
  on: Key | null;
  /** Где был последние два раза: туда пока не прыгает, иначе скакал бы между двумя соседями */
  recent: Key[];
  /** Середина ёжика от левого края места */
  x: number;
  dir: 1 | -1;
  speed: number;
  /** Куда бежит, от левого края места */
  target: number;
  /** Сколько перебежек сделал здесь */
  laps: number;
  t: number;
  /** Сколько секунд осматривается */
  wait: number;
  /** Фаза лап: растёт с пройденным путём, поэтому лапа не скользит по земле */
  gait: number;
  /** Клубок: насколько свернулся и на сколько повернулся */
  curl: number;
  spin: number;
  /** Прыжок: откуда (экран), сколько секунд, какой высоты, с кувырком ли */
  jump: { x: number; y: number; seconds: number; height: number; spin: boolean };
}

export interface RunnerStep {
  /** Лапы ёжика в координатах экрана */
  x: number;
  y: number;
  /** Наклон земли под ним, рад */
  slope: number;
  pose: Pose;
}

const RUN_SPEED = 260;
/** Полкорпуса — ближе к краю не подбегает */
const EDGE = HOG_W / 2;
/** Уже этого не бегает, а сидит */
const PERCH = HOG_W * 3;
const CROUCH = 0.14;
const LAND = 0.14;
const FLIP = 0.62;
const POSE: Pose = { lift: 0, turn: 0, curl: 0, roll: 0, run: 0, leg: 0, sx: 1, sy: 1, face: 1 };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(Math.max(min, max), value));
const widthOf = (ledge: Ledge) => ledge.right - ledge.left;
const heightAt = (ledge: Ledge, x: number) => ledge.top - (ledge.ground?.(x) ?? 0);
const slopeAt = (ledge: Ledge, x: number) => (ledge.ground ? -Math.atan((ledge.ground(x + 16) - ledge.ground(x - 16)) / 32) : 0);

export function startRunner<Key>(): Runner<Key> {
  return {
    mode: 'run',
    on: null,
    recent: [],
    x: 0,
    dir: 1,
    speed: 0,
    target: 0,
    laps: 0,
    t: 0,
    wait: 0,
    gait: 0,
    curl: 0,
    spin: 0,
    jump: { x: 0, y: 0, seconds: 0, height: 0, spin: false },
  };
}

/** Первое появление: клубком из-за правого края холма */
export function enterRunner<Key>(r: Runner<Key>, on: Key, ledge: Ledge) {
  Object.assign(r, { mode: 'roll', on, x: widthOf(ledge) + HOG_W, dir: -1, speed: 460, curl: 1, t: 0 });
}

/** Новая точка на том же месте: не короче трети его длины — мелкие перебежки выглядят дёрганьем */
function aim<Key>(r: Runner<Key>, ledge: Ledge, random: () => number) {
  const width = widthOf(ledge);
  // По широкому холму — не от края до края, а на бросок
  const reach = Math.min(width / 3, 260);
  for (let attempt = 0; attempt < 8; attempt++) {
    r.target = clamp(r.x + (random() * 2 - 1) * Math.min(width, 700), EDGE, width - EDGE);
    if (Math.abs(r.target - r.x) > reach) break;
  }
}

/** Приземлился или докатился: на широком месте бежит, на узком присаживается */
function settle<Key>(r: Runner<Key>, ledge: Ledge, random: () => number) {
  r.t = 0;
  if (widthOf(ledge) < PERCH) {
    r.mode = 'look';
    r.wait = 1.3 + random() * 1.2;
    return;
  }
  r.mode = 'run';
  r.speed = Math.max(90, Math.min(r.speed, 200));
  aim(r, ledge, random);
}

/** Прыжок с точки экрана туда, где давно не был. false — прыгать некуда */
export function leap<Key>(r: Runner<Key>, from: { x: number; y: number }, ledges: Ledges<Key>, random = Math.random): boolean {
  const others = ledges.visible().filter((key) => key !== r.on);
  const fresh = others.filter((key) => !r.recent.includes(key));
  const choice = fresh.length ? fresh : others;
  const next = choice[Math.floor(random() * choice.length)];
  const ledge = next === undefined ? null : ledges.at(next);
  if (next === undefined || !ledge) return false;
  // Приземляется чуть дальше по ходу, а не строго под собой
  const land = clamp(from.x + (random() * 2 - 1) * 320, ledge.left + EDGE, ledge.right - EDGE);
  const y = heightAt(ledge, land - ledge.left);
  const distance = Math.hypot(land - from.x, y - from.y);
  if (r.on !== null) r.recent = [r.on, ...r.recent].slice(0, 2);
  r.on = next;
  r.x = land - ledge.left;
  if (Math.abs(land - from.x) > 4) r.dir = land > from.x ? 1 : -1;
  r.mode = 'jump';
  r.t = 0;
  r.laps = 0;
  r.curl = 0;
  r.jump = {
    ...from,
    seconds: Math.min(1.1, 0.46 + distance / 1300),
    height: 54 + Math.max(0, from.y - y) / 3,
    spin: distance > 190 && (Boolean(ledge.ground) || random() < 0.5),
  };
  return true;
}

export function stepRunner<Key>(r: Runner<Key>, dt: number, ledges: Ledges<Key>, random = Math.random): RunnerStep | null {
  r.t += dt;
  const ledge = r.on === null ? null : ledges.at(r.on);
  if (!ledge) return null;
  const brisk = Math.min(1, r.speed / RUN_SPEED);
  const stride = 0.8 + 0.9 * brisk;
  const here = (pose: Partial<Pose>): RunnerStep => ({
    x: ledge.left + r.x,
    y: heightAt(ledge, r.x),
    slope: slopeAt(ledge, r.x),
    pose: { ...POSE, leg: -r.gait, curl: r.curl, roll: r.spin, ...pose },
  });
  /** Прыгает дальше; некуда — остаётся */
  const away = (): RunnerStep | null => {
    const from = { x: ledge.left + r.x, y: heightAt(ledge, r.x) };
    return leap(r, from, ledges, random) ? { ...from, slope: 0, pose: POSE } : null;
  };

  switch (r.mode) {
    case 'run': {
      r.curl = Math.max(0, r.curl - dt * 6);
      const way = r.target - r.x;
      if (Math.abs(way) < 6) {
        r.t = 0;
        r.laps++;
        const dice = random();
        const jumped = r.laps > 1 || dice < 0.45 ? away() : null;
        if (jumped) return jumped;
        r.speed = 0;
        r.mode = dice < 0.7 ? 'flip' : 'look';
        r.wait = 0.9;
        aim(r, ledge, random);
        return here({});
      }
      r.dir = way > 0 ? 1 : -1;
      // Разгоняется, а перед остановкой тормозит
      const goal = Math.min(RUN_SPEED, 70 + Math.abs(way) * 2.6);
      const before = r.speed;
      r.speed += (goal - r.speed) * Math.min(1, dt * 6);
      const step = Math.min(Math.abs(way), r.speed * dt);
      r.x = clamp(r.x + r.dir * step, EDGE, widthOf(ledge) - EDGE);
      r.gait += step / (4.4 * stride);
      // Галоп: корпус ходит вслед за лапами — нос вниз, нос вверх
      const bound = Math.sin(r.gait);
      return here({
        run: stride,
        lift: (0.5 + 0.5 * Math.cos(2 * r.gait)) * (0.5 + 3 * brisk),
        turn: clamp(((r.speed - before) / Math.max(dt, 1e-3)) * 0.0004, -0.14, 0.14) + bound * 0.06 * brisk,
        sx: 1 + 0.03 * bound * brisk,
        sy: 1 - 0.03 * bound * brisk,
      });
    }

    case 'roll': {
      // Под горку разгоняется, в гору теряет ход
      r.curl = Math.min(1, r.curl + dt * 10);
      r.speed += (slopeAt(ledge, r.x) * r.dir * 420 - r.speed * 0.75) * dt;
      const step = Math.min(520, Math.max(0, r.speed)) * dt;
      r.x += r.dir * step;
      r.spin += step / HOG_R;
      const inside = clamp(r.x, EDGE, widthOf(ledge) - EDGE);
      // Из-за края — вкатывается, а к другому краю — останавливается
      const wall = r.dir > 0 ? r.x > inside : r.x < inside;
      if (wall) r.x = inside;
      if (wall || (r.speed < 130 && r.x === inside)) settle(r, ledge, random);
      return here({});
    }

    case 'jump': {
      const { x, y, seconds, height, spin } = r.jump;
      if (r.t < CROUCH) {
        const s = r.t / CROUCH;
        return { x, y, slope: 0, pose: { ...POSE, turn: -0.12 * s, sx: 1 + 0.1 * s, sy: 1 - 0.2 * s } };
      }
      const f = Math.min(1, (r.t - CROUCH) / seconds);
      const [toX, toY] = [ledge.left + r.x - x, heightAt(ledge, r.x) - y];
      if (f < 1) {
        const air = Math.sin(Math.PI * f);
        // Летит носом вперёд: вверх — на взлёте, вниз — на спуске
        const dive = Math.atan2(toY - 4 * height * (1 - 2 * f), Math.abs(toX) + 60) * 0.55;
        const tuck = ledge.ground ? Math.min(1, f * 6) : Math.min(1, air * 1.6);
        return {
          x: x + toX * f,
          y: y + toY * f - 4 * height * f * (1 - f),
          slope: 0,
          pose: spin
            ? { ...POSE, curl: tuck, roll: Math.PI * 4 * f, turn: Math.PI * 2 * f }
            : { ...POSE, run: 1.3, leg: Math.PI / 2, turn: dive, sx: 1 + 0.08 * air, sy: 1 - 0.05 * air },
        };
      }
      if (spin && ledge.ground) {
        // На холм — клубком, и катится дальше
        Object.assign(r, { mode: 'roll', t: 0, curl: 1, spin: 0, speed: clamp(Math.abs(toX) / seconds, 240, 420) });
        return here({});
      }
      const s = Math.min(1, (r.t - CROUCH - seconds) / LAND);
      if (s >= 1) settle(r, ledge, random);
      return here({ sx: 1 + 0.14 * Math.sin(Math.PI * s), sy: 1 - 0.2 * Math.sin(Math.PI * s) });
    }

    case 'flip': {
      const f = Math.min(1, r.t / FLIP);
      if (f >= 1) {
        settle(r, ledge, random);
        return here({});
      }
      const air = Math.sin(Math.PI * f);
      return here({ lift: air * 44, turn: -Math.PI * 2 * f, curl: Math.max(0, air * 1.3 - 0.5), sx: 1 - 0.05 * air, sy: 1 + 0.08 * air });
    }

    case 'look': {
      // Присел, поднял нос и принюхался — куда теперь
      r.curl = Math.max(0, r.curl - dt * 6);
      r.speed = 0;
      const up = Math.min(1, r.t * 5, Math.max(0, (r.wait - r.t) * 6));
      if (r.t > r.wait) {
        const jumped = widthOf(ledge) < PERCH ? away() : null;
        if (jumped) return jumped;
        settle(r, ledge, random);
      }
      return here({ turn: (-0.15 + Math.sin(r.t * 24) * 0.024) * up, lift: -1.2 * up, sx: 1 + 0.03 * up, sy: 1 - 0.03 * up });
    }
  }
}

/** Сальто на месте — по нажатию; в прыжке и клубком и так кувыркается */
export function flipRunner<Key>(r: Runner<Key>) {
  if (r.mode === 'jump' || r.mode === 'flip' || r.mode === 'roll') return;
  r.mode = 'flip';
  r.t = 0;
  r.speed = 0;
}
