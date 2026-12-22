import { applyTokens, parseHex, themeTokens } from '../../ice/theme.js';
import { mountGlare, setSurface } from '../../ice/surface.js';
import { loadLiveIcons } from './LiveIcon';

/** Стиль сайта (Настройки → Оформление) → материал набора */
const SURFACES = { minimal: 'solid', aurora: 'gloss', glass: 'glass' } as const;

/** Любой цвет CSS, и токен тоже, → HEX: набор считает контраст сам и понимает только его. Нет canvas (юнит-тесты) — цвета набора */
let brush: CanvasRenderingContext2D | null | undefined;
function toHex(root: HTMLElement, color: string): string | undefined {
  if (brush === undefined) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    brush = import.meta.env.MODE === 'test' ? null : canvas.getContext('2d', { willReadFrequently: true });
  }
  if (!brush || !color) return undefined;
  const probe = document.createElement('i');
  probe.style.cssText = `position: absolute; transition: none !important; color: ${color}`;
  root.append(probe);
  brush.clearRect(0, 0, 1, 1);
  brush.fillStyle = getComputedStyle(probe).color;
  probe.remove();
  brush.fillRect(0, 0, 1, 1);
  const [red, green, blue] = brush.getImageData(0, 0, 1, 1).data;
  return `#${[red, green, blue].map((channel) => channel!.toString(16).padStart(2, '0')).join('')}`;
}

/** Что выбрано в настройках сайта: их применяют к <html> хуки useApplyTheme и useApplyAppearance */
export function siteLook(root: HTMLElement) {
  const { dataset, style } = document.documentElement;
  // Из атрибута, а не вычисленный: у переменной плавный переход, и сразу после смены в ней ещё старый цвет
  const accent = toHex(root, style.getPropertyValue('--accent-base').trim() || 'var(--accent-base)');
  const second = style.getPropertyValue('--accent-base-2').trim();
  return {
    // Цвет карточки, а не страницы: почти весь текст лежит на карточках, контраст считается от них
    panel: toHex(root, 'var(--color-bg-elevated)'),
    accent,
    // «Нет» — тот же цвет; «Авто» — первый, повёрнутый по оттенку, как в tokens.css
    accent2: second.startsWith('var(') ? accent : toHex(root, second || `oklch(from ${accent} l c calc(h + 45))`),
    theme: dataset.theme === 'dark' ? ('dark' as const) : ('light' as const),
    surface: SURFACES[dataset.style as keyof typeof SURFACES] ?? SURFACES.aurora,
    still: /^(minimal|off)$/.test(dataset.motion ?? ''),
  };
}

export type SiteLook = ReturnType<typeof siteLook>;

/** Вызывает dress сразу и при каждой смене оформления; возвращает отмену */
export function watchLook(root: HTMLElement, dress: (look: SiteLook) => void): () => void {
  let applied = '';
  const check = () => {
    const look = siteLook(root);
    const next = JSON.stringify(look);
    if (next === applied) return;
    applied = next;
    dress(look);
  };
  check();
  const observer = new MutationObserver(check);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-theme', 'data-style', 'data-motion'] });
  return () => observer.disconnect();
}

/** Цвета, которых у набора нет или которые у сайта свои. Вызывать после applyTokens и setTheme: они пишут все цвета заново */
export function keepSiteColors(root: HTMLElement, { panel, accent, accent2 }: SiteLook) {
  // Второй акцент — рядом с --solid: набор приводит его к яркости, на которой читается тот же текст. Текст на них разный
  // (жёлтый с фиолетовым) — перелива на кнопке нет, остаётся первый
  const page = parseHex(panel ?? '#fff')!;
  const fill = (color = '#3366E6') => themeTokens(page, parseHex(color)!);
  const [first, second] = [fill(accent), fill(accent2 ?? accent)];
  root.style.setProperty('--solid-2', (first.on === second.on ? second.solid : first.solid) ?? null);
  // На тёмной теме набор поднимает окна и меню светлее страницы. У нас --panel — уже цвет карточки: второй шаг дал бы серое
  if (root.dataset.tone === 'dark') root.style.setProperty('--pop', 'var(--panel)');
}

/**
 * Вид набора Ice для всей страницы: цвета, материал и блик под курсором у частей с классами ice-*. Поведение общих компонентов
 * (components/ui) остаётся в React, поэтому весь набор (mountIce) здесь не нужен — он только там, где стоит IceRoot.
 */
export function startIce() {
  const { body } = document;
  body.classList.add('ice-ui');
  body.dataset.iceStyle = 'soft';
  // Скорость движения — явно, как это делает mountIce: сборка сжимает 320ms из ice.css в .32s, а набор читает число как миллисекунды
  body.style.setProperty('--time', '320ms');
  watchLook(body, (look) => {
    const { panel, accent, theme, surface, still } = look;
    applyTokens(body, themeTokens(parseHex(panel ?? (theme === 'dark' ? '#000' : '#fff'))!, parseHex(accent ?? '#3366E6')!));
    keepSiteColors(body, look);
    setSurface(body, surface);
    body.classList.toggle('still', still);
    if (!still) loadLiveIcons(body);
  });
  mountGlare(body);
}
