import { easel, type Point } from './easel';

/**
 * Рисунки вида «Стимпанк»: заводы, часовая башня, поезд и дирижабль. Полоса 0 — цвет, 1 — огни (красный — яркость, зелёный — своё число
 * окна, синий — печь: она горит и днём). Шестерни, стрелки и пар рисует видеокарта (steam.ts).
 */
export const WORKS = { width: 1200, height: 352, strips: 2 };
/** Заводской ряд повторяется через столько px; дальше в той же полосе — башня, поезд и над ним дирижабль */
export const ROW = 700;
export const TOWER = { at: 704, width: 150, dial: 222, dialR: 31, works: 128, worksR: 25 };
export const TRAIN = { at: 860, width: 336, height: 52, stack: 319 };
export const SHIP = { at: 860, y: 70, width: 330, height: 150 };
/** Дымовые трубы заводов: x и верх */
export const STACKS: Point[] = [
  [96, 226],
  [222, 176],
  [412, 252],
  [452, 214],
  [604, 196],
];

const BRICK = ['#a55a3c', '#8d4a35', '#b8714a', '#7c4436'];
const COPPER = ['#f0b37a', '#c47a3f', '#7a4223', '#4a2616'] as const;
const BRASS = ['#ffe3a1', '#dca648', '#98672a', '#5a3a18'] as const;
const PATINA = ['#9fd0b8', '#5f9f8b', '#366b60', '#21453f'] as const;
const IRON = ['#6d6670', '#453f49', '#2a262e', '#19161c'] as const;

