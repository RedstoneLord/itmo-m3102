import { easel, type Point } from './easel';

/**
 * Рисунки вида «Аниме». Полоса 0 — объём: кучевое облако, дальняя гряда и крона сложены из шаров, красный и зелёный — куда смотрит бок,
 * синий — своё у каждого шара; свет кладёт видеокарта (anime.ts), поэтому утро и закат у них настоящие. Полоса 1 — цвет станции,
 * поезда и ствола, 2 — огни: красный — яркость, зелёный — своё число окна, синий — где краска берётся от акцента.
 */
export const CEL = { width: 1160, height: 430, strips: 3 };
export const TOWER = { at: 0, width: 640, height: 430 };
export const BANK = { at: 646, width: 510, height: 128 };
export const CROWN = { at: 660, y: 138, width: 490, height: 288 };
export const TRAIN = { at: 4, car: 156, width: 468, height: 56 };
export const STOP = { at: 480, width: 250, height: 112 };
export const TRUNK = { at: 740, width: 260, height: 300, root: 150 };

type Ball = [x: number, y: number, r: number];

const TOWER_BALLS: Ball[] = [
  [352, 318, 58],
  [300, 292, 52],
  [402, 284, 54],
  [262, 226, 62],
  [342, 236, 82],
  [428, 212, 66],
  [196, 140, 62],
  [276, 146, 80],
  [372, 140, 88],
  [462, 122, 70],
  [92, 58, 50],
  [166, 62, 66],
  [252, 56, 78],
  [350, 48, 86],
  [446, 48, 78],
  [532, 46, 58],
  [586, 22, 38],
  [44, 22, 34],
];
const BANK_BALLS: Ball[] = [
  [70, 44, 30],
  [180, 66, 38],
  [318, 52, 34],
  [430, 70, 36],
  [20, 18, 26],
  [64, 20, 34],
  [122, 22, 36],
  [176, 26, 42],
  [236, 20, 38],
  [296, 20, 38],
  [352, 20, 36],
  [410, 24, 42],
  [468, 20, 36],
  [500, 14, 26],
];
const CROWN_BALLS: Ball[] = [
  [168, 206, 52],
  [252, 226, 50],
  [334, 206, 52],
  [92, 150, 50],
  [408, 156, 50],
  [176, 148, 62],
  [270, 160, 70],
  [348, 142, 58],
  [50, 92, 34],
  [446, 98, 34],
  [118, 90, 46],
  [214, 88, 48],
  [312, 84, 46],
  [388, 88, 44],
];

