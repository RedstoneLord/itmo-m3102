/** Сосна Финского залива для вида «Залив»: согнутый ветром рыжий ствол и плоская крона. Рисуется один раз холстом, освещает видеокарта */
export const PINE = { width: 420, height: 400, strips: 1 };
const SCALE = 2;

type Point = [number, number];

export function drawPine(snowy: boolean): HTMLCanvasElement {
  const { width, height } = PINE;
  const sheet = Object.assign(document.createElement('canvas'), { width: width * SCALE, height: height * SCALE });
  const pen = sheet.getContext('2d')!;
  pen.setTransform(SCALE, 0, 0, -SCALE, 0, height * SCALE);
  pen.lineCap = 'round';
  let state = 41;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const between = (from: number, to: number) => from + random() * (to - from);

  const curve = ([a, b, c, d]: Point[], t: number): Point => {
    const k = 1 - t;
    const mix = (at: 0 | 1) => a![at] * k ** 3 + 3 * b![at] * k * k * t + 3 * c![at] * k * t * t + d![at] * t ** 3;
    return [mix(0), mix(1)];
  };
  /** Ветка или ствол: от толстого к тонкому, к верхушке кора рыжее; света больше слева */
  const limb = (path: Point[], from: number, to: number, low: string, high: string) => {
    for (let at = 0; at <= 160; at++) {
      const t = at / 160;
      const [x, y] = curve(path, t);
      const wide = from + (to - from) * t;
      pen.fillStyle = `color-mix(in oklab, ${high} ${t * 100}%, ${low})`;
      pen.beginPath();
      pen.arc(x, y, wide, 0, 7);
      pen.fill();
      if (at % 3 || wide < 1.6) continue;
      pen.strokeStyle = random() < 0.5 ? 'rgb(30 14 16 / 0.4)' : 'rgb(255 190 130 / 0.26)';
      pen.lineWidth = 0.7;
      const side = between(-0.85, 0.85) * wide;
      pen.beginPath();
      pen.moveTo(x + side, y - 2.4);
      pen.lineTo(x + side + between(-0.8, 0.8), y + 2.6);
      pen.stroke();
    }
  };
  /** Лапа: несколько рыхлых подушек хвои внахлёст; снизу тёмные, сверху светлые; зимой сверху снег */
  const paw = (x: number, y: number, wide: number, tall: number) => {
    const pads = Array.from({ length: Math.round(wide / 4.6) }, () => {
      const u = between(-0.86, 0.86);
      return { x: x + u * wide, y: y + (between(-0.1, 0.62) * Math.sqrt(1 - u * u) + between(-0.1, 0.1)) * tall, r: between(9, 16) };
    }).sort((a, b) => a.y - b.y);
    const tuft = (cx: number, cy: number, size: number, color: string) => {
      pen.strokeStyle = color;
      pen.lineWidth = 0.7;
      pen.beginPath();
      const out = between(-0.5, 0.5);
      for (let ray = 0; ray < 9; ray++) {
        const angle = Math.PI / 2 + out + between(-1.25, 1.25);
        const far = size * between(0.55, 1);
        pen.moveTo(cx, cy);
        pen.lineTo(cx + Math.cos(angle) * far, cy + Math.sin(angle) * far * 0.86);
      }
      pen.stroke();
    };
    const tones = ['#152a2c', '#1e3834', '#2b4d3c', '#3d6746', '#5b8551'];
    for (const pad of pads) {
      for (const [step, tone] of tones.entries())
        for (let at = 0; at < 13; at++) {
          const u = between(-1, 1);
          const lift = step / tones.length + between(-0.35, 0.2);
          tuft(pad.x + u * pad.r * 1.25, pad.y + lift * Math.sqrt(1 - u * u) * pad.r * 0.72, between(4, 7.4), tone);
        }
      if (!snowy) continue;
      for (let at = 0; at < 7; at++) {
        const u = between(-0.95, 0.95);
        pen.fillStyle = random() < 0.65 ? '#eff3fc' : '#d3ddf1';
        pen.beginPath();
        const up = pad.y + (0.8 + random() * 0.4) * Math.sqrt(1 - u * u) * pad.r * 0.72 + 2;
        pen.ellipse(pad.x + u * pad.r * 1.1, up, between(2.6, 5.6), between(1.2, 2.3), between(-0.3, 0.3), 0, 7);
        pen.fill();
      }
    }
  };

  const bark = ['#4a3632', '#c4713d'] as const;
  const small = [
    [330, -6],
    [322, 60],
    [338, 110],
    [316, 168],
  ] as Point[];
  limb(small, 5.4, 2.2, ...bark);
  limb([curve(small, 0.72), [340, 140], [352, 142], [364, 150]], 2, 0.9, '#8d5236', '#a8653d');
  limb([curve(small, 0.8), [308, 144], [296, 146], [286, 152]], 1.8, 0.8, '#8d5236', '#a8653d');
  paw(364, 154, 20, 13);
  paw(286, 156, 19, 13);
  paw(334, 170, 22, 15);
  paw(308, 178, 24, 19);
  paw(320, 190, 17, 15);

  const trunk = [
    [206, -8],
    [236, 96],
    [160, 214],
    [176, 346],
  ] as Point[];
  limb(trunk, 10.5, 3.6, ...bark);
  const branch = (t: number, by: Point, to: Point, wide: number) =>
    limb(
      [curve(trunk, t), [curve(trunk, t)[0] + by[0], curve(trunk, t)[1] + by[1]], [to[0] - by[0] * 0.3, to[1] - 4], to],
      wide,
      1,
      '#8d5236',
      '#a8653d',
    );
  branch(0.5, [30, 14], [256, 196], 3.2);
  branch(0.62, [26, 20], [246, 244], 3.2);
  branch(0.68, [-34, 10], [104, 256], 3.2);
  branch(0.78, [30, 16], [246, 292], 2.8);
  branch(0.85, [-26, 12], [112, 304], 2.6);
  branch(0.4, [18, 2], [240, 142], 1.5);
  branch(0.44, [-16, 6], [176, 172], 1.3);
  paw(262, 200, 30, 15);
  paw(284, 206, 17, 11);
  paw(238, 250, 24, 15);
  paw(268, 252, 25, 17);
  paw(98, 260, 30, 17);
  paw(74, 262, 19, 12);
  paw(130, 270, 17, 12);
  paw(228, 296, 24, 16);
  paw(258, 300, 26, 18);
  paw(100, 308, 27, 17);
  paw(128, 320, 24, 18);
  paw(214, 322, 30, 20);
  paw(146, 330, 30, 20);
  paw(180, 336, 36, 26);
  paw(196, 356, 24, 17);
  paw(166, 360, 24, 17);
  return sheet;
}
