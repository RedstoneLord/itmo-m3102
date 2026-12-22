import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { usePrefersReducedMotion } from '../../lib/motion';
import { useSettingsStore } from '../../features/settings/settingsStore';
import { BOX, FOOT, hatOf, paintHog, useGameArt, usePhrase } from './hogArt';
import { flipRunner, leap, startRunner, stepRunner, type Ledge, type Ledges } from './hogRunner';
import { HOG_R as R, HOG_W } from './hogWalker';
import lane from './GameHogLane.module.css';
import styles from './RunawayHedgehog.module.css';

const PHRASES = ['Поймали!', 'Свобода!', 'Не догоните!', 'Фыр!', 'Я только посмотреть.'];
/** Уступы — карточки страницы: панели над пейзажем, листы блоков и плитки. Лист внутри панели — не уступ */
const CARDS = ['.ice-material', '[data-sheet-card]', '.ice-tile', '.ice-note'].map((card) => `#main ${card}:not(.ice-material *, header *)`).join();
/** Ближе этого курсор его пугает, px */
const SCARE = 76;

/**
 * «Ёжик вырвался на свободу.» — пока открыта главная, бегает по краям её карточек и перепрыгивает с одной на другую
 * (hogRunner.ts); тот же ёжик, что на дорожке. От мыши убегает, по клику — сальто с репликой. Слой не перехватывает нажатия —
 * только сам ёжик. «Уменьшить движение» и «Спокойные» анимации — не появляется.
 */
export function RunawayHedgehog() {
  const calm = useSettingsStore((state) => state.motion === 'calm');
  const reduceMotion = usePrefersReducedMotion() || calm;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const art = useGameArt();
  const [phrase, say] = usePhrase();

  useEffect(() => {
    const canvas = canvasRef.current;
    const button = buttonRef.current;
    const context = canvas?.getContext('2d');
    if (reduceMotion || !art || !canvas || !button || !context) return undefined;

    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = canvas.height = BOX * scale;
    const hat = hatOf(art);
    const runner = startRunner<Element>();
    let frame = 0;
    let last = 0;
    let blinkIn = 2;
    let calmUntil = 0;
    /** Где ёжик на экране; начинает за левым краем */
    let spot = { x: -HOG_W, y: innerHeight * 0.4 };

    const edge = (card: Element): Ledge | null => {
      if (!card.isConnected) return null;
      const { left, right, top } = card.getBoundingClientRect();
      return { left, right, top };
    };
    const ledges: Ledges<Element> = {
      at: edge,
      visible: () => {
        const styleOf = getComputedStyle(document.documentElement);
        const from = parseFloat(styleOf.getPropertyValue('--topbar-height')) + R * 3;
        const to = innerHeight - (innerWidth < 768 ? parseFloat(styleOf.getPropertyValue('--mobile-nav-height')) || 64 : 0) - 8;
        return [...document.querySelectorAll(CARDS)].filter((card) => {
          const { top, width } = card.getBoundingClientRect();
          return width > HOG_W * 2 && top > from && top < to;
        });
      },
    };

    const tick = (now: number) => {
      frame = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      blinkIn -= dt;
      if (blinkIn < -0.12) blinkIn = 2 + Math.random() * 3;

      // Карточку увезла прокрутка или её убрали — прыгает на видимую (с края экрана, если сам за ним)
      const on = runner.on && edge(runner.on);
      const gone = !on || (runner.mode !== 'jump' && (on.top < R * 3 || on.top > innerHeight + 4));
      if (gone)
        leap(runner, { x: Math.max(-HOG_W, Math.min(innerWidth + HOG_W, spot.x)), y: Math.max(-R, Math.min(innerHeight + R * 3, spot.y)) }, ledges);

      const step = stepRunner(runner, dt, ledges);
      if (step) {
        spot = { x: step.x, y: step.y };
        paintHog(context, scale, art, { pose: step.pose, dir: runner.dir, hat, blink: blinkIn < 0 ? 1 : 0 });
        // Рисунок уже стоит лапами в FOOT; отрыв от земли — сдвигом всего холста
        canvas.style.transform = `translate(${step.x - BOX / 2}px, ${step.y - FOOT - step.pose.lift}px)`;
        button.style.transform = `translate(${step.x - HOG_W / 2}px, ${step.y - R * 2.4 - step.pose.lift}px)`;
      }
      canvas.style.visibility = button.style.visibility = step ? 'visible' : 'hidden';
      if (!document.hidden) frame = requestAnimationFrame(tick);
    };

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || runner.mode === 'jump' || runner.mode === 'flip' || event.timeStamp < calmUntil) return;
      if (Math.hypot(event.clientX - spot.x, event.clientY - (spot.y - R)) > SCARE) return;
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
    addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    // Страница успевает собраться, приветствие — прочитаться
    const timer = window.setTimeout(onVisibility, 700);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      button.removeEventListener('click', onPoke);
      removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [art, reduceMotion, say]);

  if (reduceMotion) return null;
  // В body: у страниц на время перехода есть transform, и fixed внутри них считался бы от страницы, а не от экрана
  return createPortal(
    <>
      <canvas ref={canvasRef} className={styles.hog} style={{ width: BOX, height: BOX, visibility: 'hidden' }} aria-hidden />
      <button
        ref={buttonRef}
        type="button"
        className={styles.button}
        data-hog
        style={{ width: HOG_W, height: R * 2.4, visibility: 'hidden' }}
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
