import { useEffect, useRef, type CSSProperties } from 'react';
import { useSettingsStore } from '../../features/settings/settingsStore';
import { usePrefersReducedMotion } from '../../lib/motion';
import { BOX, FOOT, hatOf, paintHog, STILL, useGameArt } from './hogArt';
import { HOG_R } from './hogWalker';
import styles from './HogTrack.module.css';

/** Радиус ёжика на дорожке, px */
const SIZE = 13;
const K = SIZE / HOG_R;
/** Где уже прикатился: второй раз за визит путь не повторяется */
const arrived = new Set<string>();

interface HogTrackProps {
  /** Доля пути, 0–1 */
  done: number;
  /** Чей это путь — чтобы прикатиться к нему один раз */
  id: string;
}

/** Дорожка чтения: докуда дошёл конспект, дотуда докатился ёжик. Число — словами рядом, поэтому сама дорожка скрыта от скринридера */
export function HogTrack({ done, id }: HogTrackProps) {
  const box = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const art = useGameArt();
  const calm = useSettingsStore((state) => state.motion === 'calm');
  const still = usePrefersReducedMotion() || calm;

  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!art || !context || !box.current) return undefined;
    const hat = hatOf(art);
    const ratio = Math.min(3, devicePixelRatio || 1);
    context.canvas.width = context.canvas.height = Math.ceil(BOX * K * ratio);
    const draw = (pose: Partial<typeof STILL>, blink = 0) => paintHog(context, K * ratio, art, { pose: { ...STILL, ...pose }, dir: 1, hat, blink });
    const place = (part: number) => box.current?.style.setProperty('--at', part.toFixed(4));

    let frame = 0;
    let timer = 0;
    // Изредка моргает: живой, но от чтения не отвлекает
    const rest = () => {
      draw({});
      if (still) return;
      timer = window.setTimeout(
        () => {
          draw({}, 1);
          timer = window.setTimeout(rest, 130);
        },
        2600 + Math.random() * 4200,
      );
    };
    if (still || arrived.has(id)) {
      place(done);
      rest();
    } else {
      const way = box.current.clientWidth * done;
      const time = 700 + Math.min(900, way * 1.6);
      let start = 0;
      const roll = (now: number) => {
        start ||= now;
        const t = Math.min(1, (now - start) / time);
        const part = 1 - (1 - t) ** 2.4;
        place(done * part);
        // Разворачивается на последней четверти пути
        draw({ curl: Math.min(1, t * 9, (1 - t) * 4.5), roll: (way * part) / SIZE });
        if (t < 1) frame = requestAnimationFrame(roll);
        else {
          arrived.add(id);
          rest();
        }
      };
      place(0);
      frame = requestAnimationFrame(roll);
    }
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [art, done, id, still]);

  return (
    <span ref={box} className={styles.track} style={{ '--at': still || arrived.has(id) ? done : 0 } as CSSProperties} aria-hidden>
      <i />
      <canvas ref={canvas} style={{ width: BOX * K, height: BOX * K, marginLeft: (-BOX * K) / 2, bottom: -(BOX - FOOT) * K + 3 }} />
    </span>
  );
}
