import { HOG_R, HOG_W, type Pose } from './hogWalker';

/**
 * «Ёжик вырвался на свободу»: бегает по самой странице — по верхним краям её карточек, как по уступам, и перепрыгивает с одной на
 * другую, дальние прыжки — кувырком. Прокрутили страницу — догоняет видимые карточки. Чистые функции — проверяются тестом.
 */

/** Верхний край карточки в координатах экрана */
export interface Ledge {
  left: number;
  right: number;
  top: number;
}

export interface Ledges<Key> {
  /** Где карточка сейчас; null — её больше нет */
  at(key: Key): Ledge | null;
  /** Карточки, на которых ёжика видно целиком */
  visible(): Key[];
}

export interface Runner<Key> {
  mode: 'run' | 'jump' | 'flip' | 'look';
  on: Key | null;
  /** Где был до этого: сразу обратно не прыгает */
  before: Key | null;
  /** Середина ёжика от левого края карточки */
  x: number;
  dir: 1 | -1;
  speed: number;
  /** Куда бежит, от левого края карточки */
  target: number;
  t: number;
  path: number;
  /** Прыжок: откуда (экран), сколько секунд, какой высоты, с кувырком ли */
  jump: { x: number; y: number; seconds: number; height: number; spin: boolean };
}

export interface RunnerStep {
  /** Лапы ёжика в координатах экрана */
  x: number;
  y: number;
  pose: Pose;
}

const RUN_SPEED = 260;
/** Полкорпуса — ближе к краю карточки не подбегает */
const EDGE = HOG_W / 2;
const CROUCH = 0.1;
const LAND = 0.12;
const FLIP = 0.62;
const POSE: Pose = { lift: 0, turn: 0, curl: 0, roll: 0, run: 0, leg: 0, sx: 1, sy: 1, face: 1 };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(Math.max(min, max), value));

export function startRunner<Key>(): Runner<Key> {
  return {
    mode: 'run',
    on: null,
    before: null,
    x: 0,
    dir: 1,
    speed: 0,
    target: 0,
    t: 0,
    path: 0,
    jump: { x: 0, y: 0, seconds: 0, height: 0, spin: false },
  };
}

/** Новая точка на той же карточке: не короче трети её длины — мелкие перебежки выглядят дёрганьем */
function aim<Key>(r: Runner<Key>, ledge: Ledge, random: () => number) {
  const width = ledge.right - ledge.left;
  for (let attempt = 0; attempt < 8; attempt++) {
    r.target = clamp(EDGE + random() * (width - EDGE * 2), EDGE, width - EDGE);
    if (Math.abs(r.target - r.x) > width / 3) break;
  }
}

/** Прыжок с точки экрана на одну из ближних карточек. false — прыгать некуда */
export function leap<Key>(r: Runner<Key>, from: { x: number; y: number }, ledges: Ledges<Key>, random = Math.random): boolean {
  const near = ledges
    .visible()
    .filter((key) => key !== r.on)
    .map((key) => {
      const ledge = ledges.at(key)!;
      const x = clamp(from.x, ledge.left + EDGE, ledge.right - EDGE);
      return { key, ledge, far: Math.hypot(x - from.x, (ledge.top - from.y) * 1.4) };
    })
    .sort((a, b) => a.far - b.far);
  const fresh = near.filter((item) => item.key !== r.before);
  const choice = (fresh.length ? fresh : near).slice(0, 3);
  const next = choice[Math.floor(random() * choice.length)];
  if (!next) return false;
  const { ledge } = next;
  // Приземляется чуть дальше по ходу, а не строго под собой
  const land = clamp(from.x + (random() * 2 - 1) * 220, ledge.left + EDGE, ledge.right - EDGE);
  const rise = Math.max(0, from.y - ledge.top);
  const distance = Math.hypot(land - from.x, ledge.top - from.y);
  r.before = r.on;
  r.on = next.key;
  r.x = land - ledge.left;
  if (Math.abs(land - from.x) > 4) r.dir = land > from.x ? 1 : -1;
  r.mode = 'jump';
  r.t = 0;
  r.jump = { ...from, seconds: 0.46 + distance / 1300, height: 54 + rise / 3, spin: distance > 190 };
  return true;
}

