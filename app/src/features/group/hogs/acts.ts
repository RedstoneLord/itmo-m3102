import type { Pose } from '../../../components/hedgehog/hogWalker';
import type { HogWear } from '../../../components/hedgehog/hogArt';
import { at, bend, box, clamp, disc, ease, flame, glow, line, loop, mix, note, poly, shape, star, text, type Pen } from '../../../lib/brush';

/** Что сейчас происходит: t — секунды игры, on — насколько ёжик занят своим делом (0 — просто стоит) */
export interface Play {
  t: number;
  on: number;
  /** Акценты сайта */
  pen: string;
  pen2: string;
  /** Светлая тема: белому нужен свой контур, нитям — тёмный цвет */
  light: boolean;
}

/**
 * Номер ёжика. Начало — земля под ним, мера — его радиус: лапы в (0, 0), нос в (1.3, −0.9), макушка в (0.6, −1.35), иголки до −2.
 * Любое движение умножено на on — остановленный на полпути номер плавно возвращается на место.
 */
export interface Act {
  pose?: (p: Play) => Partial<Pose>;
  hat?: string;
  wear?: HogWear;
  asleep?: (p: Play) => boolean;
  /** За ёжиком */
  back?: (g: Pen, p: Play) => void;
  /** На нём: двигается вместе с ним */
  held?: (g: Pen, p: Play) => void;
  /** Перед ним */
  front?: (g: Pen, p: Play) => void;
}

const sin = Math.sin;
/** Тонкие нити: сетка, верёвочки, леска */
const thread = (light: boolean, alpha: number) => (light ? `rgba(62, 70, 104, ${alpha})` : `rgba(255, 255, 255, ${alpha})`);
const PAW = '#ffd3b6';
const BRASS = '#d9a441';

/** Гитара поперёк ёжика: paint рисует корпус, гриф уходит влево-вверх */
function guitar(g: Pen, { t, on }: Play, paint: () => void, neck: string, head: string) {
  at(
    g,
    0.34,
    -0.5,
    () => {
      line(g, neck, 0.15, [-0.3, 0], [-1.95, 0]);
      for (let i = 0; i < 6; i++) line(g, 'rgba(255,255,255,0.5)', 0.02, [-0.75 - i * 0.2, -0.07], [-0.75 - i * 0.2, 0.07]);
      poly(g, head, [-1.9, -0.12], [-2.34, -0.17], [-2.4, 0.13], [-1.9, 0.1]);
      for (let i = 0; i < 3; i++) disc(g, '#f3e7cf', -2.02 - i * 0.14, -0.2, 0.045);
      paint();
      for (const y of [-0.045, 0, 0.045]) line(g, 'rgba(255,255,255,0.75)', 0.014, [0.38, y], [-1.9, y * 0.8]);
      // Лапка бьёт по струнам
      disc(g, PAW, 0.08, sin(t * 13) * 0.17 * on + 0.03, 0.15, 0.12);
    },
    0.36,
  );
}

/** Ноты взлетают одна за другой */
function notes(g: Pen, { t, on, pen, pen2 }: Play, x: number, y: number) {
  for (let i = 0; i < 3; i++) {
    const k = loop(t + i * 0.55, 1.65);
    note(g, i % 2 ? pen2 : pen, x + k * 0.9 + sin(k * 7 + i) * 0.16, y - k * 1.5, 0.52, on * Math.min(1, k * 5) * (1 - k));
  }
}

/** Круглые очки: видно глаза, а не тёмное стекло, как в игре */
function glasses(g: Pen, ink: string) {
  line(g, ink, 0.05, [0.5, -1], [0.2, -1.1]);
  line(g, ink, 0.05, [0.9, -0.97], [1.02, -0.97]);
  for (const [x, r] of [
    [1.1, 0.13],
    [0.7, 0.21],
  ] as const) {
    disc(g, 'rgba(255, 255, 255, 0.3)', x, -0.95, r);
    g.strokeStyle = ink;
    g.lineWidth = 0.055;
    g.beginPath();
    g.arc(x, -0.95, r, 0, Math.PI * 2);
    g.stroke();
  }
}

const candle: Act = {
  asleep: (p) => p.on > 0.4,
  pose: ({ on }) => ({ turn: 0.07 * on }),
  back: (g, { t, on }) => {
    // Белая церковь с одной главой, как в Новгороде
    box(g, '#e9e4da', 2.62, 0, 1.5, 1.72);
    box(g, '#d3cbbd', 3.16, 0, 0.42, 1.72);
    poly(g, '#8b98a8', [1.8, -1.68], [2.24, -1.98], [2.62, -1.76], [3, -1.98], [3.44, -1.68]);
    box(g, '#f3efe7', 2.62, -1.8, 0.56, 0.72);
    box(g, '#d9d1c3', 2.8, -1.8, 0.2, 0.72);
    shape(g, '#d99a2b', 'M2.2 -2.52C2.16 -2.86 2.5 -2.92 2.62 -3.24C2.74 -2.92 3.08 -2.86 3.04 -2.52Z');
    shape(g, '#f4c65a', 'M2.3 -2.54C2.28 -2.8 2.5 -2.9 2.6 -3.12C2.56 -2.9 2.5 -2.74 2.52 -2.54Z');
    line(g, BRASS, 0.06, [2.62, -3.2], [2.62, -3.66]);
    line(g, BRASS, 0.06, [2.48, -3.5], [2.76, -3.5]);
    const lit = 0.3 + 0.7 * on;
    for (const [x, y, w, h] of [
      [2.62, -2, 0.13, 0.38],
      [2.24, -0.78, 0.18, 0.5],
      [2.84, -0.78, 0.18, 0.5],
    ] as const) {
      box(g, '#54607a', x, y, w, h, [w / 2, w / 2, 0, 0]);
      g.save();
      g.globalAlpha *= lit;
      box(g, '#ffc766', x, y, w, h, [w / 2, w / 2, 0, 0]);
      g.restore();
    }
    box(g, '#6b4a34', 2.54, 0, 0.32, 0.5, [0.16, 0.16, 0, 0]);
    glow(g, '255, 196, 96', 2.56, -1.3, 1.4, 0.5 * on * (0.9 + 0.1 * sin(t * 3)));
  },
  front: (g, { t, on }) => {
    glow(g, '255, 190, 90', 1.62, -1.42, 1.1 + 0.5 * on, 0.5 + 0.5 * on);
    disc(g, '#8a5a1c', 1.62, -0.04, 0.32, 0.09);
    box(g, BRASS, 1.62, -0.05, 0.11, 0.46);
    disc(g, '#f0c469', 1.62, -0.5, 0.2, 0.065);
    box(g, '#fbeecb', 1.62, -0.5, 0.17, 0.66, 0.04);
    box(g, '#e2cc97', 1.68, -0.5, 0.05, 0.66, 0.02);
    flame(g, 1.62, -1.14, 0.34 + 0.12 * on, t * (0.25 + 0.75 * on));
  },
};

