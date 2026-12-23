/**
 * Блочные формулы KaTeX (`$$…$$`), которые шире колонки. По порядку: чуть-чуть не влезла — уменьшаем; сильно — переносим по
 * знакам «=», «≤», «+», как в тетради; не переносится (матрица) — уменьшаем до предела и даём листать вбок.
 */

/** Размер KaTeX по умолчанию (`.katex { font-size: 1.21em }` в его CSS) */
const KATEX_BASE_EM = 1.21;
/** До этого уменьшение незаметно, а дальше строка в две удобнее мелкой */
const SMALL_SCALE = 0.86;
/** Во сколько раз можно уменьшить формулу: мельче — не прочитать с телефона */
export const MIN_SCALE = 0.7;

/** Множитель размера, чтобы формула шириной `natural` поместилась в `available`; не больше 1 и не меньше `least` */
export function fitScale(natural: number, available: number, least = MIN_SCALE): number {
  if (!(natural > 0) || !(available > 0) || natural <= available) return 1;
  return Math.max(least, available / natural);
}

const resize = (katex: HTMLElement, scale: number) => {
  katex.style.fontSize = scale < 1 ? `${(KATEX_BASE_EM * scale).toFixed(3)}em` : '';
};

/** Знаки отношения — «=», «≤», «⟹» */
const RELATIONS = '.mrel';
/** Ещё «+», «−», «·»: хуже, такой знак бывает и внутри модуля */
const ALL_SIGNS = '.mrel, .mbin';

/** Промежуток автор ставит (\quad) между двумя записями: «a = 1,    b = 2», «x → 0    для каждого i» */
const isGap = (part?: Element) => part instanceof HTMLElement && part.matches('.mspace') && parseFloat(part.style.marginRight) >= 1;
/** Вокруг «⟺» он ставится для красоты, а «E:» им заканчивается */
const isSign = (part?: Element) => Boolean(part?.matches('.mrel')) && part?.textContent !== ':';

/** Две записи не поместились рядом — встают друг под друга, а промежуток между ними не нужен */
export function splitStatements(katex: HTMLElement): void {
  const parts = [...katex.querySelectorAll('.katex-html > .base > :not(.strut)')];
  const solid = (from: number, step: number) => {
    let at = from;
    while (parts[at]?.matches('.mspace')) at += step;
    return parts[at];
  };
  parts.forEach((part, index) => {
    if (!isGap(part) || isGap(parts[index + 1])) return;
    const before = solid(index, -1);
    const after = solid(index, 1);
    if (!before || !after || isSign(before) || isSign(after)) return;
    (part as HTMLElement).dataset.gap = '';
    part.after(document.createElement('br'));
  });
}

/** Разрешает перенос после знаков. KaTeX сам режет формулу на куски (.base) сразу после них, не хватает только места для разрыва */
export function allowBreaks(katex: HTMLElement, signs: string): void {
  for (const base of katex.querySelectorAll('.katex-html > .base')) {
    const last = [...base.children].filter((part) => !part.matches('.mspace')).at(-1);
    if (last?.matches(signs) && base.nextElementSibling?.matches('.base')) base.after(document.createElement('wbr'));
  }
}

/**
 * Подгоняет все блочные формулы внутри `root`. Чтение размеров и запись стилей разнесены по циклам, чтобы на длинном
 * конспекте браузер пересчитывал раскладку несколько раз, а не после каждой формулы.
 */
export function fitDisplayMath(root: HTMLElement): void {
  const items = Array.from(root.querySelectorAll<HTMLElement>('.katex-display > .katex'));
  const displayOf = (katex: HTMLElement) => katex.parentElement as HTMLElement;
  const measure = (list: HTMLElement[]) => list.map((katex) => fitScale(katex.scrollWidth, displayOf(katex).clientWidth, 0));
  for (const katex of items) {
    katex.style.fontSize = '';
    katex.querySelectorAll('wbr, br').forEach((mark) => mark.remove());
    katex.querySelectorAll<HTMLElement>('[data-gap]').forEach((gap) => delete gap.dataset.gap);
    delete displayOf(katex).dataset.wrap;
    delete displayOf(katex).dataset.fadeX;
  }
  let wide = items;
  // Сначала как есть, потом записи друг под другом, потом перенос по отношениям и по любым знакам: помогло — дальше не идём
  const steps = [splitStatements, (katex: HTMLElement) => allowBreaks(katex, RELATIONS), (katex: HTMLElement) => allowBreaks(katex, ALL_SIGNS)];
  for (const step of [...steps, undefined]) {
    const scales = measure(wide);
    wide.forEach((katex, index) => resize(katex, scales[index]! < SMALL_SCALE ? 1 : scales[index]!));
    wide = wide.filter((_, index) => scales[index]! < SMALL_SCALE);
    if (!wide.length) return;
    for (const katex of step ? wide : []) {
      // Номер формулы стоит у правого края: перенесённая строка легла бы под него
      if (katex.querySelector('.tag')) continue;
      displayOf(katex).dataset.wrap = '';
      step?.(katex);
    }
  }
  const scales = measure(wide);
  wide.forEach((katex, index) => resize(katex, Math.max(MIN_SCALE, scales[index]!)));
  wide.forEach((katex, index) => {
    if (scales[index]! < MIN_SCALE) displayOf(katex).dataset.fadeX = '';
  });
}
