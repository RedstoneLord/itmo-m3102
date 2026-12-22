import { expect, it } from 'vitest';
import { sunAt } from '../../lib/landscape';
import { bridgeUp } from './cityDrawing';
import { groundOf, moonPhase, sceneLight } from './sceneLight';

const sum = (color: readonly number[]) => color.reduce((all, value) => all + value, 0);

it('ночью темнее, чем днём, а на закате горизонт теплее зенита', () => {
  const [day, dusk, night] = ['13:00', '16:00', '23:00'].map((time) => sceneLight(sunAt('2026-12-22', time)));
  expect(sum(night!.mid)).toBeLessThan(sum(day!.mid) / 3);
  expect(dusk!.low[0]! / dusk!.low[2]!).toBeGreaterThan(dusk!.top[0]! / dusk!.top[2]!);
});

it('снег лежит зимой, а в октябре и июне земля открыта', () => {
  expect(groundOf('2026-12-22').bare).toBe(false);
  expect(groundOf('2026-10-22').bare).toBe(true);
  expect(groundOf('2026-06-10').bare).toBe(true);
});

it('фаза луны — как на небе: 24 декабря 2026 — полнолуние', () => {
  expect(moonPhase('2026-12-24')).toBeGreaterThan(0.45);
  expect(moonPhase('2026-12-24')).toBeLessThan(0.55);
});

it('мост разведён только ночью и только в навигацию', () => {
  expect(bridgeUp('2026-10-22', '02:30')).toBe(true);
  expect(bridgeUp('2026-10-22', '05:10')).toBe(false);
  expect(bridgeUp('2026-12-22', '02:30')).toBe(false);
});
