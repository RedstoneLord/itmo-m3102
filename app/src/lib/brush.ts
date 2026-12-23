/**
 * Кисть для рисунков на canvas: ёжики студентов, живые чертежи предметов. Мера — та, что задана холсту; вещи стоят на земле (y = 0), вверх — минус.
 */
export type Pen = CanvasRenderingContext2D;
type Ink = string | CanvasGradient;
type Point = readonly [number, number];

const TAU = Math.PI * 2;
export const clamp = (value: number) => Math.min(1, Math.max(0, value));
export const mix = (from: number, to: number, k: number) => from + (to - from) * k;
/** Плавный ход 0 → 1 */
export const ease = (k: number) => {
  const x = clamp(k);
  return x * x * (3 - 2 * x);
};
/** Доля круга: где мы в повторе длиной period секунд */
export const loop = (t: number, period: number) => (((t % period) + period) % period) / period;

export function disc(g: Pen, ink: Ink, x: number, y: number, rx: number, ry = rx, turn = 0) {
  g.fillStyle = ink;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, TAU);
  g.fill();
}

/** Прямоугольник со скруглением: x — середина, y — низ (вещи стоят на земле) */
export function box(g: Pen, ink: Ink, x: number, y: number, w: number, h: number, r: number | number[] = 0) {
  g.fillStyle = ink;
  g.beginPath();
  g.roundRect(x - w / 2, y - h, w, h, r);
  g.fill();
}

export function poly(g: Pen, ink: Ink, ...points: Point[]) {
  g.fillStyle = ink;
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
  g.fill();
}

const paths = new Map<string, Path2D>();
/** Фигура по записи пути SVG */
export function shape(g: Pen, ink: Ink, d: string) {
  let path = paths.get(d);
  if (!path) paths.set(d, (path = new Path2D(d)));
  g.fillStyle = ink;
  g.fill(path);
}

export function line(g: Pen, ink: Ink, width: number, ...points: Point[]) {
  g.strokeStyle = ink;
  g.lineWidth = width;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.stroke();
}

/** Дуга через среднюю точку */
export function bend(g: Pen, ink: Ink, width: number, [x1, y1]: Point, [cx, cy]: Point, [x2, y2]: Point) {
  g.strokeStyle = ink;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x1, y1);
  g.quadraticCurveTo(cx, cy, x2, y2);
  g.stroke();
}

/** Рисует в своей точке, со своим поворотом и размером */
export function at(g: Pen, x: number, y: number, draw: () => void, turn = 0, sx = 1, sy = sx) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(sx, sy);
  draw();
  g.restore();
}

export function text(g: Pen, ink: Ink, value: string, x: number, y: number, size: number, font = '700 1px Onest, sans-serif') {
  // Шрифт мельче пикселя браузер не рисует — пишем крупно и сжимаем
  at(
    g,
    x,
    y,
    () => {
      g.font = font.replace('1px', '40px');
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = ink;
      g.fillText(value, 0, 0);
    },
    0,
    size / 40,
  );
}

export function star(g: Pen, ink: Ink, x: number, y: number, r: number, turn = 0) {
  g.fillStyle = ink;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = turn - Math.PI / 2 + (i * Math.PI) / 5;
    const far = i % 2 ? r * 0.48 : r;
    g.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far);
  }
  g.closePath();
  g.fill();
}

/** Мягкий свет вокруг огня, лампы, экрана */
export function glow(g: Pen, rgb: string, x: number, y: number, r: number, power: number) {
  if (power <= 0.01) return;
  const light = g.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, `rgba(${rgb}, ${(0.55 * power).toFixed(3)})`);
  light.addColorStop(0.4, `rgba(${rgb}, ${(0.2 * power).toFixed(3)})`);
  light.addColorStop(1, `rgba(${rgb}, 0)`);
  disc(g, light, x, y, r);
}

/** Язык пламени: h — высота, качается от времени */
export function flame(g: Pen, x: number, y: number, h: number, t: number) {
  const sway = Math.sin(t * 7.3) * 0.12 + Math.sin(t * 11.9) * 0.07;
  const tongue = (ink: Ink, k: number) => {
    const height = h * k;
    const wide = h * 0.34 * k;
    g.fillStyle = ink;
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x - wide * 1.5, y - height * 0.1, x - wide * 0.9, y - height * 0.6, x + sway * height, y - height);
    g.bezierCurveTo(x + wide * 0.9, y - height * 0.55, x + wide * 1.5, y - height * 0.1, x, y);
    g.fill();
  };
  tongue('#ff8a2b', 1);
  tongue('#ffc446', 0.68);
  tongue('#fff3c4', 0.36);
}

/** Нота: вылетает и тает */
export function note(g: Pen, ink: string, x: number, y: number, size: number, alpha: number) {
  if (alpha <= 0.01) return;
  g.save();
  g.globalAlpha *= alpha;
  disc(g, ink, x, y, size * 0.36, size * 0.27, -0.35);
  line(g, ink, size * 0.14, [x + size * 0.3, y - size * 0.06], [x + size * 0.3, y - size]);
  bend(g, ink, size * 0.16, [x + size * 0.3, y - size], [x + size * 0.72, y - size * 0.86], [x + size * 0.66, y - size * 0.48]);
  g.restore();
}
