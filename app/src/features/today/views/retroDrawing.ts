import { drawItmo } from '../../../lib/itmoMark';
import { SIGN_FONT } from '../cityDrawing';

/**
 * Рисунки вида «Ретровейв»: две пальмы, машина сзади и придорожная вывеска. Две полосы: цвет и свет. В полосе света красный — яркость,
 * синий — чем светит (0 — вторым акцентом, половина — стоп-сигнал, 1 — первым акцентом), зелёный — мигает ли.
 */
export const ROADSIDE = { width: 480, height: 190, strips: 2 };
/** Где что в полосе: от и до, px */
export const PALM = 130;
export const CAR = { at: 262, width: 84 };
export const MOTEL = { at: 350, width: 128 };
const SCALE = 3;

type Point = [number, number];

export function drawRoadside(): HTMLCanvasElement {
  const { width, height, strips } = ROADSIDE;
  const sheet = Object.assign(document.createElement('canvas'), { width: width * SCALE, height: height * strips * SCALE });
  const pen = sheet.getContext('2d')!;
  let state = 23;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const strip = (row: number) => pen.setTransform(SCALE, 0, 0, -SCALE, 0, (strips - row) * height * SCALE);
  const shape = (color: string | CanvasGradient, ...points: Point[]) => {
    pen.fillStyle = color;
    pen.beginPath();
    for (const [x, y] of points) pen.lineTo(x, y);
    pen.closePath();
    pen.fill();
  };
  const stroke = (color: string, w: number, path: () => void) => {
    pen.strokeStyle = color;
    pen.lineWidth = w;
    pen.beginPath();
    path();
    pen.stroke();
  };
  const plate = (color: string | CanvasGradient, x: number, y: number, w: number, h: number, r: number) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.roundRect(x, y, w, h, r);
    pen.fill();
  };
  const words = (x: number, y: number, size: number, draw: () => void) => {
    pen.save();
    pen.translate(x, y);
    pen.scale(1, -1);
    pen.font = `${SIGN_FONT.replace('7px', `${size}px`)}, sans-serif`;
    pen.textAlign = 'center';
    draw();
    pen.restore();
  };
  const light = (draw: () => void) => {
    strip(1);
    draw();
    strip(0);
  };
  pen.lineCap = pen.lineJoin = 'round';

  // ---------- Пальмы: чёрный силуэт, кромку красит закат
  const palm = (foot: number, tall: number, bend: number, fronds: number, size: number) => {
    const top: Point = [foot + bend, tall];
    const at = (k: number): Point => [foot + bend * k * k, tall * k];
    for (let ring = 0; ring < 46; ring++) {
      const [x, y] = at(ring / 45);
      const w = 3.6 - (ring / 45) * 1.7 + (ring % 2 ? 0.5 : 0);
      shape('#0b0418', [x - w, y - 2], [x - w * 0.86, y + 2.4], [x + w * 0.86, y + 2.4], [x + w, y - 2]);
      light(() => shape('rgb(90 0 0)', [x - w, y - 1.6], [x - w * 0.9, y + 1.6], [x - w * 0.35, y + 1.6], [x - w * 0.4, y - 1.6]));
    }
    for (let leaf = 0; leaf < fronds; leaf++) {
      const angle = -0.55 + (leaf / (fronds - 1)) * (Math.PI + 1.1) + (random() - 0.5) * 0.16;
      const reach = size * (0.86 + random() * 0.24);
      const drop = size * (0.36 + 0.3 * Math.abs(Math.cos(angle)));
      const rib = (k: number): Point => [top[0] + Math.cos(angle) * reach * k, top[1] + Math.sin(angle) * reach * k * 0.8 - drop * k * k];
      const lean = Math.cos(angle) > 0 ? 1 : -1;
      const draw = (color: string, w: number, from: number) => {
        stroke(color, w * 1.5, () => {
          for (let k = 0; k <= 1.001; k += 0.1) pen.lineTo(...rib(k));
        });
        stroke(color, w, () => {
          for (let k = from; k < 1; k += 0.035) {
            const [x, y] = rib(k);
            const long = size * 0.3 * Math.sin(Math.min(1, k * 1.15 + 0.12) * Math.PI) ** 0.7;
            pen.moveTo(x, y);
            pen.lineTo(x + lean * long * 0.42, y - long);
            if (Math.sin(angle) > -0.2) {
              pen.moveTo(x, y);
              pen.lineTo(x + lean * long * 0.72, y - long * 0.3 + long * 0.34 * Math.sin(angle));
            }
          }
        });
      };
      draw('#0b0418', 1.15, 0.08);
      light(() => {
        stroke(`rgb(${Math.round(80 + 90 * Math.max(0, Math.sin(angle)))} 0 ${leaf % 3 ? 0 : 255})`, 0.9, () => {
          for (let k = 0; k <= 1.001; k += 0.1) pen.lineTo(...rib(k));
        });
      });
    }
    pen.fillStyle = '#0b0418';
    pen.beginPath();
    pen.arc(top[0], top[1], size * 0.08, 0, Math.PI * 2);
    pen.fill();
  };
  strip(0);
  palm(54, 122, 12, 13, 54);
  palm(200, 104, -14, 11, 50);

  // ---------- Машина: клин восьмидесятых, вид сзади
  const c = CAR.at + CAR.width / 2;
  const paint = pen.createLinearGradient(0, 44, 0, 6);
  paint.addColorStop(0, '#e9e6ff');
  paint.addColorStop(0.35, '#a7a2d8');
  paint.addColorStop(0.7, '#4b4688');
  paint.addColorStop(1, '#1b173c');
  for (const x of [c - 34, c + 24]) plate('#07040f', x, 0, 10, 13, 2);
  shape(
    paint,
    [c - 38, 8],
    [c - 39.5, 20],
    [c - 36, 27],
    [c - 27, 29],
    [c - 20, 42],
    [c + 20, 42],
    [c + 27, 29],
    [c + 36, 27],
    [c + 39.5, 20],
    [c + 38, 8],
    [c + 32, 5],
    [c - 32, 5],
  );
  shape('#0d0a22', [c - 22.5, 29.5], [c - 16.6, 40], [c + 16.6, 40], [c + 22.5, 29.5]);
  // Жалюзи на стекле
  for (let y = 30.6; y < 39.6; y += 1.9)
    stroke('#3a3570', 0.7, () => (pen.moveTo(c - 21.6 + (y - 30) * 0.56, y), pen.lineTo(c + 21.6 - (y - 30) * 0.56, y)));
  // Антикрыло
  plate('#1b173c', c - 31, 28.5, 3, 6, 0.6);
  plate('#1b173c', c + 28, 28.5, 3, 6, 0.6);
  plate('#cfcaf4', c - 36, 33.6, 72, 2.6, 1.2);
  plate('#0d0a22', c - 34, 15.6, 68, 8, 1.6);
  plate('#15112e', c - 30, 5.6, 60, 5, 1);
  light(() => {
    for (let at = 0; at < 6; at++) {
      plate('rgb(255 0 128)', c - 32.6 + at * 3.7, 17, 3, 5.2, 0.5);
      plate('rgb(255 0 128)', c + 11.2 + at * 3.7, 17, 3, 5.2, 0.5);
    }
    stroke('rgb(120 0 0)', 0.8, () => {
      pen.moveTo(c - 20, 42);
      pen.lineTo(c + 20, 42);
      pen.moveTo(c - 35, 36);
      pen.lineTo(c + 35, 36);
      pen.moveTo(c - 36, 27);
      pen.lineTo(c - 27, 29);
      pen.moveTo(c + 36, 27);
      pen.lineTo(c + 27, 29);
    });
    stroke('rgb(200 0 255)', 0.9, () => {
      pen.moveTo(c - 30, 4);
      pen.lineTo(c + 30, 4);
    });
  });
  plate('#f4f2ff', c - 9.6, 15.8, 19.2, 7.2, 1);
  words(c, 17.6, 4.9, () => {
    pen.fillStyle = '#14102c';
    pen.fillText('М3102', 0, 0);
  });
  for (const x of [c - 20, c - 15, c + 13, c + 18]) plate('#c9c4ea', x, 5, 3.4, 2.6, 1.2);

  // ---------- Вывеска у дороги: ИТМО, а мест нет
  const m = MOTEL.at + MOTEL.width / 2;
  for (const x of [m - 34, m + 30]) plate('#0b0418', x, 0, 4, 120, 0.5);
  stroke('#0b0418', 1.4, () => {
    for (let y = 6; y < 60; y += 18) {
      pen.moveTo(m - 32, y);
      pen.lineTo(m + 32, y + 18);
      pen.moveTo(m + 32, y);
      pen.lineTo(m - 32, y + 18);
    }
  });
  const board = pen.createLinearGradient(0, 160, 0, 92);
  board.addColorStop(0, '#2a1250');
  board.addColorStop(1, '#12062a');
  plate('#07020f', m - 60, 90, 120, 58, 9);
  plate(board, m - 57.6, 92.4, 115.2, 53.2, 7);
  plate('#07020f', m - 42, 62, 84, 23, 5);
  plate(board, m - 40, 64, 80, 19, 4);
  const tube = (text: string, x: number, y: number, size: number, w: number, color: string, inside?: string) => {
    words(x, y, size, () => {
      pen.lineWidth = w;
      pen.strokeStyle = color;
      pen.strokeText(text, 0, 0);
      // Внутри буквы трубок нет: иначе видны стыки штрихов шрифта
      if (!inside) return;
      pen.fillStyle = inside;
      pen.fillText(text, 0, 0);
    });
  };
  drawItmo(pen, '#241046', m, 108.4, 88, { up: true });
  drawItmo(pen, '#5d4a86', m, 108.4, 88, { up: true, outline: 0.8 });
  tube('МЕСТ НЕТ', m, 70.8, 8.4, 0.5, '#5d4a86');
  light(() => {
    stroke('rgb(235 0 255)', 1.6, () => pen.roundRect(m - 55, 95, 110, 48, 5));
    drawItmo(pen, 'rgb(255 0 0)', m, 108.4, 88, { up: true, outline: 2.6 });
    drawItmo(pen, 'rgb(70 0 0)', m, 108.4, 88, { up: true });
    words(m, 70.6, 8.4, () => {
      pen.textAlign = 'left';
      const wide = pen.measureText('МЕСТ НЕТ').width;
      const lead = pen.measureText('МЕСТ ').width;
      pen.fillStyle = 'rgb(230 0 255)';
      pen.fillText('МЕСТ', -wide / 2, 0);
      // «НЕТ» моргает: место всё-таки нашлось
      pen.fillStyle = 'rgb(255 255 128)';
      pen.fillText('НЕТ', -wide / 2 + lead, 0);
    });
    // Лампочки бегут по стрелке над вывеской
    for (let at = 0; at < 15; at++) {
      const angle = Math.PI * (0.98 - at * 0.052);
      pen.fillStyle = `rgb(255 ${40 + (at % 3) * 70} 64)`;
      pen.beginPath();
      pen.arc(m + 6 + Math.cos(angle) * 58, 146 + Math.sin(angle) * 30, 1.5, 0, Math.PI * 2);
      pen.fill();
    }
  });
  return sheet;
}