/** Мяч: от носа — в кольцо, сквозь сетку, отскок и снова на нос */
const basketball: Act = {
  pose: ({ t, on }) => {
    const k = loop(t, 1.7);
    const push = k < 0.16 ? sin((k / 0.16) * Math.PI) : 0;
    return { lift: push * 0.34 * on, sy: 1 - 0.1 * on * (k > 0.88 ? sin(((k - 0.88) / 0.12) * Math.PI) : 0), turn: -0.1 * push * on };
  },
  back: (g, { light }) => {
    if (light) line(g, '#8d97ad', 0.07, [3.2, -3.72], [3.4, -3.84], [3.4, -2.5], [3.2, -2.42], [3.2, -3.72]);
    box(g, '#7b8296', 3.42, 0, 0.13, 3.3);
    box(g, '#5d6378', 3.42, 0, 0.62, 0.12, 0.05);
    poly(g, '#f4f6fb', [3.2, -3.72], [3.4, -3.84], [3.4, -2.5], [3.2, -2.42]);
    poly(g, '#e5484d', [3.24, -3.18], [3.34, -3.22], [3.34, -2.86], [3.24, -2.84]);
  },
  front: (g, { t, on, light }) => {
    const k = loop(t, 1.7);
    // Дуга, падение, отскок к носу
    const [x, y] =
      k < 0.42
        ? [mix(1.3, 2.74, k / 0.42), -1.75 - 2.2 * sin((k / 0.42) * Math.PI * 0.78)]
        : k < 0.66
          ? [2.74, mix(-3.16, -0.34, ((k - 0.42) / 0.24) ** 2)]
          : [mix(2.74, 1.3, (k - 0.66) / 0.34), -0.34 - 1.75 * sin(((k - 0.66) / 0.34) * Math.PI * 0.63)];
    const bx = mix(2.02, x, on);
    const by = mix(-0.34, y, on);
    const swish = k > 0.42 && k < 0.6 ? sin(((k - 0.42) / 0.18) * Math.PI) * on : 0;
    disc(g, 'rgba(0, 0, 0, 0.2)', bx, 0.02, 0.3 + by * 0.05, 0.05);
    const ball = () =>
      at(
        g,
        bx,
        by,
        () => {
          disc(g, '#e8782a', 0, 0, 0.34);
          disc(g, '#f7a052', -0.1, -0.12, 0.16, 0.12, -0.6);
          line(g, '#4a2410', 0.035, [-0.34, 0], [0.34, 0]);
          line(g, '#4a2410', 0.035, [0, -0.34], [0, 0.34]);
          bend(g, '#4a2410', 0.035, [-0.24, -0.24], [0, 0], [-0.24, 0.24]);
          bend(g, '#4a2410', 0.035, [0.24, -0.24], [0, 0], [0.24, 0.24]);
        },
        bx * 2.4,
      );
    ball();
    // Кольцо и сетка — поверх мяча: он проходит внутри
    for (let i = 0; i < 5; i++)
      line(g, thread(light, 0.85), 0.03, [2.4 + i * 0.17, -2.72], [2.52 + i * 0.11 + swish * 0.05 * (i - 2), -2.16 - swish * 0.12]);
    line(g, thread(light, 0.7), 0.03, [2.46, -2.46], [3.02, -2.46]);
    line(g, '#f0572b', 0.09, [2.36, -2.74], [3.22, -2.74]);
  },
};

const linux: Act = {
  pose: ({ t, on }) => ({ turn: 0.04 * sin(t * 6) * on, lift: 0.12 * Math.abs(sin(t * 6)) * on }),
  back: (g, { t, on, pen }) => {
    box(g, '#161b29', 2.9, -1.3, 2.1, 1.7, 0.14);
    box(g, '#3a435c', 2.9, -2.72, 2.1, 0.28, [0.14, 0.14, 0, 0]);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((ink, i) => disc(g, ink, 2.05 + i * 0.17, -2.86, 0.05));
    const rows = [0.9, 1.35, 0.65, 1.1];
    const typed = mix(rows.length, loop(t, 2.8) * 5.4, on);
    rows.forEach((w, i) => {
      const k = clamp(typed - i);
      if (k <= 0) return;
      line(g, '#5fd38a', 0.07, [2.04, -2.4 + i * 0.27], [2.12, -2.4 + i * 0.27]);
      line(g, i % 2 ? '#8b95ad' : pen, 0.08, [2.28, -2.4 + i * 0.27], [2.28 + w * k, -2.4 + i * 0.27]);
    });
  },
  front: (g, { t, on }) => {
    const step = sin(t * 6) * on;
    at(
      g,
      2.3,
      -Math.abs(step) * 0.1,
      () => {
        disc(g, '#f5a524', -0.22, -0.05, 0.24, 0.09, -0.1);
        disc(g, '#f5a524', 0.24, -0.05, 0.24, 0.09, 0.1);
        disc(g, '#2b3040', 0, -0.78, 0.5, 0.74);
        at(g, -0.44, -1, () => disc(g, '#363d50', 0, 0.28, 0.13, 0.38), 0.32 + 0.5 * Math.max(0, step));
        at(g, 0.44, -1, () => disc(g, '#363d50', 0, 0.28, 0.13, 0.38), -0.32 - 0.5 * Math.max(0, -step));
        disc(g, '#f6f7fa', 0, -0.66, 0.34, 0.52);
        disc(g, '#2b3040', 0, -1.44, 0.36, 0.35);
        disc(g, '#f6f7fa', -0.13, -1.47, 0.11, 0.14);
        disc(g, '#f6f7fa', 0.11, -1.47, 0.11, 0.14);
        disc(g, '#2b3040', -0.15, -1.45, 0.045, 0.06);
        disc(g, '#2b3040', 0.08, -1.45, 0.045, 0.06);
        poly(g, '#f5a524', [-0.18, -1.33], [0.16, -1.33], [-0.03, -1.14]);
      },
      0.09 * step,
    );
  },
};

const deer: Act = {
  pose: ({ t, on }) => ({ turn: -0.07 * on + 0.05 * sin(t * 4) * on }),
  held: (g, { t, on }) => {
    // Оленьи рога
    for (const [x, tilt, ink] of [
      [0.42, -0.34, '#8f6a42'],
      [0.68, 0.24, '#b98b5a'],
    ] as const)
      at(
        g,
        x,
        -1.3,
        () => {
          bend(g, ink, 0.12, [0, 0], [-0.22, -0.5], [0.04, -1.06]);
          bend(g, ink, 0.09, [-0.07, -0.34], [0.2, -0.44], [0.3, -0.72]);
          bend(g, ink, 0.09, [-0.08, -0.62], [-0.34, -0.7], [-0.4, -1]);
        },
        tilt + 0.06 * sin(t * 4 + x) * on,
        0.9 + 0.1 * on,
      );
  },
  front: (g, { t, on }) => {
    const clink = Math.max(0, sin(t * 4)) * on;
    glow(g, '255, 170, 60', 2.5, -1, 1.3, 0.25 + 0.4 * on);
    at(
      g,
      2.6,
      0,
      () => {
        box(g, '#1f4a2e', 0, 0, 0.92, 1.4, 0.12);
        box(g, '#2f6b43', -0.32, -0.06, 0.12, 1.24, 0.06);
        poly(g, '#1f4a2e', [-0.44, -1.34], [-0.15, -1.72], [0.15, -1.72], [0.44, -1.34]);
        box(g, '#1f4a2e', 0, -1.66, 0.3, 0.5);
        box(g, BRASS, 0, -2.06, 0.34, 0.2, 0.05);
        box(g, '#f0872d', 0, -0.2, 0.8, 0.9, 0.04);
        box(g, '#fbe3b4', 0, -0.32, 0.6, 0.64, 0.04);
        disc(g, '#7a4a22', 0, -0.52, 0.09, 0.14);
        for (const side of [-1, 1]) {
          bend(g, '#7a4a22', 0.045, [0.05 * side, -0.62], [0.24 * side, -0.68], [0.2 * side, -0.88]);
          line(g, '#7a4a22', 0.04, [0.17 * side, -0.72], [0.08 * side, -0.84]);
        }
      },
      0.07 * clink,
    );
    // Рюмка чокается с бутылкой
    at(
      g,
      1.72 + 0.16 * clink,
      -0.3 * on - 0.12 * clink,
      () => {
        poly(g, 'rgba(226, 240, 255, 0.5)', [-0.2, -0.5], [0.2, -0.5], [0.14, 0], [-0.14, 0]);
        poly(g, '#6d2f12', [-0.175, -0.34], [0.175, -0.34], [0.13, -0.05], [-0.13, -0.05]);
        line(g, 'rgba(255, 255, 255, 0.85)', 0.03, [-0.2, -0.5], [0.2, -0.5]);
      },
      0.16 * clink,
    );
    if (clink > 0.75)
      for (const turn of [-0.9, -0.3, 0.3]) line(g, '#ffe39a', 0.045, [2.03 + turn * 0.12, -1], [2.03 + turn * 0.34, -1.32 + Math.abs(turn) * 0.1]);
  },
};

