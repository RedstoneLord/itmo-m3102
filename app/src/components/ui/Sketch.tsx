import { useEffect, useRef } from 'react';
import type { Pen } from '../../lib/brush';
import { usePrefersReducedMotion } from '../../lib/motion';

export interface SketchFrame {
  /** Секунды показа */
  t: number;
  /** Насколько показ идёт: 0 — стоит готовый рисунок, 1 — в движении. Пружина, поэтому бросается на полпути мягко */
  on: number;
  pen: string;
  pen2: string;
  paper: string;
}

interface SketchProps {
  /** Рисует кадр в своих единицах width × height; функция — постоянная, не из рендера */
  draw: (g: Pen, frame: SketchFrame) => void;
  width: number;
  height: number;
  play?: boolean;
  className?: string;
}

/** Рисунок пером, который оживает, когда на него смотрят. Перья — акценты сайта (--pen, --pen-2), бумага — --paper */
export function Sketch({ draw, width, height, play = false, className }: SketchProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = usePrefersReducedMotion();
  const control = useRef<(on: boolean) => void>(undefined);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const g = canvas.getContext('2d')!;
    let goal = 0;
    let on = 0;
    let speed = 0;
    let t = 0;
    let frame = 0;
    let last = 0;

    function paint() {
      const ratio = Math.min(3, devicePixelRatio || 1);
      const wide = Math.round(canvas!.clientWidth * ratio);
      const high = Math.round(canvas!.clientHeight * ratio);
      if (!wide || !high) return;
      if (canvas!.width !== wide || canvas!.height !== high) [canvas!.width, canvas!.height] = [wide, high];
      const styles = getComputedStyle(canvas!);
      const ink = (name: string) => styles.getPropertyValue(name).trim();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, wide, high);
      const scale = Math.min(wide / width, high / height);
      g.setTransform(scale, 0, 0, scale, (wide - width * scale) / 2, (high - height * scale) / 2);
      // Цвет, заданный через color-mix, canvas понимает только посчитанным — его держит color самого холста
      draw(g, { t, on: Math.min(1, Math.max(0, on)), pen: ink('--pen'), pen2: ink('--pen-2'), paper: styles.color });
    }
    function tick(now: number) {
      // Метка кадра бывает раньше performance.now(), от которого считаем начало: назад во времени рисунок не идёт
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      speed += (70 * (goal - on) - 17 * speed) * dt;
      on += speed * dt;
      t += dt;
      const busy = goal > 0 || on > 0.004 || Math.abs(speed) > 0.01;
      if (!busy) [on, t, speed] = [0, 0, 0];
      paint();
      frame = busy ? requestAnimationFrame(tick) : 0;
    }
    control.current = (next) => {
      if (still) return;
      goal = next ? 1 : 0;
      if (frame || (!next && !on)) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const resize = new ResizeObserver(paint);
    resize.observe(canvas);
    const theme = new MutationObserver(() => requestAnimationFrame(paint));
    theme.observe(document.documentElement, { attributes: true });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      theme.disconnect();
    };
  }, [draw, width, height, still]);

  useEffect(() => control.current?.(play), [play, draw, still]);

  return <canvas ref={ref} className={className} aria-hidden />;
}