/** Груда шаров: на большом — поменьше, на них — мелочь. Бок мелкого помнит, на каком большом он сидит, — иначе груда рассыпается на горошины */
function heap(
  balls: Ball[],
  width: number,
  height: number,
  small: { from: number; turn: number; count: number; tiny: number },
  random: () => number,
) {
  const sheet = Object.assign(document.createElement('canvas'), { width, height });
  const pen = sheet.getContext('2d')!;
  const picture = pen.createImageData(width, height);
  const { data } = picture;
  const between = (low: number, high: number) => low + (high - low) * random();
  // Сотни шаров по тысячам точек: без функций внутри цикла, иначе на телефоне главная замрёт на полсекунды
  const ball = ([x, y, r]: Ball, [leanX, leanY]: Point, own: number, tone: number) => {
    const soft = 1.3 / r;
    const blue = tone * 255;
    for (let v = Math.max(0, Math.ceil(y - r)), top = Math.min(height - 1, y + r); v <= top; v++) {
      const dy = (v - y) / r;
      const half = r * Math.sqrt(Math.max(0, 1 - dy * dy));
      const green = 127.5 + 125 * (leanY + dy * own);
      const end = Math.min(width - 1, x + half);
      let u = Math.max(0, Math.ceil(x - half));
      for (let at = ((height - 1 - v) * width + u) * 4; u <= end; u++, at += 4) {
        const dx = (u - x) / r;
        const red = 127.5 + 125 * (leanX + dx * own);
        const far = dx * dx + dy * dy;
        const cover = far < 0.5 ? 1 : Math.min(1, (1 - Math.sqrt(far)) / soft);
        const under = cover < 1 ? (data[at + 3]! / 255) * (1 - cover) : 0;
        const all = cover + under;
        if (all <= 0) continue;
        data[at] = (red * cover + data[at]! * under) / all;
        data[at + 1] = (green * cover + data[at + 1]! * under) / all;
        data[at + 2] = (blue * cover + data[at + 2]! * under) / all;
        data[at + 3] = all * 255;
      }
    }
  };
  /** Шары поменьше по краю большого, верхние — позади нижних */
  const around = ([x, y, r]: Ball, count: number, low: number, high: number) =>
    Array.from({ length: count }, (): { spot: Ball; side: Point } => {
      const angle = small.from + random() * small.turn;
      const away = between(0.5, 0.96);
      const side: Point = [Math.cos(angle) * away, Math.sin(angle) * away];
      return { spot: [x + side[0] * r, y + side[1] * r, r * between(low, high)], side };
    }).sort((a, b) => b.spot[1] - a.spot[1]);
  for (const big of balls) {
    const tone = between(0.36, 0.64);
    ball(big, [0, 0], 0.96, tone);
    for (const { spot, side } of around(big, small.count, 0.2, 0.44)) {
      const lean: Point = [side[0] * 0.6, side[1] * 0.6];
      const own = tone + between(-0.1, 0.1);
      ball(spot, lean, 0.4, own);
      for (const bit of around(spot, small.tiny, 0.22, 0.46))
        ball(bit.spot, [lean[0] + bit.side[0] * 0.24, lean[1] + bit.side[1] * 0.24], 0.2, own + between(-0.08, 0.08));
    }
  }
  pen.putImageData(picture, 0, 0);
  return sheet;
}

