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

/** Что надето: очки в ретровейве, визор в киберпанке, очки-гогглы в стимпанке, повязка в аниме */
export type HogWear = 'shades' | 'visor' | 'goggles' | 'band';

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
  /** В стеклянном шлеме: в космосе и под водой. Свернулся — катится в стеклянном шаре */
  helmet?: boolean;
  wear?: HogWear;
  /** Крупнее глаз и нос: в клетках мелочь теряется */
  bold?: boolean;
}

/** Значок ИТМО: синий, с белой каймой. Середина — в начале, r — половина ширины */
export function paintBadge(g: CanvasRenderingContext2D, r: number) {
  const disc = (radius: number, color: string | CanvasGradient) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(0, 0, radius, 0, Math.PI * 2);
    g.fill();
  };
  const enamel = g.createLinearGradient(-r, -r, r, r);
  enamel.addColorStop(0, '#5b8cff');
  enamel.addColorStop(0.5, '#1f56e6');
  enamel.addColorStop(1, '#1038a8');
  disc(r, '#0c2a80');
  disc(r * 0.94, '#f3f6ff');
  disc(r * 0.84, enamel);
  g.fillStyle = '#fff';
  g.font = `800 ${(r * 0.5).toFixed(1)}px Unbounded, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('ИТМО', 0, r * 0.04, r * 1.5);
  g.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  g.lineWidth = r * 0.08;
  g.beginPath();
  g.arc(0, 0, r * 0.7, Math.PI * 1.08, Math.PI * 1.42);
  g.stroke();
}

/** Очки из восьмидесятых: полоска стекла, в которой садится солнце */
function paintShades(g: CanvasRenderingContext2D) {
  const shape = (color: string | CanvasGradient, ...points: [number, number][]) => {
    g.fillStyle = color;
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x * R, y * R);
    g.closePath();
    g.fill();
  };
  shape('#15101f', [0.26, -0.13], [0.52, -0.15], [0.52, -0.04], [0.26, -0.05]);
  shape('#15101f', [0.44, -0.2], [1.12, -0.17], [1.09, 0.13], [0.98, 0.22], [0.9, 0.05], [0.84, 0.05], [0.76, 0.26], [0.54, 0.24], [0.45, 0.08]);
  const glass = g.createLinearGradient(0, -0.16 * R, 0, 0.22 * R);
  glass.addColorStop(0, '#5b2bd6');
  glass.addColorStop(0.5, '#ff3d9a');
  glass.addColorStop(1, '#ffc24d');
  shape(glass, [0.5, -0.14], [0.85, -0.12], [0.73, 0.2], [0.57, 0.18], [0.5, 0.06]);
  shape(glass, [0.92, -0.12], [1.06, -0.12], [1.04, 0.1], [0.98, 0.14]);
  shape('rgba(255, 255, 255, 0.75)', [0.55, -0.1], [0.64, -0.1], [0.57, 0.08], [0.53, 0.04]);
}

const trace = (g: CanvasRenderingContext2D, ink: string | CanvasGradient, w: number, path: () => void) => {
  g.strokeStyle = ink;
  g.lineWidth = w * R;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  path();
  g.stroke();
};
const patch = (g: CanvasRenderingContext2D, ink: string | CanvasGradient, path: () => void) => {
  g.fillStyle = ink;
  g.beginPath();
  path();
  g.fill();
};

/** Визор: чёрная дуга вокруг головы, по ней светится полоса */
function paintVisor(g: CanvasRenderingContext2D) {
  const at = (x: number, y: number) => [x * R, y * R] as const;
  trace(g, '#10131f', 0.2, () => {
    g.moveTo(...at(0.2, -0.02));
    g.quadraticCurveTo(...at(0.7, -0.1), ...at(1.04, 0.02));
  });
  const glass = g.createLinearGradient(0.4 * R, 0, 1.1 * R, 0);
  glass.addColorStop(0, '#0fb8ff');
  glass.addColorStop(0.55, '#7df3ff');
  glass.addColorStop(1, '#ffffff');
  trace(g, glass, 0.11, () => {
    g.moveTo(...at(0.46, -0.045));
    g.quadraticCurveTo(...at(0.76, -0.07), ...at(1.04, 0.02));
  });
  patch(g, '#ff2f6d', () => g.arc(...at(0.27, -0.03), 0.045 * R, 0, Math.PI * 2));
}

/** Гогглы: кожаный ремень и два стекла в медной оправе */
function paintGoggles(g: CanvasRenderingContext2D) {
  trace(g, '#4a2a18', 0.13, () => {
    g.moveTo(0.12 * R, -0.1 * R);
    g.quadraticCurveTo(0.45 * R, -0.16 * R, 0.66 * R, -0.04 * R);
  });
  for (const [x, y, r] of [
    [0.97, 0, 0.13],
    [0.68, 0.01, 0.21],
  ] as const) {
    patch(g, '#6b3a14', () => g.arc(x * R, y * R, r * R, 0, Math.PI * 2));
    patch(g, '#d9963c', () => g.arc(x * R, y * R, r * 0.86 * R, 0, Math.PI * 2));
    const glass = g.createLinearGradient((x - r) * R, (y - r) * R, (x + r) * R, (y + r) * R);
    glass.addColorStop(0, '#d8fff2');
    glass.addColorStop(0.45, '#3f9c86');
    glass.addColorStop(1, '#0f3b36');
    patch(g, glass, () => g.arc(x * R, y * R, r * 0.62 * R, 0, Math.PI * 2));
    patch(g, 'rgba(255, 255, 255, 0.85)', () => g.arc((x - r * 0.22) * R, (y - r * 0.24) * R, r * 0.15 * R, 0, Math.PI * 2));
  }
}

/** Повязка на лоб: узел и два хвоста на ветру */
function paintBand(g: CanvasRenderingContext2D) {
  for (const drop of [0.02, 0.2])
    trace(g, '#c8202c', 0.085, () => {
      g.moveTo(0.2 * R, -0.36 * R);
      g.quadraticCurveTo(-0.06 * R, (-0.5 + drop) * R, -0.3 * R, (-0.3 + drop) * R);
    });
  trace(g, '#f4f1ea', 0.15, () => {
    g.moveTo(0.2 * R, -0.36 * R);
    g.quadraticCurveTo(0.6 * R, -0.42 * R, 0.86 * R, -0.24 * R);
  });
  patch(g, '#e5272f', () => g.arc(0.62 * R, -0.35 * R, 0.07 * R, 0, Math.PI * 2));
  patch(g, '#c8202c', () => g.arc(0.2 * R, -0.36 * R, 0.07 * R, 0, Math.PI * 2));
}

const WEAR: Record<HogWear, (g: CanvasRenderingContext2D) => void> = {
  shades: paintShades,
  visor: paintVisor,
  goggles: paintGoggles,
  band: paintBand,
};

/** Шлем: у головы — пузырь с воротником, у клубка — шар вокруг него. ball — насколько свёрнут */
function paintHelmet(g: CanvasRenderingContext2D, ball: number) {
  const k = ball * ball * (3 - 2 * ball);
  const x = R * 0.68 * (1 - k);
  const y = R * 0.14 * (1 - k);
  const r = R * (0.86 + 0.4 * k);
  if (k < 0.5) {
    // Воротник — под пузырём, со стороны спины
    g.save();
    g.globalAlpha = 1 - k * 2;
    g.lineCap = 'round';
    for (const [color, width] of [
      ['#7d86a6', 4.2],
      ['#e7ebf7', 2.4],
    ] as const) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      g.arc(x, y, r - 0.4, Math.PI * 0.62, Math.PI * 1.12);
      g.stroke();
    }
    g.restore();
  }
  const glass = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  glass.addColorStop(0, 'rgba(214, 234, 255, 0.05)');
  glass.addColorStop(0.72, 'rgba(180, 214, 255, 0.12)');
  glass.addColorStop(1, 'rgba(206, 230, 255, 0.42)');
  g.fillStyle = glass;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(240, 247, 255, 0.85)';
  g.lineWidth = 0.9;
  g.stroke();
  // Блики
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  g.lineWidth = 2.2;
  g.beginPath();
  g.arc(x, y, r * 0.76, -Math.PI * 0.42, -Math.PI * 0.14);
  g.stroke();
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(x, y, r * 0.78, Math.PI * 0.2, Math.PI * 0.32);
  g.stroke();
}

/** Краски ёжика в клетках: каждая клетка — одна из них, без полутонов от сглаживания */
const PALETTE = [0x160f12, 0x4a2f2a, 0x6c473d, 0x85594f, 0xb97d69, 0xe0a584, 0xffd3b6, 0xf27ab0, 0xffffff, 0x1f56e6, 0xe5342c, 0x35a83f].map(
  (color) => [color >> 16, (color >> 8) & 255, color & 255],
);
function snap(g: CanvasRenderingContext2D) {
  const picture = g.getImageData(0, 0, g.canvas.width, g.canvas.height);
  const { data } = picture;
  for (let at = 0; at < data.length; at += 4) {
    if (data[at + 3]! < 128) {
      data[at + 3] = 0;
      continue;
    }
    let best = Infinity;
    let pick = PALETTE[0]!;
    for (const color of PALETTE) {
      const far = (color[0]! - data[at]!) ** 2 + (color[1]! - data[at + 1]!) ** 2 + (color[2]! - data[at + 2]!) ** 2;
      if (far < best) [best, pick] = [far, color];
    }
    data.set(pick, at);
    data[at + 3] = 255;
  }
  g.putImageData(picture, 0, 0);
}

export function paintHog(
  g: CanvasRenderingContext2D,
  scale: number,
  art: GameArt,
  { pose, dir, slope = 0, hat, blink, asleep, carry, tint, lights = [], helmet, wear, bold }: HogLook,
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
  const body = g.getTransform();
  if (ball < 1) {
    g.save();
    g.scale(1 - 0.32 * ball, 1 - 0.32 * ball);
    art.drawHog(g, R, { curl: 0, run: pose.run, leg: pose.leg, blink, hat, sleepy: asleep ? 1 : 0 });
    if (wear) WEAR[wear](g);
    if (bold) {
      const spot = (x: number, y: number, w: number, h: number, color: string) => {
        g.fillStyle = color;
        g.fillRect(x * R, y * R, w * R, h * R);
      };
      spot(1.2, 0.02, 0.24, 0.22, '#23181a');
      if (blink > 0.5 || asleep) spot(0.6, 0.06, 0.26, 0.1, '#23181a');
      else {
        spot(0.6, -0.1, 0.2, 0.32, '#160f12');
        spot(0.7, -0.1, 0.1, 0.1, '#ffffff');
      }
    }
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
    if (carry.kind === 'badge') paintBadge(g, 19);
    else art.drawPickup(g, { kind: carry.kind as 'apple' | 'mush', x: 0, y: 0, ph: 0 }, 0, false);
  }
  if (bold) snap(g);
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
  if (helmet) {
    g.setTransform(body);
    paintHelmet(g, ball);
  }
}

/** Стоит и изредка моргает: живой, но от чтения не отвлекает. Возвращает остановку */
export function restHog(draw: (blink: number) => void, still: boolean): () => void {
  let timer = 0;
  const rest = () => {
    draw(0);
    if (still) return;
    timer = window.setTimeout(
      () => {
        draw(1);
        timer = window.setTimeout(rest, 130);
      },
      2600 + Math.random() * 4200,
    );
  };
  rest();
  return () => clearTimeout(timer);
}
