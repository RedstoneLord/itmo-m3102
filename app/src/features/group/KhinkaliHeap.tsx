import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../../lib/motion';
import { clamp } from '../../lib/brush';
import styles from './KhinkaliHeap.module.css';

const BODY = 'M12 3.4C13 6.2 16.2 7.4 18.8 10.2C21.6 13.2 21.4 18 18 19.8C15 21.4 9 21.4 6 19.8C2.6 18 2.4 13.2 5.2 10.2C7.8 7.4 11 6.2 12 3.4Z';
const FOLDS =
  'M12 6.6V18.6M10.2 8.4C8.2 11 7.8 14.4 8.6 18M13.8 8.4C15.8 11 16.2 14.4 15.4 18M8.4 9.8C6 11.8 5 14.2 5.4 16.6M15.6 9.8C18 11.8 19 14.2 18.6 16.6';
const INK = { dough: '#f6ead2', shade: '#dcc7a0', fold: '#c5a878', knot: '#fff8e8' };

/** Хинкалина — своя: у эмодзи 🥟 это гёдза, другой пельмень */
export function KhinkaliMark({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d={BODY} fill={INK.dough} />
      <path d={FOLDS} fill="none" stroke={INK.fold} strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="12" cy="4" r="2.2" fill={INK.knot} stroke={INK.fold} strokeWidth="0.8" />
    </svg>
  );
}

function sprite(size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.ceil(size);
  const g = canvas.getContext('2d')!;
  g.scale(size / 24, size / 24);
  const dough = g.createLinearGradient(5, 4, 17, 21);
  dough.addColorStop(0, INK.knot);
  dough.addColorStop(0.5, INK.dough);
  dough.addColorStop(1, INK.shade);
  const body = new Path2D(BODY);
  g.strokeStyle = 'rgba(92, 62, 24, 0.5)';
  g.lineWidth = 1.4;
  g.stroke(body);
  g.fillStyle = dough;
  g.fill(body);
  g.strokeStyle = INK.fold;
  g.lineWidth = 1.1;
  g.lineCap = 'round';
  g.stroke(new Path2D(FOLDS));
  g.fillStyle = INK.knot;
  g.beginPath();
  g.arc(12, 4, 2.2, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  return canvas;
}

/** Ряды кучи снизу вверх: купол, а не пирамида. widest — сколько влезает в нижний ряд */
export function heapRows(count: number, widest: number): number[] {
  if (count <= widest) return [count];
  for (let height = 2; ; height++) {
    const rows = Array.from({ length: height }, (_, level) => Math.max(1, Math.round(widest * Math.sqrt(1 - (level / height) ** 2))));
    let extra = rows.reduce((sum, row) => sum + row, 0) - count;
    if (extra < 0) continue;
    // Лишние снимаем с верхушки
    for (let level = height - 1; extra > 0; level--) {
      const off = Math.min(extra, rows[level]!);
      rows[level]! -= off;
      extra -= off;
    }
    return rows.filter(Boolean);
  }
}

/** Все хинкали группы до одной: сыплются в кучу, под курсором подпрыгивают */
export function KhinkaliHeap({ count, onLand }: { count: number; onLand?: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = usePrefersReducedMotion();
  const landed = useRef(onLand);
  landed.current = onLand;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !count) return undefined;
    const g = canvas.getContext('2d')!;
    const ratio = Math.min(3, devicePixelRatio || 1);
    let items: { x: number; y: number; at: number; hop: number }[] = [];
    let size = 16;
    let picture = sprite(size * ratio);
    let start = Infinity;
    let frame = 0;
    let last = 0;
    let told = still;
    const TIME = 1.1;
    const DROP = 0.42;

    function measure() {
      const width = canvas!.clientWidth;
      const height = canvas!.clientHeight;
      canvas!.width = Math.round(width * ratio);
      canvas!.height = Math.round(height * ratio);
      // Размер подбираем так, чтобы в кучу влезли все: шире, чем выше
      for (size = 26; size > 8; size -= 0.5) {
        const rows = heapRows(count, Math.floor((width * 0.86 - size) / (size * 0.72)));
        if (rows.length * size * 0.46 + size < height - 4) break;
      }
      picture = sprite(size * ratio);
      const rows = heapRows(count, Math.floor((width * 0.86 - size) / (size * 0.72)));
      let n = 0;
      items = rows.flatMap((row, level) =>
        Array.from({ length: row }, (_, i) => {
          const wobble = Math.sin(n * 12.9898) * 43758.5453;
          const jitter = wobble - Math.floor(wobble);
          n += 1;
          return {
            x: width / 2 + (i - (row - 1) / 2) * size * 0.72 + (jitter - 0.5) * size * 0.34 + (level % 2 ? size * 0.36 : 0),
            y: height - 2 - level * size * 0.46 - jitter * size * 0.16,
            at: (n / count) * TIME + jitter * 0.14,
            hop: 0,
          };
        }),
      );
      // Верхние — дальше: нижние ряды рисуются поверх
      items.reverse();
    }
    function draw(now: number) {
      const t = (now - start) / 1000;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.clearRect(0, 0, canvas!.clientWidth, canvas!.clientHeight);
      let busy = false;
      for (const item of items) {
        const k = still ? 1 : clamp((t - item.at) / DROP);
        if (k <= 0) {
          busy = true;
          continue;
        }
        if (k < 1 || item.hop > 0) busy = true;
        const fall = (1 - k * k) * canvas!.clientHeight * 1.1;
        const jump = item.hop > 0 ? Math.sin(Math.min(1, item.hop) * Math.PI) * size * 0.7 : 0;
        g.drawImage(picture, item.x - size / 2, item.y - size - fall - jump, size, size);
      }
      return busy;
    }
    function tick(now: number) {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      for (const item of items) if (item.hop > 0) item.hop = item.hop > 1 ? 0 : item.hop + dt * 3;
      const busy = draw(now);
      if (!told && (now - start) / 1000 > TIME * 0.4) {
        told = true;
        landed.current?.();
      }
      frame = busy ? requestAnimationFrame(tick) : 0;
    }
    const run = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    // Сыплется, когда до кучи долистали
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      seen.disconnect();
      start = still ? 0 : performance.now() + 120;
      if (still) landed.current?.();
      run();
    });
    const resize = new ResizeObserver(() => {
      measure();
      if (start !== Infinity) run();
    });
    const move = (event: PointerEvent) => {
      if (still || event.pointerType !== 'mouse') return;
      const box = canvas.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      for (const item of items) if (!item.hop && Math.hypot(item.x - x, item.y - size / 2 - y) < size * 1.1) item.hop = 0.01;
      run();
    };
    measure();
    seen.observe(canvas);
    resize.observe(canvas);
    canvas.addEventListener('pointermove', move);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      resize.disconnect();
      canvas.removeEventListener('pointermove', move);
    };
  }, [count, still]);

  return <canvas ref={ref} className={styles.heap} aria-hidden />;
}
