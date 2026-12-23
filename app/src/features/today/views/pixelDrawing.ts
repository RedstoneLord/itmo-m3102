/**
 * Лист спрайтов вида «Пиксели»: точка рисунка — клетка на экране. Сглаживания нет нигде, поэтому рисуем по клетке, а не кривыми.
 * Цвет WINDOW — горящее окно: ночью видеокарта светит им (pixel.ts).
 */
export const SHEET = { width: 256, height: 96, strips: 1 };
const WINDOW = '#ffdc5a';

/** Спрайты: x, y (снизу), ширина, высота на листе */
export const SPRITE = {
  tree: [0, 0, 28, 34],
  pine: [30, 0, 18, 32],
  bush: [50, 0, 20, 12],
  flower: [72, 0, 9, 14],
  island: [84, 0, 66, 34],
  blocks: [0, 36, 64, 16],
  coin: [66, 36, 40, 12],
  cloud: [110, 38, 50, 20],
  puff: [162, 38, 30, 12],
  hall: [152, 0, 104, 36],
  flag: [200, 40, 48, 18],
} as const;

/** Как в знаке ИТМО: у «И» над правой стойкой точка */
const LETTERS = {
  И: ['0000011', '1100000', '1100111', '1101111', '1111011', '1110011', '1100011', '1100011'],
  Т: ['1111111', '1111111', '0011100', '0011100', '0011100', '0011100', '0011100', '0011100'],
  М: ['1100011', '1110111', '1111111', '1111111', '1101011', '1100011', '1100011', '1100011'],
  О: ['0111110', '1111111', '1100011', '1100011', '1100011', '1100011', '1111111', '0111110'],
};
/** Те же буквы помельче — на вывеску и флаг */
const SMALL = {
  И: ['0001', '1000', '1011', '1101', '1001'],
  Т: ['111', '010', '010', '010', '010'],
  М: ['10001', '11011', '10101', '10001', '10001'],
  О: ['0110', '1001', '1001', '1001', '0110'],
};

