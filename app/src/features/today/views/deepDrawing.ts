import { SIGN_FONT } from '../cityDrawing';

/**
 * Рисунки вида «Морское дно»: затонувший парусник, кораллы и кит. Четыре полосы: корабль, его огни, кораллы, кит.
 * Свет, толщу воды и движение добавляет видеокарта (deep.ts).
 */
export const REEF = { width: 840, height: 190, strips: 4 };
const SCALE = 3;

type Point = [number, number];

export function drawReef(): HTMLCanvasElement {
  const { width, height, strips } = REEF;
  const sheet = Object.assign(document.createElement('canvas'), { width: width * SCALE, height: height * strips * SCALE });
  const pen = sheet.getContext('2d')!;
  let state = 41;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const between = (low: number, high: number) => low + random() * (high - low);
  const strip = (row: number) => pen.setTransform(SCALE, 0, 0, -SCALE, 0, (strips - row) * height * SCALE);
  const fill = (color: string | CanvasGradient, path: () => void) => {
    pen.fillStyle = color;
    pen.beginPath();
    path();
    pen.fill();
  };
  const shape = (color: string | CanvasGradient, ...points: Point[]) => fill(color, () => points.forEach(([x, y]) => pen.lineTo(x, y)));
  const stroke = (color: string, w: number, path: () => void) => {
    pen.strokeStyle = color;
    pen.lineWidth = w;
    pen.beginPath();
    path();
    pen.stroke();
  };
  const disc = (x: number, y: number, r: number, color: string | CanvasGradient) => fill(color, () => pen.arc(x, y, r, 0, Math.PI * 2));
  pen.lineCap = pen.lineJoin = 'round';

  // ---------- Парусник: завалился на корму, борт проломлен
  const ship = (row: 0 | 1, draw: () => void) => {
    strip(row);
    pen.translate(170, 6);
    pen.rotate(-0.09);
    draw();
  };
  const hull = () => {
    pen.moveTo(-142, 62);
    pen.bezierCurveTo(-122, 30, -96, 2, -52, -8);
    pen.lineTo(96, -10);
    pen.bezierCurveTo(112, 6, 120, 40, 124, 84);
    pen.lineTo(74, 82);
    pen.lineTo(70, 60);
    pen.lineTo(-70, 50);
    pen.lineTo(-82, 60);
    pen.lineTo(-142, 62);
  };
  ship(0, () => {
    // Мачты и рваные паруса — за бортом
    const mast = (x: number, tall: number, lean: number, w: number) => {
      pen.save();
      pen.translate(x, 46);
      pen.rotate(lean);
      const wood = pen.createLinearGradient(-w, 0, w, 0);
      wood.addColorStop(0, '#8a7663');
      wood.addColorStop(1, '#3d3a42');
      shape(wood, [-w, 0], [-w * 0.6, tall], [w * 0.2, tall + 4], [w * 0.7, tall - 5], [w, 0]);
      return () => pen.restore();
    };
    let done = mast(-22, 118, 0.07, 3);
    shape('#4b4650', [-34, 66], [-34, 69], [34, 72], [34, 69]);
    shape('#4b4650', [-26, 98], [-26, 100.4], [26, 102.4], [26, 100]);
    // Парус: лохмотья
    const rag = pen.createLinearGradient(0, 100, 0, 60);
    rag.addColorStop(0, '#c9c4b6');
    rag.addColorStop(1, '#7f8590');
    shape(rag, [-24, 99], [-26, 84], [-20, 88], [-18, 74], [-11, 86], [-6, 71], [0, 84], [5, 78], [9, 90], [16, 82], [20, 93], [24, 101]);
    shape('#8d8a86', [-9, 106], [-7, 116], [7, 117], [9, 107]);
    shape('#5b5560', [-9, 106], [9, 107], [8, 109], [-8, 108]);
    stroke('rgb(120 112 106 / 0.8)', 0.7, () => {
      for (const at of [-58, -44, 40, 54]) {
        pen.moveTo(0, 108);
        pen.lineTo(at, 6);
      }
      for (let up = 18; up < 96; up += 13) {
        const k = 1 - up / 108;
        pen.moveTo(-58 * k, up);
        pen.lineTo(-44 * k, up);
        pen.moveTo(40 * k, up);
        pen.lineTo(54 * k, up);
      }
    });
    done();
    done = mast(48, 62, -0.32, 2.6);
    shape('#4b4650', [-20, 44], [-20, 46.4], [18, 44.4], [18, 42]);
    shape('#9d9b98', [-18, 44], [-19, 33], [-13, 37], [-9, 26], [-4, 36], [2, 30], [6, 40], [14, 35], [16, 43]);
    done();
    // Бушприт
    stroke('#6a5b50', 3.4, () => {
      pen.moveTo(-134, 58);
      pen.lineTo(-184, 78);
    });
    // Борт
    const wood = pen.createLinearGradient(0, 84, 0, -10);
    wood.addColorStop(0, '#8b6f58');
    wood.addColorStop(0.45, '#66564f');
    wood.addColorStop(1, '#343744');
    fill(wood, hull);
    pen.save();
    pen.beginPath();
    hull();
    pen.clip();
    // Доски
    for (let row = 0; row < 13; row++) {
      const y = -6 + row * 6.6;
      stroke('rgb(24 24 40 / 0.55)', 0.8, () => {
        pen.moveTo(-150, y + 22);
        pen.bezierCurveTo(-90, y - 4, 40, y - 6, 130, y + 4);
      });
      for (let plank = 0; plank < 7; plank++) {
        const at = -120 + plank * 36 + between(0, 24);
        fill(random() < 0.5 ? 'rgb(255 226 190 / 0.09)' : 'rgb(10 14 34 / 0.16)', () => pen.rect(at, y - 2, between(18, 34), 5.6));
      }
    }
    // Ракушки и водоросли по низу
    for (let at = 0; at < 170; at++)
      disc(between(-120, 116), between(-10, 16) ** 1.0, between(0.6, 1.9), ['#5f8a78', '#89a58f', '#b9b7a0', '#3c5f63'][at % 4]!);
    pen.restore();
    // Пролом: темнота и рёбра
    fill('#0d1326', () => {
      for (const [x, y] of [
        [-58, 30],
        [-46, 40],
        [-30, 36],
        [-14, 42],
        [2, 32],
        [6, 18],
        [-6, 6],
        [-22, 9],
        [-38, 2],
        [-54, 12],
      ] as Point[])
        pen.lineTo(x, y);
    });
    stroke('#6b5a50', 2.4, () => {
      for (const at of [-44, -29, -14]) {
        pen.moveTo(at - 2, 2);
        pen.quadraticCurveTo(at + 5, 22, at, 42);
      }
    });
    // Планширь и кормовая надстройка
    stroke('#a88a6c', 2.6, () => {
      pen.moveTo(-142, 62);
      pen.lineTo(-82, 60);
      pen.lineTo(-70, 50);
      pen.lineTo(70, 60);
      pen.lineTo(74, 82);
      pen.lineTo(124, 84);
    });
    stroke('#5a4a44', 1.4, () => {
      for (let at = -62; at < 66; at += 9)
        if (at < -30 || at > 6) {
          pen.moveTo(at, 51 + (at + 70) * 0.07);
          pen.lineTo(at, 58 + (at + 70) * 0.07);
        }
    });
    // Пушечные порты
    for (const at of [22, 40, 58, -76, -92]) {
      fill('#151a2e', () => pen.rect(at - 4, 27 + at * 0.03, 8, 7.4));
      stroke('#a88a6c', 1, () => pen.rect(at - 4, 27 + at * 0.03, 8, 7.4));
    }
    // Окна капитанской каюты
    for (const at of [82, 94, 106]) {
      fill('#1a2440', () => pen.roundRect(at - 4, 60, 8.4, 13, 3));
      stroke('#c9a878', 1.2, () => pen.roundRect(at - 4, 60, 8.4, 13, 3));
      stroke('#c9a878', 0.7, () => {
        pen.moveTo(at + 0.2, 60);
        pen.lineTo(at + 0.2, 73);
        pen.moveTo(at - 4, 66.5);
        pen.lineTo(at + 4.4, 66.5);
      });
    }
    // Имя на корме: корабль основан в 1900-м, как и университет
    pen.save();
    pen.translate(94, 46);
    pen.rotate(-0.02);
    pen.scale(1, -1);
    pen.textAlign = 'center';
    pen.fillStyle = '#e2c48f';
    pen.font = SIGN_FONT.replace('7px', '10px') + ', sans-serif';
    pen.fillText('ИТМО', 0, 0);
    pen.font = SIGN_FONT.replace('7px', '5.4px') + ', sans-serif';
    pen.fillText('1900', 0, 8);
    pen.restore();
    // Водоросли свисают с борта
    for (let at = 0; at < 34; at++) {
      const x = between(-128, 118);
      const y = x < -76 ? 60 : x > 74 ? 82 : 52 + (x + 70) * 0.07;
      stroke(['#3f7a5c', '#2f6459', '#5f9468'][at % 3]!, between(0.8, 1.7), () => {
        pen.moveTo(x, y);
        pen.quadraticCurveTo(x + between(-4, 4), y - 7, x + between(-3, 3), y - between(8, 24));
      });
    }
  });
  ship(1, () => {
    for (const at of [82, 94, 106]) {
      fill(`rgb(${220 + (at % 30)} ${at} 0)`, () => pen.roundRect(at - 4, 60, 8.4, 13, 3));
    }
    for (const at of [22, 40, 58, -76]) fill(`rgb(150 ${at + 90} 0)`, () => pen.rect(at - 3.4, 27.6 + at * 0.03, 6.8, 6.2));
    const inside = pen.createRadialGradient(-22, 18, 2, -22, 20, 30);
    inside.addColorStop(0, 'rgb(150 60 0)');
    inside.addColorStop(1, 'rgb(0 60 0)');
    fill(inside, () => {
      for (const [x, y] of [
        [-54, 28],
        [-46, 38],
        [-14, 38],
        [2, 30],
        [4, 18],
        [-6, 8],
        [-22, 11],
        [-38, 5],
        [-51, 13],
      ] as Point[])
        pen.lineTo(x, y);
    });
  });

  // ---------- Кораллы: четыре куста, у каждого — своё место в полосе
  strip(2);
  const rock = (x: number, w: number, h: number) => {
    const stone = pen.createLinearGradient(0, h, 0, -6);
    stone.addColorStop(0, '#7f8aa0');
    stone.addColorStop(1, '#2f3a56');
    fill(stone, () => {
      pen.moveTo(x - w, 0);
      pen.bezierCurveTo(x - w * 0.9, h * 0.8, x - w * 0.4, h * 1.1, x, h);
      pen.bezierCurveTo(x + w * 0.5, h * 1.05, x + w * 0.9, h * 0.6, x + w, 0);
    });
    for (let at = 0; at < w; at++)
      disc(x + between(-0.8, 0.8) * w, between(1, h * 0.7), between(0.5, 1.7), ['#a7b3c6', '#4d5a78', '#7aa08c', '#c58f8f'][at % 4]!);
  };
  /** Ветвистый */
  const branchy = (x: number, y: number, size: number, dark: string, light: string) => {
    const grow = (x0: number, y0: number, angle: number, length: number, w: number, color: string, shift: number) => {
      const x1 = x0 + Math.cos(angle) * length;
      const y1 = y0 + Math.sin(angle) * length;
      stroke(color, w, () => {
        pen.moveTo(x0 + shift, y0 - shift);
        pen.lineTo(x1 + shift, y1 - shift);
      });
      if (length < size * 0.13) return disc(x1 + shift, y1 - shift, w * 0.72, color);
      const forks = random() < 0.35 ? 3 : 2;
      for (let at = 0; at < forks; at++)
        grow(x1, y1, angle + (at - (forks - 1) / 2) * between(0.5, 0.86), length * between(0.66, 0.84), w * 0.76, color, shift);
    };
    for (const [color, shift] of [
      [dark, 0],
      [light, -0.9],
    ] as const) {
      const before = state;
      for (const angle of [1.1, 1.6, 2.1]) grow(x, y, angle, size * 0.34, size * 0.085 * (shift ? 0.5 : 1), color, shift);
      if (!shift) state = before;
    }
  };
  /** Веер */
  const fan = (x: number, y: number, r: number, color: string, light: string) => {
    for (let ray = 0; ray < 46; ray++) {
      const angle = 0.22 + (ray / 45) * (Math.PI - 0.44) + between(-0.03, 0.03);
      const far = r * (0.72 + 0.28 * Math.sin(((ray / 45) * 0.8 + 0.1) * Math.PI)) * between(0.9, 1.04);
      stroke(ray % 3 ? color : light, ray % 5 ? 0.8 : 1.6, () => {
        pen.moveTo(x, y);
        pen.quadraticCurveTo(x + Math.cos(angle) * far * 0.4, y + Math.sin(angle) * far * 0.6, x + Math.cos(angle) * far, y + Math.sin(angle) * far);
      });
    }
    pen.save();
    pen.globalAlpha = 0.55;
    for (let ring = 0.3; ring < 1; ring += 0.085) stroke(color, 0.6, () => pen.ellipse(x, y, r * ring * 0.96, r * ring, 0, 0.26, Math.PI - 0.26));
    pen.restore();
    stroke(light, 2.6, () => {
      pen.moveTo(x, y - 4);
      pen.lineTo(x, y + r * 0.16);
    });
  };
  /** Губки-трубы */
  const pipes = (x: number, y: number, count: number, tall: number, color: string, light: string, dark: string) => {
    for (let at = 0; at < count; at++) {
      const w = between(4.6, 7);
      const h = tall * between(0.5, 1);
      const px = x + (at - (count - 1) / 2) * 8.4;
      pen.save();
      pen.translate(px, y);
      pen.rotate((count / 2 - at) * 0.07);
      const side = pen.createLinearGradient(-w, 0, w, 0);
      side.addColorStop(0, color);
      side.addColorStop(0.35, light);
      side.addColorStop(1, dark);
      fill(side, () => {
        pen.moveTo(-w * 0.7, -4);
        pen.quadraticCurveTo(-w * 0.8, h * 0.6, -w, h);
        pen.lineTo(w, h);
        pen.quadraticCurveTo(w * 0.8, h * 0.6, w * 0.7, -4);
      });
      fill(light, () => pen.ellipse(0, h, w, w * 0.42, 0, 0, Math.PI * 2));
      fill('#1a1530', () => pen.ellipse(0, h, w * 0.66, w * 0.26, 0, 0, Math.PI * 2));
      pen.restore();
    }
  };
  /** Мозговик */
  const brain = (x: number, y: number, r: number, color: string, light: string) => {
    const ball = pen.createRadialGradient(x - r * 0.4, y + r * 0.6, 1, x, y, r * 1.1);
    ball.addColorStop(0, light);
    ball.addColorStop(1, color);
    pen.save();
    fill(ball, () => pen.arc(x, y, r, -0.2, Math.PI + 0.2));
    pen.clip();
    for (let line = -6; line < 7; line++)
      stroke('rgb(50 20 60 / 0.4)', 1, () => {
        for (let at = -r; at <= r; at += 1.5)
          pen.lineTo(x + at, y + line * r * 0.17 + Math.sin(at * 0.62 + line * 1.7) * 1.7 + (1 - (at / r) ** 2) * r * 0.25);
      });
    pen.restore();
  };
  /** Актиния */
  const anemone = (x: number, y: number, r: number, color: string, light: string) => {
    for (let at = 0; at < 42; at++) {
      const angle = between(0.15, Math.PI - 0.15);
      const far = r * between(0.72, 1.1);
      const tip: Point = [x + Math.cos(angle) * far, y + Math.sin(angle) * far * 0.8];
      stroke(at % 3 ? color : light, 1.9, () => {
        pen.moveTo(x + Math.cos(angle) * r * 0.2, y);
        pen.quadraticCurveTo(x + Math.cos(angle) * far * 0.7, y + Math.sin(angle) * far * 0.3, ...tip);
      });
      disc(tip[0], tip[1], 1.6, light);
    }
  };
  const star = (x: number, y: number, r: number, color: string, light: string) => {
    for (const [k, tone] of [
      [1, color],
      [0.62, light],
    ] as const)
      fill(tone, () => {
        for (let at = 0; at < 10; at++) {
          const angle = (at / 10) * Math.PI * 2 + 0.3;
          pen.lineTo(x + Math.cos(angle) * r * k * (at % 2 ? 0.42 : 1), y + Math.sin(angle) * r * k * 0.7 * (at % 2 ? 0.42 : 1));
        }
      });
  };

  pen.translate(25, 0);
  rock(78, 66, 22);
  fan(48, 14, 74, '#a52b63', '#f0709c');
  branchy(106, 14, 84, '#b04a1e', '#ff9d54');
  brain(78, 14, 19, '#7b4fae', '#c79bf0');
  anemone(132, 6, 15, '#d0508e', '#ffb3d0');

  pen.translate(50, 0);
  rock(236, 58, 18);
  pipes(214, 14, 5, 62, '#c98d1e', '#ffd766', '#7a4a16');
  brain(254, 10, 24, '#2f8d7c', '#8fe0c0');
  anemone(280, 4, 13, '#6a55d0', '#b9b0ff');
  branchy(238, 16, 46, '#8c2f6b', '#f58ac0');

  pen.translate(50, 0);
  rock(392, 56, 16);
  branchy(376, 12, 104, '#6d3fa8', '#c59bff');
  fan(418, 10, 50, '#b8862a', '#ffd56e');
  pipes(442, 2, 3, 34, '#2f7fa8', '#8fdcf5', '#1d4a72');

  pen.translate(50, 0);
  rock(552, 66, 20);
  brain(530, 12, 27, '#b2543a', '#ffab7a');
  anemone(574, 14, 20, '#e0653a', '#ffd09a');
  pipes(602, 6, 4, 46, '#a33f86', '#f39ad6', '#5b2050');
  star(496, 5, 9, '#c9472e', '#ff9a66');
  star(184, 4, 8, '#c98d1e', '#ffdf8a');

  // ---------- Кит
  strip(3);
  pen.translate(180, 92);
  const back = pen.createLinearGradient(0, 40, 0, -34);
  back.addColorStop(0, '#5d7698');
  back.addColorStop(0.5, '#3f567b');
  back.addColorStop(0.72, '#8fa6c0');
  back.addColorStop(1, '#c3d3e2');
  fill(back, () => {
    pen.moveTo(-150, 0);
    pen.bezierCurveTo(-146, 26, -100, 42, -40, 38);
    pen.bezierCurveTo(-10, 36, 0, 40, 12, 43);
    pen.bezierCurveTo(18, 38, 22, 33, 34, 29);
    pen.bezierCurveTo(80, 16, 110, 8, 132, 7);
    pen.bezierCurveTo(146, 14, 158, 26, 172, 32);
    pen.bezierCurveTo(168, 18, 160, 8, 150, 2);
    pen.bezierCurveTo(160, -6, 168, -16, 170, -28);
    pen.bezierCurveTo(156, -20, 144, -8, 130, -2);
    pen.bezierCurveTo(90, -8, 40, -26, -20, -32);
    pen.bezierCurveTo(-80, -38, -140, -28, -150, 0);
  });
  // Складки на горле, рот, глаз
  for (let line = 0; line < 8; line++)
    stroke('rgb(40 60 96 / 0.4)', 0.9, () => {
      pen.moveTo(-142 + line * 2, -8 - line * 2.6);
      pen.quadraticCurveTo(-80, -13 - line * 2.9, -18 + line * 3, -9 - line * 2.8);
    });
  stroke('rgb(22 34 62 / 0.7)', 1.6, () => {
    pen.moveTo(-149, 2);
    pen.quadraticCurveTo(-116, 4, -92, -5);
  });
  disc(-84, 1, 2, '#0d1528');
  disc(-84.6, 1.7, 0.7, '#dfe9f5');
  // Плавник
  const fin = pen.createLinearGradient(0, -14, 0, -66);
  fin.addColorStop(0, '#3a5074');
  fin.addColorStop(1, '#a9bed4');
  fill(fin, () => {
    pen.moveTo(-62, -14);
    pen.bezierCurveTo(-50, -34, -28, -58, 0, -70);
    pen.bezierCurveTo(-6, -46, -20, -26, -34, -12);
  });
  return sheet;
}
