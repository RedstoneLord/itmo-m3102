import type { ISODate } from '../../types/models';

/**
 * Панорама Петербурга для сцены главной. Рисуется один раз обычным холстом в текстуру, где каналы — не цвета, а смысл:
 * красный — горящие окна и огни, зелёный — подсветка фасадов, синий — освещённость (от проёма до золота), прозрачность — сама форма.
 * Красит и освещает её уже видеокарта (sceneShader.ts) — по времени суток.
 */
export const CITY = { width: 986, height: 150 };
const SCALE = 3;
/** Где в панораме Исаакий: от него она и ставится — слева от фонаря */
export const CATHEDRAL = 387;
export const SIGN_FONT = '800 7px Unbounded';

/** Дворцовый мост разведён: в навигацию (10 апреля — 30 ноября), с 01:10 до 04:55 — как в жизни */
export const bridgeUp = (date: ISODate, time: string) => {
  const day = date.slice(5);
  return day >= '04-10' && day <= '11-30' && time >= '01:10' && time < '04:55';
};

/** Тон синего канала */
const GAP = 0.14;
const SHADE = 0.34;
const WALL = 0.5;
const LIGHT = 0.68;
/** Золото — от 0,8: темнее в тени, ярче на свету */
const GOLD = 1;
const GOLD_SHADE = 0.83;

