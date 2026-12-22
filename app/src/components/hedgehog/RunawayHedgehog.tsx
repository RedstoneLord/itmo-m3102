import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { toISODate } from '../../lib/dates';
import { isWinter, type Sky } from '../../lib/landscape';
import { usePrefersReducedMotion } from '../../lib/motion';
import { useSettingsStore } from '../../features/settings/settingsStore';
import { hillside } from './hillside';
import { BOX, FOOT, hatOf, lightsOf, paintHog, TINT, useGameArt, usePhrase } from './hogArt';
import { enterRunner, flipRunner, leap, startRunner, stepRunner, type Ledge, type Ledges } from './hogRunner';
import { HOG_R as R, HOG_W } from './hogWalker';
import lane from './GameHogLane.module.css';
import styles from './RunawayHedgehog.module.css';

const PHRASES = ['Поймали!', 'Свобода!', 'Не догоните!', 'Фыр!', 'Я только посмотреть.'];
/** Листы блоков и плитки страницы. Лист внутри панели — не место: на нём стоят чужие строки */
const CARDS = ['.ice-material', '[data-sheet-card]', '.ice-tile'].map((card) => `#main ${card}:not(.ice-material *, header *)`).join();
/** Ближе этого курсор его пугает */
const SCARE = 76;
/** Ёжик крупнее, чем в расчётах: сцена большая. На телефоне — как есть, иначе не сядет на фонарь */
const zoomFor = (width: number) => (width < 768 ? 1 : 1.3);

interface Spot {
  el: Element;
  kind: 'hill' | 'arm' | 'time' | 'card';
  /** На сколько место уже самого элемента: слева, справа и сверху, px */
  inset: [left: number, right: number, top: number];
}

const textBox = (el: Element) => {
  const range = document.createRange();
  range.selectNodeContents(el);
  return range.getBoundingClientRect();
};

/** Где на элементе можно стоять, не закрывая слова; null — негде */
function insetOf(el: Element, kind: Spot['kind']): Spot['inset'] | null {
  const box = el.getBoundingClientRect();
  if (kind === 'arm') {
    // Над столбом — сам фонарь: в него не садится
    const lamp = document.querySelector('[data-lamp]')?.getBoundingClientRect();
    if (!lamp) return [0, 0, 0];
    return lamp.left < box.left + box.width / 2 ? [Math.max(0, lamp.right - box.left), 0, 0] : [0, Math.max(0, box.right - lamp.left), 0];
  }
  if (kind === 'time') {
    // «50 мин» не подходит: строчные буквы ниже цифр, и он повис бы в воздухе
    if (/\p{L}/u.test(el.textContent ?? '')) return null;
    const digits = textBox(el);
    const lead = el.previousElementSibling ? textBox(el.previousElementSibling).right + 6 : digits.left;
    const top = box.height / 2 - parseFloat(getComputedStyle(el).fontSize) * 0.385;
    return [Math.max(digits.left, lead) - box.left, box.right - digits.right, top];
  }
  // Над листом — заголовок блока и ссылка: место между ними
  const head = kind === 'card' ? el.previousElementSibling : null;
  if (!head?.matches('header')) return [0, 0, 0];
  const words = [...head.children].map((child) => child.getBoundingClientRect());
  const middle = box.left + box.width / 2;
  const left = Math.max(box.left, ...words.filter((word) => word.left < middle).map((word) => word.right + 6));
  const right = Math.min(box.right, ...words.filter((word) => word.left >= middle).map((word) => word.left - 6));
  return [left - box.left, box.right - right, 0];
}

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
}

/**
 * «Ёжик вырвался на свободу.» — пока открыта главная, носится по ней целиком: по холму, перекладине фонаря (табличка качается), цифрам
 * времени и карточкам (hogRunner.ts); тот же ёжик, что гуляет по холму, и в том же свете. От мыши убегает, по клику — сальто с
 * репликой. Слой не перехватывает нажатия — только сам ёжик. «Уменьшить движение» и «Спокойные» анимации — не появляется.
 */
