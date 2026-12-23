import { drawItmo } from '../../../lib/itmoMark';
import { easel, type Point } from './easel';

/**
 * Рисунки вида «Киберпанк». Полоса 0 — ближние дома, 1 — их огни (красный — яркость, зелёный — своё число, синий — чем светит: 0 — второй
 * акцент, треть — тёплое окно, две трети — жёлтая вывеска, 1 — первый акцент), 2 — дальние башни (красный — окно, зелёный — своё число,
 * синий — тон стены) и голограмма (красный — линии, зелёный — тело).
 */
export const NEON = { width: 1200, height: 300, strips: 3 };
/** Просвет между домами: здесь стоит проектор голограммы */
export const GAP = { at: 470, width: 210 };
/** Дальние башни повторяются через столько px, дальше в той же полосе — голограмма */
export const FAR = 1000;
const TONES = { hot: 0, warm: 85, yellow: 170, cold: 255 } as const;
type Tone = keyof typeof TONES;

export function drawNeon(): HTMLCanvasElement {
  const { sheet, pen, random, strip, on, between, pick, box, shape, disc, plate, stroke, line, word, blend } = easel(NEON, 2, 41);
  const lit = (tone: Tone, power = 1, own = random() * 0.9) => `rgb(${Math.round(power * 255)} ${Math.round(own * 255)} ${TONES[tone]})`;
  /** Моргающая трубка: у неё число больше 0,95 */
  const FAULTY = 0.99;

  const STEEL = [
    ['#26324a', '#161e30', '#0b101c'],
    ['#2c2f45', '#1a1c2e', '#0d0e19'],
    ['#22393f', '#142428', '#0a1417'],
    ['#33303f', '#201d2a', '#100e17'],
  ] as const;

  /** Вертикальная вывеска: буквы столбиком на кронштейнах */
  const banner = (text: string, x: number, top: number, size: number, tone: Tone, own?: number) => {
    const step = size * 1.16;
    const tall = text.length * step + size * 0.5;
    const wide = size * 1.7;
    for (const y of [top - 5, top - tall + 5]) box('#0a0d16', x - wide / 2 - 4, y, wide + 8, 1.4);
    plate('#070912', x - wide / 2, top - tall, wide, tall, 1.6);
    on(1, () => {
      stroke(lit(tone, 0.8, own ?? 0.4), 1, () => pen.roundRect(x - wide / 2 + 1, top - tall + 1, wide - 2, tall - 2, 1.2));
      [...text].forEach((letter, at) => word(lit(tone, 1, own ?? 0.4), letter, x, top - (at + 1) * step + size * 0.12, size));
    });
  };
  /** Щит на крыше: рама на фермах */
  const billboard = (text: string, x: number, y: number, w: number, h: number, size: number, tone: Tone, own?: number) => {
    for (const leg of [x - w * 0.36, x + w * 0.36 - 1.6]) box('#0a0d16', leg, y - 1, 1.6, 9);
    line('#0a0d16', 0.8, [x - w * 0.36, y], [x + w * 0.36, y + 8]);
    plate('#070912', x - w / 2, y + 7, w, h, 1.4);
    on(1, () => {
      box(lit(tone, 0.16, 0.4), x - w / 2 + 1, y + 8, w - 2, h - 2);
      stroke(lit(tone, 0.9, own ?? 0.4), 0.9, () => pen.roundRect(x - w / 2 + 1, y + 8, w - 2, h - 2, 1));
      word(lit(tone, 1, own ?? 0.4), text, x, y + 7 + h / 2 - size * 0.36, size);
    });
  };
  const mast = (x: number, y: number, h: number) => {
    line('#0b0f1a', 1.4, [x, y], [x, y + h]);
    for (const [up, half] of [
      [0.55, 4],
      [0.72, 3],
      [0.86, 2],
    ] as const)
      line('#0b0f1a', 0.7, [x - half, y + h * up], [x + half, y + h * up]);
    on(1, () => disc(lit('hot', 1, 0.02), x, y + h, 1.5));
  };
  const plant = (x: number, y: number) => {
    // Блоки кондиционеров и баки на крыше
    box('#1c2536', x, y, 13, 7);
    box('#0c111d', x + 1.4, y + 1.4, 4.4, 4.2);
    box('#0c111d', x + 7.2, y + 1.4, 4.4, 4.2);
    box('#2f3d57', x, y + 6.2, 13, 0.8);
  };
  const tank = (x: number, y: number) => {
    for (const leg of [0, 5, 10]) box('#0b0f1a', x + leg, y, 1, 6);
    box(blend([x - 1, 0], [x + 12, 0], '#2f3d57', '#1c2536', '#0c111d'), x - 1, y + 5, 13, 11);
    shape('#1c2536', [x - 1.6, y + 16], [x + 5.5, y + 20], [x + 12.6, y + 16]);
  };

  /** Окна: одни этажи горят целиком (офисы), другие — вразнобой (жильё) */
  const windows = (x: number, y: number, w: number, h: number, share: number) => {
    const step = pick([4.6, 6.4]);
    const columns = Math.max(1, Math.floor(w / step));
    const inset = (w - columns * step) / 2;
    for (let level = y + 5; level < y + h - 6; level += 8) {
      const office = random() < 0.16;
      const cold = random() < 0.4;
      for (let at = 0; at < columns; at++) {
        const px = x + inset + at * step + 0.8;
        box('#0a0f1b', px, level, step - 1.6, 4.4);
        if (!(office || random() < share)) continue;
        const tone = cold ? 'cold' : random() < 0.88 ? 'warm' : 'hot';
        const ink = lit(tone, office ? 0.5 : between(0.22, 0.7));
        on(1, () => box(ink, px, level, step - 1.6, 4.4));
      }
      if (random() < 0.2) box('#2b3850', x, level - 2.6, w, 0.9);
    }
  };
  const block = (x: number, y: number, w: number, h: number, share = 0.2) => {
    const [light, mid, dark] = pick(STEEL);
    box(blend([x, 0], [x + w, 0], light, mid, dark), x, y, w, h);
    windows(x + 3, y, w - 6, h, share);
    for (const rib of [x, x + w - 2]) box('#33425e', rib, y, 0.8, h);
    box('#3b4a68', x - 1, y + h - 1.6, w + 2, 2.2);
    box('#0a0e18', x, y + h - 3.4, w, 1.6);
  };
  /** Башня с уступами; edge — неоновая нить по углу */
  const tower = (x: number, w: number, h: number, edge?: Tone) => {
    const waist = h * between(0.58, 0.76);
    const inset = w * between(0.1, 0.2);
    block(x, 0, w, waist);
    block(x + inset, waist, w - inset * 1.7, h - waist, 0.26);
    if (random() < 0.7) plant(x + w * 0.02, waist);
    const roof = x + inset + 3;
    if (random() < 0.5) tank(roof + 4, h);
    else plant(roof + 2, h);
    mast(roof + (w - inset * 1.7) * 0.72, h, between(16, 34));
    if (!edge) return;
    const side = x + w - inset * 0.7 - 1.5;
    on(1, () => {
      line(lit(edge, 0.95, 0.4), 1.3, [side, waist + 2], [side, h - 4]);
      line(lit(edge, 0.75, 0.4), 1.1, [x + 1.4, 4], [x + 1.4, waist - 5]);
    });
  };
  /** Жилой муравейник: балконы, трубы по стене, свет почти в каждом окне */
  const hive = (x: number, w: number, h: number) => {
    const [light, mid, dark] = STEEL[3];
    box(blend([x, 0], [x + w, 0], light, mid, dark), x, 0, w, h);
    for (let level = 4; level < h - 8; level += 10)
      for (let at = 4; at < w - 10; at += 13) {
        box('#0b0e18', x + at, level, 9, 6.6);
        if (random() < 0.42) {
          const ink = lit(random() < 0.7 ? 'warm' : pick(['cold', 'cold', 'hot'] as const), between(0.3, 0.85));
          on(1, () => box(ink, x + at, level, 9, 6.6));
          if (random() < 0.5) on(1, () => box('rgb(20 100 85)', x + at + between(1, 6), level, 2, 4.4));
        }
        box('#3a3547', x + at - 1, level - 1.4, 11, 2.6);
        if (random() < 0.4) box('#4a4560', x + at + 9.4, level + 1, 3, 3.4);
      }
    for (const pipe of [0.31, 0.7]) box('#16131f', x + w * pipe, 0, 1.8, h - 2);
    box('#453f56', x - 1.5, h - 1.5, w + 3, 2.6);
    tank(x + w * 0.2, h);
    plant(x + w * 0.6, h);
  };

  // ---------- Ближний ряд. У краёв рисунка — переулок: там он повторяется
  strip(0);
  tower(8, 92, 214, 'cold');
  hive(96, 88, 128);
  tower(190, 74, 268);
  hive(262, 104, 92);
  tower(368, 84, 188, 'hot');
  // Просвет: низкие лавки с навесами, над ними — проектор
  block(GAP.at - 12, 0, GAP.width + 24, 40, 0);
  tower(700, 96, 234, 'hot');
  hive(794, 96, 132);
  tower(896, 70, 196, 'cold');
  hive(964, 110, 116);
  tower(1084, 92, 276);
  // Знак ИТМО — капсулой на боку башни: контур трубкой, буквы идут сверху вниз
  for (const y of [193, 125]) box('#0a0d16', 171, y, 34, 1.4);
  plate('#070912', 175, 118, 26, 82, 13);
  on(1, () => {
    stroke(lit('cold', 0.8, 0.4), 1.1, () => pen.roundRect(176.4, 119.4, 23.2, 79.2, 11.6));
    pen.save();
    pen.translate(188, 159);
    pen.rotate(-Math.PI / 2);
    drawItmo(pen, lit('cold', 1, 0.4), 0, -5.6, 60, { up: true });
    pen.restore();
  });
  banner('ЧАЙ', 268, 176, 12, 'yellow');
  banner('ЗАЧЁТ', 452, 170, 12, 'hot');
  banner('ШАВЕРМА', 694, 204, 11.5, 'yellow');
  banner('М3102', 892, 186, 13, 'cold');
  banner('СОН', 1080, 166, 13, 'hot', FAULTY);
  billboard('ПЫШКИ', 142, 144, 66, 22, 11.5, 'hot');
  billboard('24/7', 312, 110, 48, 20, 12, 'cold');
  billboard('КРОНВА', 842, 150, 78, 23, 12.5, 'yellow');
  billboard('НЕ СПАТЬ', 1020, 134, 84, 21, 11, 'cold');
  // Лавки под навесами: светятся витрины, у входа — вывески
  for (let at = 0; at < 5; at++) {
    const x = GAP.at + 2 + at * 42;
    const tone = (['warm', 'cold', 'warm', 'hot', 'yellow'] as const)[at]!;
    box('#0a0d16', x, 4, 36, 20);
    on(1, () => box(lit(tone, 0.8, 0.4), x + 1.5, 5, 33, 17));
    on(1, () => {
      for (let item = 0; item < 5; item++) box('rgb(10 100 85)', x + 3 + item * 6.4, 5, 3.4, between(5, 11));
    });
    shape('#3d3350', [x - 2, 23], [x + 38, 23], [x + 34, 30], [x + 2, 30]);
    for (let stripe = 0; stripe < 4; stripe++)
      shape('#6a4a68', [x + stripe * 10, 23], [x + 5 + stripe * 10, 23], [x + 6 + stripe * 9, 30], [x + 2 + stripe * 9, 30]);
  }
  // Проектор: чаша на ферме
  const lens = GAP.at + GAP.width / 2;
  shape('#0a0d16', [lens - 26, 40], [lens - 14, 50], [lens + 14, 50], [lens + 26, 40]);
  box('#33425e', lens - 16, 49, 32, 2);
  on(1, () => disc(lit('cold', 1, 0.4), lens, 52, 14, 2.2));

  // ---------- Дальние башни: в дымке видны силуэт, тон и окна
  strip(2);
  const shade = (tone: number) => `rgb(0 0 ${Math.round(tone * 255)})`;
  for (let x = 0; x < FAR - 6;) {
    const w = Math.min(between(38, 96), FAR - x);
    const h = between(96, 270);
    const tone = between(0.25, 0.75);
    const form = random();
    const tops: Point[] =
      form < 0.3
        ? [
            [x, h * 0.8],
            [x + w * 0.5, h],
            [x + w, h * 0.8],
          ]
        : form < 0.55
          ? [
              [x, h * 0.7],
              [x + w * 0.25, h * 0.7],
              [x + w * 0.25, h],
              [x + w * 0.72, h],
              [x + w * 0.72, h * 0.84],
              [x + w, h * 0.84],
            ]
          : form < 0.75
            ? [
                [x, h * 0.86],
                [x + w, h],
              ]
            : [
                [x, h],
                [x + w, h],
              ];
    shape(shade(tone), [x, 0], ...tops, [x + w, 0]);
    pen.save();
    pen.beginPath();
    for (const [px, py] of [[x, 0], ...tops, [x + w, 0]] as Point[]) pen.lineTo(px, py);
    pen.clip();
    box(shade(tone * 0.7), x + w * 0.62, 0, w * 0.38, h);
    for (let level = 6; level < h - 4; level += 5)
      for (let at = 3; at < w - 3; at += 3.6)
        if (random() < 0.22)
          box(`rgb(${Math.round(between(90, 255))} ${Math.round(random() * 255)} ${Math.round(tone * 255)})`, x + at, level, 2, 2.4);
    pen.restore();
    if (random() < 0.6) line(shade(tone), 1.2, [x + w * 0.5, h * 0.8], [x + w * 0.5, h + between(10, 26)]);
    x += w;
  }

  // Светящиеся рёбра и вывески-полосы на самых высоких: у них число больше 0,985
  const neon = (power: number, tone: number) => `rgb(${power} 255 ${tone})`;
  const spire = (x: number, half: number, h: number) => {
    const side = (k: number) => half * (1 - k ** 1.5) + 0.8;
    const rib = (turn: number): Point[] =>
      Array.from({ length: 25 }, (_, at) => [x + Math.sin(turn + (at / 24) * 1.5) * side(at / 24), (at / 24) * h]);
    pen.clearRect(x - half - 7, 0, half * 2 + 14, NEON.height);
    shape(
      shade(0.62),
      ...Array.from({ length: 25 }, (_, at): Point => [x - side(at / 24), (at / 24) * h]),
      ...Array.from({ length: 25 }, (_, at): Point => [x + side(1 - at / 24), (1 - at / 24) * h]),
    );
    for (const turn of [-1.1, -0.35, 0.4]) line(neon(200, 0), 1.3, ...rib(turn));
  };
  spire(700, 25, 292);
  for (const [x, y, h, tone] of [
    [92, 60, 120, 0],
    [236, 50, 150, 255],
    [398, 70, 90, 0],
    [520, 40, 130, 255],
    [842, 60, 110, 255],
    [948, 50, 120, 0],
  ] as const)
    box(neon(230, tone), x, y, 3, h);

  // ---------- Голограмма: ёжик из светящихся линий, 120 × 86 клеток исходного рисунка (Hedgehog.tsx)
  pen.save();
  pen.beginPath();
  pen.rect(FAR, 0, NEON.width - FAR, NEON.height);
  pen.clip();
  pen.clearRect(FAR, 0, NEON.width - FAR, NEON.height);
  pen.translate(FAR + 6, 152);
  pen.scale(1.57, -1.57);
  const trace = (path: string, w: number, body = 0) => {
    const figure = new Path2D(path);
    if (body) {
      pen.fillStyle = `rgb(0 ${body} 0)`;
      pen.fill(figure);
    }
    pen.strokeStyle = 'rgb(255 60 0)';
    pen.lineWidth = w;
    pen.stroke(figure);
  };
  const BACK =
    'M12 62L5 52L14 47L7 37L19 35L15 23L28 25L28 12L40 18L44 5L54 14L61 3L68 14L78 6L81 19L92 14L92 28L102 27L98 38L104 44C105 68 92 75 60 75C30 75 13 72 12 62Z';
  trace(BACK, 1.3, 70);
  // Вторая, внутренняя волна иголок и сетка по телу — голограмма, а не наклейка
  trace('M22 58L18 50L26 46L22 38L33 37L31 27L42 31L46 21L54 29L61 20L67 30L76 23L78 34L87 32L85 42', 0.9);
  trace('M32 56L30 50L38 46L37 39L46 41L50 33L57 41L64 33L68 42L76 39L76 48', 0.8);
  trace('M84 42C96 39 109 47 115 57C117 61 115 65 110 66C100 70 90 70 84 64C79 58 79 47 84 42Z', 1.3, 150);
  trace('M40 75C39 79 50 79 49 75M72 75C71 79 82 79 81 75M28 73C27 79 40 80 40 75M84 73C83 79 94 79 93 72', 1.1);
  trace('M105 63Q108 65 111 63', 1);
  pen.fillStyle = 'rgb(255 255 0)';
  for (const [x, y, r] of [
    [99, 51, 3.4],
    [114, 59, 3.2],
  ] as const) {
    pen.beginPath();
    pen.arc(x, y, r, 0, Math.PI * 2);
    pen.fill();
  }
  pen.restore();
  return sheet;
}
