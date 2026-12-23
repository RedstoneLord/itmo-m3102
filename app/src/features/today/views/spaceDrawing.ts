import { SIGN_FONT } from '../cityDrawing';

/**
 * Лунная база для вида «Космос»: ракета и городок с куполами. Две полосы — цвет и огни (красный — яркость, зелёный — своё число окна,
 * синий — деталь в цвете акцента). Освещает и зажигает их видеокарта (space.ts).
 */
export const BASE = { width: 640, height: 170, strips: 2 };
/** Ракета — в начале рисунка, городок — дальше */
export const ROCKET = 80;
const SCALE = 3;

export function drawBase(): HTMLCanvasElement {
  const { width, height, strips } = BASE;
  const sheet = Object.assign(document.createElement('canvas'), { width: width * SCALE, height: height * strips * SCALE });
  const pen = sheet.getContext('2d')!;
  let state = 17;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const strip = (light: boolean) => pen.setTransform(SCALE, 0, 0, -SCALE, 0, (strips - (light ? 1 : 0)) * height * SCALE);
  strip(false);

  const box = (x: number, y: number, w: number, h: number, color: string | CanvasGradient) => {
    pen.fillStyle = color;
    pen.fillRect(x, y, w, h);
  };
  const shape = (color: string | CanvasGradient, ...points: [number, number][]) => {
    pen.fillStyle = color;
    pen.beginPath();
    for (const [x, y] of points) pen.lineTo(x, y);
    pen.closePath();
    pen.fill();
  };
  const disc = (x: number, y: number, r: number, color: string | CanvasGradient, from = 0, to = Math.PI * 2) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.arc(x, y, r, from, to);
    pen.fill();
  };
  const stroke = (color: string, w: number, path: () => void) => {
    pen.strokeStyle = color;
    pen.lineWidth = w;
    pen.beginPath();
    path();
    pen.stroke();
  };
  /** Круглый бок: светлый слева, в тень справа */
  const round = (x: number, w: number, light: string, mid: string, dark: string) => {
    const fill = pen.createLinearGradient(x, 0, x + w, 0);
    fill.addColorStop(0, mid);
    fill.addColorStop(0.28, light);
    fill.addColorStop(0.62, mid);
    fill.addColorStop(1, dark);
    return fill;
  };
  const METAL = ['#f4f5fa', '#c3c7d6', '#6c7188'] as const;
  /** Огонь: power — яркость, accent — в цвете сайта */
  const glow = (draw: () => void) => {
    strip(true);
    draw();
    strip(false);
  };
  const lit = (power: number, accent = false) =>
    `rgb(${Math.round(power * 255)} ${Math.round((Math.floor(random() * 24) / 24) * 255)} ${accent ? 255 : 0})`;
  const pane = (x: number, y: number, w: number, h: number, power = 0.6 + random() * 0.4) => {
    box(x - 0.8, y - 0.8, w + 1.6, h + 1.6, '#8d92a6');
    box(x, y, w, h, '#1d2440');
    shape('rgb(190 210 245 / 0.35)', [x, y + h], [x + w * 0.6, y + h], [x, y + h * 0.3]);
    const color = lit(power);
    glow(() => box(x, y, w, h, color));
  };
  const port = (x: number, y: number, r: number) => {
    disc(x, y, r + 1.1, '#8d92a6');
    disc(x, y, r, '#1d2440');
    const color = lit(0.95);
    glow(() => disc(x, y, r, color));
  };

  // ---------- Ракета: корпус-сигара, стабилизаторы, иллюминатор
  const x = 40;
  shape('#8b2c22', [x - 25, 0], [x - 23, 24], [x - 9, 50], [x - 8, 16]);
  shape('#d9482f', [x - 25, 0], [x - 23, 24], [x - 14, 41], [x - 16, 12]);
  shape('#8b2c22', [x + 25, 0], [x + 23, 24], [x + 9, 50], [x + 8, 16]);
  box(x - 6, 7, 12, 8, round(x - 6, 12, '#8d92a6', '#5b6076', '#2c3044'));
  pen.fillStyle = round(x - 14, 28, ...METAL);
  pen.beginPath();
  pen.moveTo(x - 9, 14);
  pen.bezierCurveTo(x - 18, 48, x - 16, 92, x, 132);
  pen.bezierCurveTo(x + 16, 92, x + 18, 48, x + 9, 14);
  pen.fill();
  pen.save();
  pen.clip();
  box(x - 20, 100, 40, 40, round(x - 14, 28, '#f0694a', '#d9482f', '#7e251b'));
  box(x - 20, 98.4, 40, 1.6, '#5b6076');
  box(x - 20, 14, 40, 9, round(x - 14, 28, '#f0694a', '#d9482f', '#7e251b'));
  for (const y of [36, 60, 84]) box(x - 20, y, 40, 0.6, 'rgb(40 44 70 / 0.35)');
  pen.restore();
  port(x, 76, 5.2);
  port(x, 54, 3.2);
  shape('#b13a28', [x - 2.4, 0], [x - 2.4, 38], [x, 44], [x + 2.4, 38], [x + 2.4, 0]);
  glow(() => box(x - 0.8, 131, 1.6, 2, 'rgb(255 0 0)'));

  // ---------- Городок. Мачты, тарелка, купола, жилой корпус, солнечные панели
  const o = ROCKET;
  // Радиотелескоп
  const dish = (cx: number, y: number, r: number, turn: number) => {
    shape('#6c7188', [cx - 7, 0], [cx - 1.6, y], [cx + 1.6, y], [cx + 7, 0]);
    stroke('#aeb3c6', 0.8, () => {
      pen.moveTo(cx - 6, 4);
      pen.lineTo(cx + 3, y * 0.6);
      pen.moveTo(cx + 6, 4);
      pen.lineTo(cx - 3, y * 0.6);
    });
    pen.save();
    pen.translate(cx, y);
    pen.rotate(turn);
    const fill = pen.createLinearGradient(-r, 0, r, 0);
    fill.addColorStop(0, '#f1f3f9');
    fill.addColorStop(0.55, '#b5bacd');
    fill.addColorStop(1, '#73788f');
    pen.fillStyle = fill;
    pen.beginPath();
    pen.moveTo(-r, r * 0.42);
    pen.quadraticCurveTo(0, -r * 0.5, r, r * 0.42);
    pen.ellipse(0, r * 0.42, r, r * 0.16, 0, 0, Math.PI, true);
    pen.fill();
    pen.fillStyle = '#7f849b';
    pen.beginPath();
    pen.ellipse(0, r * 0.42, r, r * 0.16, 0, 0, Math.PI * 2);
    pen.fill();
    stroke('#d5d9e6', 0.7, () => {
      pen.moveTo(-r * 0.7, r * 0.4);
      pen.lineTo(0, r * 1.05);
      pen.lineTo(r * 0.7, r * 0.4);
    });
    disc(0, r * 1.05, 1.7, '#eef0f7');
    pen.restore();
    const tip = [cx - Math.sin(turn) * r * 1.05, y + Math.cos(turn) * r * 1.05] as const;
    glow(() => disc(tip[0], tip[1], 1.6, 'rgb(255 0 0)'));
  };
  dish(o + 338, 40, 27, 0.55);

  // Большой купол — сад: внутри деревья, сверху стекло в треугольниках
  const garden = (cx: number, r: number) => {
    const sky = pen.createRadialGradient(cx, 0, 4, cx, 0, r);
    sky.addColorStop(0, '#3d6f72');
    sky.addColorStop(0.7, '#2a4a66');
    sky.addColorStop(1, '#46679a');
    disc(cx, 6, r, sky, 0, Math.PI);
    pen.save();
    pen.beginPath();
    pen.arc(cx, 6, r - 1, 0, Math.PI);
    pen.clip();
    for (let at = -r + 7; at < r - 4; at += 6.4) {
      const tall = (0.42 + random() * 0.4) * Math.sqrt(r * r - at * at) * 0.95;
      const green = ['#2f6b45', '#3f8a4c', '#5aa352', '#2a5d4b'][Math.floor(random() * 4)]!;
      box(cx + at - 0.6, 6, 1.2, tall * 0.6, '#5a4030');
      if (random() < 0.4) shape(green, [cx + at - 5, 6 + tall * 0.25], [cx + at, 6 + tall], [cx + at + 5, 6 + tall * 0.25]);
      else for (let leaf = 0; leaf < 5; leaf++) disc(cx + at + (random() - 0.5) * 8, 6 + tall * (0.55 + random() * 0.4), 3 + random() * 2.6, green);
    }
    pen.restore();
    glow(() => {
      const warm = pen.createRadialGradient(cx, 6, 2, cx, 6, r);
      warm.addColorStop(0, 'rgb(255 20 128)');
      warm.addColorStop(0.6, 'rgb(200 20 128)');
      warm.addColorStop(1, 'rgb(120 20 128)');
      disc(cx, 6, r - 1, warm, 0, Math.PI);
    });
    const rib = (light: boolean) => {
      stroke(light ? 'rgb(60 20 128)' : 'rgb(226 236 255 / 0.85)', light ? 0.5 : 0.75, () => {
        const ring = [0, 0.36, 0.7, 1.02, 1.3].map((angle) => ({ y: 6 + Math.sin(angle) * r, w: Math.cos(angle) * r }));
        for (const { y, w } of ring) {
          pen.moveTo(cx - w, y);
          pen.lineTo(cx + w, y);
        }
        for (let level = 0; level < ring.length - 1; level++) {
          const count = 5 - level;
          const [low, high] = [ring[level]!, ring[level + 1]!];
          const spot = (w: number, k: number) => cx + Math.sin((k - 0.5) * Math.PI) * w;
          for (let at = 0; at < count; at++) {
            pen.moveTo(spot(low.w, at / count), low.y);
            pen.lineTo(spot(high.w, (at + 0.5) / count), high.y);
            pen.lineTo(spot(low.w, (at + 1) / count), low.y);
          }
        }
      });
    };
    rib(false);
    stroke('rgb(238 243 255)', 1.3, () => pen.arc(cx, 6, r, 0, Math.PI));
    pen.save();
    pen.globalAlpha = 0.3;
    pen.fillStyle = '#fff';
    pen.beginPath();
    pen.arc(cx, 6, r - 3, Math.PI * 0.6, Math.PI * 0.86);
    pen.arc(cx + 3, 6, r - 11, Math.PI * 0.86, Math.PI * 0.6, true);
    pen.fill();
    pen.restore();
    box(cx - r - 3, 0, r * 2 + 6, 7, round(cx - r, r * 2, ...METAL));
    for (let at = cx - r + 4; at < cx + r - 4; at += 9) pane(at, 2, 4.6, 2.6);
  };
  garden(o + 62, 56);

  // Переход-труба
  const tube = (from: number, to: number) => {
    const fill = pen.createLinearGradient(0, 0, 0, 13);
    fill.addColorStop(0, '#5d6279');
    fill.addColorStop(0.6, '#c3c7d6');
    fill.addColorStop(1, '#f1f3f9');
    box(from, 2, to - from, 11, fill);
    for (let at = from + 5; at < to - 3; at += 8.4) port(at, 8, 1.7);
  };
  tube(o + 118, o + 154);

  // Жилой корпус: три этажа окон, вывеска, на крыше антенны
  const hall = o + 152;
  box(hall, 0, 92, 40, round(hall, 92, '#eceef6', '#c5c9d8', '#7c819a'));
  box(hall - 2, 38, 96, 3.2, '#8d92a6');
  box(hall + 20, 41, 52, 15, round(hall + 20, 52, '#eceef6', '#c5c9d8', '#7c819a'));
  box(hall + 18, 55, 56, 2.4, '#8d92a6');
  for (const y of [5, 16]) for (let at = hall + 5; at < hall + 88; at += 7.6) pane(at, y, 4.4, 5.4, random() < 0.75 ? 0.6 + random() * 0.4 : 0.08);
  for (let at = hall + 25; at < hall + 68; at += 7) pane(at, 45, 4, 6, random() < 0.8 ? 0.9 : 0.1);
  for (const [at, tall] of [
    [hall + 30, 22],
    [hall + 62, 34],
  ] as const) {
    box(at, 57, 1, tall, '#aeb3c6');
    box(at - 3, 57 + tall * 0.7, 7, 0.7, '#aeb3c6');
    glow(() => disc(at + 0.5, 57 + tall, 1.5, 'rgb(255 0 0)'));
  }
  for (const light of [false, true]) {
    strip(light);
    pen.save();
    pen.translate(hall + 46, 27.6);
    pen.scale(1, -1);
    pen.font = SIGN_FONT.replace('7px', '9.5px') + ', sans-serif';
    pen.textAlign = 'center';
    pen.fillStyle = light ? 'rgb(255 0 255)' : '#39406a';
    pen.fillText('ИТМО', 0, 0);
    pen.restore();
  }
  strip(false);

  // Обсерватория: купол со щелью и телескопом
  const eye = o + 276;
  tube(hall + 90, eye - 18);
  box(eye - 20, 0, 40, 18, round(eye - 20, 40, ...METAL));
  for (const at of [-14, -5, 4, 13]) pane(eye + at - 1.8, 6, 3.6, 5.6);
  disc(eye, 18, 20, round(eye - 20, 40, '#ffffff', '#ccd0de', '#777c94'), 0, Math.PI);
  pen.save();
  pen.translate(eye, 18);
  pen.rotate(-0.5);
  box(-3.4, 4, 6.8, 17.4, '#1d2440');
  box(-2.2, 12, 4.4, 17, round(-2.2, 4.4, '#f4f5fa', '#aeb3c6', '#5d6279'));
  glow(() => {
    pen.translate(eye, 18);
    pen.rotate(-0.5);
    box(-3.4, 4, 6.8, 8, 'rgb(190 120 0)');
  });
  pen.restore();
  strip(false);
  stroke('rgb(255 255 255 / 0.6)', 0.7, () => pen.arc(eye, 18, 20, 0, Math.PI));

  // Солнечные панели
  for (const at of [o + 384, o + 414, o + 444]) {
    box(at + 11, 0, 1.4, 16, '#8d92a6');
    shape('#c9cddb', [at - 1, 7], [at + 8, 31], [at + 28, 31], [at + 19, 7]);
    shape('#22356f', [at + 0.6, 8.2], [at + 8.8, 29.8], [at + 26.4, 29.8], [at + 18.2, 8.2]);
    stroke('rgb(150 180 240 / 0.75)', 0.5, () => {
      for (let line = 1; line < 5; line++) {
        pen.moveTo(at + 0.6 + line * 3.5, 8.2);
        pen.lineTo(at + 8.8 + line * 3.5, 29.8);
      }
      for (let line = 1; line < 4; line++) {
        pen.moveTo(at + 0.6 + line * 2.05, 8.2 + line * 5.4);
        pen.lineTo(at + 18.2 + line * 2.05, 8.2 + line * 5.4);
      }
    });
  }
  // Флаг: на Луне ветра нет, поэтому ткань держит перекладина
  const flag = BASE.width - 62;
  box(flag, 0, 1.6, 66, round(flag, 1.6, ...METAL));
  box(flag, 63.6, 48, 1.2, '#c3c7d6');
  const cloth = pen.createLinearGradient(flag, 0, flag + 48, 0);
  for (const [at, color] of [
    [0, '#1d49c9'],
    [0.22, '#2f63f0'],
    [0.42, '#1b44bd'],
    [0.7, '#3168f5'],
    [1, '#1a40b4'],
  ] as const)
    cloth.addColorStop(at, color);
  shape(cloth, [flag + 1.6, 63.6], [flag + 47, 63.6], [flag + 46, 50], [flag + 47.4, 34], [flag + 24, 35.4], [flag + 1.6, 34]);
  pen.save();
  pen.translate(flag + 24.6, 45.4);
  pen.scale(1, -1);
  pen.textAlign = 'center';
  pen.fillStyle = '#ffffff';
  pen.font = SIGN_FONT.replace('7px', '11.4px') + ', sans-serif';
  pen.fillText('ИТМО', 0, 0);
  pen.restore();
  return sheet;
}