const builder: Act = {
  pose: ({ t, on }) => ({ turn: 0.09 * Math.max(0, sin(t * 7.4)) * on }),
  held: (g) => {
    shape(g, '#f7b21a', 'M0.12 -1.24C0.14 -1.86 1.02 -1.92 1.12 -1.3Z');
    shape(g, '#ffd25e', 'M0.3 -1.36C0.36 -1.7 0.6 -1.78 0.74 -1.74C0.56 -1.64 0.48 -1.5 0.46 -1.32Z');
    line(g, '#e0951a', 0.12, [0.04, -1.22], [1.34, -1.24]);
  },
  front: (g, { t, on }) => {
    const rows = [3, 3, 3, 3];
    // Кирпичи ложатся по одному, потом стена начинается заново
    const laid = mix(7, loop(t, 4.2) * 15, on);
    let n = 0;
    rows.forEach((count, row) => {
      for (let i = 0; i < count; i++, n++) {
        const k = clamp(laid - n);
        if (k <= 0) continue;
        const x = 1.9 + i * 0.64 + (row % 2) * 0.3;
        const y = -row * 0.36 - (1 - ease(k)) * 0.8;
        g.save();
        g.globalAlpha *= clamp(k * 3);
        box(g, (row + i) % 3 ? '#c65a3a' : '#a94a30', x, y, 0.6, 0.32, 0.04);
        box(g, 'rgba(255, 255, 255, 0.16)', x, y - 0.24, 0.6, 0.08, 0.04);
        g.restore();
      }
    });
    // Мастерок
    at(
      g,
      1.5,
      -0.62 - 0.26 * Math.max(0, sin(t * 7.4)) * on,
      () => {
        line(g, '#7a4a28', 0.12, [-0.3, 0.12], [-0.08, 0.04]);
        poly(g, '#c3cad8', [-0.06, 0.1], [0.02, -0.16], [0.44, 0.02], [0.02, 0.16]);
      },
      0.2 * sin(t * 7.4) * on,
    );
  },
};

/** На олимпиадах за каждую решённую задачу дают шар. Решил всё — улетел */
const contest: Act = {
  pose: ({ t, on }) => ({ lift: (0.62 + 0.14 * sin(t * 2.2)) * on, turn: -0.08 * on + 0.05 * sin(t * 1.7) * on, run: 0.5 * on, leg: t * 9 }),
  back: (g, { t, on, pen, pen2, light }) => {
    const lift = (0.62 + 0.14 * sin(t * 2.2)) * on;
    const inks = [pen, '#35c08a', pen2, '#4b8dff', '#f7c62f'];
    inks.forEach((ink, i) => {
      const x = -1.5 + i * 0.62 + 0.1 * sin(t * 1.9 + i) * on;
      const y = -2.9 - (i % 2) * 0.46 - lift - 0.08 * sin(t * 2.4 + i * 1.4) * on;
      bend(g, thread(light, 0.55), 0.025, [x, y + 0.42], [x * 0.5, y + 1], [-0.3, -1.5 - lift]);
      poly(g, ink, [x, y + 0.36], [x - 0.07, y + 0.48], [x + 0.07, y + 0.48]);
      disc(g, ink, x, y, 0.32, 0.4);
      disc(g, 'rgba(255, 255, 255, 0.5)', x - 0.11, y - 0.14, 0.07, 0.11, 0.5);
    });
  },
  front: (g, p) => {
    laptop(g, 2.45, () => {
      const solved = mix(3, loop(p.t, 3) * 4.4, p.on);
      for (let i = 0; i < 3; i++) {
        const y = -1.12 + i * 0.3;
        text(g, '#aeb8d0', 'ABC'[i]!, 1.88, y, 0.24);
        line(g, '#48506a', 0.07, [2.06, y], [2.66, y]);
        if (solved > i + 0.6) line(g, '#4ade80', 0.07, [2.82, y], [2.9, y + 0.08], [3.05, y - 0.1]);
      }
    });
  },
};

function laptop(g: Pen, x: number, screen: () => void) {
  poly(g, '#b9c0d0', [x - 0.95, -0.02], [x + 0.95, -0.02], [x + 0.84, -0.14], [x - 0.84, -0.14]);
  box(g, '#dfe4ee', x, 0, 1.96, 0.07, 0.03);
  box(g, '#c9cfdd', x, -0.12, 1.72, 1.34, 0.1);
  box(g, '#151a28', x, -0.2, 1.56, 1.16, 0.05);
  screen();
}

/** Ладошка с поднятыми пальцами: count — сколько, up — насколько вытянуты */
function palm(g: Pen, x: number, y: number, count: number, turn: number) {
  at(
    g,
    x,
    y,
    () => {
      for (const [ink, wide] of [
        ['#c98560', 0.25],
        [PAW, 0.17],
      ] as const) {
        for (let i = 0; i < count; i++) {
          const side = i - (count - 1) / 2;
          line(g, ink, wide, [side * 0.17, -0.1], [side * 0.25, -0.62 + Math.abs(side) * 0.07]);
        }
        line(g, ink, wide * 2.2, [-0.12, 0.06], [0.12, 0.06]);
        line(g, ink, wide * 1.6, [0, 0.1], [0, 0.5]);
      }
      if (count < 4) line(g, '#c98560', 0.05, [-0.16, 0.02], [0.18, 0.06]);
    },
    turn,
  );
}

/** «42, братуха»: шуба, тёмные очки, жест «два и четыре» и номер Кемеровской области */
const bratuha: Act = {
  wear: 'shades',
  pose: ({ t, on }) => {
    const beat = Math.abs(sin(t * 5.2)) * on;
    return { lift: 0.16 * beat, turn: -0.06 * on + 0.08 * sin(t * 5.2) * on, sy: 1 - 0.05 * (1 - beat) * on };
  },
  held: (g, { t, on }) => {
    // Леопардовая шуба с пушистым воротником: иголки торчат сверху
    const sway = 0.03 * sin(t * 5.2) * on;
    const hem: [number, number, number][] = [
      [-1.16, -0.44, 0.24],
      [-0.92, -0.26, 0.22],
      [-0.62, -0.2, 0.22],
      [-0.32, -0.2, 0.22],
      [-0.04, -0.24, 0.22],
      [-1.2, -0.76, 0.22],
      [-1.06, -1.02, 0.2],
    ];
    for (const [x, y, r] of hem) disc(g, '#b9813c', x + sway, y, r);
    shape(g, '#e0a95a', 'M-1.24 -0.42C-1.36 -0.9 -1.08 -1.26 -0.62 -1.24C-0.3 -1.22 0.02 -1.28 0.2 -1.2L0.3 -0.3C-0.1 -0.14 -0.9 -0.12 -1.24 -0.42Z');
    for (const [x, y, turn] of [
      [-0.98, -0.86, 0.4],
      [-0.72, -0.52, -0.3],
      [-0.62, -1, 0.9],
      [-0.4, -0.72, 0.2],
      [-0.32, -0.38, -0.6],
      [-0.2, -1.02, 0.5],
      [-1.02, -0.5, 1],
      [-0.06, -0.62, -0.2],
    ] as const) {
      disc(g, '#6b3f1c', x + sway, y, 0.13, 0.1, turn);
      disc(g, '#c98a3f', x + sway + 0.015, y, 0.06, 0.045, turn);
    }
    const collar: [number, number, number][] = [
      [-0.04, -1.5, 0.21],
      [0.16, -1.34, 0.23],
      [0.26, -1.06, 0.23],
      [0.28, -0.76, 0.22],
      [0.24, -0.48, 0.2],
    ];
    for (const [x, y, r] of collar) disc(g, '#c9b8d6', x + sway, y, r * 1.12);
    for (const [x, y, r] of collar) disc(g, '#fbf6ff', x + sway - 0.02, y - 0.02, r);
  },
  front: (g, { t, on, pen }) => {
    const beat = sin(t * 5.2);
    glow(g, '255, 214, 120', 2.8, -1.6, 1.5, 0.3 * on);
    palm(g, 2.2, -1.66 - 0.3 * Math.max(0, beat) * on, 2, -0.16 + 0.1 * beat * on);
    palm(g, 3.36, -1.66 - 0.3 * Math.max(0, -beat) * on, 4, 0.16 + 0.1 * beat * on);
    // Номер: регион 42
    line(g, '#6c7488', 0.1, [2.2, 0], [2.2, -0.5]);
    line(g, '#6c7488', 0.1, [3.36, 0], [3.36, -0.5]);
    box(g, '#161922', 2.78, -0.38, 2.5, 0.78, 0.12);
    box(g, '#fbfcff', 2.78, -0.43, 2.4, 0.68, 0.09);
    line(g, '#161922', 0.045, [3.24, -0.45], [3.24, -1.09]);
    text(g, '#161922', 'О042ОО', 2.4, -0.76, 0.34, '700 1px Onest, sans-serif');
    text(g, on > 0.4 && beat > 0 ? pen : '#161922', '42', 3.61, -0.86, 0.38, '700 1px Unbounded, sans-serif');
    ['#ffffff', '#3b63c4', '#d63a3a'].forEach((ink, i) => box(g, ink, 3.61, -0.58 + i * 0.05, 0.36, 0.05));
  },
};

