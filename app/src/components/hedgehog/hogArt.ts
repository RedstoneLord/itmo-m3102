import { useCallback, useEffect, useState } from 'react';
import { toISODate } from '../../lib/dates';
import { CARRY_SECONDS, HOG_R as R, type Pose, type Walker } from './hogWalker';
import { seasonOf } from './season';

/** Живой ёжик на canvas — для дорожки (GameHogLane) и для побега (RunawayHedgehog). Рисует его сам код игры «Ёжик-кувырок» */
export type GameArt = Pick<typeof import('../../features/game/hedgehogGame.js'), 'drawHog' | 'drawObstacle' | 'drawPickup' | 'HATS'>;

/** Модуль игры — лениво, после отрисовки страницы (страница игры и так докачивается в простое) */
export function useGameArt(): GameArt | null {
  const [art, setArt] = useState<GameArt | null>(null);
  useEffect(() => {
    let alive = true;
    void import('../../features/game/hedgehogGame.js').then((module) => alive && setArt(module));
    return () => {
      alive = false;
    };
  }, []);
  return art;
}

/** Реплика над ёжиком: держится две секунды */
export function usePhrase(): [string, (phrase: string) => void] {
  const [phrase, setPhrase] = useState('');
  useEffect(() => {
    if (!phrase) return undefined;
    const timer = window.setTimeout(() => setPhrase(''), 2000);
    return () => clearTimeout(timer);
  }, [phrase]);
  return [phrase, useCallback((next: string) => setPhrase(next), [])];
}

const SEASON_HATS = { newyear: 'party', halloween: 'wizard', knowledge: 'itmocap' };

/** Шляпа: надетая в игре «Ёжик-кувырок», иначе — праздничная по дате */
export function hatOf(art: GameArt): string {
  try {
    const saved = (JSON.parse(localStorage.getItem('hh_save_v1') ?? '{}') as { hat?: string }).hat;
    if (saved && saved !== 'none' && art.HATS.some((hat) => hat.id === saved)) return saved;
  } catch {
    // Сохранение игры не читается — ёжик просто без шляпы
  }
  const season = seasonOf(toISODate(new Date()));
  return season ? SEASON_HATS[season] : 'none';
}

export const STILL: Pose = { lift: 0, turn: 0, curl: 0, roll: 0, run: 0, leg: 0, sx: 1, sy: 1, face: 1 };

/** Ёжик рисуется на своём маленьком холсте — чтобы окрасить светом неба только его; лапы стоят в (BOX / 2, FOOT) */
export const BOX = 170;
export const FOOT = 140;

interface HogLook {
  pose: Pose;
  dir: 1 | -1;
  /** Наклон земли, рад */
  slope?: number;
  hat: string;
  blink: number;
  asleep?: boolean;
  carry?: Walker['carry'];
  /** Цвет света поверх ёжика */
  tint?: string;
}

export function paintHog(
  g: CanvasRenderingContext2D,
  scale: number,
  art: GameArt,
  { pose, dir, slope = 0, hat, blink, asleep, carry, tint }: HogLook,
) {
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.clearRect(0, 0, BOX, BOX);
  g.translate(BOX / 2, FOOT);
  g.rotate(slope);
  // Опора — лапы на земле: сжатие и растяжение — от неё, а не от середины
  g.scale(dir * pose.face * pose.sx, pose.sy);
  g.translate(0, -R * (1 + 0.12 * pose.curl));
  g.rotate(pose.turn);
  art.drawHog(g, R, { curl: pose.curl, roll: pose.roll, run: pose.run, leg: pose.leg, blink, hat, sleepy: asleep ? 1 : 0 });
  if (carry && pose.curl < 0.6) {
    const size = 0.5 * Math.min(1, carry.age * 5, (CARRY_SECONDS - carry.age) * 4) * (1 - pose.curl);
    g.translate(-R * 0.42, -R * 0.98);
    g.rotate(-0.35);
    g.scale(size, size);
    art.drawPickup(g, { kind: carry.kind as 'apple' | 'mush', x: 0, y: 0, ph: 0 }, 0, false);
  }
  if (!tint) return;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = tint;
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.globalCompositeOperation = 'source-over';
}
