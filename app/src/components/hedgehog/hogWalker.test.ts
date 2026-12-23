import { expect, it } from 'vitest';
import { capLift, HOG_W, leapWalker, startWalker, stepWalker, THING_HALF, type Thing, type ThingKind } from './hogWalker';

/** Повторяемый «случай» для теста */
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const DT = 1 / 60;
const WIDTH = 900;

const thing = (id: number, kind: ThingKind, x: number): Thing => ({ id, kind, x, grow: 1, age: 0, gone: false });

it('идёт с первых кадров, а не стоит', () => {
  const random = seeded(7);
  const w = startWalker(WIDTH, random);
  const x0 = w.x;
  for (let i = 0; i < 60; i++) stepWalker(w, DT, WIDTH, random);
  expect(w.mode).toBe('walk');
  expect(Math.abs(w.x - x0)).toBeGreaterThan(45);
});

it('через камень и бревно перепрыгивает всем телом: пока он над препятствием — он в воздухе', () => {
  for (const kind of ['rock', 'log', 'snail'] as ThingKind[]) {
    const random = seeded(3);
    const w = startWalker(WIDTH, random);
    Object.assign(w, { x: 100, dir: 1, speed: 120, target: 120, spawnIn: 99, paceIn: 99 });
    w.things = [thing(1, kind, 420)];
    let jumped = false;
    for (let i = 0; i < 300; i++) {
      const pose = stepWalker(w, DT, WIDTH, random);
      const overlap = w.x + HOG_W * 0.15 < 420 + THING_HALF[kind] && w.x + HOG_W * 0.85 > 420 - THING_HALF[kind];
      if (overlap) expect(pose.lift, `${kind} на ${i}-м кадре`).toBeGreaterThan(3);
      if (pose.lift > 10) jumped = true;
    }
    expect(jumped).toBe(true);
    expect(w.x).toBeGreaterThan(420 + THING_HALF[kind]);
  }
});

it('яблоко съедает: останавливается, яблоко исчезает, идёт дальше', () => {
  const random = seeded(11);
  const w = startWalker(WIDTH, random);
  Object.assign(w, { x: 100, dir: 1, speed: 120, target: 120, spawnIn: 99, paceIn: 99 });
  w.things = [thing(1, 'apple', 300)];
  let ate = false;
  for (let i = 0; i < 400; i++) {
    stepWalker(w, DT, WIDTH, random);
    if (w.mode === 'eat') ate = true;
  }
  expect(ate).toBe(true);
  expect(w.things.find((item) => item.id === 1)).toBeUndefined();
  expect(w.mode).toBe('walk');
});

it('живёт долго: не выходит за дорожку, разворачивается у краёв, почти всё время идёт', () => {
  const random = seeded(42);
  const w = startWalker(WIDTH, random);
  let turns = 0;
  let moving = 0;
  let dir = w.dir;
  const frames = 60 * 90;
  for (let i = 0; i < frames; i++) {
    stepWalker(w, DT, WIDTH, random);
    expect(w.x).toBeGreaterThanOrEqual(0);
    expect(w.x).toBeLessThanOrEqual(WIDTH - HOG_W);
    if (w.dir !== dir) (turns++, (dir = w.dir));
    if (w.mode === 'walk' || w.mode === 'jump') moving++;
  }
  expect(turns).toBeGreaterThan(3);
  expect(moving / frames).toBeGreaterThan(0.75);
});

it('цветок нюхает один раз и уходит плавно, без рывка', () => {
  for (const seed of [2, 5, 9, 13]) {
    const random = seeded(seed);
    const w = startWalker(WIDTH, random);
    Object.assign(w, { x: 100, dir: 1, speed: 120, target: 120, spawnIn: 99, paceIn: 99 });
    w.things = [thing(1, 'flower', 300)];
    let sniffs = 0;
    let mode: string = w.mode;
    for (let i = 0; i < 500; i++) {
      const x = w.x;
      stepWalker(w, DT, WIDTH, random);
      expect(Math.abs(w.x - x), `рывок на ${i}-м кадре`).toBeLessThan(5);
      if (w.mode === 'sniff' && mode !== 'sniff') sniffs++;
      mode = w.mode;
    }
    expect(sniffs).toBe(1);
    expect(w.x).toBeGreaterThan(300);
  }
});

it('с длинного склона катится клубком и внизу снова бежит', () => {
  const random = seeded(4);
  const w = startWalker(WIDTH, random);
  Object.assign(w, { x: 60, dir: 1, speed: 120, target: 120, spawnIn: 99, paceIn: 99, rollIn: 0 });
  // Склон с 200 до 500 px, дальше ровно
  const world = { height: (x: number) => 90 * Math.min(1, Math.max(0, (500 - x) / 300)), pointer: null };
  let curl = 0;
  for (let i = 0; i < 260; i++) curl = Math.max(curl, stepWalker(w, DT, WIDTH, random, world).curl);
  expect(curl).toBe(1);
  expect(w.mode).not.toBe('roll');
  expect(w.curl).toBe(0);
});

it('рядом с курсором останавливается и поворачивается к нему, потом идёт дальше', () => {
  const random = seeded(6);
  const w = startWalker(WIDTH, random);
  Object.assign(w, { x: 300, dir: 1, speed: 120, target: 120, spawnIn: 99, paceIn: 99 });
  const world = { height: () => 0, pointer: 300 };
  for (let i = 0; i < 40; i++) stepWalker(w, DT, WIDTH, random, world);
  expect(w.mode).toBe('greet');
  expect(w.dir).toBe(-1);
  for (let i = 0; i < 200; i++) stepWalker(w, DT, WIDTH, random, world);
  expect(w.mode).toBe('walk');
});

