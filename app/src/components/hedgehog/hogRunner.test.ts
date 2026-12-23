import { expect, it } from 'vitest';
import { enterRunner, flipRunner, leap, startRunner, stepRunner, type Ledge, type Ledges } from './hogRunner';
import { HOG_W } from './hogWalker';

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const DT = 1 / 60;

const page = (cards: Record<string, Ledge>): Ledges<string> => ({ at: (key) => cards[key] ?? null, visible: () => Object.keys(cards) });
const CARDS = {
  now: { left: 260, right: 1010, top: 250 },
  deadlines: { left: 1036, right: 1400, top: 250 },
  today: { left: 264, right: 820, top: 700 },
};

it('бегает по карточкам: стоит на их краю или летит между ними, за край не выбегает', () => {
  const random = seeded(8);
  const ledges = page(CARDS);
  const r = startRunner<string>();
  expect(leap(r, { x: -60, y: 400 }, ledges, random)).toBe(true);
  const seen = new Set<string>();
  let last: { x: number; y: number } | null = null;
  for (let i = 0; i < 60 * 60; i++) {
    const step = stepRunner(r, DT, ledges, random)!;
    // Ни одного скачка: за кадр не дальше, чем в самом быстром полёте
    if (last) expect(Math.hypot(step.x - last.x, step.y - last.y), `кадр ${i}`).toBeLessThan(40);
    last = step;
    if (r.mode === 'jump') continue;
    const card = CARDS[r.on as keyof typeof CARDS];
    seen.add(r.on!);
    expect(step.y).toBe(card.top);
    expect(step.x).toBeGreaterThanOrEqual(card.left + HOG_W / 2 - 0.01);
    expect(step.x).toBeLessThanOrEqual(card.right - HOG_W / 2 + 0.01);
  }
  expect(seen.size).toBe(3);
});

it('страницу прокрутили — остаётся на своей карточке, а без неё шага нет', () => {
  const cards: Record<string, Ledge> = structuredClone(CARDS);
  const ledges = page(cards);
  const random = seeded(3);
  const r = startRunner<string>();
  leap(r, { x: 300, y: 250 }, ledges, random);
  while (r.mode === 'jump') stepRunner(r, DT, ledges, random);
  cards[r.on!]!.top -= 120;
  expect(stepRunner(r, DT, ledges, random)!.y).toBe(cards[r.on!]!.top);
  delete cards[r.on!];
  expect(stepRunner(r, DT, ledges, random)).toBeNull();
});

it('карточек нет — прыгать некуда; сальто в прыжке не перебивает прыжок', () => {
  const r = startRunner<string>();
  expect(leap(r, { x: 0, y: 0 }, page({}), seeded(1))).toBe(false);
  leap(r, { x: 0, y: 0 }, page(CARDS), seeded(1));
  flipRunner(r);
  expect(r.mode).toBe('jump');
});

const HILL: Ledge = { left: 200, right: 1400, top: 800, ground: (x) => 120 + Math.sin(x / 130) * 50 };

it('вкатывается на холм клубком, раскрывается и бежит по самой земле', () => {
  const random = seeded(5);
  const ledges = page({ hill: HILL });
  const r = startRunner<string>();
  enterRunner(r, 'hill', HILL);
  expect(stepRunner(r, DT, ledges, random)!.pose.curl).toBe(1);
  const modes = new Set<string>();
  for (let i = 0; i < 60 * 12; i++) {
    const step = stepRunner(r, DT, ledges, random)!;
    modes.add(r.mode);
    if (r.mode !== 'jump') expect(step.y).toBeCloseTo(HILL.top - HILL.ground!(r.x), 5);
  }
  expect(modes).toContain('roll');
  expect(modes).toContain('run');
});

it('на узком месте не бегает, а присаживается — и обходит всю страницу, а не топчется на одном', () => {
  const random = seeded(12);
  const spots: Record<string, Ledge> = {
    hill: HILL,
    arm: { left: 1100, right: 1190, top: 400 },
    time: { left: 300, right: 420, top: 190 },
    card: { left: 420, right: 700, top: 760 },
  };
  const ledges = page(spots);
  const r = startRunner<string>();
  enterRunner(r, 'hill', HILL);
  const visits: Record<string, number> = {};
  let before = '';
  for (let i = 0; i < 60 * 90; i++) {
    stepRunner(r, DT, ledges, random);
    if (r.on === 'arm' || r.on === 'time') expect(r.mode).not.toBe('run');
    if (r.on !== before) visits[(before = r.on!)] = (visits[r.on!] ?? 0) + 1;
  }
  for (const key of Object.keys(spots)) expect(visits[key], key).toBeGreaterThan(2);
});

it('летает только кувырком: посреди прыжка — клубок, на карточку встаёт лапами', () => {
  const random = seeded(9);
  const ledges = page(CARDS);
  const r = startRunner<string>();
  leap(r, { x: -60, y: 400 }, ledges, random);
  let flight: { curl: number; turn: number }[] = [];
  let flights = 0;
  for (let i = 0; i < 60 * 40; i++) {
    const { pose } = stepRunner(r, DT, ledges, random)!;
    if (r.mode === 'jump' && (pose.curl > 0 || pose.turn > 0)) flight.push(pose);
    else if (flight.length) {
      flights++;
      expect(Math.max(...flight.map(({ curl }) => curl))).toBe(1);
      expect(flight.at(-1)!.curl).toBeLessThan(0.3);
      flight = [];
    }
  }
  expect(flights).toBeGreaterThan(5);
});