const acoustic: Act = {
  pose: ({ t, on }) => ({ turn: 0.05 * sin(t * 3.2) * on, sy: 1 - 0.03 * Math.abs(sin(t * 6.4)) * on }),
  held: (g, p) =>
    guitar(
      g,
      p,
      () => {
        shape(
          g,
          '#8a4a1e',
          'M-0.42 -0.3C-0.2 -0.44 -0.06 -0.24 0.12 -0.34C0.5 -0.58 0.9 -0.36 0.9 0C0.9 0.38 0.5 0.6 0.12 0.36C-0.06 0.26 -0.2 0.46 -0.42 0.32C-0.62 0.18 -0.62 -0.18 -0.42 -0.3Z',
        );
        shape(
          g,
          '#d98b3f',
          'M-0.4 -0.24C-0.2 -0.36 -0.06 -0.17 0.13 -0.27C0.47 -0.48 0.82 -0.3 0.82 0C0.82 0.31 0.47 0.52 0.13 0.29C-0.06 0.19 -0.2 0.38 -0.4 0.26C-0.55 0.14 -0.55 -0.14 -0.4 -0.24Z',
        );
        disc(g, '#3a1d0c', 0.04, 0, 0.16);
        line(g, '#5b2e12', 0.08, [0.44, -0.16], [0.44, 0.16]);
      },
      '#6b3a1a',
      '#8a4a1e',
    ),
  front: (g, p) => {
    // Костёр
    const { t, on } = p;
    glow(g, '255, 150, 60', 2.75, -0.5, 1.7, 0.45 + 0.55 * on);
    line(g, '#5b3a22', 0.2, [2.2, -0.08], [3.24, -0.3]);
    line(g, '#7a5132', 0.2, [2.26, -0.3], [3.3, -0.08]);
    flame(g, 2.52, -0.22, 0.62 + 0.24 * on, t * (0.3 + 0.7 * on) + 1);
    flame(g, 2.98, -0.22, 0.54 + 0.24 * on, t * (0.3 + 0.7 * on) + 2.2);
    flame(g, 2.75, -0.16, 0.96 + 0.4 * on, t * (0.3 + 0.7 * on));
    for (let i = 0; i < 4; i++) {
      const k = loop(t + i * 0.4, 1.6);
      g.save();
      g.globalAlpha *= on * (1 - k);
      disc(g, '#ffb14a', 2.75 + sin(i * 2.6 + k * 4) * 0.4, -1.1 - k * 1.5, 0.035);
      g.restore();
    }
    notes(g, p, 1.2, -1.7);
  },
};

const cola: Act = {
  pose: ({ t, on }) => {
    const k = loop(t, 2.6);
    // Пьёт, раздувается и икает
    const hic = k > 0.8 ? sin(((k - 0.8) / 0.2) * Math.PI) : 0;
    const full = k < 0.8 ? ease(k / 0.8) : 1 - ease((k - 0.8) / 0.2);
    return { sx: 1 + 0.07 * full * on, sy: 1 + 0.05 * full * on, lift: 0.4 * hic * on, turn: (0.08 * (1 - hic) - 0.1 * hic) * on };
  },
  front: (g, { t, on, light }) => {
    const k = loop(t, 2.6);
    if (light) line(g, '#a9b2c6', 0.13, [2.14, -1.5], [1.94, -1.96], [1.5, -1.98 + 0.9 * on]);
    line(g, '#f4f6fb', 0.09, [2.14, -1.5], [1.94, -1.96], [1.5, -1.98 + 0.9 * on]);
    line(g, '#e5342c', 0.09, [2.08, -1.62], [2.02, -1.76]);
    line(g, '#e5342c', 0.09, [1.8, -1.97 + 0.27 * on], [1.68, -1.97 + 0.5 * on]);
    box(g, '#c9ced9', 2.3, 0, 0.88, 1.64, 0.14);
    box(g, '#d3202a', 2.3, -0.08, 0.96, 1.42, 0.08);
    box(g, 'rgba(255, 255, 255, 0.22)', 1.98, -0.12, 0.13, 1.34, 0.06);
    box(g, 'rgba(0, 0, 0, 0.16)', 2.68, -0.08, 0.2, 1.42, 0.08);
    disc(g, '#aab1c0', 2.3, -1.6, 0.4, 0.08);
    shape(g, '#fff', 'M1.82 -0.62C2.06 -1.02 2.34 -0.5 2.78 -0.94L2.78 -0.76C2.36 -0.3 2.06 -0.84 1.82 -0.42Z');
    for (let i = 0; i < 6; i++) {
      const b = loop(t + i * 0.37, 1.5);
      g.save();
      g.globalAlpha *= on * (1 - b) * (k > 0.72 ? 1 : 0.55);
      disc(g, 'rgba(255, 255, 255, 0.9)', 2.4 + sin(i * 4.1) * 0.34, -1.7 - b * 1.4, 0.05 + 0.03 * (i % 3));
      g.restore();
    }
  },
};

/** «Радика забанят»: молот бана каждый раз опускается рядом — ёжик успевает свернуться и отпрыгнуть */
const banhammer: Act = {
  pose: ({ t, on }) => {
    const k = loop(t, 2.6);
    const hop = clamp((k - 0.46) / 0.3);
    const curl = ease(clamp((k - 0.4) / 0.08)) * (1 - ease(clamp((k - 0.8) / 0.12)));
    return {
      curl: curl * on,
      roll: -6.28 * ease(hop) * on,
      lift: 0.95 * sin(hop * Math.PI) * on,
      turn: 0.12 * sin(k * 30) * (k < 0.4 ? k : 0) * on,
      sy: 1 - 0.1 * on * clamp(1 - Math.abs(k - 0.79) / 0.05),
    };
  },
  front: (g, { t, on, pen }) => {
    const k = loop(t, 2.6);
    // Замах, удар, отскок и обратно наверх
    const swing =
      k < 0.38
        ? -0.16 * sin((k / 0.38) * Math.PI * 0.5)
        : k < 0.48
          ? mix(-0.16, 1.24, ((k - 0.38) / 0.1) ** 2)
          : 1.24 - 0.1 * sin(clamp((k - 0.48) / 0.12) * Math.PI) - 1.24 * ease(clamp((k - 0.68) / 0.3));
    const hit = clamp(1 - Math.abs(k - 0.53) / 0.08) * (k > 0.47 ? 1 : 0) * on;
    disc(g, 'rgba(0, 0, 0, 0.2)', 3.3, 0.03, 0.34, 0.06);
    at(
      g,
      3.3,
      -0.12,
      () => {
        line(g, '#6b4326', 0.24, [0, 0], [0, -2.1]);
        line(g, '#b07a4a', 0.09, [-0.05, -0.1], [-0.05, -1.4]);
        for (const y of [-0.06, -0.24, -0.42]) line(g, '#3c2516', 0.07, [-0.13, y], [0.13, y - 0.07]);
        box(g, '#353b4d', 0, -1.32, 1.36, 0.84, 0.1);
        box(g, '#5c657d', 0, -1.97, 1.36, 0.19, [0.1, 0.1, 0, 0]);
        box(g, '#e5484d', -0.59, -1.32, 0.18, 0.84, 0.06);
        box(g, '#e5484d', 0.59, -1.32, 0.18, 0.84, 0.06);
        text(g, '#ffffff', 'БАН', 0, -1.7, 0.36, '700 1px Unbounded, sans-serif');
      },
      -swing * on,
    );
    if (hit > 0) {
      for (let i = 0; i < 5; i++) {
        const turn = -2.7 + i * 0.56;
        star(g, i % 2 ? pen : '#ffd76a', 1.5 + Math.cos(turn) * (1.5 - hit * 0.7), -0.3 + sin(turn) * (1.3 - hit * 0.6), 0.16 * hit, turn);
      }
      for (const side of [-1, 1]) disc(g, `rgba(150, 156, 176, ${0.4 * hit})`, 1.5 + side * (1.2 - hit * 0.4), -0.08, 0.34, 0.17);
    }
  },
};

