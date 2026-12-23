import { SIGN_FONT } from '../cityDrawing';

export type Point = [number, number];
type Ink = string | CanvasGradient;

/**
 * Холст рисунка вида: полосы высотой height друг над другом, y — вверх от низа своей полосы. Случайность — своя и всегда одинаковая:
 * рисунок не должен меняться от открытия к открытию.
 */
export function easel({ width, height, strips }: { width: number; height: number; strips: number }, scale: number, seed: number) {
  const sheet = Object.assign(document.createElement('canvas'), { width: width * scale, height: height * strips * scale });
  const pen = sheet.getContext('2d')!;
  pen.lineCap = pen.lineJoin = 'round';
  let state = seed;
  let row = 0;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const strip = (next: number) => {
    row = next;
    pen.setTransform(scale, 0, 0, -scale, 0, (strips - row) * height * scale);
  };
  strip(0);
  const fill = (ink: Ink, path: () => void) => {
    pen.fillStyle = ink;
    pen.beginPath();
    path();
    pen.fill();
  };
  const stroke = (ink: Ink, w: number, path: () => void) => {
    pen.strokeStyle = ink;
    pen.lineWidth = w;
    pen.beginPath();
    path();
    pen.stroke();
  };
  return {
    sheet,
    pen,
    random,
    strip,
    /** Нарисовать что-то в другой полосе и вернуться */
    on(other: number, draw: () => void) {
      const back = row;
      strip(other);
      draw();
      strip(back);
    },
    between: (low: number, high: number) => low + (high - low) * random(),
    pick: <T>(items: readonly T[]) => items[Math.floor(random() * items.length)]!,
    box(ink: Ink, x: number, y: number, w: number, h: number) {
      pen.fillStyle = ink;
      pen.fillRect(x, y, w, h);
    },
    shape: (ink: Ink, ...points: Point[]) => fill(ink, () => (points.forEach(([x, y]) => pen.lineTo(x, y)), pen.closePath())),
    disc: (ink: Ink, x: number, y: number, r: number, ry = r) => fill(ink, () => pen.ellipse(x, y, r, ry, 0, 0, Math.PI * 2)),
    plate: (ink: Ink, x: number, y: number, w: number, h: number, r: number) => fill(ink, () => pen.roundRect(x, y, w, h, r)),
    stroke,
    line: (ink: Ink, w: number, ...points: Point[]) => stroke(ink, w, () => points.forEach(([x, y]) => pen.lineTo(x, y))),
    /** Слово шрифтом вывесок; x — середина, y — низ букв */
    word(ink: Ink, text: string, x: number, y: number, size: number, outline = 0) {
      pen.save();
      pen.translate(x, y);
      pen.scale(1, -1);
      pen.font = `${SIGN_FONT.replace('7px', `${size}px`)}, sans-serif`;
      pen.textAlign = 'center';
      if (outline) {
        pen.strokeStyle = ink;
        pen.lineWidth = outline;
        pen.strokeText(text, 0, 0);
      } else {
        pen.fillStyle = ink;
        pen.fillText(text, 0, 0);
      }
      pen.restore();
    },
    /** Перелив слева направо (или снизу вверх): цвета через равные доли */
    blend(from: Point, to: Point, ...inks: string[]) {
      const ink = pen.createLinearGradient(...from, ...to);
      inks.forEach((color, at) => ink.addColorStop(at / (inks.length - 1), color));
      return ink;
    },
  };
}
