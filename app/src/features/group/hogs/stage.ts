import { BOX, FOOT, paintHog, STILL, type GameArt } from '../../../components/hedgehog/hogArt';
import { HOG_R } from '../../../components/hedgehog/hogWalker';
import { ACTS, type Act, type Play } from './acts';
import { at, clamp, ease, type Pen } from '../../../lib/brush';

/** Ширина сцены в радиусах ёжика и место ёжика от её левого края: справа стоят его вещи */
const WIDTH = 6.2;
const HOG_AT = 2.15;
/** Падение, отскок с разворотом, вещи вырастают из земли — секунды */
const FALL = 0.3;
const BOUNCE = 0.34;
const THINGS = 0.42;
const IN = FALL + BOUNCE + THINGS;

/** Один холст на всех: ёжика рисует код игры, на своём квадрате */
let sketch: Pen | null = null;
function hogSketch(size: number): Pen {
  sketch ??= document.createElement('canvas').getContext('2d')!;
  if (sketch.canvas.width !== size) sketch.canvas.width = sketch.canvas.height = size;
  return sketch;
}

/** Чуть перелетает и возвращается */
const spring = (k: number) => {
  const x = clamp(k);
  return 1 - Math.exp(-6.5 * x) * Math.cos(9 * x);
};

export interface Spot {
  /** Земля под ёжиком на экране, px */
  x: number;
  y: number;
  /** Его радиус, px */
  r: number;
}

export interface Actor {
  /** Занят своим делом или просто стоит */
  play: (on: boolean) => void;
  playing: () => boolean;
  /** Падает сверху клубком и разворачивается; from — с какой доли появления начать (прилетел сам — с отскока) */
  enter: (delay?: number, landed?: boolean) => void;
  /** Ушёл в профиль: вещи стоят, его нет */
  leave: () => void;
  spot: () => Spot;
  destroy: () => void;
}