it('за светлячком прыгает, только когда ничем не занят', () => {
  const w = startWalker(WIDTH, seeded(1));
  expect(leapWalker(w)).toBe(true);
  expect(leapWalker(w)).toBe(false);
});

it('вещи ложатся только на ровные места, а не висят на крутом склоне', () => {
  const random = seeded(19);
  const world = { height: (x: number) => 40 + Math.sin(x / 45) * 22, pointer: null };
  const w = startWalker(WIDTH, random);
  const seen = new Map<number, Thing>();
  for (let i = 0; i < 60 * 90; i++) {
    stepWalker(w, DT, WIDTH, random, world);
    for (const item of w.things) seen.set(item.id, item);
  }
  expect(seen.size).toBeGreaterThan(5);
  for (const item of seen.values()) {
    const half = THING_HALF[item.kind];
    expect(Math.abs(world.height(item.x + half) - world.height(item.x - half)) / (half * 2)).toBeLessThanOrEqual(0.28);
  }
});

it('у столба фонаря вещи не появляются', () => {
  const random = seeded(23);
  const w = startWalker(WIDTH, random);
  const world = { height: () => 0, pointer: null, lamp: { x: 450, lit: false } };
  for (let i = 0; i < 60 * 120; i++) {
    stepWalker(w, DT, WIDTH, random, world);
    for (const item of w.things) expect(Math.abs(item.x - 450)).toBeGreaterThan(THING_HALF[item.kind] + 60);
  }
});

it('под горящим фонарём садится погреться, не доходя до столба, отряхивается и идёт дальше', () => {
  const random = seeded(5);
  const w = startWalker(WIDTH, random);
  Object.assign(w, { x: 150, dir: 1, spawnIn: 99, paceIn: 99, baskIn: 0 });
  const world = { height: () => 0, pointer: null, lamp: { x: 450, lit: true } };
  const seen = new Set<string>();
  let closed = false;
  for (let i = 0; i < 60 * 12; i++) {
    const pose = stepWalker(w, DT, WIDTH, random, world);
    seen.add(w.mode);
    if (w.mode === 'bask') {
      expect(w.x + HOG_W / 2).toBeLessThan(450);
      closed ||= pose.eyes === 1;
    }
  }
  expect(seen).toContain('bask');
  expect(seen).toContain('shake');
  expect(closed).toBe(true);
  expect(w.x).toBeGreaterThan(450);
});

it('зимой ловит снежинку, с горки катится клубком и крутит сальто, а потом снова идёт', () => {
  const random = seeded(8);
  const w = startWalker(WIDTH, random);
  const world = { height: (x: number) => 60 + Math.sin(x / 105) * 34, pointer: null, snow: true };
  const seen = new Set<string>();
  for (let i = 0; i < 60 * 240; i++) {
    stepWalker(w, DT, WIDTH, random, world);
    for (const item of w.things) expect(['rock', 'log', 'apple', 'berry']).toContain(item.kind);
    seen.add(w.mode);
    expect(w.x).toBeGreaterThanOrEqual(0);
    expect(w.x).toBeLessThanOrEqual(WIDTH - HOG_W);
  }
  for (const mode of ['roll', 'tumble', 'catch', 'shake', 'walk']) expect(seen).toContain(mode);
});

it('лапы не скользят: за шаг он проходит примерно столько, сколько лапа отмеряет', () => {
  const w = startWalker(WIDTH, seeded(2));
  Object.assign(w, { x: 100, dir: 1, speed: 120, target: 120, spawnIn: 99, paceIn: 99 });
  const from = { x: w.x, gait: w.gait };
  for (let i = 0; i < 60; i++) stepWalker(w, DT, WIDTH, seeded(2));
  const step = (w.x - from.x) / ((w.gait - from.gait) / Math.PI);
  expect(step).toBeGreaterThan(8);
  expect(step).toBeLessThan(26);
});

it('сальто с разгона: оборот целый, посреди полёта — клубок, на землю встаёт лапами и без скачков', () => {
  const world = { height: (x: number) => 90 * Math.min(1, Math.max(0, (500 - x) / 300)), pointer: null };
  const random = seeded(4);
  const w = startWalker(1600, random);
  Object.assign(w, { x: 60, dir: 1, speed: 120, target: 120, spawnIn: 99, paceIn: 99, rollIn: 0 });
  const flight: { lift: number; turn: number; curl: number }[] = [];
  let before = { x: w.x, y: 0 };
  for (let i = 0; i < 400; i++) {
    const pose = stepWalker(w, DT, 1600, random, world);
    const y = world.height(w.x + HOG_W / 2) + pose.lift;
    if (i) expect(Math.hypot(w.x - before.x, y - before.y), `кадр ${i}`).toBeLessThan(12);
    before = { x: w.x, y };
    if (w.mode === 'tumble') flight.push(pose);
  }
  expect(flight.length).toBeGreaterThan(20);
  expect(Math.max(...flight.map((pose) => pose.lift))).toBeGreaterThan(24);
  expect(flight[flight.length >> 1]!.curl).toBe(1);
  const last = flight.at(-1)!;
  expect(last.curl).toBeLessThan(0.2);
  expect(last.lift).toBeLessThan(10);
  expect(Math.abs(last.turn / (Math.PI * 2) - Math.round(last.turn / (Math.PI * 2)))).toBeLessThan(0.08);
});

it('в невесомости и под водой не улетает за край: обычный прыжок прежний, высокий упирается в потолок', () => {
  expect(capLift(30, 110)).toBeCloseTo(30, 1);
  for (const lift of [80, 140, 300]) expect(capLift(lift, 90)).toBeLessThanOrEqual(90);
  expect(capLift(140, 90)).toBeGreaterThan(capLift(80, 90));
  expect(capLift(0, 0)).toBe(0);
});