const football: Act = {
  pose: ({ t, on }) => {
    const k = loop(t, 2);
    const kick = k < 0.14 ? sin((k / 0.14) * Math.PI) : 0;
    return { turn: -0.24 * kick * on, lift: 0.12 * kick * on, run: k > 0.8 ? on : 0, leg: t * 16 };
  },
  back: (g, { t, on, light }) => {
    const k = loop(t, 2);
    const hit = k > 0.24 && k < 0.6 ? sin(((k - 0.24) / 0.36) * Math.PI) * Math.exp(-(k - 0.24) * 4) * on : 0;
    for (let i = 0; i <= 6; i++) bend(g, thread(light, 0.42), 0.025, [2.4 + i * 0.22, -2.1], [2.62 + i * 0.22 + hit * 0.5, -1], [2.5 + i * 0.24, 0]);
    for (let i = 1; i < 6; i++) bend(g, thread(light, 0.42), 0.025, [2.42, -i * 0.36], [3.1 + hit * 0.5, -i * 0.36 - 0.02], [3.8, -i * 0.36]);
    line(g, light ? '#7d88a3' : '#f3f5fa', 0.12, [2.38, 0], [2.38, -2.16], [3.74, -2.16], [3.94, 0]);
  },
  front: (g, { t, on, light }) => {
    const k = loop(t, 2);
    const far = k < 0.24 ? k / 0.24 : k < 0.5 ? 1 : 1 - ease((k - 0.5) / 0.44);
    const x = mix(1.72, mix(1.72, 3.24, far), on);
    const y = -0.3 - on * (k < 0.24 ? sin(((k / 0.24) * Math.PI) / 1.6) * 0.95 : k < 0.5 ? 0.88 * (1 - ((k - 0.24) / 0.26) ** 2) : 0);
    disc(g, 'rgba(0, 0, 0, 0.2)', x, 0.02, 0.28, 0.05);
    at(
      g,
      x,
      y,
      () => {
        if (light) disc(g, '#7d88a3', 0, 0, 0.33);
        disc(g, '#f6f7fb', 0, 0, 0.3);
        disc(g, 'rgba(20, 24, 48, 0.14)', 0.06, 0.08, 0.22);
        disc(g, '#f6f7fb', -0.03, -0.03, 0.25);
        for (let i = 0; i < 5; i++) {
          const turn = (i * Math.PI * 2) / 5;
          disc(g, '#20242f', Math.cos(turn) * 0.24, sin(turn) * 0.24, 0.07);
        }
        disc(g, '#20242f', 0, 0, 0.1);
      },
      x * 3.3,
    );
  },
};

const electric: Act = {
  pose: ({ t, on }) => ({ turn: -0.14 * on + 0.08 * sin(t * 9) * on, lift: 0.1 * Math.max(0, sin(t * 9)) * on }),
  held: (g, p) =>
    guitar(
      g,
      p,
      () => {
        const lacquer = g.createLinearGradient(-0.5, -0.5, 0.8, 0.5);
        lacquer.addColorStop(0, p.pen);
        lacquer.addColorStop(1, p.pen2);
        shape(
          g,
          '#1a1420',
          'M-0.5 -0.46C-0.3 -0.2 -0.1 -0.3 0.2 -0.36C0.66 -0.46 0.98 -0.22 0.94 0.06C0.9 0.4 0.44 0.46 0.12 0.36C-0.1 0.3 -0.22 0.28 -0.44 0.46C-0.46 0.24 -0.3 0.14 -0.34 0C-0.32 -0.14 -0.5 -0.24 -0.5 -0.46Z',
        );
        shape(
          g,
          lacquer,
          'M-0.42 -0.34C-0.28 -0.14 -0.08 -0.22 0.2 -0.29C0.6 -0.38 0.9 -0.18 0.87 0.06C0.83 0.33 0.44 0.39 0.14 0.29C-0.08 0.22 -0.2 0.21 -0.36 0.33C-0.36 0.2 -0.24 0.12 -0.26 0C-0.24 -0.12 -0.4 -0.2 -0.42 -0.34Z',
        );
        box(g, '#f5f2ea', 0.02, 0.12, 0.1, 0.24, 0.03);
        box(g, '#f5f2ea', 0.28, 0.12, 0.1, 0.24, 0.03);
        disc(g, '#f5f2ea', 0.6, 0.16, 0.055);
      },
      '#5b3a22',
      '#3a2f48',
    ),
  front: (g, p) => {
    const { t, on, pen } = p;
    const shake = sin(t * 41) * 0.035 * on;
    at(g, 2.85 + shake, 0, () => {
      box(g, '#4b4660', 0, 0, 1.6, 1.86, 0.12);
      box(g, '#6a6484', 0, -0.12, 1.36, 1.2, 0.08);
      for (const [x, y] of [
        [-0.33, -0.42],
        [0.33, -0.42],
        [-0.33, -1],
        [0.33, -1],
      ] as const) {
        disc(g, '#16141d', x, y, 0.27);
        disc(g, '#3f3b50', x, y, 0.17 + 0.03 * Math.abs(sin(t * 20)) * on);
        disc(g, '#16141d', x, y, 0.07);
      }
      box(g, BRASS, 0, -1.44, 1.36, 0.28, 0.04);
      for (let i = 0; i < 5; i++) disc(g, '#221f2b', -0.5 + i * 0.25, -1.58, 0.06);
      disc(g, on > 0.3 ? '#ff4b3e' : '#7d2f2a', 0.6, -1.58, 0.045);
    });
    // Разряд на каждый удар
    const hit = Math.max(0, sin(t * 9)) ** 3 * on;
    g.save();
    g.globalAlpha *= hit;
    for (const [x, s] of [
      [2.3, 1],
      [2.9, 1.25],
      [3.45, 0.9],
    ] as const)
      at(
        g,
        x,
        -2.05,
        () => poly(g, x === 2.9 ? '#ffe066' : pen, [0.06, 0], [-0.16, -0.42], [0, -0.42], [-0.08, -0.86], [0.2, -0.32], [0.05, -0.32]),
        0,
        s,
      );
    g.restore();
    notes(g, p, 1.1, -1.8);
  },
};

const rocker: Act = {
  pose: ({ t, on }) => ({ turn: (0.05 + 0.26 * Math.abs(sin(t * 6.2))) * on, lift: 0.08 * Math.abs(sin(t * 6.2)) * on }),
  back: (g, { t, on, pen, pen2 }) => {
    // Свет рампы
    [pen, pen2, '#7df3ff'].forEach((ink, i) => {
      const x = -1 + i * 1.7;
      const foot = x + 0.7 * sin(t * 1.8 + i * 2) * on;
      const beam = g.createLinearGradient(0, -4.2, 0, 0);
      beam.addColorStop(0, 'transparent');
      beam.addColorStop(0.3, ink);
      beam.addColorStop(1, 'transparent');
      g.save();
      g.globalAlpha *= 0.12 + 0.34 * on;
      poly(g, beam, [x - 0.12, -6], [x + 0.12, -6], [foot + 0.95, 0], [foot - 0.95, 0]);
      g.restore();
    });
  },
  held: (g) => {
    // Ирокез
    for (let i = 0; i < 6; i++) {
      const x = 0.02 + i * 0.17;
      const h = 0.62 - Math.abs(i - 2.4) * 0.09;
      poly(g, i % 2 ? '#ff3d6e' : '#ff6a3d', [x - 0.13, -1.22 - i * 0.012], [x - 0.1 - h * 0.18, -1.3 - h], [x + 0.13, -1.24]);
    }
    // Очки
    shape(g, '#14131b', 'M0.42 -1.08L1.14 -1.02L1.08 -0.8C1 -0.72 0.94 -0.78 0.92 -0.92L0.84 -0.92C0.8 -0.72 0.56 -0.7 0.5 -0.88Z');
    line(g, 'rgba(255, 255, 255, 0.55)', 0.04, [0.58, -0.98], [0.66, -0.84]);
  },
  front: (g, p) => {
    const { t, on } = p;
    at(
      g,
      1.86,
      0,
      () => {
        line(g, '#4a4f60', 0.09, [-0.36, -0.02], [0, -0.22], [0.36, -0.02]);
        line(g, '#8d94a8', 0.08, [0, -0.2], [0, -1.3], [-0.24, -1.42]);
        disc(g, '#2a2d38', -0.34, -1.44, 0.17, 0.14, 0.4);
        line(g, '#c3cad8', 0.03, [-0.44, -1.36], [-0.28, -1.54]);
      },
      0.05 * sin(t * 6.2) * on,
    );
    box(g, '#45405a', 3.2, 0, 1.06, 1.9, 0.1);
    disc(g, '#6a6484', 3.2, -0.56, 0.4);
    disc(g, '#14121b', 3.2, -0.56, 0.26 + 0.05 * Math.abs(sin(t * 12.4)) * on);
    disc(g, '#6a6484', 3.2, -1.38, 0.26);
    disc(g, '#14121b', 3.2, -1.38, 0.14 + 0.03 * Math.abs(sin(t * 12.4)) * on);
    notes(g, p, 2, -1.8);
  },
};

