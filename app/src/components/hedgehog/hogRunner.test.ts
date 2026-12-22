import { expect, it } from 'vitest';
import { flipRunner, leap, startRunner, stepRunner, type Ledge, type Ledges } from './hogRunner';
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
  const r = startRunner<string>();
  leap(r, { x: 300, y: 250 }, ledges, seeded(3));
  while (r.mode === 'jump') stepRunner(r, DT, ledges, seeded(3));
  cards[r.on!]!.top -= 120;
  expect(stepRunner(r, DT, ledges, seeded(3))!.y).toBe(cards[r.on!]!.top);
  delete cards[r.on!];
  expect(stepRunner(r, DT, ledges, seeded(3))).toBeNull();
});

it('карточек нет — прыгать некуда; сальто в прыжке не перебивает прыжок', () => {
  const r = startRunner<string>();
  expect(leap(r, { x: 0, y: 0 }, page({}), seeded(1))).toBe(false);
  leap(r, { x: 0, y: 0 }, page(CARDS), seeded(1));
  flipRunner(r);
  expect(r.mode).toBe('jump');
});
