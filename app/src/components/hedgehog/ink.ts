import { HOG_R as R } from './hogWalker';

/** Перо и кисть для вещей ёжика: толщина — в долях его радиуса */
export const trace = (g: CanvasRenderingContext2D, ink: string | CanvasGradient, w: number, path: () => void) => {
  g.strokeStyle = ink;
  g.lineWidth = w * R;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  path();
  g.stroke();
};
export const patch = (g: CanvasRenderingContext2D, ink: string | CanvasGradient, path: () => void) => {
  g.fillStyle = ink;
  g.beginPath();
  path();
  g.fill();
};