const stars: Act = {
  pose: ({ t, on }) => ({ turn: 0.05 * sin(t * 8) * on, lift: 0.22 * Math.max(0, sin(t * 4)) * on }),
  front: (g, { t, on, pen, pen2 }) => {
    glow(g, '255, 208, 64', 2.55, -1.2, 1.6, 0.35 + 0.65 * on);
    // Телефон боком, на экране — бой
    at(g, 2.55, -0.02, () => {
      box(g, '#343a4c', 0, 0, 2.3, 1.24, 0.2);
      box(g, '#2f8f6a', 0, -0.1, 2.02, 1.04, 0.1);
      for (const [x, y, w] of [
        [-0.6, -0.72, 0.34],
        [0.1, -0.3, 0.4],
        [0.62, -0.8, 0.3],
      ] as const)
        box(g, '#1f6b4f', x, y, w, 0.2, 0.08);
      disc(g, 'rgba(255, 255, 255, 0.28)', -0.7, -0.34, 0.19);
      disc(g, 'rgba(255, 255, 255, 0.75)', -0.7 + 0.08 * sin(t * 6) * on, -0.34 + 0.08 * Math.cos(t * 6) * on, 0.09);
      disc(g, 'rgba(255, 90, 80, 0.85)', 0.74, -0.32, 0.15 - 0.03 * Math.max(0, sin(t * 12)) * on);
    });
    for (let i = 0; i < 5; i++) {
      const k = loop(t + i * 0.32, 1.6);
      const turn = -Math.PI / 2 + (i - 2) * 0.5;
      g.save();
      g.globalAlpha *= on * (1 - k);
      star(g, i % 2 ? pen : pen2, 2.55 + Math.cos(turn) * k * 1.7, -1.9 + sin(turn) * k * 1.4, 0.17, t * 3 + i);
      g.restore();
    }
    const hop = -2 - 0.16 * Math.abs(sin(t * 4)) * on;
    star(g, '#b97708', 2.55, hop + 0.06, 0.66, 0.1 * sin(t * 4) * on);
    star(g, '#ffd23e', 2.55, hop, 0.62, 0.1 * sin(t * 4) * on);
    star(g, '#fff1b0', 2.47, hop - 0.08, 0.26, 0.1 * sin(t * 4) * on);
  },
};

const barbell: Act = {
  wear: 'band',
  pose: ({ t, on }) => {
    const up = ease(sin(loop(t, 2.4) * Math.PI) * 1.7) * on;
    return { sy: 1 - 0.14 * on * (1 - up) + 0.04 * up, sx: 1 + 0.06 * on * (1 - up), turn: up > 0.8 ? 0.025 * sin(t * 30) : 0 };
  },
  front: (g, { t, on }) => {
    const up = ease(sin(loop(t, 2.4) * Math.PI) * 1.7) * on;
    const tremble = up > 0.8 ? 0.03 * sin(t * 30) : 0;
    at(
      g,
      0.55,
      mix(-0.62, -2.5, up) + tremble,
      () => {
        line(g, '#aeb5c6', 0.11, [-1.9, 0], [2.4, 0]);
        for (const side of [-1, 1]) {
          const x = side < 0 ? -1.5 : 2;
          box(g, '#e5484d', x, 0.62, 0.26, 1.24, 0.1);
          box(g, 'rgba(255, 255, 255, 0.24)', x - 0.07, 0.54, 0.05, 1.08, 0.02);
          box(g, '#31343f', x + side * 0.24, 0.46, 0.2, 0.92, 0.08);
        }
        // Лапки на грифе
        disc(g, PAW, -0.28, 0.02, 0.17, 0.14);
        disc(g, PAW, 0.72, 0.02, 0.17, 0.14);
      },
      0.02 * sin(t * 3) * on,
    );
  },
};

const developer: Act = {
  held: (g) => glasses(g, '#22242e'),
  pose: ({ t, on }) => ({ turn: 0.05 * on, sy: 1 - 0.025 * Math.abs(sin(t * 9)) * on }),
  front: (g, { t, on, pen, pen2 }) => {
    const x = 2.7;
    box(g, '#7b8296', x, 0, 0.9, 0.1, 0.04);
    box(g, '#5d6378', x, -0.06, 0.2, 0.5);
    box(g, '#4a5268', x, -0.46, 2.3, 1.62, 0.12);
    box(g, '#121622', x, -0.55, 2.12, 1.44, 0.06);
    glow(g, '110, 160, 255', x, -1.2, 1.7, 0.16 + 0.3 * on);
    const code: [number, number, string][] = [
      [0, 0.7, pen],
      [0.2, 1.1, '#aeb8d0'],
      [0.4, 0.8, '#5fd38a'],
      [0.4, 1.2, '#aeb8d0'],
      [0.2, 0.5, pen2],
      [0, 0.25, pen],
    ];
    const typed = mix(code.length, loop(t, 3.6) * 7.4, on);
    code.forEach(([indent, width, ink], i) => {
      const k = clamp(typed - i);
      if (k > 0) line(g, ink, 0.09, [1.8 + indent, -1.8 + i * 0.21], [1.8 + indent + width * k, -1.8 + i * 0.21]);
    });
    const row = Math.min(code.length - 1, Math.floor(typed));
    if (on > 0.3 && loop(t, 0.5) < 0.6) box(g, '#fff', 1.94 + code[row]![0] + code[row]![1] * clamp(typed - row), -1.73 + row * 0.21, 0.06, 0.16);
    // Клавиатура под лапками
    poly(g, '#c3cad8', [1.02, 0], [1.98, 0], [1.88, -0.15], [1.12, -0.15]);
    disc(g, PAW, 1.3, -0.2 - 0.08 * Math.max(0, sin(t * 18)) * on, 0.14, 0.09);
    disc(g, PAW, 1.66, -0.2 - 0.08 * Math.max(0, -sin(t * 18)) * on, 0.14, 0.09);
  },
};

const skater: Act = {
  pose: ({ t, on }) => {
    // Поворот вокруг себя: силуэт сжимается и разворачивается
    const turn = Math.cos(t * 6.5);
    const face = mix(1, Math.sign(turn) * Math.max(0.16, Math.abs(turn)), on > 0.35 ? 1 : 0);
    return { face, lift: 0.1 + 0.16 * on, turn: -0.06 * on, sy: 1 + 0.05 * on };
  },
  back: (g, { t, on }) => {
    disc(g, '#bfe3ff', 0.7, 0.02, 3, 0.26);
    disc(g, '#e3f4ff', 0.5, -0.02, 2.5, 0.17);
    for (let i = 0; i < 3; i++) {
      g.save();
      g.globalAlpha *= 0.7;
      g.strokeStyle = '#8fc4ee';
      g.lineWidth = 0.035;
      g.beginPath();
      g.ellipse(0.1 + i * 0.5, 0, 0.8 + i * 0.4, 0.1 + i * 0.03, 0, 0.2 + t * on, 2.7 + t * on);
      g.stroke();
      g.restore();
    }
    // Кубок
    box(g, '#8a5a1c', 2.86, -0.02, 0.56, 0.2, 0.04);
    box(g, BRASS, 2.86, -0.2, 0.14, 0.4);
    shape(g, '#f0c04a', 'M2.44 -1.42L3.28 -1.42C3.28 -0.84 3.08 -0.56 2.86 -0.56C2.64 -0.56 2.44 -0.84 2.44 -1.42Z');
    shape(g, '#fbe08c', 'M2.54 -1.36L2.7 -1.36C2.7 -0.98 2.74 -0.78 2.8 -0.66C2.62 -0.74 2.54 -0.98 2.54 -1.36Z');
    bend(g, BRASS, 0.07, [2.46, -1.32], [2.12, -1.26], [2.54, -0.86]);
    bend(g, BRASS, 0.07, [3.26, -1.32], [3.6, -1.26], [3.18, -0.86]);
  },
  held: (g) => {
    for (const x of [-0.4, 0.5]) {
      line(g, '#7f8aa3', 0.05, [x - 0.14, -0.02], [x - 0.14, 0.09]);
      line(g, '#7f8aa3', 0.05, [x + 0.18, -0.02], [x + 0.18, 0.09]);
      line(g, '#dfe7f5', 0.06, [x - 0.3, 0.1], [x + 0.32, 0.1], [x + 0.4, 0.05]);
    }
  },
  front: (g, { t, on }) => {
    for (let i = 0; i < 7; i++) {
      const k = loop(t + i * 0.23, 1.3);
      const turn = i * 2.4;
      g.save();
      g.globalAlpha *= on * (1 - k);
      disc(g, '#fff', Math.cos(turn) * (0.8 + k * 1.2), -0.1 - k * 0.7 * Math.abs(sin(turn * 1.7)), 0.05);
      g.restore();
    }
  },
};

