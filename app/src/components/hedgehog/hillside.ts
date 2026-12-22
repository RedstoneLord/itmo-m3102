const shapes = new WeakMap<SVGPathElement, { d: string; points: [number, number][] }>();

/** Край ближнего холма сцены ([data-ground] в HomeScene), снятый с самой картинки: по x на экране — y на экране. null — холма нет */
export function hillside(hill: SVGPathElement | null): ((x: number) => number) | null {
  const view = hill?.getScreenCTM();
  if (!hill || !view) return null;
  const d = hill.getAttribute('d')!;
  let shape = shapes.get(hill);
  if (shape?.d !== d) {
    shape = { d, points: [...d.matchAll(/([\d.]+),(-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)]) };
    shapes.set(hill, shape);
  }
  const { points } = shape!;
  const [first] = points[0]!;
  const step = points[1]![0] - first;
  return (x) => {
    const place = Math.max(0, Math.min(points.length - 1.001, ((x - view.e) / view.a - first) / step));
    const left = Math.floor(place);
    return (points[left]![1] + (points[left + 1]![1] - points[left]![1]) * (place - left)) * view.d + view.f;
  };
}