export function createActor(canvas: HTMLCanvasElement, login: string, art: GameArt, options: { still: boolean; hidden: boolean }): Actor {
  const g = canvas.getContext('2d')!;
  const act: Act = ACTS[login] ?? {};
  let width = 0;
  let height = 0;
  let ratio = 1;
  let on = 0;
  let speed = 0;
  let goal = 0;
  let t = 0;
  let blink = 0;
  /** Секунды с начала появления; Infinity — уже стоит */
  let age = options.hidden ? -Infinity : Infinity;
  let away = false;
  let frame = 0;
  let last = 0;
  let timer = 0;

  const unit = () => width / WIDTH;
  /** Земля чуть выше низа холста: лапы и лёд спускаются под неё */
  const ground = () => height - unit() * 0.3;

  function measure() {
    ratio = Math.min(3, devicePixelRatio || 1);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
  }

  function draw() {
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, width, height);
    if (age < 0 || !width) return;
    const r = unit();
    const styles = getComputedStyle(canvas);
    const play: Play = {
      t,
      on: clamp(on),
      pen: styles.getPropertyValue('--pen').trim() || '#6d7cff',
      pen2: styles.getPropertyValue('--pen-2').trim() || '#b06dff',
      light: document.documentElement.dataset.theme === 'light',
    };
    const pose = { ...STILL, ...act.pose?.(play) };
    const landed = clamp((age - FALL) / BOUNCE);
    if (landed < 1) {
      pose.lift += age < FALL ? 5.2 * (1 - (age / FALL) ** 2) : 0.55 * Math.sin(landed * Math.PI);
      pose.curl = 1 - ease((landed - 0.25) / 0.75);
      pose.roll = age * 13;
      const squash = age < FALL ? 0 : Math.exp(-landed * 9) * 0.26;
      pose.sx = 1 + squash;
      pose.sy = 1 - squash;
    }
    const things = age >= IN ? 1 : spring((age - FALL - BOUNCE * 0.5) / THINGS);
    g.translate(r * HOG_AT, ground());
    g.scale(r, r);
    const thing = (paint?: Act['back']) =>
      paint && things > 0.01 && at(g, 1.4, 0, () => (g.translate(-1.4, 0), paint(g, play)), 0, 0.6 + 0.4 * things, things);
    thing(act.back);
    if (!away) {
      const k = (r / HOG_R) * ratio;
      const hog = hogSketch(Math.ceil(BOX * k));
      paintHog(hog, k, art, { pose, dir: 1, hat: act.hat ?? 'none', wear: act.wear, blink, asleep: act.asleep?.(play) });
      const box = BOX / HOG_R;
      g.drawImage(hog.canvas, -box / 2, -FOOT / HOG_R - pose.lift, box, box);
      if (act.held && pose.curl < 0.3) {
        g.save();
        g.globalAlpha = 1 - pose.curl / 0.3;
        g.translate(0, -pose.lift);
        g.scale(pose.face * pose.sx, pose.sy);
        g.translate(0, -1);
        g.rotate(pose.turn);
        g.translate(0, 1);
        act.held(g, play);
        g.restore();
      }
    }
    thing(act.front);
  }

  function tick(now: number) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    if (age < IN) age += dt;
    // Пружина без перелёта: начинает и бросает дело мягко
    speed += (90 * (goal - on) - 19 * speed) * dt;
    on += speed * dt;
    if (on > 0.004 || goal) t += dt;
    const busy = goal > 0 || on > 0.004 || Math.abs(speed) > 0.01 || age < IN;
    if (!busy) [on, t] = [0, 0];
    draw();
    frame = busy ? requestAnimationFrame(tick) : 0;
    if (!busy) rest();
  }
  function run() {
    clearTimeout(timer);
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  /** Стоит и изредка моргает */
  function rest() {
    clearTimeout(timer);
    if (options.still) return;
    timer = window.setTimeout(
      () => {
        blink = 1;
        draw();
        timer = window.setTimeout(() => {
          blink = 0;
          draw();
          rest();
        }, 130);
      },
      2600 + Math.random() * 5200,
    );
  }

  const resize = new ResizeObserver(() => {
    measure();
    draw();
  });
  resize.observe(canvas);
  // Сменились тема или акценты — перекрасить
  const theme = new MutationObserver(() => requestAnimationFrame(draw));
  theme.observe(document.documentElement, { attributes: true });
  measure();
  draw();
  rest();

  return {
    play(next) {
      if (options.still) {
        // Без движения — просто показываем его за делом
        on = next ? 1 : 0;
        t = next ? 0.95 : 0;
        return draw();
      }
      goal = next ? 1 : 0;
      run();
    },
    playing: () => goal > 0,
    enter(delay = 0, landed = false) {
      away = false;
      if (options.still) {
        age = Infinity;
        return draw();
      }
      age = landed ? FALL : -delay;
      run();
    },
    leave() {
      away = true;
      draw();
    },
    spot() {
      const box = canvas.getBoundingClientRect();
      return { x: box.left + unit() * HOG_AT, y: box.top + ground(), r: unit() };
    },
    destroy() {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      resize.disconnect();
      theme.disconnect();
    },
  };
}

/** Ёжики, которые сейчас на странице: профиль забирает своего отсюда */
export const roster = new Map<string, Actor>();

/** Клубком по дуге из списка в профиль. Холст поверх всего: из окна и из карточки он бы обрезался */
export function leap(art: GameArt, from: Spot, target: () => Spot): Promise<void> {
  let to = target();
  const canvas = document.createElement('canvas');
  const full = to.r;
  const size = (BOX / HOG_R) * full;
  const ratio = Math.min(2, devicePixelRatio || 1);
  canvas.width = canvas.height = Math.ceil(size * ratio);
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed',
    left: '0',
    top: '0',
    width: `${size}px`,
    height: `${size}px`,
    pointerEvents: 'none',
    zIndex: 'calc(var(--z-modal) + 1)',
  });
  document.body.append(canvas);
  const g = canvas.getContext('2d')!;
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  const time = Math.min(560, 340 + far * 0.24);
  const rise = 60 + far * 0.22;
  return new Promise((done) => {
    const start = performance.now();
    const step = (now: number) => {
      const k = clamp((now - start) / time);
      // Окно ещё вырастает — место приземления едет вместе с ним
      to = target();
      if (k >= 1) {
        canvas.remove();
        return done();
      }
      const r = from.r + (to.r - from.r) * k;
      const x = from.x + (to.x - from.x) * k;
      const y = from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * rise;
      const small = r / full;
      paintHog(g, (full / HOG_R) * ratio, art, { pose: { ...STILL, curl: clamp(k * 5), roll: k * time * 0.016 }, dir: 1, hat: 'none', blink: 0 });
      canvas.style.transformOrigin = `50% ${(FOOT / BOX) * 100}%`;
      canvas.style.transform = `translate(${x - size / 2}px, ${y - (FOOT / BOX) * size}px) scale(${small})`;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
