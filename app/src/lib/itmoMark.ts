/**
 * Знак ИТМО из фирменного стиля, одним контуром: им подписаны вывески в картинах, значок ёжика и настройки. Буквы не из шрифта —
 * у «И» правая стойка с точкой, поэтому набрать знак текстом нельзя. Координаты — 948 × 260, y вниз; точка выше букв.
 */
export const ITMO_WIDTH = 948;
/** Низ букв: у «О» кромка чуть дальше, как в любом шрифте */
const FOOT = 258.5;

export const ITMO_MARK = [
  'M0 68.5H52V258.5L129.7 68.5H180L105.6 258.5H0Z',
  'M180 26a26 26 0 1 0 52 0a26 26 0 1 0-52 0Z',
  'M180 68.5H232V258.5H180Z',
  'M248 68.5H441V115H370V258.5H318V115H248Z',
  'M457 68.5H545.5L597 192.5L647.5 68.5H736V258.5H684V104.5L623.5 258.5H570L509 104.5V258.5H457Z',
  'M848.5 66.5C906 66.5 948 107 948 163.2S906 260 848.5 260S749 219.5 749 163.2S791 66.5 848.5 66.5Z',
  'M848.5 113C818 113 799 133 799 163.2S818 213.5 848.5 213.5S898 193.5 898 163.2S879 113 848.5 113Z',
].join('');

interface Look {
  /** Обвести линией такой толщины, а не залить */
  outline?: number;
  /** Холст, где y идёт вверх (рисунки сцен) */
  up?: boolean;
}

/** На холсте: x — середина, y — низ букв */
export function drawItmo(
  g: CanvasRenderingContext2D,
  ink: string | CanvasGradient,
  x: number,
  y: number,
  width: number,
  { outline, up = false }: Look = {},
) {
  const k = width / ITMO_WIDTH;
  const path = new Path2D(ITMO_MARK);
  g.save();
  g.translate(x - width / 2, y);
  g.scale(k, up ? -k : k);
  g.translate(0, -FOOT);
  g.fillStyle = g.strokeStyle = ink;
  g.lineJoin = 'round';
  if (outline) {
    g.lineWidth = outline / k;
    g.stroke(path);
  } else g.fill(path, 'evenodd');
  g.restore();
}