export function stepRunner<Key>(r: Runner<Key>, dt: number, ledges: Ledges<Key>, random = Math.random): RunnerStep | null {
  r.t += dt;
  let ledge = r.on === null ? null : ledges.at(r.on);
  if (!ledge) return null;
  const leg = () => -r.path / (HOG_R * 1.5);
  const here = (pose: Partial<Pose>): RunnerStep => ({ x: ledge!.left + r.x, y: ledge!.top, pose: { ...POSE, leg: leg(), ...pose } });

  switch (r.mode) {
    case 'run': {
      const way = r.target - r.x;
      if (Math.abs(way) < 6) {
        const dice = random();
        r.t = 0;
        if (dice < 0.62 && leap(r, { x: ledge.left + r.x, y: ledge.top }, ledges, random)) {
          ledge = ledges.at(r.on!)!;
          return { x: r.jump.x, y: r.jump.y, pose: POSE };
        }
        r.speed = 0;
        r.mode = dice < 0.8 ? 'flip' : 'look';
        aim(r, ledge, random);
        return here({});
      }
      r.dir = way > 0 ? 1 : -1;
      // Разгоняется, а перед остановкой тормозит
      const goal = Math.min(RUN_SPEED, 70 + Math.abs(way) * 2.6);
      const before = r.speed;
      r.speed += (goal - r.speed) * Math.min(1, dt * 6);
      const step = Math.min(Math.abs(way), r.speed * dt);
      r.x = clamp(r.x + r.dir * step, EDGE, ledge.right - ledge.left - EDGE);
      r.path += step;
      const brisk = r.speed / RUN_SPEED;
      const beat = Math.abs(Math.sin(leg()));
      return here({
        run: 0.35 + 0.5 * brisk,
        lift: beat * 3.4 * brisk,
        turn: clamp(((r.speed - before) / Math.max(dt, 1e-3)) * 0.0004, -0.14, 0.14),
        sx: 1 + 0.03 * (1 - beat) * brisk,
        sy: 1 - 0.04 * (1 - beat) * brisk,
      });
    }

    case 'jump': {
      const { x, y, seconds, height, spin } = r.jump;
      if (r.t < CROUCH) {
        const s = r.t / CROUCH;
        return { x, y, pose: { ...POSE, sx: 1 + 0.1 * s, sy: 1 - 0.18 * s } };
      }
      const f = Math.min(1, (r.t - CROUCH) / seconds);
      if (f < 1) {
        const air = Math.sin(Math.PI * f);
        return {
          x: x + (ledge.left + r.x - x) * f,
          y: y + (ledge.top - y) * f - 4 * height * f * (1 - f),
          pose: spin
            ? { ...POSE, curl: Math.min(1, air * 1.6), roll: Math.PI * 4 * f, turn: Math.PI * 2 * f }
            : { ...POSE, run: 0.2, leg: leg(), turn: -0.3 * Math.cos(Math.PI * f), sx: 1 - 0.05 * air, sy: 1 + 0.08 * air },
        };
      }
      const s = Math.min(1, (r.t - CROUCH - seconds) / LAND);
      if (s >= 1) {
        r.mode = 'run';
        r.speed = 90;
        aim(r, ledge, random);
      }
      return here({ sx: 1 + 0.14 * Math.sin(Math.PI * s), sy: 1 - 0.2 * Math.sin(Math.PI * s) });
    }

    case 'flip': {
      const f = Math.min(1, r.t / FLIP);
      if (f >= 1) {
        r.mode = 'run';
        r.t = 0;
        return here({});
      }
      const air = Math.sin(Math.PI * f);
      return here({ lift: air * 44, turn: -Math.PI * 2 * f, curl: Math.max(0, air * 1.3 - 0.5), sx: 1 - 0.05 * air, sy: 1 + 0.08 * air });
    }

    case 'look': {
      // Отдышался и огляделся
      if (r.t > 1) {
        r.mode = 'run';
        r.t = 0;
      }
      return here({ face: r.t > 0.35 && r.t < 0.7 ? -1 : 1, sy: 1 + Math.sin(r.t * 14) * 0.025 });
    }
  }
}

/** Сальто на месте — по нажатию; в прыжке и так кувыркается */
export function flipRunner<Key>(r: Runner<Key>) {
  if (r.mode === 'jump' || r.mode === 'flip') return;
  r.mode = 'flip';
  r.t = 0;
  r.speed = 0;
}
