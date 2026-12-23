/**
 * Два ряда петербургских домов для вида «Крыши»: дальний и ближний. Рисуются один раз обычным холстом; полосы друг над другом:
 * цвет ряда и его огни (красный — яркость окна, зелёный — своё число: по нему окна гаснут к ночи порознь). Освещает их видеокарта.
 */
export const ROWS = { width: 1200, height: 150, strips: 4 };
const SCALE = 2;

const WALLS = ['#d9a45f', '#c98a5e', '#d8c3a0', '#b9705a', '#8fa08d', '#b7a79c', '#dcb877', '#9c8f95'];
const ROOFS = ['#8c4a3a', '#6f3d36', '#4c6a60', '#59616f', '#464c5b', '#7d5546'];

export function drawRoofs(snowy: boolean): HTMLCanvasElement {
  const { width, height, strips } = ROWS;
  const sheet = Object.assign(document.createElement('canvas'), { width: width * SCALE, height: height * strips * SCALE });
  const pen = sheet.getContext('2d')!;
  let state = 29;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)]!;
  /** Полоса: 0 — снизу; y — вверх */
  let row = 0;
  const strip = (light: boolean) => pen.setTransform(SCALE, 0, 0, -SCALE, 0, (strips - row * 2 - (light ? 1 : 0)) * height * SCALE);

  const box = (x: number, y: number, w: number, h: number, color: string) => {
    pen.fillStyle = color;
    pen.fillRect(x, y, w, h);
  };
  const shape = (color: string, ...points: [number, number][]) => {
    pen.fillStyle = color;
    pen.beginPath();
    for (const [x, y] of points) pen.lineTo(x, y);
    pen.fill();
  };
  const shade = (x: number, y: number, w: number, h: number, power: number) => box(x, y, w, h, `rgb(18 16 40 / ${power})`);
  const light = (x: number, y: number, w: number, h: number, power: number) => {
    strip(true);
    box(x, y, w, h, `rgb(${Math.round(power * 255)} ${Math.round(random() * 255)} 0)`);
    strip(false);
  };
  /** Окно в наличнике: рама крестом, подоконник; share — горит ли свет */
  const pane = (x: number, y: number, w: number, h: number, share: number) => {
    box(x - 1, y - 1, w + 2, h + 2.2, 'rgb(255 250 240 / 0.62)');
    box(x - 1.6, y - 1.8, w + 3.2, 1, 'rgb(255 250 240 / 0.8)');
    box(x, y, w, h, '#27304a');
    shape('rgb(170 195 230 / 0.28)', [x, y + h], [x + w * 0.7, y + h], [x, y + h * 0.35]);
    if (random() < share) light(x, y, w, h, 0.55 + random() * 0.45);
    box(x + w / 2 - 0.35, y, 0.7, h, 'rgb(240 236 228 / 0.85)');
    box(x, y + h * 0.66, w, 0.7, 'rgb(240 236 228 / 0.85)');
    strip(true);
    pen.globalCompositeOperation = 'destination-out';
    box(x + w / 2 - 0.35, y, 0.7, h, '#000');
    box(x, y + h * 0.66, w, 0.7, '#000');
    pen.globalCompositeOperation = 'source-over';
    strip(false);
  };
  const snow = (...points: [number, number][]) => snowy && shape('#eef2fb', ...points);
  /** Труба: кирпич, оголовок, дымники */
  const chimney = (x: number, y: number, w: number, h: number) => {
    const brick = pick(['#8f5444', '#7a4a42', '#a0644c', '#b7a392']);
    box(x, y, w, h, brick);
    shade(x + w * 0.62, y, w * 0.38, h, 0.3);
    for (let up = 2.4; up < h - 1; up += 2.4) box(x, y + up, w, 0.35, 'rgb(20 10 20 / 0.22)');
    box(x - 1, y + h, w + 2, 1.7, '#5b4644');
    const pots = Math.max(1, Math.round(w / 4.4));
    for (let at = 0; at < pots; at++) box(x + ((at + 0.5) * w) / pots - 1.1, y + h + 1.7, 2.2, 3.4, '#6d4238');
    snow([x - 1, y + h + 1.7], [x - 0.6, y + h + 3.4], [x + w * 0.6, y + h + 3.8], [x + w + 1, y + h + 1.7]);
  };
  const antenna = (x: number, y: number, h: number) => {
    box(x, y, 0.8, h, '#3a3d4c');
    for (const [up, half] of [
      [1, 5],
      [3.4, 4],
      [5.8, 5.6],
    ] as const)
      box(x + 0.4 - half, y + h - up, half * 2, 0.7, '#3a3d4c');
  };
  /** Слуховое окно на скате */
  const dormer = (x: number, y: number, s: number, wall: string, roof: string) => {
    box(x, y, 12 * s, 9 * s, wall);
    pane(x + 3 * s, y + 1.6 * s, 6 * s, 6.4 * s, 0.75);
    shape(roof, [x - 1.6 * s, y + 9 * s], [x + 6 * s, y + 15 * s], [x + 13.6 * s, y + 9 * s]);
    shade(x + 6 * s, y + 9 * s, 5 * s, 1.4 * s, 0.25);
    snow([x - 1.6 * s, y + 9.4 * s], [x + 6 * s, y + 16.4 * s], [x + 13.6 * s, y + 9.4 * s], [x + 6 * s, y + 13.4 * s]);
  };

  const house = (x: number, w: number, h: number) => {
    const wall = pick(WALLS);
    const roof = pick(ROOFS);
    const kind = random();
    const rise = 15 + random() * 11;
    // ---------- Крыша
    const lean = kind < 0.62 ? 12 + random() * 8 : 2;
    if (kind < 0.84) {
      const face: [number, number][] = [
        [x - 1.5, h],
        [x + lean, h + rise],
        [x + w - lean, h + rise],
        [x + w + 1.5, h],
      ];
      const behind = [x + w * (0.14 + random() * 0.16), x + w * (0.62 + random() * 0.18)];
      for (const at of behind) if (random() < 0.82) chimney(at, h + rise - 3, 7 + random() * 9, 11 + random() * 11);
      if (random() < 0.55) antenna(x + w * (0.42 + random() * 0.12), h + rise - 1, 15 + random() * 9);
      shape(roof, ...face);
      pen.save();
      pen.beginPath();
      for (const [px, py] of face) pen.lineTo(px, py);
      pen.clip();
      for (let at = x; at < x + w; at += 5) {
        box(at, h, 0.6, rise, 'rgb(255 255 255 / 0.13)');
        box(at + 0.6, h, 0.6, rise, 'rgb(10 8 24 / 0.24)');
      }
      if (snowy) {
        // Снег лежит пластом, у свеса подтаял
        pen.fillStyle = '#e9eef9';
        pen.beginPath();
        pen.moveTo(x - 4, h + rise + 2);
        for (let at = x - 4; at <= x + w + 4; at += 7) pen.lineTo(at, h + 2 + random() * rise * 0.32);
        pen.lineTo(x + w + 4, h + rise + 2);
        pen.fill();
        for (let at = x; at < x + w; at += 5) box(at, h, 0.6, rise, 'rgb(90 104 150 / 0.13)');
      }
      shade(x + w - lean * 1.3, h, lean * 1.4 + 3, rise, 0.22);
      pen.restore();
      box(x + lean - 1, h + rise - 0.6, w - lean * 2 + 2, 1.4, snowy ? '#f6f8fd' : 'rgb(255 255 255 / 0.3)');
      const many = Math.floor((w - lean * 2) / 34);
      for (let at = 0; at < many; at++) if (random() < 0.8) dormer(x + lean + 6 + ((w - lean * 2) / many) * at, h + 1, 0.9, wall, roof);
    } else {
      // Щипец к улице с круглым окном
      const top = h + rise + 8;
      chimney(x + w * 0.76, h, 8, rise + 6);
      shape(wall, [x, h], [x + w / 2, top], [x + w, h]);
      shape(roof, [x - 2, h], [x + w / 2, top + 3], [x + w / 2, top - 0.6], [x + 2, h]);
      shape(roof, [x + w + 2, h], [x + w / 2, top + 3], [x + w / 2, top - 0.6], [x + w - 2, h]);
      snow([x - 2, h + 1], [x + w / 2, top + 4.6], [x + w + 2, h + 1], [x + w / 2, top + 1.6]);
      pen.fillStyle = 'rgb(255 250 240 / 0.7)';
      pen.beginPath();
      pen.arc(x + w / 2, h + 9, 5.4, 0, 7);
      pen.fill();
      pen.fillStyle = '#27304a';
      pen.beginPath();
      pen.arc(x + w / 2, h + 9, 4.2, 0, 7);
      pen.fill();
      strip(true);
      pen.fillStyle = 'rgb(230 90 0)';
      pen.beginPath();
      pen.arc(x + w / 2, h + 9, 4.2, 0, 7);
      pen.fill();
      strip(false);
    }
    // ---------- Стена
    box(x, 0, w, h, wall);
    box(x, 0, w, h, `rgb(${random() < 0.5 ? '255 240 210' : '30 20 50'} / 0.07)`);
    shade(x + w - 4, 0, 4, h, 0.2);
    box(x - 1.4, h - 2, w + 2.8, 2.4, 'rgb(255 248 232 / 0.75)');
    shade(x, h - 3.4, w, 1.4, 0.3);
    snow([x - 1.4, h + 0.2], [x - 1.4, h + 1.6], [x + w + 1.4, h + 1.6], [x + w + 1.4, h + 0.2]);
    const columns = Math.max(2, Math.round((w - 6) / 13.5));
    const step = (w - 6) / columns;
    for (let y = h - 17.5; y > 5; y -= 18.5) {
      for (let at = 0; at < columns; at++) pane(x + 3 + step * (at + 0.5) - 3.1, y, 6.2, 10.6, 0.5);
      box(x, y - 4.6, w, 0.9, 'rgb(255 248 232 / 0.38)');
    }
  };
  /** Угловая башенка с куполом и шпилем — таких на Петроградке в каждом квартале */
  const turret = (x: number, h: number) => {
    const wall = pick(WALLS);
    const roof = pick(ROOFS.slice(2, 5));
    box(x - 11, 0, 22, h, wall);
    shade(x + 4, 0, 7, h, 0.24);
    for (let y = h - 16; y > 0; y -= 18.5) for (const at of [-7.2, 1.6]) pane(x + at, y, 5.4, 11, 0.7);
    box(x - 13, h - 1.6, 26, 2.6, 'rgb(255 248 232 / 0.8)');
    pen.fillStyle = roof;
    pen.beginPath();
    pen.moveTo(x - 12, h + 1);
    pen.bezierCurveTo(x - 12.5, h + 13, x - 5, h + 17, x - 2.4, h + 24);
    pen.lineTo(x + 2.4, h + 24);
    pen.bezierCurveTo(x + 5, h + 17, x + 12.5, h + 13, x + 12, h + 1);
    pen.fill();
    shade(x + 3, h + 1, 8, 9, 0.18);
    box(x - 0.6, h + 23, 1.2, 14, '#c79a45');
    pen.fillStyle = '#e0b458';
    pen.beginPath();
    pen.arc(x, h + 30, 1.9, 0, 7);
    pen.fill();
    if (snowy) shape('#eef2fb', [x - 11.6, h + 5], [x - 9.6, h + 12], [x - 3.4, h + 19], [x + 1, h + 19], [x - 4, h + 11], [x - 6, h + 4]);
  };

  for (row = 0; row < 2; row++) {
    strip(false);
    const towers: [number, number][] = [];
    for (let x = 0; x < width - 1;) {
      let w = 62 + random() * 66;
      if (width - x - w < 60) w = width - x;
      const h = 54 + random() * 30;
      house(x, w, h);
      if (random() < 0.3 && x > 20) towers.push([x, h + 14 + random() * 8]);
      x += w;
    }
    for (const [x, h] of towers) turret(x, h);
  }
  return sheet;
}
