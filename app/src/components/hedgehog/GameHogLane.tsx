import { useEffect, useLayoutEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../../lib/motion';
import { CLEARED_EVENT, CLEARED_PHRASES } from '../../lib/celebrate';
import { toISODate } from '../../lib/dates';
import { isWinter, type Sky } from '../../lib/landscape';
import { useSettingsStore } from '../../features/settings/settingsStore';
import { hillside } from './hillside';
import { BOX, FOOT, hatOf, lightsOf, paintBadge, paintHog, STILL, TINT, useGameArt, usePhrase, type HogWear } from './hogArt';
import { holidayOn } from './season';
import {
  capLift,
  CATCH_SECONDS,
  HOG_R as R,
  HOG_W,
  enterWalker,
  leapWalker,
  noseX,
  OBSTACLES,
  startWalker,
  somersault,
  stepWalker,
  THING_HALF,
  type Pose,
  type ThingKind,
  type Walker,
  type World,
} from './hogWalker';
import styles from './GameHogLane.module.css';

/** Высота холста: холм + ёжик + запас над ним на прыжок и сальто */
const CANVAS_H = 230;
/** Сколько места над лапами занимает он сам, со шляпой */
const HOG_TOP = R * 3.2;
/** Вещи игры нарисованы под ёжика радиусом 26 — у нас 20 */
const THING_SCALE = R / 26;
/** Насколько поднять середину вещи, чтобы низ стоял на земле (в размерах игры) */
const THING_Y: Partial<Record<ThingKind, number>> = { apple: -11, berry: -8, mush: -10, flower: -14, badge: -14 };
const IDLE_MS = 60_000;
const PHRASES = [
  'Фыр!',
  'Сальто!',
  'Почитай конспекты.',
  'Тестик на пять минут?',
  'Доо, доо.',
  'Больше, чем ёжик.',
  'Кронва или Ломо?',
  'Сальто зачтено автоматом.',
];
const BADGE_PHRASES = ['Значок ИТМО!', 'Теперь я официально студент.', 'Ношу с гордостью.', 'Это на стипендию повлияет?'];
/** Набрал это слово на клавиатуре — с неба сыплются значки */
const SECRETS = ['итмо', 'itmo'];
/** Рельеф для drawObstacle игры: место и наклон вещи уже заданы холстом */
const FLAT = { y: () => 0, angle: () => 0 };
/** Насколько камень и бревно вечером и ночью темнее (сама игра красит их так же) */
const DUSK: Record<Sky, number> = { morning: 0.15, day: 0, evening: 0.5, night: 0.8 };
/** Приветствие дня длиннее реплик — и висит дольше */
const GREETING_MS = 7000;
/** Столько он вкатывается в кадр — здоровается уже на лапах */
const ENTRY_MS = 1700;
/** Следы на снегу: через сколько px и сколько секунд видны */
const PRINT_EVERY = 10;
const PRINT_LIFE = 18;
/** Насколько вещь врыта в землю, px */
const SUNK: Partial<Record<ThingKind, number>> = { rock: 5, log: 5, snail: 1 };
/** Во сколько раз ёжик крупнее, чем в расчётах (hogWalker.ts): холмы большие, и он на них не должен теряться */
const zoomFor = (small: boolean) => (small ? 1.15 : 1.5);
/** Земля под дорожкой — ближний холм сцены */
function groundUnder(lane: HTMLElement, zoom: number): { height: World['height']; ridge: World['height'] } {
  const edge = hillside(lane.parentElement!.parentElement!.querySelector<SVGPathElement>('[data-ground]'));
  if (!edge) return { height: () => 0, ridge: () => 0 };
  const { left, bottom } = lane.getBoundingClientRect();
  const at = (x: number) => Math.max(0, bottom - edge(x * zoom + left)) / zoom;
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
  /** Пузырёк: поднимается, а не падает */
  rises?: boolean;
  /** Значок ИТМО: падает с неба, отскакивает от земли */
  badge?: boolean;
}

interface GameHogLaneProps {
  /** Ночь — его время: не спит, а в тёмной теме ещё и ловит светлячков */
  night: boolean;
  /** Небо сцены: чем темнее, тем темнее и он */
  sky: Sky;
  /** Приветствие дня — первое, что он говорит */
  greeting: string;
  /** Снаряжение вида */
  gear?: HogGear;
}

/** Чем ёжик в этом виде отличается от обычного */
export interface HogGear {
  /** Дышать нечем: в стеклянном шлеме, прыгает выше и дольше */
  helmet?: boolean;
  /** Что надето, кроме шлема */
  wear?: HogWear;
  /** Нарисован клетками такого размера, px экрана */
  cell?: number;
  /** Что лежит на пути */
  things: ThingKind[];
  /** Идёт по пыли — остаются следы */
  prints?: boolean;
  /** Из шлема поднимаются пузырьки */
  bubbles?: boolean;
}

/**
 * Ёжик на главной — тот же, что в игре «Ёжик-кувырок» (как на главной классической версии): его и вещи на дорожке рисует сам
 * код игры (drawHog, drawObstacle, drawPickup). Модуль игры грузится лениво, после отрисовки страницы (страница игры и так
 * докачивается в простое). Поведение — hogWalker.ts: гуляет по ближнему холму сцены, под длинный склон катится клубком и внизу крутит сальто, через
 * камни, брёвна и улитку перелетает кувырком, яблоки, ягоды и грибы ест или уносит на колючках, цветы нюхает, у края разворачивается, к
 * курсору рядом поворачивается. Днём, если минуту ничего не трогают, ложится спать до первого клика, клавиши или прокрутки;
 * ночью — его время: не спит и ловит светлячков. Первым делом говорит приветствие дня. Нажатие — сальто с репликой. Пауза вне экрана и в скрытой вкладке;
 * «Анимации: Спокойные» и меньше — стоит на месте.
 */
export function GameHogLane({ night, sky, greeting, gear }: GameHogLaneProps) {
  const calm = useSettingsStore((state) => state.motion === 'calm');
  const still = usePrefersReducedMotion() || calm;
  const laneRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const art = useGameArt();
  const [phrase, say] = usePhrase();
  /** Звуки самого ёжика — только глазами: скринридеру незачем слышать их раз в минуту */
  const [sound, mutter] = usePhrase();
  const greeted = useRef(false);
  /** Поздравление с праздником — на первое нажатие, дальше обычные реплики */
  const wish = useRef(holidayOn(toISODate(new Date()))?.word);
  useEffect(() => {
    if (!art || greeted.current) return;
    const hello = setTimeout(
      () => {
        greeted.current = true;
        say(greeting, GREETING_MS);
      },
      still ? 0 : ENTRY_MS,
    );
    return () => clearTimeout(hello);
  }, [art, greeting, say, still]);
  const entered = useRef(false);
  const settle = useRef<() => void>(undefined);
  // Когда он стоит («Анимации: Спокойные»), кадров нет, и новую реплику поставить на место больше некому
  useLayoutEffect(() => settle.current?.(), [phrase, sound]);

  useEffect(() => {
    const lane = laneRef.current;
    const canvas = canvasRef.current;
    const button = buttonRef.current;
    const context = canvas?.getContext('2d', { willReadFrequently: gear?.cell !== undefined });
    const hogCanvas = document.createElement('canvas');
    const hogContext = hogCanvas.getContext('2d', { willReadFrequently: gear?.cell !== undefined });
    if (!art || !lane || !canvas || !button || !context || !hogContext) return undefined;

    const scene = lane.parentElement!.parentElement!.querySelector<HTMLElement>('[data-scene]');
    /** Сцена на главной — во всё окно; в рамке и на телефоне она мельче, какой бы широкой рамка ни была */
    const small = () => scene?.dataset.framed !== undefined || (scene?.clientWidth ?? innerWidth) < 768;
    let zoom = zoomFor(small());
    let width = lane.clientWidth / zoom;
    let scale = 1;
    let frame = 0;
    let last = 0;
    let visible = true;
    let clock = 0;
    let ground = groundUnder(lane, zoom);
    const snowy = !gear && isWinter(toISODate(new Date()));
    const world: World = { height: ground.height, pointer: null, snow: snowy, things: gear?.things };
    /** Всё, что выше земли, и сама земля — чтобы врытое в холм не просвечивало, а тень не висела в воздухе */
    let air = new Path2D();
    let soil = new Path2D();
    const walker: Walker = startWalker(width);
    if (!still && !entered.current) enterWalker(walker, width);
    entered.current = true;
    /** Где фонарь и где его табличка, px дорожки */
    let lampAt = Infinity;
    let plateAt = Infinity;
    /** Середина сцены: от неё сцена отсчитывает место солнца и луны (--sky-x) */
    let sceneAt = 0;
    /** Наклон с инерцией: на гребне он переваливается, а не щёлкает */
    let leaning = 0;
    let prints: { x: number; low: number; age: number; rolled: boolean }[] = [];
    let printed = 0;
    // Очки и визор шапке не мешают, а гогглы и повязка сидят на её месте
    const bare = gear?.helmet || gear?.wear === 'goggles' || gear?.wear === 'band';
    const hat = bare ? 'none' : hatOf(art);
    const { color: ink, fontFamily: font } = getComputedStyle(lane);
    const palette = { night: DUSK[sky] };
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
    let bubbleIn = 1;
    let leapIn = 3;
    const flies = Array.from(
      { length: night && !gear && document.documentElement.dataset.theme === 'dark' && !isWinter(toISODate(new Date())) ? 8 : 0 },
      (_, at) => ({
        home: (at + 0.2 + Math.random() * 0.6) / 8,
        phase: at * 2.4 + Math.random() * 7,
        scare: 0,
      }),
    );

    const middle = () => walker.x + HOG_W / 2;
    /** Реплика не выезжает за край листа: у края она сдвигается, а хвостик остаётся над ним */
    const placeBubble = () => {
      const bubble = button.firstElementChild;
      if (!(bubble instanceof HTMLElement)) return;
      const half = bubble.offsetWidth / 2 + 12;
      const at = middle() * zoom;
      // Табличку с аудиторией облачко не закрывает: останавливается перед ней, пока он не прошёл под фонарём
      const right = plateAt > half * 2 ? Math.min(width * zoom, plateAt + Math.max(0, at - plateAt + 30) * 4) : width * zoom;
      const shift = Math.max(half, Math.min(right - half, at)) - at;
      bubble.style.setProperty('--shift', `${Math.round(Math.max(30 - half, Math.min(half - 30, shift)))}px`);
    };
    settle.current = placeBubble;
    /** Наклон земли, рад: вправо в гору — против часовой */
    const tilt = (x: number) => -Math.atan((world.height(x + 16) - world.height(x - 16)) / 32);

    const survey = () => {
      ground = groundUnder(lane, zoom);
      world.height = ground.height;
      air = new Path2D();
      soil = new Path2D();
      air.moveTo(0, -CANVAS_H);
      soil.moveTo(0, CANVAS_H * 2);
      for (let x = 0; x <= width + 4; x += 4) {
        air.lineTo(x, CANVAS_H - ground.ridge(x) + 1);
        soil.lineTo(x, CANVAS_H - ground.ridge(x));
      }
      const left = lane.getBoundingClientRect().left;
      const lamp = scene?.querySelector('[data-lamp]')?.getBoundingClientRect();
      lampAt = lamp ? (lamp.left + lamp.width / 2 - left) / zoom : Infinity;
      const box = scene?.getBoundingClientRect();
      sceneAt = box ? box.left + box.width / 2 - left : 0;
      const plate = scene?.querySelector('[data-plate]')?.getBoundingClientRect();
      plateAt = plate ? plate.left - left - 6 : Infinity;
      air.lineTo(width + 4, -CANVAS_H);
      soil.lineTo(width + 4, CANVAS_H * 2);
    };
    const resize = () => {
      zoom = zoomFor(small());
      width = lane.clientWidth / zoom;
      // В пиксельном виде точка холста — клетка: на телефоне она мельче, как и вся сцена
      scale = (gear?.cell ? 1 / (gear.cell * (small() ? 0.66 : 1)) : Math.min(devicePixelRatio || 1, 2)) * zoom;
      canvas.style.height = `${CANVAS_H * zoom}px`;
      button.style.width = `${HOG_W * zoom}px`;
      button.style.height = `${R * 2.6 * zoom}px`;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(CANVAS_H * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.imageSmoothingEnabled = !gear?.cell;
      hogCanvas.width = hogCanvas.height = Math.round(BOX * scale);
      survey();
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
        context.clip(air);
        context.translate(thing.x, CANVAS_H - base + (SUNK[thing.kind] ?? 1));
        context.rotate(lean);
        context.scale(THING_SCALE * pop, THING_SCALE * pop);
        context.globalAlpha = Math.min(1, thing.grow * 1.5);
        if (thing.kind === 'badge') {
          context.translate(0, THING_Y.badge!);
          context.rotate(Math.sin(thing.id) * 0.3);
          paintBadge(context, 15);
        } else if (OBSTACLES.includes(thing.kind)) {
          art.drawObstacle(context, { kind: thing.kind as 'rock' | 'log' | 'snail', x: 0, ph: thing.id }, FLAT, palette, clock);
        } else {
          // Угощения в игре парят и покачиваются — у нас лежат на земле, а цветок качается от корня
          if (thing.kind === 'flower') context.rotate((thing.sway ?? 0) + Math.sin(clock * 1.7 + thing.id) * 0.05);
          art.drawPickup(context, { kind: thing.kind as 'apple' | 'berry' | 'mush' | 'flower', x: 0, y: THING_Y[thing.kind] ?? 0, ph: 0 }, 0, false);
        }
        context.restore();
      }
    };

    /** Следы лап и колея от клубка — на самом снегу, чуть ниже кромки */
    const drawPrints = () => {
      if (!prints.length) return;
      context.save();
      context.clip(soil);
      context.fillStyle = 'rgb(24, 34, 92)';
      for (const print of prints) {
        context.globalAlpha = 0.26 * Math.min(1, (1 - print.age / PRINT_LIFE) * 1.6);
        context.beginPath();
        const y = CANVAS_H - ground.ridge(print.x) + print.low;
        context.ellipse(print.x, y, print.rolled ? 5.5 : 2.3, print.rolled ? 1.5 : 1.15, tilt(print.x), 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
    };

    const drawPuffs = () => {
      for (const puff of puffs) {
        if (puff.badge) {
          context.save();
          context.globalAlpha = Math.min(1, puff.life * 3);
          context.translate(puff.x, puff.y);
          context.rotate(puff.x * 0.05 + puff.life * 2);
          paintBadge(context, puff.size);
          context.restore();
          continue;
        }
        if (puff.rises) {
          context.globalAlpha = Math.min(1, puff.life);
          context.strokeStyle = 'rgba(214, 240, 255, 0.85)';
          context.fillStyle = 'rgba(190, 230, 255, 0.2)';
          context.lineWidth = 0.7;
          context.beginPath();
          context.arc(puff.x + Math.sin(puff.life * 9) * 2, puff.y, puff.size, 0, Math.PI * 2);
          context.fill();
          context.stroke();
          continue;
        }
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
      return { x, y: CANVAS_H - height - fly.scare * 46 };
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

    /** Снежинка, которую он ловит: кружит и садится на нос */
    const drawFlake = () => {
      if (walker.mode !== 'catch') return;
      const k = Math.min(1, walker.t / CATCH_SECONDS);
      const melt = Math.max(0, 1 - Math.max(0, walker.t - CATCH_SECONDS) / 0.45);
      const x = noseX(walker) + walker.dir * 1 + Math.sin(walker.t * 4) * 13 * (1 - k);
      const y = CANVAS_H - world.height(middle()) - R * 1.25 - (1 - k ** 1.2) * 84;
      context.save();
      context.translate(x, y);
      context.rotate(walker.t * 1.6);
      context.globalAlpha = Math.min(1, walker.t * 4) * melt;
      context.strokeStyle = '#fff';
      context.lineWidth = 0.9;
      context.lineCap = 'round';
      context.beginPath();
      for (let arm = 0; arm < 6; arm++) {
        const [c, s] = [Math.cos((arm * Math.PI) / 3), Math.sin((arm * Math.PI) / 3)];
        const at = (r: number, side: number) => [c * r - s * side, s * r + c * side] as const;
        context.moveTo(0, 0);
        context.lineTo(...at(4.4, 0));
        context.moveTo(...at(4.1, 1.5));
        context.lineTo(...at(2.7, 0));
        context.lineTo(...at(4.1, -1.5));
      }
      context.stroke();
      context.restore();
    };

    /** Пиксельный вид: край без сглаживания и с тёмной обводкой, цветов немного — как у спрайта старой игры */
    const crisp = () => {
      const { width: w, height: h } = canvas;
      const picture = context.getImageData(0, 0, w, h);
      const { data } = picture;
      const solid = new Uint8Array(w * h);
      for (let at = 0; at < solid.length; at++) solid[at] = data[at * 4 + 3]! > 128 ? 1 : 0;
      for (let at = 0; at < solid.length; at++) {
        const cell = at * 4;
        if (solid[at]) {
          for (let channel = cell; channel < cell + 3; channel++) data[channel] = Math.round(data[channel]! / 20) * 20;
          data[cell + 3] = 255;
        } else if (solid[at - 1] || solid[at + 1] || solid[at - w] || solid[at + w]) {
          data.set([44, 24, 22, 255], cell);
        } else data[cell + 3] = data[cell + 3]! > 34 ? 80 : 0;
      }
      context.putImageData(picture, 0, 0);
    };

    const draw = (action: Pose, dt = 1) => {
      const x = middle();
      const height = world.height(x);
      const floor = CANVAS_H - height;
      const pose = { ...action, lift: capLift(action.lift, CANVAS_H - height - HOG_TOP) };
      // В прыжке земля его не наклоняет
      leaning += (tilt(x) - leaning) * Math.min(1, dt * 14);
      const slope = leaning * Math.max(0, 1 - pose.lift / 24);
      const lights = lightsOf(scene, lampAt - x, (skyX) => (sceneAt + skyX) / zoom - x);
      context.clearRect(0, 0, width, CANVAS_H);
      drawThings();
      // Тень остаётся на земле и в прыжке становится меньше
      const near = Math.max(0.35, 1 - pose.lift / 70);
      // Падает от света: чем он ближе и ниже, тем длиннее
      const cast = lights[0] ? lights[0].power * -lights[0].side : 0;
      context.save();
      context.clip(soil);
      context.translate(x, floor);
      context.rotate(tilt(x));
      context.fillStyle = snowy
        ? `rgba(12, 18, 66, ${(0.24 + 0.12 * Math.abs(cast)) * near})`
        : `rgba(0, 0, 0, ${(0.2 + 0.1 * Math.abs(cast)) * near})`;
      context.beginPath();
      context.ellipse(cast * 17, 0.6, (25 + 13 * Math.abs(cast)) * near, 3.8 * near, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
      drawPrints();
      drawPuffs();
      paintHog(hogContext, scale, art, {
        pose,
        dir: walker.dir,
        slope,
        hat,
        blink: Math.max(blink, pose.eyes ?? 0),
        asleep,
        carry: walker.carry,
        tint: TINT[sky],
        lights,
        helmet: gear?.helmet,
        wear: gear?.wear,
        bold: gear?.cell !== undefined,
      });
      context.drawImage(hogCanvas, x - BOX / 2, floor - FOOT - pose.lift, BOX, BOX);
      drawFlake();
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
      if (gear?.cell) crisp();
      button.style.transform = `translate(${walker.x * zoom}px, ${(-height - pose.lift) * zoom}px)`;
      placeBubble();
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
          color: snowy ? 'rgb(226, 232, 255)' : undefined,
        });
      }
    };

    /** Стряхнул с колючек снег (или пыль): разлетается от спины во все стороны */
    const shed = () => {
      for (let at = 0; at < 2; at++) {
        const angle = Math.PI * (0.1 + Math.random() * 0.8);
        puffs.push({
          x: middle() + Math.cos(angle) * 22,
          y: CANVAS_H - world.height(middle()) - 14 - Math.sin(angle) * 20,
          vx: Math.cos(angle) * (50 + Math.random() * 60),
          vy: -Math.sin(angle) * (30 + Math.random() * 40),
          size: 0.9 + Math.random() * 1.5,
          life: 1,
          color: snowy ? 'rgb(236, 241, 255)' : undefined,
        });
      }
    };

    /** Чихнул — с цветка полетели лепестки, а от снежинки — облачко пара */
    const petals = () => {
      const flower = walker.things.find((thing) => thing.id === walker.focus);
      mutter('Апчхи!');
      if (!flower) {
        for (let at = 0; at < 6; at++) {
          puffs.push({
            x: noseX(walker) + walker.dir * 6,
            y: CANVAS_H - world.height(middle()) - 15,
            vx: walker.dir * (40 + Math.random() * 70),
            vy: -6 + Math.random() * 16,
            size: 1.6 + Math.random() * 2,
            life: 1.1,
            color: 'rgba(240, 244, 255, 0.8)',
          });
        }
        return;
      }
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
      if (!sleepy && !night && now - idleSince > IDLE_MS) sleepy = true;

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
        world.lamp = Number.isFinite(lampAt) ? { x: lampAt, lit: Number(scene?.style.getPropertyValue('--lit') || 0) > 0.6 } : null;
        // Притяжение слабее: в воздухе всё происходит медленнее, а взлетает он выше
        const floats = gear?.helmet && ['jump', 'leap', 'tumble'].includes(walker.mode);
        const wore = walker.carry?.kind === 'badge';
        pose = stepWalker(walker, floats ? dt * 0.6 : dt, width, Math.random, world);
        if (!wore && walker.carry?.kind === 'badge') say(BADGE_PHRASES[Math.floor(Math.random() * BADGE_PHRASES.length)]!);
        if (floats) pose = { ...pose, lift: pose.lift * 1.7 };
        // Хочет спать — ляжет, когда закончит прыжок или еду
        if (sleepy && walker.mode === 'walk') asleep = true;
      }
      if ((mode === 'jump' || mode === 'leap' || mode === 'tumble') && walker.mode !== mode) dust(mode === 'tumble' ? 10 : 4, 0);
      // Докатился — затормозил или взлетел, снег из-под бока
      if (mode === 'roll' && walker.mode !== mode) dust(9, walker.dir);
      if (walker.mode === 'shake' && walker.t > 0.24 && walker.t < 0.62) shed();
      const rolled = walker.mode === 'roll';
      if ((snowy || gear?.prints) && Math.abs(walker.x - printed) > (rolled ? 4 : PRINT_EVERY) && (rolled || walker.mode === 'walk')) {
        printed = walker.x;
        const pair = prints.length % 2;
        prints.push({
          x: middle() + (rolled ? 0 : (pair ? 7 : -9) * walker.dir + Math.random() * 4),
          low: rolled ? 2.4 : (pair ? 1.8 : 5) + Math.random() * 1.4,
          age: 0,
          rolled,
        });
      }
      for (const print of prints) print.age += dt;
      prints = prints.filter((print) => print.age < PRINT_LIFE).slice(-420);
      if (mode === 'sneeze' && walker.mode === 'sneeze' && walker.t >= 0.4 && walker.t - dt < 0.4) petals();
      if (rolled && (puffIn -= dt) <= 0) {
        dust(1, -walker.dir);
        puffIn = 0.07;
      }
      mode = walker.mode;
      if (gear?.bubbles && (bubbleIn -= dt) <= 0) {
        bubbleIn = Math.random() < 0.7 ? 0.16 : 1.4 + Math.random() * 1.6;
        puffs.push({
          x: middle() + walker.dir * R * 0.9,
          y: CANVAS_H - world.height(middle()) - R * 1.7,
          vx: (Math.random() - 0.5) * 14,
          vy: -26,
          size: 1 + Math.random() * 1.8,
          life: 1.5,
          rises: true,
        });
      }
      for (const puff of puffs) {
        puff.x += puff.vx * dt;
        puff.y += puff.vy * dt;
        puff.vy += (puff.rises ? -30 : puff.badge ? 420 : 40) * dt;
        puff.life -= dt * (puff.rises ? 0.55 : puff.badge ? 0.3 : 2);
        const floor = CANVAS_H - world.height(puff.x) - puff.size;
        if (puff.badge && puff.y > floor) {
          puff.y = floor;
          puff.vy *= -0.55;
          puff.vx *= 0.8;
        }
      }
      puffs = puffs.filter((puff) => puff.life > 0);

      // Сальто по нажатию — поверх любого действия
      if (flip > 0) {
        flip = Math.max(0, flip - dt / (gear?.helmet ? 1 : 0.6));
        const f = 1 - flip;
        const air = Math.sin(Math.PI * f);
        pose = {
          ...pose,
          lift: pose.lift + air * (gear?.helmet ? 54 : 32),
          turn: -somersault(f, 1).turn,
          curl: Math.max(pose.curl, somersault(f, 1).curl),
        };
        if (!flip) {
          dust(6, 0);
          if (encore-- > 0) flip = 1;
        }
      }
      draw(pose, dt);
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
      const near = event.pointerType === 'mouse' && event.clientY > box.bottom - 230 && event.clientY < box.bottom + 6;
      world.pointer = near ? (event.clientX - box.left) / zoom : null;
    };
    const onPoke = () => {
      idleSince = performance.now();
      if (asleep) {
        asleep = false;
        sleepy = false;
        say('Фыр! Я не спал.');
      } else if (wish.current) {
        say(wish.current, 3500);
        wish.current = undefined;
      } else say(PHRASES[Math.floor(Math.random() * PHRASES.length)]!);
      // Спокойный режим — только реплика, без прыжков
      flip = still ? 0 : 1;
    };
    button.addEventListener('click', onPoke);
    let typed = '';
    const onSecret = (event: KeyboardEvent) => {
      const field = event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]');
      if (field || event.ctrlKey || event.metaKey || event.altKey || event.key.length > 1) return;
      typed = (typed + event.key.toLowerCase()).slice(-4);
      if (!SECRETS.includes(typed)) return;
      typed = '';
      say('ИТМО! Больше, чем ёжик.', 4000);
      if (still) return;
      flip = 1;
      encore = 1;
      for (let at = 0; at < 34; at++)
        puffs.push({
          x: Math.random() * width,
          y: -20 - Math.random() * 260,
          vx: (Math.random() - 0.5) * 60,
          vy: 40,
          size: 7 + Math.random() * 6,
          life: 1.1,
          badge: true,
        });
    };
    addEventListener('keydown', onSecret);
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
    // Страница догрузилась и стала выше, наступил новый день — холмы сдвинулись
    const land = lane.parentElement!.parentElement!.querySelector('[data-ground]')?.closest('svg');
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
      removeEventListener('keydown', onSecret);
      removeEventListener(CLEARED_EVENT, onCleared);
      removeEventListener('pointermove', onPointer);
      for (const name of rousing) removeEventListener(name, wake, { capture: true });
    };
  }, [art, still, night, sky, gear, say, mutter]);

  return (
    <div ref={laneRef} className={styles.lane}>
      <canvas ref={canvasRef} className={styles.canvas} data-cells={gear?.cell !== undefined || undefined} aria-hidden />
      <button ref={buttonRef} type="button" className={styles.hog} data-hog aria-label="Ёжик: сальто">
        {(phrase || sound) && (
          <span className={styles.phrase} role={phrase ? 'status' : undefined} aria-hidden={!phrase || undefined}>
            {phrase || sound}
          </span>
        )}
      </button>
    </div>
  );
}
