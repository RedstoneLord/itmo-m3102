import { useCallback, useEffect, useState } from 'react';
import { toISODate } from '../../lib/dates';
import type { Sky } from '../../lib/landscape';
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

/** Реплика над ёжиком: держится две секунды, если не сказано иначе */
export function usePhrase(): [string, (phrase: string, ms?: number) => void] {
  const [{ phrase, ms }, setPhrase] = useState({ phrase: '', ms: 0 });
  useEffect(() => {
    if (!phrase) return undefined;
    const timer = window.setTimeout(() => setPhrase({ phrase: '', ms: 0 }), ms);
    return () => clearTimeout(timer);
  }, [phrase, ms]);
  return [phrase, useCallback((next: string, time = 2000) => setPhrase({ phrase: next, ms: time }), [])];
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

/** Свет неба на ёжике */
export const TINT: Record<Sky, string> = {
  morning: 'rgba(255, 176, 140, 0.12)',
  day: 'rgba(255, 255, 255, 0)',
  evening: 'rgba(96, 32, 84, 0.2)',
  night: 'rgba(22, 18, 66, 0.22)',
};

export interface HogLight {
  side: 1 | -1;
  power: number;
  /** «r, g, b» */
  color: string;
}

/** Чем сцена главной освещает ёжика: до фонаря — lamp px, до солнца или луны — body px (плюс — справа) */
export function lightsOf(scene: HTMLElement | null, lamp: number, body: (skyX: number) => number): HogLight[] {
  const read = (name: string) => Number(scene?.style.getPropertyValue(name) || 0);
  const lights: HogLight[] = [];
  const warm = read('--lit') * Math.max(0, 1 - Math.abs(lamp) / 190);
  if (warm > 0.04) lights.push({ side: lamp > 0 ? 1 : -1, power: warm, color: '255, 184, 92' });
  const sky = read('--sky-lit');
  if (Math.abs(sky) > 0.04) {
    const from = body(read('--sky-x'));
    const power = Math.abs(sky) * Math.min(1, Math.abs(from) / 90) * (1 - warm);
    lights.push({ side: from > 0 ? 1 : -1, power: power * 0.6, color: sky > 0 ? '255, 226, 178' : '176, 196, 255' });
  }
  return lights;
}

/** Цвета мордочки — как у рисунка в игре */
const SKIN = { face: '#ffd3b6', shade: '#f7c291', ear: '#f27ab0', dark: '#3d3f43' };

/**
 * Поджатая мордочка и лапки на клубке. У игры клубок — ровный коричневый круг: пока он маленький, вращения не видно, и кажется, что ёжик
 * скользит. С мордочкой читается кувырок. Стоит там же, где голова у развёрнутого, — сворачивается на глазах.
 */
function paintTucked(g: CanvasRenderingContext2D, roll: number) {
  const blob = (x: number, y: number, rx: number, ry: number, turn: number, color: string) => {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x * R, y * R, rx * R, ry * R, turn, 0, Math.PI * 2);
    g.fill();
  };
  g.save();
  g.rotate(roll);
  g.save();
  g.beginPath();
  g.arc(0, 0, R * 0.96, 0, Math.PI * 2);
  g.clip();
  // Брюшко прикрыто лапками
  blob(0.2, 0.72, 0.52, 0.3, -0.35, SKIN.shade);
  blob(0.56, 0.3, 0.37, 0.44, -0.3, SKIN.face);
  g.restore();
  // Нос уткнулся в лапки
  blob(0.52, 0.66, 0.2, 0.17, 0.5, SKIN.face);
  blob(0.08, 0.84, 0.17, 0.11, -0.1, SKIN.face);
  blob(-0.2, 0.86, 0.15, 0.1, 0.15, SKIN.face);
  blob(0.3, 0.02, 0.15, 0.17, 0.3, SKIN.face);
  blob(0.31, 0.03, 0.08, 0.1, 0.3, SKIN.ear);
  blob(0.42, 0.76, 0.085, 0.07, 0.4, SKIN.dark);
  g.strokeStyle = SKIN.dark;
  g.lineWidth = R * 0.06;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(R * 0.66, R * 0.3, R * 0.1, 0.5, Math.PI * 0.95);
  g.stroke();
  g.restore();
}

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
  /** Со стороны, противоположной первому, — тень */
  lights?: HogLight[];
}

export function paintHog(
  g: CanvasRenderingContext2D,
  scale: number,
  art: GameArt,
  { pose, dir, slope = 0, hat, blink, asleep, carry, tint, lights = [] }: HogLook,
) {
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.clearRect(0, 0, BOX, BOX);
  g.translate(BOX / 2, FOOT);
  g.rotate(slope);
  // Опора — лапы на земле: сжатие и растяжение — от неё, а не от середины
  g.scale(dir * pose.face * pose.sx, pose.sy);
  g.translate(0, -R * (1 + 0.12 * pose.curl));
  g.rotate(pose.turn);
  // Тело сжимается, а из середины поверх него растёт клубок того же цвета. У игры они просто сменяются прозрачностью: на полпути
  // ёжик становился стеклянным
  const ball = Math.min(1, pose.curl * 1.7);
  if (ball < 1) {
    g.save();
    g.scale(1 - 0.32 * ball, 1 - 0.32 * ball);
    art.drawHog(g, R, { curl: 0, run: pose.run, leg: pose.leg, blink, hat, sleepy: asleep ? 1 : 0 });
    g.restore();
  }
  if (ball > 0.02) {
    g.save();
    g.beginPath();
    g.arc(0, 0, R * 1.4 * ball, 0, Math.PI * 2);
    g.clip();
    art.drawHog(g, R, { curl: 1, roll: pose.roll });
    paintTucked(g, pose.roll);
    g.restore();
  }
  if (carry && pose.curl < 0.6) {
    const size = 0.5 * Math.min(1, carry.age * 5, (CARRY_SECONDS - carry.age) * 4) * (1 - pose.curl);
    g.translate(-R * 0.42, -R * 0.98);
    g.rotate(-0.35);
    g.scale(size, size);
    art.drawPickup(g, { kind: carry.kind as 'apple' | 'mush', x: 0, y: 0, ph: 0 }, 0, false);
  }
  if (!tint && !lights.length) return;
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  if (tint) {
    g.fillStyle = tint;
    g.fillRect(0, 0, BOX, BOX);
  }
  const wash = (side: number, from: number, to: number, color: string, alpha: number) => {
    const shade = g.createLinearGradient(BOX / 2 + side * R * from, 0, BOX / 2 + side * R * to, 0);
    shade.addColorStop(0, `rgba(${color}, ${alpha.toFixed(3)})`);
    shade.addColorStop(1, `rgba(${color}, 0)`);
    g.fillStyle = shade;
    g.fillRect(0, 0, BOX, BOX);
  };
  if (lights[0]) wash(-lights[0].side, 1.8, -0.5, '14, 16, 52', 0.4 * lights[0].power);
  for (const { side, power, color } of lights) wash(side, 1.7, -0.9, color, 0.6 * power);
  g.globalCompositeOperation = 'source-over';
}
