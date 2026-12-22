import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../../lib/motion';
import { CLEARED_EVENT, CLEARED_PHRASES } from '../../lib/celebrate';
import type { Sky } from '../../lib/landscape';
import { useSettingsStore } from '../../features/settings/settingsStore';
import { BOX, FOOT, hatOf, paintHog, STILL, useGameArt, usePhrase } from './hogArt';
import {
  HOG_R as R,
  HOG_W,
  leapWalker,
  OBSTACLES,
  startWalker,
  stepWalker,
  THING_HALF,
  type Pose,
  type ThingKind,
  type Walker,
  type World,
} from './hogWalker';
import styles from './GameHogLane.module.css';

/** Высота холста: холм + ёжик + запас над ним на прыжок и сальто */
const CANVAS_H = 190;
/** Вещи игры нарисованы под ёжика радиусом 26 — у нас 20 */
const THING_SCALE = R / 26;
/** Насколько поднять середину вещи, чтобы низ стоял на земле (в размерах игры) */
const THING_Y: Partial<Record<ThingKind, number>> = { apple: -11, berry: -8, mush: -10, flower: -14 };
const IDLE_MS = 60_000;
const PHRASES = ['Фыр!', 'Сальто!', 'Почитай конспекты.', 'Тестик на пять минут?', 'Доо, доо.'];
/** Рельеф для drawObstacle игры: место и наклон вещи уже заданы холстом */
const FLAT = { y: () => 0, angle: () => 0 };
/** Свет неба на ёжике */
const TINT: Record<Sky, string> = {
  morning: 'rgba(255, 176, 140, 0.14)',
  day: 'rgba(255, 255, 255, 0)',
  evening: 'rgba(96, 32, 84, 0.26)',
  night: 'rgba(22, 18, 66, 0.3)',
};
/** Насколько камень и бревно вечером и ночью темнее (сама игра красит их так же) */
const DUSK: Record<Sky, number> = { morning: 0.15, day: 0, evening: 0.6, night: 1 };
/** Насколько вещь врыта в землю, px */
const SUNK: Partial<Record<ThingKind, number>> = { rock: 5, log: 5, snail: 1 };
/** Земля под дорожкой: ближняя гряда пейзажа ([data-ground] в DayScene), снятая с самой картинки; без пейзажа — ровная */
function groundUnder(lane: HTMLElement): { height: World['height']; ridge: World['height'] } {
  const hill = lane.closest('[data-stage]')?.querySelector<SVGPathElement>('[data-ground]');
  const view = hill?.getScreenCTM();
  if (!hill || !view) return { height: () => 0, ridge: () => 0 };
  const box = lane.getBoundingClientRect();
  const points = [...hill.getAttribute('d')!.matchAll(/([\d.]+),(-?[\d.]+)/g)].map(([, x, y]) => [
    Number(x) * view.a + view.e - box.left,
    Math.max(4, box.bottom - (Number(y) * view.d + view.f)),
  ]) as [number, number][];
  const [first] = points[0]!;
  const step = points[1]![0] - first;
  const at = (x: number) => {
    const place = Math.max(0, Math.min(points.length - 1.001, (x - first) / step));
    const left = Math.floor(place);
    return points[left]![1] + (points[left + 1]![1] - points[left]![1]) * (place - left);
  };
  // Ёжик стоит четырьмя лапами: мелкие бугорки под ним сглаживаются. ridge — сам край холма, как он нарисован
  return { height: (x) => (at(x - 14) + at(x) + at(x + 14)) / 3, ridge: at };
}

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  /** Цвет; без него — пыль цвета текста */
  color?: string;
}

interface GameHogLaneProps {
  /** Небо пейзажа, по холмам которого он бежит; без пейзажа — ровная дорожка */
  sky?: Sky;
}

