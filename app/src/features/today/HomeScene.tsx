import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { minutesBetween } from '../../lib/dates';
import { isWinter, LAND, skyAt, STEP, sunAt } from '../../lib/landscape';
import { usePrefersReducedMotion } from '../../lib/motion';
import type { ISODate } from '../../types/models';
import { useSettingsStore, type Scenery } from '../settings/settingsStore';
import { RoomSign } from './RoomSign';
import { stageScene, type Stage } from './sceneStage';
import { VIEWS } from './views';
import styles from './HomeScene.module.css';

// ice-own-file: холмы и город — картинка этого сайта, а не значки

const { width: W, height: H } = LAND;

/** Для рисунка без видеокарты — силуэт попроще. Петербург на горизонте: 0 — земля. Петропавловка, Адмиралтейство, Исаакий и крыши между ними */
const CITY = [
  // Петропавловская крепость: стена, собор, шпиль с ангелом
  'M0,0V-9H118V0Z M34,-9V-21H64V-9Z M64,-9V-34H67V-43H69V-50L71.4,-112L73.8,-50V-43H76V-34H79V-9Z M40,-21L44,-27H54L58,-21Z M48,-27V-31A3,3 0 0 1 54,-31V-27Z M70.6,-111H72.2V-117H70.6Z',
  // Крыши набережной
  'M112,0V-15H128V-19H146V-14H158V-22H176V-17H190V-13H208V0Z M150,-14V-20H153V-14Z M168,-22V-28H170V-22Z',
  // Адмиралтейство
  'M204,0V-17H276V0Z M230,-17V-27H250V-17Z M234,-27V-38H246V-27Z M236,-38A4,5 0 0 1 244,-38Z M239,-42L240,-80L241,-42Z',
  'M272,0V-19H290V-14H304V-21H322V-16H336V0Z',
  // Исаакиевский собор: четыре звонницы, барабан с колоннами, купол, фонарь
  'M330,0V-26H398V0Z M346,-26L364,-34L382,-26Z M336,-26V-35A4,5 0 0 1 344,-35V-26Z M384,-26V-35A4,5 0 0 1 392,-35V-26Z M349,-32V-48H379V-32Z M347,-48V-51H381V-48Z M351,-51C351,-66 357,-73 364,-74C371,-73 377,-66 377,-51Z M361,-73V-82H367V-73Z M361,-82A3,4 0 0 1 367,-82Z M363.4,-85V-93H364.6V-85Z M361.5,-91H366.5V-90H361.5Z',
  'M394,0V-16H410V-22H430V-15H446V-19H462V-12H480V0Z M416,-22V-27H419V-22Z',
].join('');
/** Окна, которые горят в сумерках и ночью */
const WINDOWS = [
  [120, -9],
  [134, -13],
  [139, -8],
  [163, -16],
  [170, -10],
  [181, -11],
  [196, -8],
  [212, -11],
  [222, -8],
  [262, -11],
  [269, -7],
  [279, -13],
  [294, -9],
  [310, -15],
  [316, -9],
  [328, -10],
  [340, -15],
  [388, -15],
  [401, -10],
  [415, -16],
  [424, -9],
  [438, -10],
  [453, -13],
  [468, -7],
];
const CITY_AT = W / 2 - 32;
/** Масштаб рисунка на телефоне (--zoom в HomeScene.module.css) */
const LAND_ZOOM = 0.66;

const STARS = Array.from({ length: 46 }, (_, at) => {
  const spread = (step: number) => (at * step + 0.13) % 1;
  return { left: spread(0.618034) * 100, top: spread(0.754878) ** 1.3 * 58, big: at % 5 === 0 };
});

const asImage = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

