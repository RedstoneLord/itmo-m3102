import { applyTokens, themeTokens, toHex } from '../../ice/theme.js';
import { mountGlare, setSurface } from '../../ice/surface.js';
import { loadLiveIcons } from './LiveIcon';

/** Стиль сайта (Настройки → Оформление) → материал набора */
const SURFACES = { minimal: 'solid', aurora: 'gloss', glass: 'glass' } as const;

/** Что выбрано в настройках сайта: их применяют к <html> хуки useApplyTheme и useApplyAppearance */
export function siteLook(root: HTMLElement) {
  const { dataset, style } = document.documentElement;
  // Из атрибута, а не вычисленный: у переменной плавный переход, и сразу после смены в ней ещё старый цвет
  const accent = toHex(style.getPropertyValue('--accent-base').trim() || 'var(--accent-base)', root);
  return {
    // Цвет карточки, а не страницы: почти весь текст лежит на карточках, контраст считается от них
    panel: toHex('var(--color-bg-elevated)', root),
    accent,
    theme: dataset.theme === 'dark' ? ('dark' as const) : ('light' as const),
    surface: SURFACES[dataset.style as keyof typeof SURFACES] ?? SURFACES.aurora,
    still: /^(minimal|off)$/.test(dataset.motion ?? ''),
  };
}

export type SiteLook = ReturnType<typeof siteLook>;

/** Вызывает apply сразу и при каждой смене оформления; возвращает отмену */
export function watchLook(root: HTMLElement, apply: (look: SiteLook) => void): () => void {
  let applied = '';
  const check = () => {
    const look = siteLook(root);
    const next = JSON.stringify(look);
    if (next === applied) return;
    applied = next;
    apply(look);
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

/** Цвета набора от цвета карточки. Он же — четвёртым: окна и меню того же цвета, иначе на тёмной теме набор поднял бы их до серого */
const dress = (root: HTMLElement, panel: string, accent: string | null) => applyTokens(root, themeTokens(panel, accent ?? '#3366E6', 'soft', panel));

/** Тёмный островок в любой теме — сукно, автомат, сцена: кнопки и подписи на нём берут тёмные цвета набора, акцент остаётся выбранный */
export const nightZone = (root: HTMLElement, panel = '#1C1A27') =>
  watchLook(root, ({ accent, surface }) => {
    dress(root, panel, accent);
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
    dress(body, panel ?? (theme === 'dark' ? '#000000' : '#FFFFFF'), accent);
    setSurface(body, surface);
    body.classList.toggle('still', still);
    if (!still) loadLiveIcons(body);
  });
  mountGlare(body);
}