export function RunawayHedgehog() {
  const calm = useSettingsStore((state) => state.motion === 'calm');
  const reduceMotion = usePrefersReducedMotion() || calm;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dustRef = useRef<HTMLCanvasElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const art = useGameArt();
  const [phrase, say] = usePhrase();

  useEffect(() => {
    const canvas = canvasRef.current;
    const dust = dustRef.current;
    const button = buttonRef.current;
    const context = canvas?.getContext('2d');
    const air = dust?.getContext('2d');
    if (reduceMotion || !art || !canvas || !dust || !button || !context || !air) return undefined;

    let zoom = 1;
    let scale = 1;
    const resize = () => {
      zoom = zoomFor(innerWidth);
      scale = Math.min(devicePixelRatio || 1, 2) * zoom;
      canvas.width = canvas.height = Math.round(BOX * scale);
      canvas.style.width = canvas.style.height = `${BOX * zoom}px`;
      button.style.width = `${HOG_W * zoom}px`;
      button.style.height = `${R * 2.6 * zoom}px`;
      dust.width = innerWidth;
      dust.height = innerHeight;
    };
    resize();

    const hat = hatOf(art);
    const snowy = isWinter(toISODate(new Date()));
    const scene = document.querySelector<HTMLElement>('[data-scene]');
    const runner = startRunner<Spot>();
    const spots = new Map<Element, Spot>();
    let frame = 0;
    let last = 0;
    let blinkIn = 2;
    let calmUntil = 0;
    let mode = runner.mode;
    let leaning = 0;
    let puffs: Puff[] = [];
    let puffIn = 0;
    /** Где ёжик на экране, в его единицах (px / zoom) */
    let spot = { x: innerWidth / zoom + HOG_W, y: innerHeight * 0.4 };

    const place = ({ el, kind, inset }: Spot): Ledge | null => {
      if (!el.isConnected) return null;
      if (kind === 'hill') {
        const edge = hillside(el as SVGPathElement);
        if (!edge) return null;
        const left = Math.max(0, document.getElementById('main')?.getBoundingClientRect().left ?? 0);
        const at = (x: number) => (innerHeight - edge(x * zoom + left)) / zoom;
        // Стоит четырьмя лапами: бугорки под ним сглаживаются
        return {
          left: left / zoom,
          right: innerWidth / zoom,
          top: innerHeight / zoom,
          ground: (x) => (at(x - 14) + at(x) + at(x + 14)) / 3,
        };
      }
      const { left, right, top } = el.getBoundingClientRect();
      return { left: (left + inset[0]) / zoom, right: (right - inset[1]) / zoom, top: (top + inset[2]) / zoom };
    };
    const heightOn = (ledge: Ledge, x: number) => ledge.top - (ledge.ground?.(x) ?? 0);

    const ledges: Ledges<Spot> = {
      at: place,
      visible: () => {
        const styleOf = getComputedStyle(document.documentElement);
        const from = (parseFloat(styleOf.getPropertyValue('--topbar-height')) + R * 2.6 * zoom) / zoom;
        const nav = innerWidth < 768 ? parseFloat(styleOf.getPropertyValue('--mobile-nav-height')) || 64 : 0;
        const to = (innerHeight - nav - 8) / zoom;
        const found: [Element | null, Spot['kind']][] = [
          [document.querySelector('[data-ground]'), 'hill'],
          [document.querySelector('[data-ledge="arm"]'), 'arm'],
          [document.querySelector('[data-ledge="time"]'), 'time'],
          ...[...document.querySelectorAll(CARDS)].map((card): [Element, Spot['kind']] => [card, 'card']),
        ];
        return found.flatMap(([el, kind]) => {
          const inset = el && insetOf(el, kind);
          if (!el || !inset) return [];
          const known = spots.get(el) ?? { el, kind, inset };
          known.inset = inset;
          spots.set(el, known);
          const ledge = place(known);
          if (!ledge || ledge.right - ledge.left < HOG_W * 1.1) return [];
          const y = heightOn(ledge, (ledge.right - ledge.left) / 2);
          return y > from && y < to ? [known] : [];
        });
      },
    };

    /** Снег или пыль из-под лап: count облачков там, где он стоит */
    const kick = (count: number, back = 0) => {
      for (let at = 0; at < count; at++) {
        const side = back || (at % 2 ? 1 : -1);
        puffs.push({
          x: (spot.x + side * 14) * zoom,
          y: (spot.y - 2) * zoom,
          vx: side * (20 + Math.random() * 50),
          vy: -16 - Math.random() * 34,
          size: (2 + Math.random() * 2.6) * zoom,
          life: 1,
        });
      }
    };
    /** Место под ним отзывается: табличка фонаря качается, цифры чуть проседают */
    const shake = ({ el, kind }: Spot, power: number) => {
      if (kind === 'arm')
        document
          .querySelector('[data-plate]')
          ?.animate(
            { rotate: [0, 9, -6.5, 4, -2, 0].map((turn) => `${turn * power * runner.dir}deg`) },
            { duration: 1500, easing: 'ease-out', composite: 'add' },
          );
      if (kind === 'time' && power === 1) el.animate({ translate: ['0 0', '0 6px', '0 -2px', '0 0'] }, { duration: 460, easing: 'ease-out' });
    };

    const drawDust = (dt: number) => {
      const busy = puffs.length > 0;
      if (busy) air.clearRect(0, 0, dust.width, dust.height);
      air.fillStyle = snowy ? 'rgb(226, 232, 255)' : 'rgb(196, 178, 146)';
      for (const puff of puffs) {
        puff.x += puff.vx * dt;
        puff.y += puff.vy * dt;
        puff.vy += 60 * dt;
        puff.life -= dt * 1.9;
        air.globalAlpha = Math.max(0, Math.min(1, puff.life)) * (snowy ? 1 : 0.6);
        air.beginPath();
        air.arc(puff.x, puff.y, puff.size * (1.5 - puff.life * 0.6), 0, Math.PI * 2);
        air.fill();
      }
      puffs = puffs.filter((puff) => puff.life > 0);
      dust.style.visibility = busy ? 'visible' : 'hidden';
    };

    const draw = (step: NonNullable<ReturnType<typeof stepRunner<Spot>>>, dt: number) => {
      const onScene = runner.on?.kind !== 'card';
      leaning += (step.slope - leaning) * Math.min(1, dt * 14);
      const slope = leaning * Math.max(0, 1 - step.pose.lift / 24);
      const lamp = scene?.querySelector('[data-lamp]')?.getBoundingClientRect();
      const box = scene?.getBoundingClientRect();
      const lights = onScene
        ? lightsOf(
            scene,
            lamp ? (lamp.left + lamp.width / 2) / zoom - step.x : Infinity,
            (skyX) => ((box?.left ?? 0) + (box?.width ?? 0) / 2 + skyX) / zoom - step.x,
          )
        : [];
      const tint = onScene ? TINT[(scene?.dataset.sky as Sky | undefined) ?? 'day'] : undefined;
      paintHog(context, scale, art, { pose: step.pose, dir: runner.dir, slope, hat, blink: blinkIn < 0 ? 1 : 0, tint, lights });
      // Тень — только на холме: на перекладине и цифрах ей лежать не на чем
      const hill = runner.on?.kind === 'hill' && runner.mode !== 'jump' ? place(runner.on) : null;
      if (hill) {
        const near = Math.max(0.35, 1 - step.pose.lift / 70);
        const cast = lights[0] ? lights[0].power * -lights[0].side : 0;
        context.setTransform(scale, 0, 0, scale, 0, 0);
        context.globalCompositeOperation = 'destination-over';
        context.save();
        context.translate(BOX / 2, FOOT + step.pose.lift);
        // Не дальше самой земли: на гребне край тени повис бы в воздухе
        const soil = new Path2D();
        soil.moveTo(-70, BOX);
        for (let x = -70; x <= 70; x += 5) soil.lineTo(x, heightOn(hill, runner.x + x) - step.y);
        soil.lineTo(70, BOX);
        context.clip(soil);
        context.rotate(leaning);
        context.fillStyle = snowy ? `rgba(12, 18, 66, ${0.3 * near})` : `rgba(0, 0, 0, ${0.24 * near})`;
        context.beginPath();
        context.ellipse(cast * 17, 0.6, (25 + 13 * Math.abs(cast)) * near, 3.8 * near, 0, 0, Math.PI * 2);
        context.fill();
        context.restore();
        context.globalCompositeOperation = 'source-over';
      }
      // Рисунок уже стоит лапами в FOOT; отрыв от земли — сдвигом всего холста
      const [x, y] = [step.x * zoom, (step.y - step.pose.lift) * zoom];
      canvas.style.transform = `translate(${x - (BOX / 2) * zoom}px, ${y - FOOT * zoom}px)`;
      button.style.transform = `translate(${x - (HOG_W / 2) * zoom}px, ${y - R * 2.6 * zoom}px)`;
      const bubble = button.firstElementChild;
      if (bubble instanceof HTMLElement) {
        const wide = bubble.offsetWidth / 2 + 10;
        bubble.style.setProperty('--shift', `${Math.round(Math.max(wide, Math.min(innerWidth - wide, x)) - x)}px`);
      }
    };

    const tick = (now: number) => {
      frame = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      blinkIn -= dt;
      if (blinkIn < -0.12) blinkIn = 2 + Math.random() * 3;

      // Место увезла прокрутка или его убрали — прыгает на видимое (с края экрана, если сам за ним)
      const on = runner.on && place(runner.on);
      if (!on && !runner.recent.length) {
        const hill = ledges.visible().find(({ kind }) => kind === 'hill');
        if (hill) enterRunner(runner, hill, place(hill)!);
      }
      const y = on ? heightOn(on, runner.x) : 0;
      if (runner.mode !== 'jump' && runner.mode !== 'roll' && (!on || y < R * 3 || y > innerHeight / zoom + 4))
        leap(
          runner,
          {
            x: Math.max(-HOG_W, Math.min(innerWidth / zoom + HOG_W, spot.x)),
            y: Math.max(-R, Math.min(innerHeight / zoom + R * 3, spot.y)),
          },
          ledges,
        );

      const from = runner.on;
      const step = stepRunner(runner, dt, ledges);
      if (step) {
        spot = { x: step.x, y: step.y };
        const landed = mode === 'jump' && runner.mode !== 'jump';
        if (landed && runner.on) {
          shake(runner.on, 1);
          kick(runner.on.kind === 'hill' ? 12 : 5);
        }
        if (mode !== 'jump' && runner.mode === 'jump' && from) {
          shake(from, 0.5);
          kick(4);
        }
        if (mode === 'roll' && runner.mode !== 'roll') kick(9, runner.dir);
        if (runner.mode === 'roll' && (puffIn -= dt) <= 0) {
          kick(1, -runner.dir);
          puffIn = 0.06;
        }
        mode = runner.mode;
        draw(step, dt);
      }
      drawDust(dt);
      canvas.style.visibility = button.style.visibility = step ? 'visible' : 'hidden';
      if (!document.hidden) frame = requestAnimationFrame(tick);
    };

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || (runner.mode !== 'run' && runner.mode !== 'look') || event.timeStamp < calmUntil) return;
      if (Math.hypot(event.clientX / zoom - spot.x, event.clientY / zoom - (spot.y - R)) > SCARE) return;
      // Убегает не всегда: иначе его не поймать
      calmUntil = event.timeStamp + 2600;
      leap(runner, spot, ledges);
    };
    const onPoke = () => {
      say(PHRASES[Math.floor(Math.random() * PHRASES.length)]!);
      flipRunner(runner);
    };
    const onVisibility = () => {
      last = 0;
      if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
    };
    button.addEventListener('click', onPoke);
    addEventListener('resize', resize);
    addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    // Страница успевает собраться, приветствие — прочитаться
    const timer = window.setTimeout(onVisibility, 700);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      button.removeEventListener('click', onPoke);
      removeEventListener('resize', resize);
      removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [art, reduceMotion, say]);

  if (reduceMotion) return null;
  // В body: у страниц на время перехода есть transform, и fixed внутри них считался бы от страницы, а не от экрана
  return createPortal(
    <>
      <canvas ref={dustRef} className={styles.dust} aria-hidden />
      <canvas ref={canvasRef} className={styles.hog} style={{ visibility: 'hidden' }} aria-hidden />
      <button
        ref={buttonRef}
        type="button"
        className={styles.button}
        data-hog
        style={{ visibility: 'hidden' }}
        aria-label="Ёжик — нажмите, он сделает сальто"
      >
        {phrase && (
          <span className={lane.phrase} role="status">
            {phrase}
          </span>
        )}
      </button>
    </>,
    document.body,
  );
}