export function drawSheet(): HTMLCanvasElement {
  const { width, height } = SHEET;
  const sheet = Object.assign(document.createElement('canvas'), { width, height });
  const pen = sheet.getContext('2d')!;
  let state = 7;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  let [left, bottom] = [0, 0];
  const at = (name: keyof typeof SPRITE) => ([left, bottom] = SPRITE[name]);
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    pen.fillStyle = color;
    pen.fillRect(left + x, height - bottom - y - h, w, h);
  };
  const dot = (x: number, y: number, color: string) => box(x, y, 1, 1, color);
  /** Крона или облако из кругов: свет сверху слева, край темнее, переход — шахматкой */
  const blobs = (circles: [number, number, number][], [edge, dark, mid, light]: [string, string, string, string]) => {
    const inside = (x: number, y: number) => circles.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 < r * r);
    for (let y = -2; y < 40; y++)
      for (let x = -2; x < 70; x++) {
        if (!inside(x, y)) continue;
        const rim = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
        // Насколько клетка обращена к свету — по ближайшему кругу, в котором она лежит
        const lit = Math.max(...circles.map(([cx, cy, r]) => ((x - cx) ** 2 + (y - cy) ** 2 < r * r ? (y - cy - (x - cx) * 0.6) / r : -9)));
        const check = (x + y) % 2 === 0;
        dot(x, y, rim ? edge : lit > 0.62 || (lit > 0.42 && check) ? light : lit < -0.35 || (lit < -0.1 && check) ? dark : mid);
      }
  };
  const LEAF: [string, string, string, string] = ['#14532d', '#1f7a35', '#35a83f', '#8fdc4a'];
  const SOIL = ['#c9803a', '#9c5426'] as const;
  /** Земля шахматкой с травой поверху: under — сколько клеток земли в этом столбце */
  const turf = (w: number, top: number, under: (x: number) => number) => {
    for (let x = 0; x < w; x++) {
      const deep = under(x);
      for (let d = 0; d < deep; d++) {
        const y = top - d;
        const odd = (Math.floor(x / 6) + Math.floor(d / 6)) % 2;
        dot(x, y, d === deep - 1 ? '#4a2412' : x % 6 === 0 || d % 6 === 5 ? (odd ? '#7d3f1b' : '#a9652b') : SOIL[odd]!);
      }
      const teeth = 4 + [0, 1, 2, 2, 1, 0][x % 6]!;
      for (let d = 0; d < Math.min(teeth, deep); d++)
        dot(x, top - d, d === 0 ? '#b8f05a' : d === teeth - 1 ? '#14632f' : d < 3 ? '#5fce3e' : '#2f9a3a');
      if (x > 1 && x < w - 2 && random() < 0.3) dot(x, top + 1, '#5fce3e');
    }
  };

  at('tree');
  box(12, 0, 4, 14, '#7a4522');
  box(12, 0, 1, 14, '#4a2412');
  box(15, 0, 1, 14, '#a9652b');
  blobs(
    [
      [14, 23, 9.6],
      [7, 18, 6.6],
      [21, 18, 6.6],
      [14, 16, 6],
    ],
    LEAF,
  );
  for (const [x, y] of [
    [9, 20],
    [18, 25],
    [20, 16],
  ] as const) {
    box(x, y, 2, 2, '#e5342c');
    dot(x, y + 1, '#ff9c8a');
  }

  at('pine');
  box(8, 0, 3, 5, '#6b3a1c');
  for (let tier = 0; tier < 4; tier++)
    for (let row = 0; row < 8; row++) {
      const half = Math.round((8 - row) * (1 - tier * 0.17) + 0.5);
      for (let x = -half; x <= half; x++) {
        const edge = Math.abs(x) === half || row === 0;
        dot(9 + x, 4 + tier * 6 + row, edge ? '#0f4a3a' : x < -half * 0.2 ? '#3fb07a' : '#1f7f5a');
      }
    }

  at('bush');
  blobs(
    [
      [5, 3, 4.6],
      [10, 5, 6],
      [15, 3, 4.6],
    ],
    LEAF,
  );

  at('flower');
  box(3, 0, 3, 8, '#14532d');
  box(4, 0, 1, 8, '#5fce3e');
  box(2, 2, 2, 1, '#35a83f');
  box(5, 4, 2, 1, '#35a83f');
  box(2, 8, 5, 5, '#ff4f7b');
  box(3, 7, 3, 7, '#ff4f7b');
  box(1, 9, 7, 3, '#ff8aa8');
  box(3, 9, 3, 3, '#ffd23e');

  at('island');
  turf(66, 31, (x) => Math.max(6, Math.round(30 * Math.sin(((x + 1) / 67) * Math.PI) ** 0.62 - ((x * 7) % 5))));

  at('blocks');
  Object.values(LETTERS).forEach((rows, block) => {
    const x = block * 16;
    box(x, 0, 16, 16, '#5b2a10');
    box(x + 1, 1, 14, 14, '#f0a020');
    box(x + 1, 14, 14, 1, '#ffe27a');
    box(x + 1, 1, 1, 14, '#ffe27a');
    box(x + 2, 1, 13, 1, '#b8620f');
    box(x + 14, 1, 1, 13, '#b8620f');
    for (const [cx, cy] of [
      [2, 2],
      [13, 2],
      [2, 13],
      [13, 13],
    ] as const)
      dot(x + cx, cy, '#5b2a10');
    for (const [shift, color] of [
      [1, '#7d3a0c'],
      [0, '#fff6d8'],
    ] as const)
      rows.forEach((row, line) => [...row].forEach((bit, col) => bit === '1' && dot(x + 4 + col + shift, 11 - line - shift, color)));
  });

  at('coin');
  [5, 4, 1, 4].forEach((half, frame) => {
    for (let y = 0; y < 12; y++) {
      const w = Math.round(half * Math.sqrt(1 - ((y - 5.5) / 6.2) ** 2));
      for (let x = -w; x < Math.max(1, w); x++) {
        const edge = x === -w || x === Math.max(1, w) - 1 || y === 0 || y === 11;
        dot(frame * 10 + 5 + x, y, edge ? '#a85a08' : x < -w * 0.3 ? '#fff0a0' : '#ffc61a');
      }
    }
    if (half > 3) box(frame * 10 + 4, 3, 2, 6, '#c97a0c');
  });

  const CLOUD: [string, string, string, string] = ['#9fc4ee', '#bcd9f7', '#ffffff', '#ffffff'];
  at('cloud');
  blobs(
    [
      [9, 5, 6],
      [19, 9, 9],
      [31, 8, 8],
      [41, 5, 6],
      [25, 4, 6],
    ],
    CLOUD,
  );
  at('puff');
  blobs(
    [
      [6, 4, 4.4],
      [14, 6, 5.6],
      [23, 4, 4.4],
    ],
    CLOUD,
  );

  // Корпус на Кронверкском, 49: три этажа, середина выше, на крыше вывеска
  at('hall');
  const floors = (x: number, w: number, tall: number) => {
    box(x, 0, w, tall, '#e8c77e');
    box(x, 0, w, 4, '#a3835a');
    box(x, tall - 1, w, 1, '#fff2cf');
    box(x, tall - 3, w, 1, '#b8955c');
    for (let floor = 0; floor * 8 + 14 <= tall; floor++)
      for (let window = x + 3; window < x + w - 3; window += 6) {
        box(window, 6 + floor * 8, 3, 5, WINDOW);
        box(window, 11 + floor * 8, 3, 1, '#fff2cf');
      }
  };
  floors(0, 36, 24);
  floors(68, 36, 24);
  floors(35, 34, 30);
  for (let x = 37; x < 68; x += 6) box(x, 5, 1, 23, '#fff2cf');
  box(33, 30, 38, 1, '#7a5b36');
  box(48, 0, 8, 9, '#5b2a10');
  box(49, 0, 6, 8, WINDOW);

  // Флаг: каждая буква держится целиком, волна идёт от буквы к букве
  at('flag');
  for (let frame = 0; frame < 2; frame++) {
    let x = frame * 24;
    Object.values(SMALL).forEach((rows, letter) => {
      const w = rows[0]!.length + (letter === 3 ? 3 : letter ? 1 : 3);
      const lift = 4 + ((letter + frame) % 2);
      box(x, lift, w, 10, letter % 2 ? '#1f4ad0' : '#2f63f0');
      box(x, lift, w, 1, '#16389f');
      const start = x + (letter ? 0 : 2);
      rows.forEach((row, line) => [...row].forEach((bit, col) => bit === '1' && dot(start + col, lift + 7 - line, '#ffffff')));
      x += w;
    });
  }
  return sheet;
}