const career: Act = {
  pose: ({ t, on }) => ({ lift: 0.3 * Math.abs(sin(t * 4.2)) * on, turn: -0.06 * on }),
  back: (g, { t, on, pen, pen2 }) => {
    // Портфель за спиной
    at(g, -1.5, 0, () => {
      box(g, '#5b3418', 0, 0, 0.94, 0.7, 0.1);
      box(g, '#7a4a24', 0, -0.36, 0.94, 0.34, 0.1);
      box(g, BRASS, 0, -0.3, 0.14, 0.14, 0.03);
      bend(g, '#3d210d', 0.07, [-0.2, -0.7], [0, -0.94], [0.2, -0.7]);
    });
    const k = mix(1, ease(loop(t, 2.8) * 1.6), on);
    [0.55, 0.95, 1.45, 2.1].forEach((h, i) => {
      const grown = h * mix(0.35, 1, clamp(k * 2 - i * 0.28));
      box(g, i === 3 ? pen : pen2, 1.86 + i * 0.52, 0, 0.4, grown, [0.07, 0.07, 0, 0]);
    });
    const tip = clamp(k * 1.4 - 0.2);
    const px = mix(1.66, 3.5, tip);
    const py = mix(-0.95, -2.75, tip ** 1.4);
    bend(g, '#4ade80', 0.1, [1.66, -0.95], [mix(1.66, 2.7, tip), mix(-0.95, -1.25, tip)], [px, py]);
    at(g, px, py, () => poly(g, '#4ade80', [0.24, -0.24], [-0.16, -0.2], [0.18, 0.16]));
  },
  held: (g) => {
    // Воротничок и галстук
    poly(g, '#f6f7fb', [0.18, -0.62], [0.5, -0.5], [0.3, -0.36]);
    poly(g, '#f6f7fb', [0.5, -0.5], [0.78, -0.5], [0.66, -0.34]);
    poly(g, '#d3202a', [0.44, -0.52], [0.62, -0.5], [0.58, -0.38], [0.46, -0.38]);
    poly(g, '#e5343c', [0.46, -0.4], [0.58, -0.4], [0.7, -0.02], [0.54, 0.06], [0.4, -0.04]);
  },
};

const cadet: Act = {
  pose: ({ t, on }) => ({ run: 0.85 * on, leg: t * 7.6, lift: 0.07 * Math.abs(sin(t * 7.6)) * on, turn: -0.05 * on }),
  held: (g) => {
    // Фуражка: чёрный верх, красный околыш
    shape(g, '#c8202c', 'M0.26 -1.5L1.04 -1.46L1.08 -1.2C0.82 -1.12 0.46 -1.12 0.24 -1.2Z');
    shape(g, '#343a52', 'M-0.02 -1.62C-0.04 -1.96 0.5 -2.12 0.86 -2.04C1.24 -1.96 1.38 -1.72 1.3 -1.56C1.08 -1.4 0.24 -1.38 -0.02 -1.62Z');
    shape(g, '#4a5272', 'M0.14 -1.74C0.26 -1.96 0.6 -2.02 0.86 -1.96C0.62 -1.92 0.38 -1.84 0.3 -1.62Z');
    bend(g, '#c8202c', 0.05, [-0.01, -1.6], [0.64, -1.32], [1.3, -1.55]);
    shape(g, '#14161f', 'M0.62 -1.18C0.9 -1.2 1.16 -1.3 1.34 -1.12C1.24 -0.98 0.9 -1 0.64 -1.08Z');
    line(g, 'rgba(255, 255, 255, 0.35)', 0.03, [0.86, -1.13], [1.18, -1.14]);
    disc(g, BRASS, 0.84, -1.32, 0.085, 0.1);
    // Погон
    at(
      g,
      -0.12,
      -1.42,
      () => {
        box(g, '#c8202c', 0, 0.1, 0.66, 0.24, 0.05);
        line(g, '#f4d98a', 0.03, [-0.2, 0], [0.22, 0]);
      },
      0.22,
    );
  },
  front: (g, { t, on }) => {
    at(g, 2.05, 0, () => {
      box(g, '#c8202c', 0, -0.12, 1.24, 0.92);
      for (let i = 0; i < 3; i++) line(g, '#f4d98a', 0.035, [-0.6 + i * 0.4, -0.94], [-0.4 + i * 0.4, -0.2], [-0.2 + i * 0.4, -0.94]);
      box(g, '#f3efe4', 0, -0.92, 1.36, 0.16, 0.05);
      box(g, '#f3efe4', 0, -0.04, 1.36, 0.16, 0.05);
      disc(g, '#fffdf6', 0, -1.06, 0.68, 0.13);
    });
    const beat = (phase: number) => Math.abs(sin(t * 7.6 + phase)) * on;
    for (const [x, phase] of [
      [1.7, 0],
      [2.3, Math.PI / 2],
    ] as const)
      at(
        g,
        x,
        -1.12,
        () => {
          line(g, '#a8703a', 0.075, [0, 0], [-0.62, -0.56]);
          disc(g, '#e0b27a', 0.02, 0.01, 0.075, 0.06, 0.7);
          disc(g, PAW, -0.6, -0.54, 0.12, 0.1);
        },
        0.1 + 0.5 * beat(phase),
      );
  },
};

const KIDNEY =
  'M-0.06 -0.52C0.3 -0.6 0.42 -0.26 0.4 0.02C0.38 0.36 0.18 0.56 -0.06 0.5C-0.26 0.44 -0.22 0.24 -0.1 0.14C-0.02 0.06 -0.02 -0.06 -0.1 -0.14C-0.24 -0.26 -0.26 -0.46 -0.06 -0.52Z';