export function drawCel(): HTMLCanvasElement {
  const scale = 2;
  const { sheet, pen, random, strip, on, between, pick, box, shape, disc, plate, stroke, line, word } = easel(CEL, scale, 71);
  const place = (picture: HTMLCanvasElement, x: number, y: number) => {
    pen.save();
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(picture, x, CEL.strips * CEL.height - y - picture.height);
    pen.restore();
  };
  const up = { from: -0.12 * Math.PI, turn: 1.24 * Math.PI };
  place(heap(TOWER_BALLS, TOWER.width, TOWER.height, { ...up, count: 17, tiny: 6 }, random), TOWER.at, 0);
  place(heap(BANK_BALLS, BANK.width, BANK.height, { ...up, count: 11, tiny: 4 }, random), BANK.at, 0);
  place(heap(CROWN_BALLS, CROWN.width, CROWN.height, { from: 0, turn: 2 * Math.PI, count: 34, tiny: 9 }, random), CROWN.at, CROWN.y);

  strip(1);
  const lit = (power: number) => `rgb(${Math.round(power * 255)} ${Math.round(60 + random() * 195)} 0)`;
  /** Краска акцента: в полосе цвета — серое, в полосе огней — синее */
  const dyed = (x: number, y: number, w: number, h: number, power = 0) => {
    box('#c8c8c8', x, y, w, h);
    on(2, () => box(`rgb(${power * 255} 0 255)`, x, y, w, h));
  };
  /** Окно вагона: внутри светло, у некоторых — головы пассажиров */
  const pane = (x: number, y: number, w: number, h: number, head = false) => {
    const glow = lit(between(0.82, 1));
    plate('#33496b', x, y, w, h, 1.6);
    shape('#5d7ea6', [x + w * 0.5, y + h], [x + w * 0.85, y + h], [x + w * 0.45, y], [x + w * 0.1, y]);
    on(2, () => {
      plate(glow, x, y, w, h, 1.6);
      if (!head) return;
      const at = x + w * between(0.35, 0.65);
      disc('#200000', at, y + 4.4, 2.1);
      plate('#200000', at - 3.2, y, 6.4, 3, 1.4);
    });
  };

  // Электричка: три вагона, кабины по краям
  for (let car = 0; car < 3; car++) {
    const x = TRAIN.at + car * TRAIN.car;
    const w = TRAIN.car - 3;
    const [first, last] = [car === 0, car === 2];
    for (const at of [22, 40, w - 40, w - 22]) disc('#232735', x + at, 4, 4);
    box('#2f3546', x + 12, 4, w - 24, 4);
    pen.save();
    pen.beginPath();
    pen.roundRect(x, 7, w, 38, [first ? 5 : 1.5, last ? 5 : 1.5, last ? 12 : 3, first ? 12 : 3]);
    pen.fillStyle = '#f2efe6';
    pen.fill();
    pen.clip();
    box('#d9d6d0', x, 7, w, 3.4);
    box('#b9c4d2', x, 41, w, 5);
    dyed(x, 12, w, 4.6);
    dyed(x, 18, w, 1);
    pen.restore();
    const cab = 17;
    if (first || last) {
      // Лобовое стекло сбоку и фара
      const side = first ? 1 : -1;
      const nose = first ? x : x + w;
      shape('#2a3b58', [nose + side * 1, 24], [nose + side * 11, 24], [nose + side * 11, 38], [nose + side * 5, 38]);
      disc('#fff6d8', nose + side * 2.6, 19.5, 1.7);
      on(2, () => disc('#ff0000', nose + side * 2.6, 19.5, 2));
    }
    for (let at = first ? cab : 6; at < w - (last ? cab : 6) - 26; at += 34) {
      line('#c9c6c0', 0.7, [x + at, 9], [x + at, 40]);
      line('#c9c6c0', 0.7, [x + at + 12, 9], [x + at + 12, 40]);
      line('#d8d5cf', 0.5, [x + at + 6, 9], [x + at + 6, 40]);
      pane(x + at + 1.2, 23, 4.2, 14);
      pane(x + at + 6.6, 23, 4.2, 14);
      pane(x + at + 15, 23.5, 15.5, 13, random() < 0.6);
    }
    box('#8f9bad', x + 30, 45, 34, 3);
    box('#8f9bad', x + 92, 45, 26, 2.4);
    if (car === 1) line('#4b556b', 0.9, [x + 70, 45], [x + 78, 50], [x + 70, 55], [x + 86, 55]);
    if (!last) box('#3a4156', x + w, 9, 3, 30);
  }

  // Станция посреди воды: настил на сваях, навес со скамейкой, табличка, часы
  const x = STOP.at;
  for (let at = 10; at < STOP.width; at += 23) box('#6d7488', x + at, 0, 4, 12);
  box('#8d95a8', x + 2, 10, STOP.width - 4, 8);
  box('#c9cdd8', x, 17, STOP.width, 4);
  box('#f0b93c', x + 2, 18.6, STOP.width - 4, 1.4);
  const post = (at: number, top: number, w = 2.6) => box('#5b6480', x + at, 21, w, top - 21);
  post(24, 84);
  post(92, 84);
  post(58, 84, 2);
  // Задняя стенка навеса и расписание на ней
  box('#cfd8e4', x + 27, 40, 62, 36);
  box('#e9eef5', x + 27, 60, 62, 16);
  plate('#fdfcf7', x + 33, 47, 16, 20, 1);
  for (let row = 0; row < 5; row++) box('#8d95a8', x + 35, 50 + row * 3.2, between(6, 12), 1);
  plate('#e78a96', x + 66, 48, 14, 18, 1);
  disc('#fff2c8', x + 73, 58, 4);
  box('#7a5a48', x + 32, 33, 52, 3);
  box('#8d6a55', x + 32, 38, 52, 2);
  for (const at of [36, 78]) box('#5b6480', x + at, 21, 2, 12);
  // Кошка на скамейке ждёт свой поезд
  disc('#3a3440', x + 74, 40.4, 4.4, 4.8);
  disc('#3a3440', x + 70.6, 46.6, 3.2);
  shape('#3a3440', [x + 68, 48], [x + 68.4, 52], [x + 70.8, 49.4]);
  shape('#3a3440', [x + 70.8, 49.4], [x + 73.2, 51.6], [x + 73.2, 47.6]);
  stroke('#3a3440', 1.8, () => pen.arc(x + 80, 39, 3.6, Math.PI * 0.9, Math.PI * 2.1));
  shape('#46506e', [x + 14, 84], [x + 104, 84], [x + 98, 94], [x + 20, 94]);
  box('#2f3751', x + 12, 82, 94, 3);
  dyed(x + 14, 84.6, 90, 1.8);
  on(2, () => {
    box('#ff3000', x + 30, 79.6, 56, 2);
    box('rgb(120 0 0)', x + 27, 40, 62, 36);
    plate('rgb(200 0 0)', x + 33, 47, 16, 20, 1);
    box('#000', x + 32, 33, 52, 7);
    disc('#000', x + 74, 40.4, 4.4, 4.8);
    disc('#000', x + 70.6, 46.6, 3.2);
  });
  // Табличка: своя станция крупно, соседние — по сторонам полоски
  post(136, 66);
  post(206, 66);
  plate('#5b6480', x + 128, 40, 90, 37, 2.4);
  plate('#fbfbf8', x + 129.4, 41.4, 87.2, 34.2, 1.6);
  dyed(x + 129.4, 50, 87.2, 4.6, 0.35);
  shape('#fff', [x + 137, 52.3], [x + 142, 54.2], [x + 142, 50.4]);
  word('#1d2438', 'Кронва', x + 173, 60, 13.5);
  word('#3b445e', 'Ломо', x + 146, 43.6, 5.6);
  word('#3b445e', 'Чайка', x + 200, 43.6, 5.6);
  on(2, () => {
    box('rgb(210 0 0)', x + 129.4, 54.6, 87.2, 21);
    box('rgb(210 0 0)', x + 129.4, 41.4, 87.2, 8.6);
  });
  // Фонарь платформы и часы
  post(236, 100, 2);
  line('#5b6480', 1.6, [x + 237, 99], [x + 226, 102]);
  plate('#fff4d0', x + 219, 99.4, 9, 2.8, 1.2);
  on(2, () => plate('#ff4000', x + 219, 99.4, 9, 2.8, 1.2));

  // Ствол: из земли — корнями, выше — вилкой, ветки уходят в крону
  const root = TRUNK.at + TRUNK.root;
  const bough = (width: number, ...points: Point[]) => {
    for (let at = 0; at + 1 < points.length; at++) {
      const [a, b] = [points[at]!, points[at + 1]!];
      const thick = (step: number) => Math.max(1, width * (1 - (0.75 * step) / (points.length - 1)));
      for (let k = 0; k <= 12; k++) {
        const t = k / 12;
        const r = (thick(at) + (thick(at + 1) - thick(at)) * t) / 2;
        const spot: Point = [root + a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        disc('#43303a', ...spot, r);
        disc('#6b4d50', spot[0] - r * 0.28, spot[1], r * 0.66);
      }
    }
  };
  shape('#43303a', [root - 30, -2], [root - 11, 26], [root + 12, 26], [root + 34, -2]);
  bough(27, [0, 10], [-5, 58], [4, 104], [-6, 150], [-24, 200], [-38, 262]);
  bough(16, [2, 100], [34, 142], [62, 176], [96, 206]);
  bough(12, [-4, 128], [-44, 160], [-82, 178], [-118, 204]);
  bough(9, [-14, 176], [10, 214], [16, 258]);
  bough(6, [-60, 168], [-88, 160], [-116, 168]);
  bough(6, [48, 158], [78, 158], [100, 172]);
  for (let at = 0; at < 26; at++) {
    const y = between(12, 140);
    stroke(pick(['#8a6563', '#2f2029']), 0.8, () => {
      pen.moveTo(root - 9 + random() * 14, y);
      pen.lineTo(root - 8 + random() * 14, y + between(5, 14));
    });
  }
  return sheet;
}
