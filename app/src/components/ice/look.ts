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
  return {
    // Цвет карточки, а не страницы: почти весь текст лежит на карточках, контраст считается от них
    panel: toHex(root, 'var(--color-bg-elevated)'),
    accent,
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
  const page = document.documentElement;
  observer.observe(page, { attributes: true, attributeFilter: ['style', 'data-theme', 'data-style', 'data-aurora', 'data-motion'] });
  // Акцент на <html> меняется плавно, и цвет карточки, где есть его доля, сразу после смены ещё старый — сверяем, когда доехал
  const settled = (event: TransitionEvent) => {
    if (event.target === page) check();
  };
  page.addEventListener('transitionend', settled);
  return () => {
    observer.disconnect();
    page.removeEventListener('transitionend', settled);
  };
}

/** Цвета, которых у набора нет или которые у сайта свои. Вызывать после applyTokens и setTheme: они пишут все цвета заново */
export function keepSiteColors(root: HTMLElement) {
  // На тёмной теме набор поднимает окна и меню светлее страницы. У нас --panel — уже цвет карточки: второй шаг дал бы серое
  if (root.dataset.tone === 'dark') root.style.setProperty('--pop', 'var(--panel)');
}

/** Тёмный островок в любой теме — сукно, автомат, сцена: кнопки и подписи на нём берут тёмные цвета набора, акцент остаётся выбранный */
export const nightZone = (root: HTMLElement, panel = '#1c1a27') =>
  watchLook(root, ({ accent, surface }) => {
    applyTokens(root, themeTokens(parseHex(panel)!, parseHex(accent ?? '#3366E6')!));
    keepSiteColors(root);
    setSurface(root, surface);
  });

/**
 * Вид набора Ice для всей страницы: цвета, материал и блик под курсором у частей с классами ice-*. Поведение общих компонентов
 * (components/ui) остаётся в React, поэтому весь набор (mountIce) здесь не нужен — он только там, где стоит IceRoot.
 */
export function startIce() {
  const { body } = document;
  body.classList.add('ice-ui');
  body.dataset.iceStyle = 'soft';
  watchLook(body, (look) => {
    const { panel, accent, theme, surface, still } = look;
    applyTokens(body, themeTokens(parseHex(panel ?? (theme === 'dark' ? '#000' : '#fff'))!, parseHex(accent ?? '#3366E6')!));
    keepSiteColors(body);
    setSurface(body, surface);
    body.classList.toggle('still', still);
    if (!still) loadLiveIcons(body);
  });
  mountGlare(body);
}