/** 2,3 почки: рентген находит две целые и ещё треть третьей */
const kidneys: Act = {
  pose: ({ t, on }) => {
    const k = loop(t, 3.6);
    const wow = clamp(1 - Math.abs(k - 0.62) / 0.07);
    return { turn: -0.08 * on - 0.1 * wow * on, lift: 0.4 * wow * on };
  },
  front: (g, { t, on, pen }) => {
    const k = mix(1, loop(t, 3.6), on);
    const wave = (from: number) => ease(clamp((k - from) / 0.08));
    line(g, '#6c7488', 0.12, [2.75, 0], [2.75, -0.5]);
    line(g, '#6c7488', 0.12, [2.2, -0.03], [3.3, -0.03]);
    glow(g, '110, 190, 255', 2.75, -1.6, 1.9, 0.2 + 0.25 * on);
    box(g, '#8b94aa', 2.75, -0.42, 2.44, 2.46, 0.16);
    box(g, '#0b1e33', 2.75, -0.52, 2.24, 2.26, 0.1);
    // Рёбра и позвоночник — еле видно, как на снимке
    for (let i = 0; i < 4; i++)
      for (const side of [-1, 1])
        bend(
          g,
          'rgba(150, 205, 255, 0.17)',
          0.09,
          [2.75 + side * 0.08, -2.62 + i * 0.34],
          [2.75 + side * 0.86, -2.7 + i * 0.34],
          [2.75 + side * 0.94, -2.28 + i * 0.34],
        );
    for (let i = 0; i < 7; i++) box(g, 'rgba(150, 205, 255, 0.2)', 2.75, -1.12 - i * 0.22, 0.17, 0.15, 0.04);
    const bean = (x: number, turn: number, size: number, part: number, tilt: number) => {
      if (size <= 0.01) return;
      at(
        g,
        x,
        -1.76 + 0.05 * sin(t * 4 + x * 3) * on,
        () => {
          if (part < 1) {
            // Чего нет — пунктиром
            g.save();
            g.setLineDash([0.09, 0.08]);
            g.lineWidth = 0.04;
            g.strokeStyle = 'rgba(255, 170, 170, 0.75)';
            g.stroke(new Path2D(KIDNEY));
            g.restore();
            g.beginPath();
            g.rect(-0.6, 0.6 - 1.2 * part, 1.2, 1.2);
            g.clip();
          }
          shape(g, '#e0626a', KIDNEY);
          disc(g, 'rgba(255, 255, 255, 0.28)', 0.18, -0.3, 0.09, 0.15, 0.5);
          if (part < 1) return;
          for (const eye of [0.08, 0.27]) disc(g, '#3a1016', eye, -0.05, 0.035, 0.055);
          bend(g, '#3a1016', 0.035, [0.1, 0.1], [0.18, 0.2], [0.27, 0.1]);
        },
        turn + tilt * sin(t * 4) * on,
        size,
      );
    };
    g.save();
    at(g, 2.12, 0, () => (g.scale(-1, 1), bean(0, 0.12, 0.92 * wave(0.1), 1, 0.08)));
    g.restore();
    bean(2.88, 0.12, 0.92 * wave(0.3), 1, 0.08);
    g.save();
    bean(3.52, 0.12, 0.66 * wave(0.55), 0.36, 0);
    g.restore();
    const count = k < 0.12 ? '0' : k < 0.32 ? '1' : k < 0.58 ? '2' : '2,3';
    text(g, count === '2,3' ? pen : '#9ed0ff', count, 2.75, -0.82, 0.46, '700 1px Unbounded, sans-serif');
    // Луч сканера идёт сверху вниз
    const scan = loop(t, 1.8);
    if (on > 0.05) line(g, `rgba(150, 225, 255, ${0.5 * on * (1 - scan * 0.6)})`, 0.045, [1.7, -2.7 + scan * 2.1], [3.8, -2.7 + scan * 2.1]);
  },
};

const reader: Act = {
  held: (g) => glasses(g, '#a8402f'),
  pose: ({ t, on }) => ({ turn: 0.09 + 0.03 * sin(t * 2.4) * on }),
  back: (g, { pen, pen2 }) => {
    const pile: [string, number, number][] = [
      ['#3f6fd8', 1.5, 0],
      [pen, 1.3, 0.08],
      ['#2f8f6a', 1.42, -0.06],
      [pen2, 1.2, 0.05],
      ['#8a5ad8', 1.32, -0.03],
    ];
    pile.forEach(([ink, w, dx], i) => {
      box(g, ink, 3 + dx, -i * 0.3, w, 0.29, 0.04);
      box(g, '#f6efdd', 3 + dx + w / 2 - 0.06, -i * 0.3 - 0.05, 0.14, 0.19);
      line(g, 'rgba(255, 255, 255, 0.4)', 0.03, [3 + dx - w / 2 + 0.16, -i * 0.3 - 0.26], [3 + dx - w / 2 + 0.16, -i * 0.3 - 0.04]);
    });
  },
  front: (g, { t, on }) => {
    at(g, 1.72, -0.1, () => {
      shape(g, '#7a3b2a', 'M-0.76 0.06L-0.74 -0.42L0 -0.2L0.74 -0.42L0.76 0.06L0 0.16Z');
      shape(g, '#fbf4e2', 'M-0.7 -0.02C-0.46 -0.14 -0.2 -0.1 0 0.06L0 -0.44C-0.2 -0.62 -0.46 -0.64 -0.7 -0.52Z');
      shape(g, '#efe4c8', 'M0.7 -0.02C0.46 -0.14 0.2 -0.1 0 0.06L0 -0.44C0.2 -0.62 0.46 -0.64 0.7 -0.52Z');
      for (let i = 0; i < 3; i++) {
        line(g, '#b9ab8a', 0.025, [-0.58, -0.4 + i * 0.12], [-0.12, -0.36 + i * 0.12]);
        line(g, '#b9ab8a', 0.025, [0.58, -0.4 + i * 0.12], [0.12, -0.36 + i * 0.12]);
      }
      // Страница перелистывается
      const k = loop(t, 1.5);
      if (on > 0.05 && k < 0.6) {
        const w = Math.cos((k / 0.6) * Math.PI) * 0.7;
        g.save();
        g.globalAlpha *= on;
        poly(
          g,
          w > 0 ? '#fffaf0' : '#f1e8d0',
          [0, 0.05],
          [w, -0.04 - sin((k / 0.6) * Math.PI) * 0.28],
          [w, -0.54 - sin((k / 0.6) * Math.PI) * 0.3],
          [0, -0.44],
        );
        g.restore();
      }
    });
  },
};

const knitting: Act = {
  pose: ({ t, on }) => ({ turn: 0.04 * sin(t * 5) * on }),
  held: (g, { t, on, pen, pen2 }) => {
    // Шарф: чем дольше вяжет, тем длиннее
    const long = mix(0.6, 0.6 + 0.36 * ease(loop(t, 5) * 1.3), on);
    const stripes = Math.ceil(long / 0.16);
    for (let i = 0; i < stripes; i++) box(g, i % 2 ? pen2 : pen, 0.16 - 0.02 * i, -0.62 + Math.min(long, (i + 1) * 0.16), 0.36, 0.17, 0.02);
    bend(g, pen, 0.28, [0.06, -0.78], [0.44, -0.36], [0.86, -0.5]);
    for (const [x, y] of [
      [0.22, -0.68],
      [0.44, -0.58],
      [0.66, -0.54],
    ] as const)
      line(g, pen2, 0.07, [x, y - 0.08], [x + 0.03, y + 0.12]);
  },
  front: (g, { t, on, pen, pen2, light }) => {
    // Спицы
    const click = sin(t * 10) * 0.12 * on;
    at(
      g,
      1.62,
      -0.62,
      () => {
        line(g, light ? '#8c96ad' : '#d8dfec', 0.055, [-0.5, 0.3], [0.52, -0.42]);
        disc(g, '#e5484d', 0.54, -0.44, 0.07);
      },
      click,
    );
    at(
      g,
      1.62,
      -0.62,
      () => {
        line(g, light ? '#7d88a3' : '#eef2fa', 0.055, [-0.48, -0.14], [0.6, 0.02]);
        disc(g, '#e5484d', 0.62, 0.03, 0.07);
      },
      -click,
    );
    const roll = t * 1.6 * on;
    const x = 2.95 + 0.14 * sin(t * 1.6) * on;
    bend(g, pen, 0.045, [1.5, -0.52], [2.1, 0.12], [x - 0.3, -0.22]);
    at(
      g,
      x,
      -0.56,
      () => {
        disc(g, pen, 0, 0, 0.56);
        disc(g, 'rgba(0, 0, 0, 0.14)', 0.08, 0.1, 0.46);
        disc(g, pen, -0.02, -0.02, 0.48);
        for (let i = 0; i < 4; i++) {
          bend(g, pen2, 0.05, [-0.46, -0.2 + i * 0.13], [0, -0.5 + i * 0.24], [0.44, -0.24 + i * 0.15]);
          bend(g, 'rgba(255, 255, 255, 0.35)', 0.035, [-0.3 + i * 0.16, -0.44], [0.12 + i * 0.1, 0], [-0.26 + i * 0.17, 0.44]);
        }
      },
      roll,
    );
  },
};

/** Логин → номер. Кого здесь нет, тот просто стоит */
export const ACTS: Record<string, Act> = {
  AlexGromov63: candle,
  OMNIlos: basketball,
  yukinohidesu: linux,
  artemiks727: deer,
  'Xnow1-jpg': builder,
  MaxDemidov08: contest,
  AIAlDem: bratuha,
  CHuD00: acoustic,
  h1xman: cola,
  Noname132089: banhammer,
  Max112008: football,
  LazerProOk1: electric,
  RedstoneLord: rocker,
  zur1kov: stars,
  Ficror: barbell,
  'ima-kir-study': developer,
  sniper2450: skater,
  davidossss: career,
  KaplanianArman: cadet,
  Art21kir: kidneys,
  maryasch: reader,
  EkaterinaPopova6: knitting,
};