/**
 * Ёжик на главной — тот же, что в игре «Ёжик-кувырок» (как на главной классической версии): его и вещи на дорожке рисует сам
 * код игры (drawHog, drawObstacle, drawPickup). Модуль игры грузится лениво, после отрисовки страницы (страница игры и так
 * докачивается в простое). Поведение — hogWalker.ts: бежит по холмам пейзажа, под длинный склон катится клубком, через камни,
 * брёвна и улитку перепрыгивает, яблоки, ягоды и грибы ест или уносит на колючках, цветы нюхает, у края разворачивается, к
 * курсору рядом поворачивается. Днём, если минуту ничего не трогают, ложится спать до первого клика, клавиши или прокрутки;
 * ночью — его время: не спит и ловит светлячков. Нажатие — сальто с репликой. Пауза вне экрана и в скрытой вкладке;
 * «Анимации: Спокойные» и меньше — стоит на месте.
 */
export function GameHogLane({ sky }: GameHogLaneProps) {
  const calm = useSettingsStore((state) => state.motion === 'calm');
  const still = usePrefersReducedMotion() || calm;
  const laneRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const art = useGameArt();
  const [phrase, say] = usePhrase();
  /** Звуки самого ёжика — только глазами: скринридеру незачем слышать их раз в минуту */
  const [sound, mutter] = usePhrase();

  useEffect(() => {
    const lane = laneRef.current;
    const canvas = canvasRef.current;
    const button = buttonRef.current;
    const context = canvas?.getContext('2d');
    const hogCanvas = document.createElement('canvas');
    const hogContext = hogCanvas.getContext('2d');
    if (!art || !lane || !canvas || !button || !context || !hogContext) return undefined;

    let width = lane.clientWidth;
    let scale = 1;
    let frame = 0;
    let last = 0;
    let visible = true;
    let clock = 0;
    let ground = groundUnder(lane);
    const world: World = { height: ground.height, pointer: null };
    /** Всё, что выше земли, и сама земля — чтобы врытое в холм не просвечивало, а тень не висела в воздухе */
    let air = new Path2D();
    let soil = new Path2D();
    const walker: Walker = startWalker(width);
    const hat = hatOf(art);
    const { color: ink, fontFamily: font } = getComputedStyle(lane);
    const palette = { night: sky ? DUSK[sky] : 0 };
    let blinkIn = 2 + Math.random() * 3;
    let blink = 0;
    let idleSince = performance.now();
    let sleepy = false;
    let asleep = false;
    let flip = 0;
    /** Сколько ещё сальто подряд: закрыл весь список — два */
    let encore = 0;
    let mode = walker.mode;
    let puffs: Puff[] = [];
    let puffIn = 0;
    let leapIn = 3;
    const flies = Array.from({ length: sky === 'night' ? 8 : 0 }, (_, at) => ({
      home: (at + 0.2 + Math.random() * 0.6) / 8,
      phase: at * 2.4 + Math.random() * 7,
      scare: 0,
    }));

    const middle = () => walker.x + HOG_W / 2;
    /** Наклон земли, рад: вправо в гору — против часовой */
    const tilt = (x: number) => -Math.atan((world.height(x + 16) - world.height(x - 16)) / 32);

    const resize = () => {
      width = lane.clientWidth;
      scale = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(CANVAS_H * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      hogCanvas.width = hogCanvas.height = BOX * scale;
      ground = groundUnder(lane);
      world.height = ground.height;
      air = new Path2D();
      soil = new Path2D();
      air.moveTo(0, -CANVAS_H);
      soil.moveTo(0, CANVAS_H * 2);
      for (let x = 0; x <= width + 4; x += 4) {
        air.lineTo(x, CANVAS_H - ground.ridge(x) + 1);
        soil.lineTo(x, CANVAS_H - ground.ridge(x));
      }
      air.lineTo(width + 4, -CANVAS_H);
      soil.lineTo(width + 4, CANVAS_H * 2);
      walker.x = Math.min(walker.x, Math.max(0, width - HOG_W));
    };
    resize();

    const drawThings = () => {
      for (const thing of walker.things) {
        if (thing.grow <= 0) continue;
        // Появляется «пружинкой» из земли, исчезает — сжимаясь
        const pop = thing.grow < 1 ? Math.sin(thing.grow * Math.PI * 0.75) / Math.sin(Math.PI * 0.75) : 1;
        const half = THING_HALF[thing.kind] * (thing.kind === 'flower' ? 0.2 : 0.8);
        // Лежит на самой низкой точке под собой: верхний край уходит в холм, а под нижним нет просвета
        const base = Math.min(ground.ridge(thing.x - half), ground.ridge(thing.x), ground.ridge(thing.x + half));
        const lean = OBSTACLES.includes(thing.kind) ? Math.max(-0.2, Math.min(0.2, tilt(thing.x))) : 0;
        context.save();
        if (sky) context.clip(air);
        context.translate(thing.x, CANVAS_H - base + (sky ? (SUNK[thing.kind] ?? 1) : 1));
        context.rotate(lean);
        context.scale(THING_SCALE * pop, THING_SCALE * pop);
        context.globalAlpha = Math.min(1, thing.grow * 1.5);
        if (OBSTACLES.includes(thing.kind)) {
          art.drawObstacle(context, { kind: thing.kind as 'rock' | 'log' | 'snail', x: 0, ph: thing.id }, FLAT, palette, clock);
        } else {
          // Угощения в игре парят и покачиваются — у нас лежат на земле, а цветок качается от корня
          if (thing.kind === 'flower') context.rotate((thing.sway ?? 0) + Math.sin(clock * 1.7 + thing.id) * 0.05);
          art.drawPickup(context, { kind: thing.kind as 'apple' | 'berry' | 'mush' | 'flower', x: 0, y: THING_Y[thing.kind] ?? 0, ph: 0 }, 0, false);
        }
        context.restore();
      }
    };

    const drawPuffs = () => {
      for (const puff of puffs) {
        context.fillStyle = puff.color ?? ink;
        context.globalAlpha = Math.min(1, (puff.color ? 1 : 0.28) * puff.life);
        context.beginPath();
        context.arc(puff.x, puff.y, puff.size * (1.5 - puff.life * 0.6), 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
    };

    const flyAt = (fly: (typeof flies)[number]) => {
      const x = fly.home * width + Math.sin(clock * 0.35 + fly.phase) * 46;
      const height = world.height(x) + 40 + Math.sin(clock * 0.9 + fly.phase * 2) * 13;
      // Над холмами, но под панелями: на светлом стекле огоньков не видно
      return { x, y: CANVAS_H - Math.min(height, 80) - fly.scare * 46 };
    };
    const drawFlies = () => {
      for (const fly of flies) {
        const { x, y } = flyAt(fly);
        const glow = 0.55 + 0.45 * Math.sin(clock * 2.1 + fly.phase * 3);
        const halo = context.createRadialGradient(x, y, 0, x, y, 13);
        halo.addColorStop(0, `rgba(255, 232, 130, ${0.6 * glow})`);
        halo.addColorStop(1, 'rgba(255, 232, 130, 0)');
        context.fillStyle = halo;
        context.fillRect(x - 13, y - 13, 26, 26);
        context.fillStyle = `rgba(255, 250, 214, ${0.35 + 0.65 * glow})`;
        context.beginPath();
        context.arc(x, y, 1.8, 0, Math.PI * 2);
        context.fill();
      }
    };

    const draw = (pose: Pose) => {
      const x = middle();
      const height = world.height(x);
      const floor = CANVAS_H - height;
      // В прыжке земля его не наклоняет
      const slope = tilt(x) * Math.max(0, 1 - pose.lift / 24);
      context.clearRect(0, 0, width, CANVAS_H);
      drawThings();
      // Тень остаётся на земле и в прыжке становится меньше
      const near = Math.max(0.35, 1 - pose.lift / 70);
      context.save();
      if (sky) context.clip(soil);
      context.translate(x, floor);
      context.rotate(tilt(x));
      context.fillStyle = `rgba(0, 0, 0, ${(sky ? 0.42 : 0.14) * near})`;
      context.beginPath();
      context.ellipse(0, 0, 25 * near, 3.6 * near, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
      drawPuffs();
      paintHog(hogContext, scale, art, { pose, dir: walker.dir, slope, hat, blink, asleep, carry: walker.carry, tint: sky && TINT[sky] });
      context.drawImage(hogCanvas, x - BOX / 2, floor - FOOT - pose.lift, BOX, BOX);
      drawFlies();
      if (asleep) {
        // «z» над спящим
        context.fillStyle = ink;
        context.font = `600 12px ${font}`;
        const k = clock % 2;
        context.globalAlpha = 0.75;
        context.fillText('z', x + HOG_W * 0.1 + k * 6, floor - R * 2.2 - k * 10);
        context.fillText('z', x + HOG_W * 0.25 + k * 4, floor - R * 2.8 - k * 8);
        context.globalAlpha = 1;
      }
      button.style.transform = `translate(${walker.x}px, ${-height - pose.lift}px)`;
    };

    /** Пыль из-под лап: count облачков в точке, где он стоит */
    const dust = (count: number, back: number) => {
      const x = middle();
      for (let at = 0; at < count; at++) {
        const side = back || (at % 2 ? 1 : -1);
        puffs.push({
          x: x + side * 14,
          y: CANVAS_H - world.height(x) - 2,
          vx: side * (16 + Math.random() * 34),
          vy: -12 - Math.random() * 22,
          size: 2 + Math.random() * 2.4,
          life: 1,
        });
      }
    };

    /** Чихнул — с цветка полетели лепестки */
    const petals = () => {
      const flower = walker.things.find((thing) => thing.id === walker.focus);
      if (!flower) return;
      mutter('Апчхи!');
      for (let at = 0; at < 9; at++) {
        puffs.push({
          x: flower.x,
          y: CANVAS_H - world.height(flower.x) - 14,
          vx: walker.dir * (30 + Math.random() * 90),
          vy: -20 - Math.random() * 50,
          size: 1.8 + Math.random() * 1.6,
          life: 1.7,
          color: at % 3 ? '#ff8fc0' : '#ffd84a',
        });
      }
    };

    const tick = (now: number) => {
      frame = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      clock += dt;
      if (!sleepy && sky !== 'night' && now - idleSince > IDLE_MS) sleepy = true;

      // Моргание раз в 2–5 секунд
      blinkIn -= dt;
      if (blinkIn <= 0) {
        blink = 1;
        if (blinkIn < -0.12) {
          blink = 0;
          blinkIn = 2 + Math.random() * 3;
        }
      }

      // Светлячок над самым носом — прыгает за ним, а тот взлетает выше
      leapIn -= dt;
      for (const fly of flies) {
        fly.scare = Math.max(0, fly.scare - dt * 0.5);
        const ahead = (flyAt(fly).x - middle()) * walker.dir;
        if (leapIn <= 0 && ahead > 4 && ahead < 26 && leapWalker(walker)) {
          fly.scare = 1;
          leapIn = 3 + Math.random() * 4;
        }
      }

      // Спящий дышит
      let pose: Pose = { ...STILL, sy: 1 + Math.sin(clock * 2.2) * 0.02 };
      if (!asleep) {
        pose = stepWalker(walker, dt, width, Math.random, world);
        // Хочет спать — ляжет, когда закончит прыжок или еду
        if (sleepy && walker.mode === 'walk') asleep = true;
      }
      if ((mode === 'jump' || mode === 'leap') && walker.mode === 'walk') dust(4, 0);
      if (mode === 'sneeze' && walker.mode === 'sneeze' && walker.t >= 0.4 && walker.t - dt < 0.4) petals();
      if (walker.mode === 'roll' && (puffIn -= dt) <= 0) {
        dust(1, -walker.dir);
        puffIn = 0.07;
      }
      mode = walker.mode;
      for (const puff of puffs) {
        puff.x += puff.vx * dt;
        puff.y += puff.vy * dt;
        puff.vy += 40 * dt;
        puff.life -= dt * 2;
      }
      puffs = puffs.filter((puff) => puff.life > 0);

      // Сальто по нажатию — поверх любого действия
      if (flip > 0) {
        flip = Math.max(0, flip - dt / 0.6);
        const f = 1 - flip;
        const air = Math.sin(Math.PI * f);
        pose = {
          ...pose,
          lift: pose.lift + air * 32,
          turn: -Math.PI * 2 * f,
          curl: Math.max(pose.curl, air),
          sx: 1 - 0.05 * air,
          sy: 1 + 0.08 * air,
        };
        if (!flip) {
          dust(6, 0);
          if (encore-- > 0) flip = 1;
        }
      }
      draw(pose);
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (still) {
        draw(STILL);
        return;
      }
      if (!frame && visible && !document.hidden) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    };

    const wake = (event: Event) => {
      idleSince = performance.now();
      if (event.target instanceof Element && event.target.closest('[data-hog]')) return;
      sleepy = false;
      asleep = false;
    };
    const onPointer = (event: PointerEvent) => {
      idleSince = performance.now();
      const box = canvas.getBoundingClientRect();
      const near = event.pointerType === 'mouse' && event.clientY > box.bottom - 110 && event.clientY < box.bottom + 6;
      world.pointer = near ? event.clientX - box.left : null;
    };
    const onPoke = () => {
      idleSince = performance.now();
      if (asleep) {
        asleep = false;
        sleepy = false;
        say('Фыр! Я не спал.');
      } else say(PHRASES[Math.floor(Math.random() * PHRASES.length)]!);
      // Спокойный режим — только реплика, без прыжков
      flip = still ? 0 : 1;
    };
    button.addEventListener('click', onPoke);
    // Человек закрыл весь список, а ёжик у него перед глазами — радуется он сам, второй снизу не выглядывает
    const onCleared = (event: Event) => {
      const box = lane.getBoundingClientRect();
      if (box.bottom < 60 || box.top > innerHeight - 20) return;
      event.preventDefault();
      idleSince = performance.now();
      sleepy = false;
      asleep = false;
      say(CLEARED_PHRASES[Math.floor(Math.random() * CLEARED_PHRASES.length)]!);
      if (still) return;
      flip = 1;
      encore = 1;
    };
    addEventListener(CLEARED_EVENT, onCleared);

    const observer = new ResizeObserver(() => {
      resize();
      if (still || !frame) start();
    });
    observer.observe(lane);
    // Страница догрузилась и стала выше — холмы картинки сдвинулись
    const land = lane.closest('[data-stage]')?.querySelector('[data-ground]')?.closest('svg');
    if (land) observer.observe(land);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      start();
    });
    seen.observe(lane);
    const onVisibility = () => start();
    document.addEventListener('visibilitychange', onVisibility);
    const rousing = ['pointerdown', 'keydown', 'wheel', 'scroll'] as const;
    addEventListener('pointermove', onPointer, { passive: true });
    for (const name of rousing) addEventListener(name, wake, { passive: true, capture: true });
    start();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      seen.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      button.removeEventListener('click', onPoke);
      removeEventListener(CLEARED_EVENT, onCleared);
      removeEventListener('pointermove', onPointer);
      for (const name of rousing) removeEventListener(name, wake, { capture: true });
    };
  }, [art, still, sky, say, mutter]);

  return (
    <div ref={laneRef} className={styles.lane}>
      <canvas ref={canvasRef} className={styles.canvas} style={{ height: CANVAS_H }} aria-hidden />
      <button ref={buttonRef} type="button" className={styles.hog} data-hog style={{ width: HOG_W, height: R * 3 }} aria-label="Ёжик: сальто">
        {(phrase || sound) && (
          <span className={styles.phrase} role={phrase ? 'status' : undefined} aria-hidden={!phrase || undefined}>
            {phrase || sound}
          </span>
        )}
      </button>
    </div>
  );
}
