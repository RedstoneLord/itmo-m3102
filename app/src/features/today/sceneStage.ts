import { LAND, STEP, sunAt } from '../../lib/landscape';
import type { ISODate } from '../../types/models';
import { bridgeUp, CATHEDRAL, CITY, drawCity, SIGN_FONT } from './cityDrawing';
import { clockOf, groundOf, moonPhase, placeOf, sceneLight, type RGB } from './sceneLight';
import { fragment, VERTEX } from './sceneShader';
import type { SceneView } from './views/view';

/** Холст продолжается под холмами, px: там снег тает в лист страницы (то же число — в HomeScene.module.css) */
export const MELT = 96;
/** Высота Лахта Центра в панораме */
const TOWER = 141;
/** Между кадрами в покое, мс: туману и сиянию хватает тридцати в секунду */
const CALM_FRAME = 32;

export interface Stage {
  /** Показать небо этого времени (минуты суток); плавно — если сцена движется */
  aim(minutes: number): void;
  /** Размеры, тема или цвета изменились */
  refresh(): void;
  destroy(): void;
}

interface StageOptions {
  root: HTMLElement;
  date: ISODate;
  minutes: number;
  view: SceneView;
  /** Высоты четырёх гряд вида */
  hills: number[][];
  /** false — один неподвижный кадр («Анимации: Спокойные» и меньше) */
  moving: boolean;
  /** В рамке: прокрутка страницы сцену не двигает */
  framed: boolean;
  onLost: () => void;
}

const smooth = (from: number, to: number, value: number) => {
  const k = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

/** Первое открытие сайта — день проматывается от света к нынешней минуте; дальше — только короткий сдвиг */
let played = false;

const probe = () => {
  const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })!;
  return (css: string): RGB => {
    pen.fillStyle = '#000';
    pen.fillStyle = css;
    pen.fillRect(0, 0, 1, 1);
    const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
    return [r!, g!, b!].map((value) => (value / 255) ** 2.2) as RGB;
  };
};