export function drawWorks(): HTMLCanvasElement {
  const { sheet, pen, random, strip, on, between, pick, box, shape, disc, plate, stroke, line, word, blend } = easel(WORKS, 3, 53);
  type Metal = readonly string[];
  /** Круглый бок: блик слева, тень справа */
  const barrel = (metal: Metal, x: number, w: number) => blend([x, 0], [x + w, 0], metal[2]!, metal[0]!, metal[1]!, metal[2]!, metal[3]!);
  /** То же лёжа */
  const lying = (metal: Metal, y: number, h: number) => blend([0, y + h], [0, y], metal[1]!, metal[0]!, metal[1]!, metal[2]!, metal[3]!);
  const lit = (power = between(0.6, 1), fire = 0) => `rgb(${Math.round(power * 255)} ${Math.round(random() * 255)} ${fire})`;
  const shade = (x: number, y: number, w: number, h: number, power: number) => box(`rgb(28 12 18 / ${power})`, x, y, w, h);

  const bricks = (x: number, y: number, w: number, h: number, color: string) => {
    box(color, x, y, w, h);
    for (let up = 3; up < h; up += 3.2) box('rgb(40 14 14 / 0.17)', x, y + up, w, 0.45);
    for (let at = 0; at < (w * h) / 90; at++)
      box(`rgb(${random() < 0.5 ? '255 210 170' : '40 10 10'} / 0.13)`, x + random() * (w - 6), y + Math.floor((random() * h) / 3.2) * 3.2, 5, 2.7);
    shade(x + w * 0.8, y, w * 0.2, h, 0.16);
  };
  /** Арочное окно цеха: переплёт, наличник */
  const arch = (x: number, y: number, w: number, h: number, share = 0.7, fire = 0) => {
    const form = (grow: number) => {
      pen.moveTo(x - grow, y - grow);
      pen.lineTo(x - grow, y + h - w / 2);
      pen.arc(x + w / 2, y + h - w / 2, w / 2 + grow, Math.PI, 0, true);
      pen.lineTo(x + w + grow, y - grow);
    };
    pen.fillStyle = '#e0b98c';
    pen.beginPath();
    form(1.5);
    pen.fill();
    pen.fillStyle = fire ? '#4a1a10' : '#2b3038';
    pen.beginPath();
    form(0);
    pen.fill();
    if (fire || random() < share) {
      const ink = lit(fire ? 1 : undefined, fire);
      on(1, () => {
        pen.fillStyle = ink;
        pen.beginPath();
        form(0);
        pen.fill();
      });
    }
    for (const which of [0, 1])
      on(which, () => {
        pen.globalCompositeOperation = which ? 'destination-out' : 'source-over';
        for (let at = 1; at < 3; at++) box('#3a2620', x + (w * at) / 3 - 0.4, y, 0.8, h - 1);
        for (let up = 5; up < h - 3; up += 5) box('#3a2620', x, y + up, w, 0.7);
        pen.globalCompositeOperation = 'source-over';
      });
  };
  const rivets = (from: Point, to: Point, step = 4) => {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    for (let at = 0; at <= long; at += step)
      disc('rgb(255 232 190 / 0.75)', from[0] + ((to[0] - from[0]) * at) / long, from[1] + ((to[1] - from[1]) * at) / long, 0.55);
  };
  /** Труба завода: кирпич, медные обручи, раструб */
  const chimney = (x: number, top: number, w: number, metal?: Metal) => {
    const slim = w * 0.7;
    shape(
      metal ? barrel(metal, x - w / 2, w) : blend([x - w / 2, 0], [x + w / 2, 0], '#8d4a35', '#c07a54', '#8d4a35', '#4f2620'),
      [x - w / 2, 0],
      [x - slim / 2, top],
      [x + slim / 2, top],
      [x + w / 2, 0],
    );
    if (!metal) for (let y = 3; y < top; y += 3.2) box('rgb(40 14 14 / 0.16)', x - w / 2, y, w, 0.45);
    for (const k of [0.45, 0.68, 0.88]) {
      const wide = w + (slim - w) * k + 2;
      box(barrel(BRASS, x - wide / 2, wide), x - wide / 2, top * k, wide, 2.6);
    }
    shape(
      barrel(metal ?? COPPER, x - slim / 2 - 3, slim + 6),
      [x - slim / 2 - 0.5, top - 1],
      [x - slim / 2 - 3, top + 7],
      [x + slim / 2 + 3, top + 7],
      [x + slim / 2 + 0.5, top - 1],
    );
  };
  /** Газгольдер: бак в ферме, на крышке — клапан */
  const holder = (x: number, w: number, h: number, metal: Metal) => {
    box(barrel(metal, x, w), x, 0, w, h);
    pen.fillStyle = barrel(metal, x, w);
    pen.beginPath();
    pen.ellipse(x + w / 2, h, w / 2, w * 0.18, 0, 0, Math.PI);
    pen.fill();
    for (let y = 8; y < h; y += 15) {
      box('rgb(40 20 12 / 0.4)', x, y, w, 0.9);
      rivets([x + 3, y + 2.6], [x + w - 3, y + 2.6], 5);
    }
    for (const leg of [0, 0.33, 0.66, 1]) box(IRON[2], x + (w - 2) * leg, 0, 2, h + 10);
    box(IRON[1], x - 1, h + 8, w + 2, 2);
    box(barrel(BRASS, x + w / 2 - 3, 6), x + w / 2 - 3, h + w * 0.16, 6, 9);
  };
  /** Труба-змейка по стене: толстая линия с бликом и фланцами */
  const pipe = (metal: Metal, w: number, ...points: Point[]) => {
    line(metal[3]!, w + 1.2, ...points);
    line(metal[1]!, w, ...points);
    pen.save();
    pen.translate(-w * 0.16, w * 0.16);
    line(metal[0]!, w * 0.26, ...points);
    pen.restore();
    for (const [x, y] of points) {
      disc(metal[3]!, x, y, w * 0.95);
      disc(metal[1]!, x, y, w * 0.72);
      disc(metal[0]!, x - w * 0.16, y + w * 0.18, w * 0.26);
    }
  };
  const gauge = (x: number, y: number, r: number) => {
    disc(BRASS[3], x, y, r + 1.4);
    disc(BRASS[1], x, y, r + 0.7);
    disc('#f6ead0', x, y, r);
    line('#7a1f16', 0.8, [x, y], [x + r * 0.6, y + r * 0.4]);
  };
  /** Цех с пилообразной крышей */
  const hall = (x: number, w: number, h: number, teeth: number) => {
    const step = w / teeth;
    for (let at = 0; at < teeth; at++) {
      const from = x + at * step;
      shape('#4a4f56', [from, h], [from, h + 19], [from + step, h]);
      shape('#6d737a', [from, h + 19], [from + 2, h + 19], [from + step, h + 1.6], [from + step, h]);
      const ink = lit(0.75);
      box('#2b3038', from + 0.8, h + 1, 3.4, 15);
      on(1, () => box(ink, from + 0.8, h + 1, 3.4, 15));
    }
    bricks(x, 0, w, h, pick(BRICK));
    box('#e0b98c', x - 1.5, h - 2.4, w + 3, 3);
    box('#5a2e22', x, h - 4, w, 1.6);
    const many = Math.floor(w / 22);
    for (let at = 0; at < many; at++) arch(x + (w / many) * (at + 0.5) - 6.5, 8, 13, h - 20, 0.8, at % 4 === 1 ? 255 : 0);
  };

  // ---------- Заводской ряд
  strip(0);
  for (const [at, [x, top]] of STACKS.entries()) chimney(x, top - 7, [18, 15, 21, 15, 17][at]!, at === 1 ? PATINA : at === 3 ? COPPER : undefined);
  hall(4, 150, 74, 5);
  holder(162, 46, 92, PATINA);
  hall(214, 92, 104, 3);
  holder(316, 58, 64, COPPER);
  bricks(380, 0, 100, 128, BRICK[0]!);
  for (const y of [10, 48, 88]) for (const x of [388, 407, 443, 462]) arch(x, y, 11, 28, 0.75);
  shape(blend([380, 0], [480, 0], ...PATINA), [374, 128], [392, 156], [468, 156], [486, 128]);
  for (let x = 382; x < 482; x += 7) line('rgb(20 50 44 / 0.4)', 0.6, [x, 129], [430 + (x - 430) * 0.78, 155]);
  box(barrel(BRASS, 374, 112), 374, 126, 112, 3);
  // Застеклённая шестерня на фасаде — крутится (steam.ts)
  disc(BRASS[3], 430, 60, 13.4);
  disc('#2a1712', 430, 60, 11.6);
  holder(490, 40, 82, BRASS);
  hall(536, 160, 66, 5);
  pipe(COPPER, 5, [150, 98], [186, 112], [244, 122], [300, 118]);
  pipe(COPPER, 5.6, [340, 84], [340, 112], [384, 112]);
  pipe(BRASS, 4, [476, 74], [508, 104], [560, 104], [560, 80]);
  pipe(PATINA, 4.4, [30, 88], [30, 108], [92, 108]);
  gauge(340, 98, 5);
  gauge(560, 92, 4.4);
  // Кран
  box(IRON[2], 646, 84, 5, 90);
  for (let y = 86; y < 170; y += 9) line(IRON[1], 0.9, [646, y], [651, y + 9], [646, y + 9]);
  shape(IRON[2], [622, 170], [622, 175], [690, 181], [690, 178]);
  line(IRON[1], 1, [648, 194], [624, 175]);
  line(IRON[1], 1, [648, 194], [688, 181]);
  line(IRON[2], 0.8, [682, 180], [682, 132]);
  shape(BRASS[1], [676, 124], [676, 132], [688, 132], [688, 124]);

  // ---------- Часовая башня: кирпич, латунные рёбра, циферблат и окно с механизмом — дырами, их рисует видеокарта
  const mid = TOWER.at + TOWER.width / 2;
  const slab = (half: number, y: number, h: number) => bricks(mid - half, y, half * 2, h, '#9c5539');
  slab(46, 0, 78);
  slab(39, 78, 100);
  slab(43, 178, 88);
  for (const [half, from, to] of [
    [46, 0, 78],
    [39, 78, 178],
    [43, 178, 266],
  ] as const)
    for (const side of [-1, 1]) {
      const x = mid + side * half - 3.5;
      box(barrel(BRASS, x, 7), x, from, 7, to - from);
      rivets([x + 3.5, from + 5], [x + 3.5, to - 4], 8);
    }
  for (const [half, y] of [
    [50, 76],
    [44, 176],
    [48, 264],
  ] as const) {
    box(lying(BRASS, y, 6), mid - half, y, half * 2, 6);
    shade(mid - half + 3, y - 3, half * 2 - 6, 3, 0.4);
  }
  for (const x of [-27, 0, 27]) arch(mid + x - 7, 12, 14, 48, 1);
  for (const side of [-1, 1]) {
    pipe(COPPER, 4.4, [mid + side * 33, 84], [mid + side * 33, 166]);
    gauge(mid + side * 33, 128, 4.6);
  }
  for (const [y, r] of [
    [TOWER.works, TOWER.worksR],
    [TOWER.dial, TOWER.dialR],
  ] as const) {
    disc(BRASS[3], mid, y, r + 5.4);
    disc(blend([mid - r, y + r], [mid + r, y - r], ...BRASS), mid, y, r + 4.4);
    for (let at = 0; at < 24; at++)
      disc('#5a3a18', mid + Math.cos((at / 12) * Math.PI) * (r + 2.4), y + Math.sin((at / 12) * Math.PI) * (r + 2.4), 0.7);
    disc('#241512', mid, y, r);
  }
  // Крыша: медный купол с фонарём, на шпиле — флюгер-ёжик
  shape(barrel(PATINA, mid - 48, 96), [mid - 47, 270], [mid - 36, 284], [mid - 17, 292], [mid + 17, 292], [mid + 36, 284], [mid + 47, 270]);
  for (const x of [-30, -15, 0, 15, 30]) line('rgb(20 50 44 / 0.5)', 0.8, [mid + x * 1.4, 270], [mid + x * 0.55, 292]);
  box(barrel(BRASS, mid - 11, 22), mid - 11, 291, 22, 8);
  on(1, () => box(lit(1), mid - 8, 292, 16, 5.4));
  shape(barrel(PATINA, mid - 13, 26), [mid - 13, 299], [mid, 310], [mid + 13, 299]);
  line(BRASS[1], 1.3, [mid, 308], [mid, 319]);

  // Флюгер: под ёжиком — стрела по ветру
  line(BRASS[2], 1.3, [mid - 19, 321], [mid + 17, 321]);
  shape(BRASS[2], [mid + 15, 324.4], [mid + 24, 321], [mid + 15, 317.6]);
  shape(BRASS[2], [mid - 24, 325], [mid - 16, 321], [mid - 24, 317]);
  pen.save();
  pen.translate(mid - 19, 348);
  pen.scale(0.32, -0.32);
  pen.fillStyle = BRASS[2];
  pen.fill(
    new Path2D(
      'M12 62L5 52L14 47L7 37L19 35L15 23L28 25L28 12L40 18L44 5L54 14L61 3L68 14L78 6L81 19L92 14L92 28L102 27L104 42L117 59L110 67L92 76L30 76Z',
    ),
  );
  pen.restore();

  // ---------- Поезд: паровоз едет вправо, за ним тендер и вагоны
  const wheel = (x: number, r: number) => {
    disc('#1d1418', x, r, r);
    stroke('#b5452e', r * 0.24, () => pen.arc(x, r, r * 0.76, 0, 7));
    for (let at = 0; at < 6; at++)
      line('#b5452e', 0.7, [x, r], [x + Math.cos((at * Math.PI) / 3) * r * 0.74, r + Math.sin((at * Math.PI) / 3) * r * 0.74]);
    disc(BRASS[1], x, r, r * 0.2);
  };
  for (let car = 0; car < 3; car++) {
    const x = TRAIN.at + 4 + car * 76;
    plate('#5a2620', x, 9, 71, 22, 2);
    box('#7d362b', x, 19, 71, 11);
    box(BRASS[1], x, 18, 71, 0.9);
    shape('#3a3036', [x - 1.5, 30], [x + 5, 35], [x + 66, 35], [x + 72.5, 30]);
    for (let at = 0; at < 7; at++) {
      box('#2b3038', x + 4 + at * 9.4, 20.6, 6.4, 7);
      const ink = lit(0.95);
      on(1, () => box(ink, x + 4 + at * 9.4, 20.6, 6.4, 7));
    }
    for (const at of [9, 19, 52, 62]) wheel(x + at, 5);
    box('#1d1418', x + 71, 11, 5, 2);
  }
  const engine = TRAIN.at + 234;
  plate('#33262a', engine, 9, 22, 19, 1.5);
  shape('#17110f', [engine + 1, 28], [engine + 6, 33], [engine + 17, 32], [engine + 21, 28]);
  box('#33262a', engine + 26, 11, 20, 27);
  shape('#5a2620', [engine + 23, 38], [engine + 27, 42], [engine + 46, 42], [engine + 49, 38]);
  box('#2b3038', engine + 30, 25, 11, 9);
  on(1, () => box('rgb(255 40 255)', engine + 30, 25, 11, 9));
  box(lying(['#8d9a92', '#4c5c58', '#26302f', '#141a1a'], 14, 18), engine + 45, 14, 46, 18);
  for (const x of [50, 62, 74, 86]) box(BRASS[1], engine + x, 13.6, 1.3, 18.8);
  disc(blend([engine + 91, 32], [engine + 91, 14], ...COPPER), engine + 91, 23, 3, 9);
  box(barrel(COPPER, engine + 82, 7), engine + 82, 31, 7, 10);
  shape(barrel(COPPER, engine + 79, 13), [engine + 82, 40], [engine + 79, 47], [engine + 92, 47], [engine + 89, 40]);
  disc(blend([engine + 56, 40], [engine + 68, 32], ...BRASS), engine + 62, 33, 6, 5.6);
  disc(BRASS[1], engine + 73, 33.4, 3.4, 4);
  for (const x of [8, 17]) wheel(engine + x, 4.6);
  for (const x of [34, 50, 66]) wheel(engine + x, 8);
  wheel(engine + 82, 5);
  box('#c9b7a2', engine + 33, 7.4, 36, 1.7);
  shape('#7d362b', [engine + 88, 10], [engine + 100, 1], [engine + 88, 1]);
  on(1, () => disc('rgb(255 40 255)', engine + 94, 25, 2.6));

  // ---------- Дирижабль: оболочка с рёбрами, гондола на расчалках, на боку — М3102
  const cx = SHIP.at + SHIP.width / 2;
  const cy = SHIP.y + 92;
  const long = 148;
  const tall = 42;
  const hull = () => pen.ellipse(cx, cy, long, tall, 0, 0, Math.PI * 2);
  for (const [y, tip] of [
    [cy + 4, 34],
    [cy - 4, -30],
  ] as const)
    shape(COPPER[2], [cx + long - 44, y], [cx + long - 6, y + tip], [cx + long + 13, y + tip], [cx + long + 6, y]);
  shape(COPPER[1], [cx + long - 40, cy + 7], [cx + long + 16, cy + 13], [cx + long + 16, cy - 11], [cx + long - 40, cy - 7]);
  pen.save();
  pen.beginPath();
  hull();
  pen.clip();
  box(blend([0, cy + tall], [0, cy - tall], '#fff0cf', '#eecb92', '#c98d55', '#8a4f33', '#4b2a22'), cx - long, cy - tall, long * 2, tall * 2);
  for (const k of [-0.82, -0.56, -0.28, 0, 0.28, 0.56, 0.82])
    stroke('rgb(90 40 20 / 0.55)', 1.2, () =>
      pen.ellipse(cx, cy, long * Math.abs(k) + 0.1, tall * 1.02, 0, k < 0 ? Math.PI / 2 : -Math.PI / 2, k < 0 ? Math.PI * 1.5 : Math.PI / 2),
    );
  for (const k of [-0.62, 0.62])
    stroke('rgb(90 40 20 / 0.4)', 0.9, () => pen.ellipse(cx, cy, long, tall * Math.abs(k), 0, k < 0 ? Math.PI : 0, k < 0 ? Math.PI * 2 : Math.PI));
  pen.restore();
  shape(blend([cx - long, cy + 12], [cx - long, cy - 12], ...BRASS), [cx - long + 12, cy + 16], [cx - long - 7, cy], [cx - long + 12, cy - 16]);
  plate('rgb(110 38 26 / 0.92)', cx - 50, cy - 9, 100, 25, 4);
  word('#ffe9c4', 'М3102', cx, cy - 3.4, 17.5);
  for (const x of [-52, -26, 26, 52]) line('#3a2620', 0.8, [cx + x, cy - tall * Math.sqrt(1 - (x / long) ** 2) + 1], [cx + x * 0.72, cy - 57]);
  shape('#6b3423', [cx - 46, cy - 56], [cx - 40, cy - 74], [cx + 36, cy - 74], [cx + 48, cy - 56]);
  box(BRASS[1], cx - 46, cy - 58, 94, 2.2);
  box(BRASS[2], cx - 41, cy - 71, 78, 1.4);
  for (let at = 0; at < 8; at++) {
    disc(BRASS[2], cx - 32 + at * 9.2, cy - 64.6, 3.2);
    disc('#2b3038', cx - 32 + at * 9.2, cy - 64.6, 2.4);
    const ink = lit(1);
    on(1, () => disc(ink, cx - 32 + at * 9.2, cy - 64.6, 2.4));
  }
  box(IRON[2], cx + 48, cy - 66, 11, 3);
  on(1, () => disc('rgb(255 40 255)', cx - 46, cy - 66, 2.2));
  return sheet;
}