/** raised — мост разведён, snowy — снег на крышах */
export function drawCity(raised: boolean, snowy: boolean): HTMLCanvasElement {
  const ROOF = snowy ? 0.7 : 0.22;
  const sheet = Object.assign(document.createElement('canvas'), { width: CITY.width * SCALE, height: CITY.height * SCALE });
  const pen = sheet.getContext('2d')!;
  // Начало — на набережной, y вверх
  pen.setTransform(SCALE, 0, 0, -SCALE, 0, CITY.height * SCALE);

  let state = 11;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const tone = (value: number) => (pen.fillStyle = pen.strokeStyle = `rgb(0 0 ${Math.round(value * 255)})`);
  const box = (x: number, y: number, w: number, h: number, value: number) => {
    tone(value);
    pen.fillRect(x, y, w, h);
  };
  const shape = (value: number, ...points: [number, number][]) => {
    tone(value);
    pen.beginPath();
    for (const [x, y] of points) pen.lineTo(x, y);
    pen.fill();
  };
  /** Купол: полуширина r, высота h; swell — луковица */
  const dome = (x: number, y: number, r: number, h: number, value: number, swell = 0) => {
    tone(value);
    pen.beginPath();
    pen.moveTo(x - r, y);
    pen.bezierCurveTo(x - r - swell, y + h * 0.55, x - r * 0.42, y + h * 0.8, x, y + h);
    pen.bezierCurveTo(x + r * 0.42, y + h * 0.8, x + r + swell, y + h * 0.55, x + r, y);
    pen.fill();
    // Блик на левом боку, тень на правом: без них купол — плоское пятно
    if (r < 3) return;
    pen.save();
    pen.clip();
    box(x + r * 0.35, y, r, h, value === GOLD ? 0.9 : value * 0.62);
    if (value === GOLD) {
      box(x + r * 0.7, y, r, h, GOLD_SHADE);
      for (const at of [-0.62, -0.22, 0.2]) box(x + r * at, y, 0.4, h, 0.88);
    }
    pen.restore();
  };
  const cross = (x: number, y: number, h: number) => {
    box(x - 0.3, y, 0.6, h, GOLD);
    box(x - h * 0.24, y + h * 0.6, h * 0.48, 0.55, GOLD);
  };
  const spire = (x: number, y: number, w: number, h: number) => {
    shape(GOLD, [x - w, y], [x, y + h], [x, y]);
    shape(GOLD_SHADE, [x + w, y], [x, y + h], [x, y]);
    // Остриё тоньше пикселя пропадает, и то, что на нём, повисло бы в воздухе
    box(x - 0.36, y + h * 0.4, 0.72, h * 0.6 + 1, GOLD);
  };
  /** Окна рядами; share — в скольких горит свет. Тёмные тоже видны — едва */
  const windows = (x: number, y: number, w: number, h: number, stepX: number, stepY: number, share = 0.42) => {
    for (let row = y; row < y + h - 1; row += stepY) {
      for (let col = x; col < x + w - 0.6; col += stepX) {
        pen.fillStyle = random() < share ? `rgb(${Math.round(130 + random() * 125)} 0 70)` : `rgb(0 0 ${Math.round(GAP * 255)})`;
        pen.fillRect(col, row, stepX * 0.42, stepY * 0.52);
      }
    }
  };
  const columns = (x: number, y: number, w: number, h: number, count: number, value = LIGHT) => {
    box(x, y, w, h, GAP);
    for (let at = 0; at < count; at++) box(x + ((w - 1) * at) / (count - 1), y, 1, h, value);
  };
  /** Прожекторы снизу: свет тает кверху. Копятся и ложатся разом (shine) — только на дома, а не на небо между ними */
  const floods: (() => void)[] = [];
  const flood = (x: number, y: number, w: number, h: number, power = 0.8) => {
    const place = pen.getTransform();
    floods.push(() => {
      pen.setTransform(place);
      const glow = pen.createLinearGradient(0, y, 0, y + h);
      glow.addColorStop(0, `rgb(0 255 0 / ${power})`);
      glow.addColorStop(0.45, `rgb(0 255 0 / ${power * 0.42})`);
      glow.addColorStop(1, 'rgb(0 255 0 / 0.03)');
      pen.fillStyle = glow;
      pen.fillRect(x, y, w, h);
    });
  };
  const shine = () => {
    const form = Object.assign(document.createElement('canvas'), { width: sheet.width, height: sheet.height });
    form.getContext('2d')!.drawImage(sheet, 0, 0);
    pen.save();
    pen.globalCompositeOperation = 'lighter';
    for (const light of floods) light();
    pen.resetTransform();
    pen.globalCompositeOperation = 'destination-in';
    pen.drawImage(form, 0, 0);
    pen.restore();
  };
  /** Одно окно в белом наличнике */
  const pane = (x: number, y: number, w: number, h: number, share: number) => {
    box(x - 0.45, y - 0.4, w + 0.9, h + 0.9, LIGHT);
    pen.fillStyle = random() < share ? `rgb(${Math.round(150 + random() * 105)} 0 70)` : `rgb(0 0 ${Math.round(GAP * 255)})`;
    pen.fillRect(x, y, w, h);
  };
  /** Арка: проём с полукруглым верхом */
  const arch = (x: number, w: number, h: number) => {
    pen.beginPath();
    pen.moveTo(x - w / 2, 0);
    pen.lineTo(x - w / 2, h - w / 2);
    pen.arc(x, h - w / 2, w / 2, Math.PI, 0, true);
    pen.lineTo(x + w / 2, 0);
    pen.fill();
  };
  /** Жилой ряд: дома разной высоты, крыши с трубами и мансардами */
  const street = (from: number, to: number, low: number, high: number) => {
    for (let x = from; x < to;) {
      const w = Math.min(to - x, 13 + random() * 17);
      const h = low + random() * (high - low);
      const value = SHADE + random() * 0.2;
      box(x, 0, w, h, value);
      if (random() < 0.55) shape(ROOF, [x - 0.4, h], [x + 2.4, h + 3.6], [x + w - 2.4, h + 3.6], [x + w + 0.4, h]);
      else box(x - 0.4, h, w + 0.8, 1, ROOF);
      if (random() < 0.7) box(x + w * (0.2 + random() * 0.5), h, 1.8, 5 + random() * 2, ROOF);
      windows(x + 1.6, 3.4, w - 2.4, h - 3, 2.9, 3.7);
      x += w + (random() < 0.2 ? 1 : 0);
    }
  };

  // Дальний ряд — светлее и ниже: за набережной есть ещё город
  pen.globalAlpha = 0.55;
  street(100, 313, 15, 24);
  street(350, 900, 15, 24);
  pen.globalAlpha = 1;

  // ---------- Лахта Центр: далеко, поэтому полупрозрачный
  pen.globalAlpha = 0.72;
  shape(SHADE, [886, 0], [887.4, 60], [893, 146], [893, 0]);
  shape(LIGHT, [893, 0], [893, 146], [897.6, 64], [900, 0]);
  pen.globalAlpha = 1;
  pen.fillStyle = 'rgb(255 0 80)';
  for (const y of [146, 104, 62]) pen.fillRect(892.4, y - 1, 1.3, 1.5);
  // Ночью подсвечен снизу и сверху: без этого башня терялась, а её огни висели в небе
  flood(885, 0, 16, 148, 0.5);
  flood(885, 148, 16, -148, 0.55);

  // ---------- Петропавловская крепость: стена с бастионом, собор, колокольня со шпилем и ангелом
  pen.save();
  pen.translate(12, 0);
  shape(SHADE, [-12, 0], [-10, 10], [123, 10], [128, 0]);
  box(-11, 10, 135, 1, LIGHT);
  for (let x = -5; x < 122; x += 17) box(x, 2, 0.6, 7, GAP);
  shape(LIGHT, [22, 0], [24, 13], [34, 13], [36, 0]);
  box(42, 10, 44, 15, WALL);
  shape(ROOF, [41, 25], [47, 31], [84, 31], [87, 25]);
  windows(45, 13, 38, 9, 5.2, 9, 0.3);
  box(53, 31, 9, 6, WALL);
  dome(57.5, 37, 4.6, 7, SHADE);
  cross(57.5, 44, 4);
  box(84, 10, 17, 28, WALL);
  box(92.5, 10, 8.5, 28, SHADE);
  box(83, 37, 19, 1.4, LIGHT);
  box(86, 38, 13, 11, WALL);
  box(92.5, 38, 6.5, 11, SHADE);
  box(85, 48.4, 15, 1.2, LIGHT);
  box(88, 49.5, 9, 9, WALL);
  dome(92.5, 58, 4.8, 7, GOLD);
  spire(92.5, 63, 2.1, 66);
  shape(GOLD, [89.6, 130], [92.5, 127], [95.4, 130], [92.9, 129.4], [92.9, 134], [92.1, 134], [92.1, 129.4]);
  flood(40, 10, 48, 24, 0.55);
  flood(82, 10, 21, 74, 1);
  flood(-12, 0, 140, 10, 0.4);
  pen.restore();

  // ---------- Корпус ИТМО на Кронверкском, 49: аркада, башня с проездом, лоджия с колоннами и круглый барабан
  // Крылья: рустованный первый этаж с арочными окнами, над ним два этажа и крыша со слуховыми окнами
  for (const [from, to] of [
    [143, 172],
    [194, 252],
  ] as const) {
    box(from, 0, to - from, 22, WALL);
    box(from, 0, to - from, 9.6, 0.44);
    for (let y = 1.6; y < 9; y += 1.6) box(from, y, to - from, 0.3, SHADE);
    box(from, 9.6, to - from, 0.9, LIGHT);
    box(from, 21.4, to - from + 0.6, 1.2, LIGHT);
    shape(ROOF, [from, 22.6], [from + 1, 26], [to - 1.6, 26], [to + 0.6, 22.6]);
    for (let x = from + 3.6; x < to - 2; x += 7.1) {
      tone(LIGHT);
      arch(x, 5.4, 8);
      pen.fillStyle = `rgb(${random() < 0.75 ? Math.round(170 + random() * 85) : 0} 0 60)`;
      arch(x, 4.2, 7.3);
      box(x - 0.25, 0, 0.5, 7, LIGHT);
      box(x - 2.1, 4.2, 4.2, 0.5, LIGHT);
      box(x - 0.8, 24, 1.6, 1.6, SHADE);
      // Над вывеской второй этаж без окон: иначе её не прочесть
      for (const at of [x - 1.75, x + 1.75]) {
        if (from < 190 || at < 206 || at > 236) pane(at - 0.75, 11.9, 1.5, 3, 0.6);
        pane(at - 0.7, 17.4, 1.4, 2.4, 0.5);
      }
    }
  }
  // Портик у левого крыла
  box(130, 0, 14, 27, WALL);
  box(130, 0, 14, 9.6, 0.44);
  columns(131, 9.6, 12, 11, 4);
  box(129.6, 20.6, 14.8, 1, LIGHT);
  shape(LIGHT, [129.6, 21.6], [137, 26], [144.4, 21.6]);
  box(130.4, 27, 13.2, 1, ROOF);
  // Башня: проезд, белёные углы, окно с фронтоном над аркой
  box(171, 0, 24, 28, 0.56);
  box(171, 0, 24, 9.6, WALL);
  for (let y = 1.6; y < 9; y += 1.6) box(171, y, 24, 0.3, SHADE);
  box(171, 9.6, 24, 0.9, LIGHT);
  for (let y = 11; y < 27; y += 1.9) for (const x of [171, 193.4]) box(x, y, 1.6, 1.3, LIGHT);
  tone(LIGHT);
  arch(183, 11, 16.6);
  pen.fillStyle = 'rgb(105 0 50)';
  arch(183, 8.4, 15.2);
  // Знак ИТМО в арке
  pen.fillStyle = 'rgb(255 255 255)';
  for (const x of [180.8, 183.7]) pen.fillRect(x, 9.6, 0.9, 3.2);
  pen.beginPath();
  for (const [x, y] of [
    [181.7, 9.6],
    [183.7, 12.8],
    [183.7, 11.5],
    [182.4, 9.6],
  ] as const)
    pen.lineTo(x, y);
  pen.fill();
  for (const x of [174.2, 190]) for (const y of [12, 17.6, 23]) pane(x, y, 1.8, 2.8, 0.6);
  pane(181.8, 19.4, 2.4, 4.2, 1);
  shape(LIGHT, [179.8, 24.2], [183, 26.4], [186.2, 24.2]);
  box(170, 27.8, 26, 1.3, LIGHT);
  // Уступ с рядом маленьких окон
  box(172.4, 29.1, 21.2, 7.4, 0.56);
  box(188, 29.1, 5.6, 7.4, WALL);
  for (const x of [172.4, 177.4, 187.4, 192.4]) box(x, 29.1, 1.2, 7.4, LIGHT);
  for (const x of [174.8, 179.6, 182.4, 185.2, 190]) pane(x, 31.4, 1.2, 2.2, 0.5);
  box(171.8, 36.4, 22.4, 1.1, LIGHT);
  // Лоджия: угловые столбы, между ними колонны; внутри горит свет
  box(175.6, 37.5, 14.8, 11, 0.6);
  box(187.4, 37.5, 3, 11, WALL);
  pen.fillStyle = 'rgb(120 0 45)';
  pen.fillRect(178.6, 38.4, 8.8, 9);
  for (const x of [180.6, 184.2]) box(x, 38.4, 1.2, 9, 0.74);
  box(174.6, 48.4, 16.8, 1.3, LIGHT);
  for (let x = 175; x < 191; x += 1.4) box(x, 49.7, 0.8, 1.8, LIGHT);
  box(174.8, 51.2, 16.4, 0.5, LIGHT);
  // Барабан с карнизом и пологим верхом
  const drum = (x: number, y: number, w: number, h: number) => {
    box(x, y, w, h, 0.62);
    box(x + w * 0.55, y, w * 0.45, h, WALL);
    box(x + w * 0.8, y, w * 0.2, h, SHADE);
  };
  drum(178.4, 49.7, 9.2, 10.4);
  for (const x of [179.4, 182.6, 185.6]) box(x, 51.6, 0.7, 8, LIGHT);
  for (const x of [180.9, 184.1]) pane(x, 52.6, 0.9, 2.6, 1);
  box(177, 59.6, 12, 1.5, LIGHT);
  drum(178.2, 61.1, 9.6, 2.6);
  box(177.6, 63.7, 10.8, 0.9, LIGHT);
  dome(183, 64.6, 4.8, 2.6, snowy ? LIGHT : SHADE);
  flood(129, 0, 124, 25, 0.62);
  flood(170, 9, 26, 28, 0.7);
  flood(174, 37, 18, 15, 1);
  flood(176, 50, 14, 20, 1);
  pen.save();
  pen.translate(221, 11.6);
  pen.scale(1, -1);
  pen.font = `${SIGN_FONT}, sans-serif`;
  pen.textAlign = 'center';
  pen.fillStyle = 'rgb(255 255 255)';
  pen.fillText('ИТМО', 0, 0);
  pen.restore();

  // Дальше всё сдвинуто: корпус ИТМО крупнее остальных
  pen.translate(30, 0);
  // ---------- Стрелка: Кунсткамера и ростральная колонна
  box(228, 0, 40, 17, WALL);
  shape(ROOF, [227, 17], [231, 21], [265, 21], [269, 17]);
  windows(230, 3, 37, 13, 3.8, 5.4, 0.5);
  box(242, 17, 12, 14, LIGHT);
  box(244, 31, 8, 8, WALL);
  dome(248, 39, 4.4, 6, SHADE);
  box(247.4, 44, 1.2, 6.5, GOLD);
  tone(GOLD);
  pen.beginPath();
  pen.arc(248, 51.5, 2, 0, 7);
  pen.fill();
  flood(227, 0, 42, 22, 0.6);
  flood(241, 16, 14, 34, 0.8);
  box(274, 0, 7, 5, SHADE);
  box(275.8, 5, 3.4, 30, WALL);
  for (const y of [11, 18, 25]) shape(SHADE, [273.6, y + 1.6], [277.5, y], [281.4, y + 1.6], [277.5, y + 1.2]);
  box(275, 35, 5, 2, ROOF);
  flood(273, 0, 9, 40, 0.65);

  // Между стрелкой и Исаакием — Дворцовый мост (ниже): за ним только дальний берег
  pen.globalAlpha = 0.45;
  box(283, 0, 36, 2.6, SHADE);
  pen.globalAlpha = 1;
  pen.translate(16, 0);

  // ---------- Исаакиевский собор: портик, звонницы, барабан с колоннадой, золотой купол
  box(304, 0, 74, 25, WALL);
  box(303, 25, 76, 2, LIGHT);
  columns(322, 3, 38, 19, 9);
  // Основание барабана стоит на крыше собора, а не за фронтоном
  box(322, 27, 38, 9, 0.52);
  shape(LIGHT, [320, 27], [341, 35.5], [362, 27]);
  shape(SHADE, [325, 28], [341, 34], [357, 28]);
  for (const x of [311, 371]) {
    box(x - 4, 27, 8, 9, 0.54);
    box(x - 1.2, 28.4, 2.4, 5, GAP);
    box(x - 4.6, 35.2, 9.2, 1, LIGHT);
    dome(x, 36.2, 4, 6.4, GOLD);
    cross(x, 42, 3);
    flood(x - 5, 24, 10, 22, 1);
  }
  box(321.4, 35.6, 39.2, 1.2, LIGHT);
  box(324.6, 36.8, 32.8, 2.4, 0.54);
  columns(327, 39, 28, 13, 11);
  box(325.6, 52, 30.8, 1.8, LIGHT);
  box(328.6, 53.8, 24.8, 5, WALL);
  dome(341, 58.6, 13, 20, GOLD);
  columns(338, 77, 6, 6, 4, GOLD);
  dome(341, 83, 3.2, 4, GOLD);
  cross(341, 87, 7);
  flood(303, 0, 76, 34, 0.85);
  flood(321, 27, 40, 56, 0.95);

  // ---------- Адмиралтейство: арка, колоннада, шпиль с корабликом
  box(384, 0, 74, 16, WALL);
  box(383, 16, 76, 1.2, LIGHT);
  windows(386, 3, 26, 12, 3.6, 5.4, 0.5);
  windows(434, 3, 24, 12, 3.6, 5.4, 0.5);
  box(410, 0, 24, 26, 0.54);
  for (const x of [410, 413.4, 429.4, 432.8]) box(x, 0, 1.2, 25, LIGHT);
  box(409, 25, 26, 1.2, LIGHT);
  tone(GAP);
  pen.beginPath();
  pen.arc(422, 9, 5, 0, Math.PI);
  pen.fill();
  pen.fillRect(417, 0, 10, 9);
  columns(413, 27, 18, 11, 7);
  box(411.6, 38, 20.8, 1.6, LIGHT);
  box(415, 39.6, 14, 4.4, WALL);
  dome(422, 44, 6.4, 7, GOLD);
  box(420.2, 50, 3.6, 4, 0.54);
  spire(422, 53, 2, 38);
  shape(GOLD, [418.8, 91.6], [424.6, 91.6], [425.6, 93.4], [418.2, 93]);
  shape(GOLD, [421, 93], [421, 97.6], [424, 93.6]);
  flood(383, 0, 76, 18, 0.7);
  flood(409, 0, 26, 62, 0.75);
  flood(411, 38, 22, 24, 0.8);

  // ---------- Зимний дворец: колонны в два яруса, статуи на крыше
  box(466, 0, 116, 20, WALL);
  box(465, 20, 118, 1.4, LIGHT);
  for (let x = 468; x < 581; x += 4.6) {
    box(x, 2, 1, 17, LIGHT);
    if (random() < 0.8) box(x + 0.2, 21.4, 0.9, 2.7, SHADE);
  }
  windows(470.2, 3.4, 111, 15, 4.6, 6.2, 0.55);
  flood(465, 0, 118, 22, 0.6);

  // ---------- Дом Зингера и Спас на Крови
  street(588, 646, 14, 21);
  box(648, 0, 22, 24, WALL);
  windows(650, 3, 19, 20, 3.4, 4.6, 0.7);
  flood(647, 0, 24, 40, 0.6);
  dome(659, 24, 5, 12, SHADE);
  pen.fillStyle = 'rgb(150 90 255)';
  pen.beginPath();
  pen.arc(659, 38.6, 3, 0, 7);
  pen.fill();
  street(673, 706, 13, 19);
  box(708, 0, 48, 24, WALL);
  shape(LIGHT, [708, 24], [714, 32], [720, 24]);
  shape(LIGHT, [726, 24], [733, 33], [740, 24]);
  shape(LIGHT, [744, 24], [750, 32], [756, 24]);
  windows(711, 5, 43, 16, 5, 7, 0.45);
  for (const [x, h, r] of [
    [713, 36, 3.6],
    [751, 38, 3.8],
    [743, 45, 3.6],
    [721, 44, 3.6],
  ] as const) {
    box(x - r * 0.66, 24, r * 1.32, h - 24, WALL);
    dome(x, h, r, r * 2.5, x === 743 ? GOLD : LIGHT, r * 0.7);
    cross(x, h + r * 2.4, 4);
  }
  shape(WALL, [725, 24], [727.4, 44], [738.6, 44], [741, 24]);
  shape(LIGHT, [727.4, 44], [732.2, 62], [733, 62], [733, 44]);
  shape(SHADE, [738.6, 44], [733.8, 62], [733, 62], [733, 44]);
  dome(733, 61, 3.2, 8, GOLD, 2.4);
  cross(733, 68.6, 5);
  flood(706, 0, 52, 56, 0.9);
  street(760, 880, 9, 17);

  shine();

  // ---------- Дворцовый мост: стоит в воде между стрелкой и Исаакием, быки освещены
  pen.translate(-16, 0);
  const deck = 7;
  const stone = (x: number, y: number, w: number, h: number, value: number, light = 110) => {
    pen.fillStyle = `rgb(0 ${light} ${Math.round(value * 255)})`;
    pen.fillRect(x, y, w, h);
  };
  for (const x of [281, 315]) stone(x, 0, 6, deck, WALL);
  stone(280, deck, 11, 1.6, LIGHT, 60);
  stone(311, deck, 11, 1.6, LIGHT, 60);
  const leaf = (x: number, side: 1 | -1) => {
    pen.save();
    pen.translate(x, deck);
    pen.rotate(raised ? side * 1.02 : 0);
    if (side < 0) pen.scale(-1, 1);
    // Ферма разводного пролёта: у быка выше, к середине сходит на нет
    stone(0, 0, 11, 1.6, LIGHT, 60);
    pen.fillStyle = `rgb(0 60 ${Math.round(SHADE * 255)})`;
    pen.beginPath();
    for (const [px, py] of [
      [0, 0],
      [11, 0],
      [0, -3.4],
    ] as const)
      pen.lineTo(px, py);
    pen.fill();
    pen.fillStyle = 'rgb(225 0 90)';
    for (const at of [2, 5.6, 9.2]) pen.fillRect(at, 1.6, 0.9, 1);
    pen.restore();
  };
  leaf(290, 1);
  leaf(312, -1);
  for (const x of [287.6, 310.4]) {
    stone(x, 0, 4, deck + 3, 0.6, 150);
    stone(x - 0.5, deck + 3, 5, 0.9, LIGHT, 120);
  }
  pen.fillStyle = 'rgb(235 0 90)';
  for (const x of [282.4, 286, 315.8, 319.4]) pen.fillRect(x, deck + 1.6, 0.9, 1);
  // Фонари набережной
  for (let x = -26; x < 890; x += 13) if (x < 276 || x > 324) pen.fillRect(x, 2.2, 1, 1.1);
  return sheet;
}