/** Плитка снега: хлопья разложены ровно по площади, но без видимого узора */
function flakes(size: number, count: number, [small, large]: [number, number]) {
  const circles = Array.from({ length: count }, (_, at) => {
    const place = (step: number) => ((at * step + 0.4) % 1) * (size - 2 * large) + large;
    return `<circle cx="${place(0.754878).toFixed()}" cy="${place(0.56984).toFixed()}" r="${(small + ((at * 0.618034) % 1) ** 2 * (large - small)).toFixed(1)}"/>`;
  });
  return asImage(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" fill="url(#f)"><radialGradient id="f"><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>${circles.join('')}</svg>`,
  );
}
const SNOW = { '--near-snow': flakes(940, 46, [2, 5]), '--far-snow': flakes(610, 44, [1, 2]) } as CSSProperties;

/** Маска сцены: всё ниже ближней гряды и ёлки на ней — дыра, сквозь неё видно саму страницу. Поэтому холм и есть край листа */
function cut(ridge: string, trees: string, holes = '') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><mask id="m"><path fill="#fff" d="M0,-9H${W}V${H}H0Z"/><path d="M${ridge}V${H}H0Z${trees}"/><path fill="#fff" d="${holes}"/></mask><path mask="url(#m)" d="M0,-9H${W}V${H}H0Z"/></svg>`;
  return asImage(svg);
}

/** Та же линия ступеньками: у пиксельного вида холм не бывает гладким. Шаг мелкий — ёжик идёт по гладкой линии и не парит */
const CELL = 6;
const steps = (heights: number[]) => {
  let line = '';
  for (let x = 0; x < W; x += CELL) line += `${x ? 'L' : ''}${x},${H - Math.round((heights[Math.round(x / STEP)] ?? 0) / CELL) * CELL}h${CELL}`;
  return line;
};

/** Арки под мостиком — просветы в ближней гряде */
function arches({ at, step, half, top }: { at: number; step: number; half: number; top: number }) {
  let path = '';
  for (let x = ((((W / 2 + at) % step) + step) % step) - step; x < W + step; x += step)
    path += `M${x - half},${H}A${half},${top} 0 0 1 ${x + half},${H}Z`;
  return path;
}

interface HomeSceneProps {
  /** Какой вид рисовать */
  scenery: Scenery;
  date: ISODate;
  time: string;
  /** Аудитория ближайшей пары — на табличке фонаря; null — пара скрыта в настройках, и фонаря нет: ему не хватит высоты */
  room?: string | null;
  /** На какое время смотрим («чч:мм» пары под курсором); без него — на нынешнее */
  peek?: string | null;
  /** Картина в рамке (настройки), а не верх страницы: занимает своё место и за прокруткой не следит */
  framed?: boolean;
}

/**
 * Верх главной: небо над Петербургом в эту минуту, город на горизонте, холмы и фонарь с аудиторией ближайшей пары.
 * Рисует видеокарта (sceneStage.ts): свет — от настоящего положения солнца, ночью — северное сияние в акцентах сайта. Нет видеокарты
 * или выбран «Минимализм» — тот же вид рисунком SVG. По краю ближнего холма (data-ground) гуляет ёжик. Только картинка: от скринридеров скрыта.
 */
export function HomeScene({ scenery, date, time, room, peek, framed = false }: HomeSceneProps) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const plain = useSettingsStore((state) => state.style === 'minimal');
  const view = VIEWS[scenery];
  const calm = useSettingsStore((state) => state.motion === 'calm');
  const still = usePrefersReducedMotion() || calm;
  const [live, setLive] = useState(true);
  const { layers, hills, city, mask, near } = useMemo(() => {
    const layers = view.layers(date);
    const front = layers.at(-1)!;
    // Город стоит за дальней грядой: у самой низкой её точки на этом отрезке, чтобы не висел в воздухе
    const under = layers[0]!.heights.slice(CITY_AT / STEP, (CITY_AT + 480) / STEP);
    return {
      layers,
      hills: layers.slice(0, -1),
      near: front,
      city: Math.min(...under) - 2,
      // В «Минимализме» ближний холм — сама страница: ёлки на нём были бы дырами в рисунке
      mask: cut(view.cell ? steps(front.heights) : front.ridge, plain ? '' : front.trees, view.arch && arches(view.arch(date))),
    };
  }, [date, view, plain]);
  const minutes = minutesBetween('00:00', peek ?? time);
  const start = useRef(minutes);

  // Фонарь — у правого края содержания, на какой высоте там холм, знает только рисунок
  useLayoutEffect(() => {
    const scene = root.current!;
    const place = () => {
      // По ширине самой картины: на главной это ширина окна, в настройках — рамки
      const wide = scene.clientWidth;
      const zoom = framed || wide < 768 ? LAND_ZOOM : 1;
      const top = scene.parentElement!.getBoundingClientRect();
      const box = scene.getBoundingClientRect();
      const x =
        top.left +
        top.width / 2 -
        (box.left + box.width / 2) +
        (wide < 1024 ? top.width / 2 - (framed ? 34 : 10) : Math.min(410, top.width / 2 - 168));
      const height = near.heights[Math.round((x / zoom + W / 2) / STEP)] ?? 0;
      scene.style.setProperty('--sign-x', `${Math.round(x)}px`);
      scene.style.setProperty('--sign-y', `${Math.round(height * zoom)}px`);
    };
    place();
    const watch = new ResizeObserver(() => {
      place();
      stage.current?.refresh();
    });
    watch.observe(scene.parentElement!);
    return () => watch.disconnect();
  }, [near, framed]);

  useLayoutEffect(() => {
    if (plain) return undefined;
    // Холст — новый на каждый запуск: у прежнего контекст уже отдан
    const canvas = document.createElement('canvas');
    root.current!.prepend(canvas);
    stage.current = stageScene(canvas, {
      root: root.current!,
      date,
      view,
      minutes: start.current,
      hills: layers.map((layer) => layer.heights),
      moving: !still,
      framed,
      onLost: () => setLive(false),
    });
    setLive(stage.current !== null);
    return () => {
      stage.current?.destroy();
      stage.current = null;
      canvas.remove();
    };
  }, [plain, still, date, view, layers, framed]);

  useEffect(() => {
    start.current = minutes;
    stage.current?.aim(minutes);
  }, [minutes]);

  const id = useId();
  const sun = sunAt(date, time);
  const sky = skyAt(sun);
  const night = sky === 'night';
  // Луна ночью идёт той же дорогой, что солнце днём
  const across = night ? Math.max(-1, Math.min(1, (((sun.angle + 360) % 360) - 180) / 110)) : Math.max(-1, Math.min(1, sun.angle / 110));
  const up = night ? 0.72 - across ** 2 * 0.3 : Math.max(-0.1, Math.min(1, sun.height / 34));

  const drawn = live && !plain;
  // У холмов рисунок свой на каждый день, у остальных видов — те же гряды, что на фоне страниц (styles/horizon.css)
  const own = scenery === 'hills';

  return (
    <div
      ref={root}
      className={styles.scene}
      data-scene
      data-live={drawn || undefined}
      data-framed={framed || undefined}
      data-view={scenery}
      data-sky={sky}
      data-winter={isWinter(date) || undefined}
      aria-hidden
      style={{ '--ridge': mask, '--lit': sky === 'day' ? 0 : 1 } as CSSProperties}
    >
      {!drawn &&
        night &&
        STARS.map(({ left, top, big }) => <i key={left} data-big={big || undefined} style={{ left: `${left}%`, top: `${top}%` }} />)}
      {!drawn && <span className={styles.light} style={{ '--across': across.toFixed(3), '--up': up.toFixed(3) } as CSSProperties} />}
      {!drawn && !own && (
        <>
          <b className={styles.strip} />
          <b className={styles.strip} />
        </>
      )}
      <svg className={styles.land} viewBox={`0 0 ${W} ${H}`}>
        <defs>
          {/* У подножия гряды — дымка: так видно, что до следующей ещё далеко */}
          {hills.map((_, layer) => (
            <linearGradient
              key={layer}
              id={`${id}${layer}`}
              data-layer={layer}
              gradientUnits="userSpaceOnUse"
              x2="0"
              y1={140 + layer * 58}
              y2={300 + layer * 58}
            >
              <stop />
              <stop offset="1" />
            </linearGradient>
          ))}
        </defs>
        {!drawn && own && (
          <g className={styles.city} transform={`translate(${CITY_AT} ${H - city})`}>
            <path d={CITY} />
            {sky !== 'day' && WINDOWS.map(([x, y]) => <rect key={x} x={x} y={y} width="1.6" height="2.2" />)}
          </g>
        )}
        {!drawn && own && hills.map(({ ridge, trees }, layer) => <path key={layer} d={`M${ridge}V${H}H0Z${trees}`} fill={`url(#${id}${layer})`} />)}
        <path className={styles.rim} d={`M${near.ridge}`} data-ground />
      </svg>
      {!drawn && isWinter(date) && <div className={styles.snow} style={SNOW} />}
      {room !== null && <RoomSign room={room} cells={drawn && view.cell !== undefined} />}
    </div>
  );
}