/** Сцена главной на видеокарте. null — видеокарты нет или её заменяет процессор: тогда остаётся рисунок (HomeScene) */
export function stageScene(canvas: HTMLCanvasElement, options: StageOptions): Stage | null {
  const { root, date, view, hills, moving, framed } = options;
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, failIfMajorPerformanceCaveat: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  if (info && /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))) return null;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment(view)],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    if (import.meta.env.DEV && !gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(program, 'at'));
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'at'), 2, gl.FLOAT, false, 0, 0);

  const places = new Map<string, WebGLUniformLocation | null>();
  const set = (name: string, ...values: number[]) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    const place = places.get(name)!;
    if (values.length === 1) gl.uniform1f(place, values[0]!);
    else if (values.length === 2) gl.uniform2f(place, values[0]!, values[1]!);
    else if (values.length === 3) gl.uniform3f(place, values[0]!, values[1]!, values[2]!);
    else gl.uniform4f(place, values[0]!, values[1]!, values[2]!, values[3]!);
  };
  const texture = (unit: number, name: string, filter: number, wrap: number = gl.CLAMP_TO_EDGE) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
  };

  const count = hills[0]!.length;
  const land = new Float32Array(count * 4);
  hills.forEach((heights, layer) => heights.forEach((height, at) => (land[at * 4 + layer] = height)));
  texture(0, 'uLand', gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, count, 1, 0, gl.RGBA, gl.FLOAT, land);
  set('uGrid', LAND.width / 2, STEP, count, 40);

  texture(1, 'uCity', gl.LINEAR);
  const ground = view.ground ? { color: view.ground, bare: true } : groundOf(date);
  let raised: boolean | null = null;
  const upload = (unit: number, picture: HTMLCanvasElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  };
  const build = (up: boolean) => {
    if (up === raised || !view.city) return;
    raised = up;
    set('uUp', up ? 1 : 0);
    upload(1, drawCity(up, !ground.bare));
  };
  if (view.art) {
    const { width, height, strips } = view.art;
    texture(2, 'uArt', gl.LINEAR, gl.REPEAT);
    upload(2, view.art.draw(!ground.bare));
    set('uArtBox', width, height, strips, 0);
  }
  set('uHorizon', view.horizon);
  if (view.spot) set('uSpot', ...view.spot(date));
  set('uGround', ...ground.color);
  set('uBare', ground.bare ? 1 : 0);
  set('uSnow', ground.bare ? 0 : 1);
  set('uGold', /-(09|10)-/.test(date) ? 1 : 0);
  set('uPhase', moonPhase(date));
  set('uSeed', (Number(date.slice(8)) * 0.377 + Number(date.slice(5, 7)) * 0.13) % 7);

  const read = probe();
  let scale = Math.min(devicePixelRatio || 1, 1.5);
  let zoom = 1;
  let half = 1000;
  let content = 600;
  let lampOn = -1;
  let frame = 0;
  let last = 0;
  let drawn = 0;
  // Неподвижный кадр — тот, где мост разведён и в пролёте парусник (views/quay.ts)
  let clock = moving ? 40 : 76;
  let visible = true;
  let busyUntil = 0;
  let slow = 0;
  let goal = options.minutes;
  let minutes = goal;
  let from = goal;
  let began = 0;
  let lasts = 0;
  let rise = 0;
  /** Минута, с которой уже ночь; null — путь ровный */
  let dusk: number | null = null;
  const pointer = { x: 0, to: 0 };

  if (moving) {
    const { height } = sunAt(date, clockOf(goal));
    // Ночью — от последнего дневного света через закат, днём — от предыдущей темноты через рассвет
    from = played ? goal - 70 : height < -4 ? (goal > 720 ? 14.5 * 60 : 14.5 * 60 - 1440) : goal - 400;
    lasts = played ? 1100 : 3600;
    // Закат — главное в этом пути: темнота после него проходит в последнюю пятую часть времени
    if (!played && height < -4) for (dusk = from; dusk < goal && sunAt(date, clockOf(dusk)).height > -13;) dusk += 10;
    rise = 1;
    minutes = from;
  }

  /** Правый и нижний край самих слов на небе, без кнопок: под ними картинка темнее (calm в sceneShader.ts) */
  const text = (header: HTMLElement, middle: number, floor: number): [number, number] => {
    const range = document.createRange();
    const lines = [...header.querySelectorAll('h1, p')].map((line) => {
      range.selectNodeContents(line);
      return range.getBoundingClientRect();
    });
    return [(Math.max(...lines.map((box) => box.right)) - middle) / zoom, (floor - Math.max(...lines.map((box) => box.bottom))) / zoom];
  };

  const refresh = () => {
    const box = root.getBoundingClientRect();
    const header = root.parentElement!.querySelector('header');
    const words = header?.getBoundingClientRect();
    const lamp = root.querySelector('[data-lamp]')?.getBoundingClientRect();
    if (!box.width) return;
    zoom = framed || box.width < 768 ? 0.66 : 1;
    canvas.width = Math.round(box.width * scale);
    canvas.height = Math.round(box.height * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    set('uRes', canvas.width, canvas.height);
    set('uPx', scale * zoom);
    set('uBase', MELT / zoom);
    set('uTop', (box.height - MELT) / zoom);
    const middle = box.left + box.width / 2;
    const floor = box.bottom - MELT;
    half = box.width / 2 / zoom;
    if (words) {
      content = words.width / 2 / zoom;
      set('uWords', (words.left - middle + Math.min(words.width * 0.62, 760)) / zoom, (floor - words.bottom) / zoom, ...text(header!, middle, floor));
    }
    if (lamp) {
      const x = (lamp.left + lamp.width / 2 - middle) / zoom;
      set('uLamp', x, (floor - lamp.top - lamp.height / 2) / zoom);
      const foot = x + (box.width < 1024 ? -26 : 26);
      set('uFoot', foot, hills[3]![Math.round((foot + LAND.width / 2) / STEP)]! - 12);
    }
    // Город — слева от фонаря: ни корпус ИТМО, ни Исаакий не заслоняют ни столб, ни табличка. Нева видна в низине за дальней грядой
    if (view.city) {
      const size = view.city.zoom;
      const post = lamp ? (lamp.left + lamp.width / 2 - middle) / zoom : content * 0.7;
      const west = post - (box.width < 1024 ? 210 : 165) - CATHEDRAL * size;
      const at = (x: number) => Math.max(0, Math.min(count, Math.round((west + x * size + LAND.width / 2) / STEP)));
      const base = view.city.base(hills[0]!.slice(at(130), at(500)));
      set('uCityBox', west, base, CITY.width, CITY.height);
      // На телефоне слова и кнопки — прямо над городом: Лахта Центр ниже, чтобы шпиль не упирался в них
      const room = words && box.width < 1024 ? ((floor - words.bottom) / zoom - base - 14) / size : TOWER;
      set('uTower', Math.max(TOWER * 0.55, Math.min(TOWER, room)));
      set('uCityZoom', size);
    }
    const style = getComputedStyle(document.documentElement);
    const dark = document.documentElement.dataset.theme === 'dark';
    // Сияние — в двух акцентах сайта, но светящихся: у пыльных оттенков прибавлена насыщенность
    const glow = (name: string) => read(`oklch(from ${style.getPropertyValue(name)} 0.72 max(c, 0.17) h)`);
    set('uA', ...glow('--accent-base'));
    set('uB', ...glow('--accent-base-2'));
    set('uPage', ...read(style.getPropertyValue('--color-bg')));
    set('uDim', dark ? 0.82 : 1);
    wake(200);
  };

  const paint = (now: number) => {
    const time = clockOf(minutes);
    // Мост — по нынешнему времени, а не по промотке: разводят его один раз
    build(bridgeUp(date, clockOf(goal)));
    // Глубокой ночью город спит: горит каждое пятое окно
    const hour = (((minutes / 60) % 24) + 24) % 24;
    set('uHour', hour);
    set('uAwake', hour > 12 ? 1 - smooth(22.5, 26, hour) * 0.8 : 0.45 - smooth(0, 1.5, hour) * 0.27 + smooth(5.5, 7.5, hour) * 0.7);
    const sun = sunAt(date, time);
    const light = sceneLight(sun);
    const night = smooth(-5, -13, sun.height);
    const place = placeOf(sun);
    // Путь солнца — справа от слов: от середины до края содержания
    const wide = view.orbit?.sun ?? [0.12, 0.98];
    const [near, far] = half < 400 ? [half * 0.1, half * 0.78] : [content * wide[0], content * wide[1]];
    const across = (x: number) => near + ((x + 1) / 2) * (far - near);
    set('uSun', across(place.x), view.horizon + place.y, sun.height > -6 ? smooth(-6, -1, sun.height) : 0);
    // Луна идёт той же дорогой, только ночью
    const turn = (((sun.angle + 360) % 360) - 180) / 115;
    const moonX = view.orbit && half >= 400 ? content * view.orbit.moon : across(Math.max(-1, Math.min(1, turn)) * 0.8);
    set('uMoon', moonX, view.horizon + (half < 400 ? 96 : 188) - turn ** 2 * 76, night);
    set('uNight', night);
    set('uDay', smooth(2, 9, sun.height));
    set('uAurora', view.noAurora || /-(0[5-7])-/.test(date) ? 0 : 1);
    set('uSkyTop', ...light.top);
    set('uSkyMid', ...light.mid);
    set('uSkyLow', ...light.low);
    set('uLight', ...light.sun);
    set('uAir', ...light.air);
    // Откуда светит небо — для ёжика (GameHogLane): солнце — плюс, луна — минус
    const byMoon = night > 0.5;
    const skyX = byMoon ? moonX : across(place.x);
    root.style.setProperty('--sky-x', String(Math.round(skyX * zoom)));
    root.style.setProperty('--sky-lit', (byMoon ? -0.6 * night : smooth(-4, 3, sun.height)).toFixed(2));
    // Фонарь зажигается в сумерках — моргнув, как настоящий
    const wants = sun.height < 3.5 ? 1 : 0;
    if (lampOn < 0 || !moving) lampOn = wants;
    lampOn += Math.max(-0.05, Math.min(0.05, wants - lampOn));
    const blink = lampOn > 0.05 && lampOn < 0.95 && wants ? (Math.sin(now / 23) > -0.2 ? 1 : 0.2) : 1;
    set('uLampOn', lampOn * blink);
    root.style.setProperty('--lit', (lampOn * blink).toFixed(2));
    set('uRise', rise * 90, rise * 130, rise * 170, 0);
    set('uDrift', pointer.x * 16, Math.min(scrollY, 700) * (moving && !framed ? 0.22 : 0));
    set('uTime', clock);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const tick = (now: number) => {
    frame = 0;
    const gap = last ? now - last : 16;
    last = now;
    const busy = now < busyUntil || began + lasts > now;
    if (busy || now - drawn >= CALM_FRAME) {
      clock += Math.min(0.1, (now - (drawn || now)) / 1000);
      drawn = now;
      if (!began) began = now;
      const k = lasts ? Math.min(1, (now - began) / lasts) : 1;
      const eased = 1 - (1 - k) ** 2;
      if (dusk === null) minutes = from + (goal - from) * eased;
      else minutes = eased < 0.8 ? from + (dusk - from) * (eased / 0.8) : dusk + (goal - dusk) * ((eased - 0.8) / 0.2);
      rise = rise && (1 - Math.min(1, (now - began) / 1500)) ** 4;
      pointer.x += (pointer.to - pointer.x) * 0.07;
      paint(now);
      // Видеокарта не успевает — рисунок чуть мягче, зато плавный
      slow = busy && gap > 26 ? slow + 1 : Math.max(0, slow - 0.25);
      if (slow > 24 && scale > 0.7) {
        scale *= 0.75;
        slow = 0;
        refresh();
      }
    }
    if (visible && !document.hidden && moving) frame = requestAnimationFrame(tick);
  };

  const wake = (ms: number) => {
    busyUntil = Math.max(busyUntil, performance.now() + ms);
    if (!moving) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(paint);
    } else if (!frame && visible && !document.hidden) {
      last = 0;
      frame = requestAnimationFrame(tick);
    }
  };

  const onPointer = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    pointer.to = (event.clientX / innerWidth) * 2 - 1;
    wake(700);
  };
  const onScroll = () => !framed && scrollY < 900 && wake(120);
  const onLost = (event: Event) => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    options.onLost();
  };
  const onVisible = () => wake(0);
  const sizes = new ResizeObserver(refresh);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
    wake(0);
  });
  // Тема, стиль и акцент меняются на <html>; акцент — плавно, поэтому перечитываем ещё пару секунд
  let repeat = 0;
  const looks = new MutationObserver(() => {
    clearInterval(repeat);
    let left = 14;
    repeat = window.setInterval(() => {
      refresh();
      if (!--left) clearInterval(repeat);
    }, 150);
  });

  refresh();
  paint(performance.now());
  // Вывески написаны шрифтом сайта: догрузился — рисунок рисуется ещё раз
  if (document.fonts && !document.fonts.check(SIGN_FONT, 'М3102'))
    void document.fonts.load(SIGN_FONT, 'М3102').then(() => {
      raised = null;
      if (!canvas.isConnected) return;
      if (view.art) upload(2, view.art.draw(!ground.bare));
      wake(0);
    });
  played = true;
  sizes.observe(root);
  seen.observe(root);
  looks.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'style', 'data-sidebar'] });
  canvas.addEventListener('webglcontextlost', onLost);
  document.addEventListener('visibilitychange', onVisible);
  if (moving) {
    addEventListener('pointermove', onPointer, { passive: true });
    addEventListener('scroll', onScroll, { passive: true });
  }
  wake(0);

  return {
    aim(next) {
      if (next === goal) return;
      from = minutes;
      dusk = null;
      goal = next;
      if (moving) {
        began = performance.now();
        lasts = Math.min(1600, 500 + Math.abs(goal - from) * 3);
      } else minutes = goal;
      wake(lasts);
    },
    refresh,
    destroy() {
      cancelAnimationFrame(frame);
      clearInterval(repeat);
      sizes.disconnect();
      seen.disconnect();
      looks.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      document.removeEventListener('visibilitychange', onVisible);
      removeEventListener('pointermove', onPointer);
      removeEventListener('scroll', onScroll);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
