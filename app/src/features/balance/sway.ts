import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * Общее движение дерева. У каждого яблока и каждой почки одна пружина, и по ней на каждом кадре встают и они сами, и концы их веток:
 * с отдельной анимацией у каждого ветки отставали от яблок. Кадры пишутся прямо в DOM, React в них не участвует.
 */
export interface Hung {
  id: string;
  x: number;
  y: number;
  /** null — висит на большой ветке */
  parent: string | null;
  /** Между какими числами: новое вырастает из почки, на место которой его повесили */
  from: number;
  to: number;
}

export interface Body extends Hung {
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  /**
   * Поворот меняет, что к чему привязано, и концы веток переезжают, а не перескакивают (slide: 1 → 0). Ветка между двумя повёрнутыми
   * вершинами — та же самая; у поднятой верхняя ветка едет нижним концом с foot, у внутреннего поддерева — верхним с was
   */
  was: string | null;
  foot: string | null;
  slide: number;
  scale: number;
}

/** Собственная частота и затухание: качается один раз и успокаивается за полсекунды */
const PULL = 150;
const DRAG = 16;
/** Насколько ветка тянется за той, на которой висит: движение доходит до нижних яблок с опозданием, как у настоящей подвески */
const FOLLOW = 0.4;
const ANCHOR = { x: 0, y: -46 };
/** За сколько конец ветки переезжает к новой вершине, с */
const SLIDE = 0.24;
/** Шаг расчёта, с. Мельче кадра: на 60 и 120 Гц качается одинаково */
const STEP = 1 / 240;

/** Новые места: что было — едет, чего не было — вырастает из почки, где повесили число */
export function retarget(bodies: Map<string, Body>, hung: Hung[]): Map<string, Body> {
  const after = new Map<string, Body>();
  for (const item of hung) {
    const old = bodies.get(item.id);
    const bud = old ?? [...bodies.values()].find(({ id, from, to }) => id[0] === 's' && from <= item.from && item.to <= to);
    after.set(item.id, {
      ...item,
      tx: item.x,
      ty: item.y,
      x: bud?.x ?? item.x,
      y: bud?.y ?? item.y,
      vx: old?.vx ?? 0,
      vy: old?.vy ?? 0,
      was: old?.was ?? null,
      foot: old?.foot ?? null,
      slide: old?.slide ?? 0,
      scale: old || !bodies.size ? (old?.scale ?? 1) : 0.4,
    });
  }
  for (const body of after.values()) {
    const old = bodies.get(body.id);
    if (!old || old.parent === body.parent) continue;
    const up = body.parent === null ? undefined : after.get(body.parent);
    if (up && bodies.get(up.id)?.parent === body.id) {
      Object.assign(body, { was: body.parent, foot: null, slide: 0 });
      Object.assign(up, { was: up.parent, foot: body.id, slide: 1 });
    } else if (body.foot === null || !body.slide) Object.assign(body, { was: old.parent, foot: null, slide: 1 });
  }
  return after;
}

/** Концы ветки: верхний и нижний */
export function ends(bodies: Map<string, Body>, body: Body) {
  const at = (id: string | null) => (id === null ? ANCHOR : (bodies.get(id) ?? ANCHOR));
  const rest = body.slide * body.slide * (3 - 2 * body.slide);
  const between = (now: { x: number; y: number }, before: { x: number; y: number }) => ({
    x: now.x + (before.x - now.x) * rest,
    y: now.y + (before.y - now.y) * rest,
  });
  if (body.foot !== null) return { top: at(body.parent), foot: between(body, at(body.foot)) };
  return { top: between(at(body.parent), at(body.was)), foot: { x: body.x, y: body.y } };
}

/** Сдвигает всё на dt секунд; false — успокоилось */
export function advance(bodies: Map<string, Body>, dt: number): boolean {
  let moving = false;
  for (let left = dt; left > 1e-6; left -= STEP) {
    const step = Math.min(STEP, left);
    for (const body of bodies.values()) {
      const above = body.parent === null ? undefined : bodies.get(body.parent);
      const lagX = above ? (above.x - above.tx) * FOLLOW : 0;
      const lagY = above ? (above.y - above.ty) * FOLLOW : 0;
      body.vx += (PULL * (body.tx + lagX - body.x) - DRAG * body.vx) * step;
      body.vy += (PULL * (body.ty + lagY - body.y) - DRAG * body.vy) * step;
      body.x += body.vx * step;
      body.y += body.vy * step;
      body.slide = Math.max(0, body.slide - step / SLIDE);
      body.scale += (1 - body.scale) * (1 - Math.exp(-14 * step));
    }
  }
  for (const { x, y, tx, ty, vx, vy, slide, scale } of bodies.values()) {
    const rest = Math.abs(x - tx) + Math.abs(y - ty) + (Math.abs(vx) + Math.abs(vy)) / 20;
    if (rest > 0.15 || slide > 0 || scale < 0.995) moving = true;
  }
  return moving;
}

const settle = (bodies: Map<string, Body>) => {
  for (const body of bodies.values()) Object.assign(body, { x: body.tx, y: body.ty, vx: 0, vy: 0, foot: null, slide: 0, scale: 1 });
};

/** Ставит всё с data-body и data-twig внутри root по местам; push толкает дерево: вбок — «нет», вниз — «стало тяжелее» */
export function useSway(root: RefObject<HTMLElement | null>, hung: Hung[], still: boolean) {
  const bodies = useRef(new Map<string, Body>());
  const frame = useRef(0);

  const draw = useCallback(() => {
    for (const node of root.current?.querySelectorAll<HTMLElement>('[data-body]') ?? []) {
      const body = bodies.current.get(node.dataset.body!);
      if (body) node.style.transform = `translate(${body.x.toFixed(2)}px, ${body.y.toFixed(2)}px) scale(${body.scale.toFixed(3)})`;
    }
    for (const line of root.current?.querySelectorAll<SVGLineElement>('[data-twig]') ?? []) {
      const body = bodies.current.get(line.dataset.twig!);
      if (!body) continue;
      const { top, foot } = ends(bodies.current, body);
      line.setAttribute('x1', top.x.toFixed(2));
      line.setAttribute('y1', top.y.toFixed(2));
      line.setAttribute('x2', foot.x.toFixed(2));
      line.setAttribute('y2', foot.y.toFixed(2));
    }
  }, [root]);

  const run = useCallback(() => {
    cancelAnimationFrame(frame.current);
    let last = performance.now();
    const tick = (now: number) => {
      // Вкладка спала или кадр пропал — не догоняем рывком
      const moving = advance(bodies.current, Math.min(0.034, Math.max(0, now - last) / 1000));
      last = now;
      if (!moving) settle(bodies.current);
      draw();
      if (moving) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [draw]);

  useLayoutEffect(() => {
    bodies.current = retarget(bodies.current, hung);
    if (still) settle(bodies.current);
    draw();
    if (!still) run();
    return () => cancelAnimationFrame(frame.current);
  }, [hung, still, draw, run]);

  return useCallback(
    (x: number, y: number, ids?: string[]) => {
      if (still) return;
      for (const body of bodies.current.values()) {
        if (ids && !ids.includes(body.id)) continue;
        body.vx += x;
        body.vy += y;
      }
      run();
    },
    [run, still],
  );
}
