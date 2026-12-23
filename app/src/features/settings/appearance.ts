import { useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { toISODate } from '../../lib/dates';
import { sceneryOn } from './scenery';
import { useSettingsStore, type DynamicTheme } from './settingsStore';

/** Готовые акценты: насыщенные, но не «кислотные» — читаются и на светлом, и на тёмном фоне */
export const ACCENTS = [
  { id: 'lavender', name: 'Лаванда', color: '#7c62c4' },
  { id: 'dusty', name: 'Пыльная роза', color: '#a5617c' },
  { id: 'indigo', name: 'Индиго', color: '#5b6cf9' },
  { id: 'violet', name: 'Фиалка', color: '#8b5cf6' },
  { id: 'sky', name: 'Небо', color: '#0ea5e9' },
  { id: 'teal', name: 'Бирюза', color: '#14b8a6' },
  { id: 'emerald', name: 'Изумруд', color: '#22c55e' },
  { id: 'amber', name: 'Янтарь', color: '#f59e0b' },
  { id: 'coral', name: 'Коралл', color: '#f43f5e' },
  { id: 'rose', name: 'Роза', color: '#ec4899' },
] as const;

/** Свой цвет из пипетки — OKLCH с постоянной яркостью: любой оттенок одинаково читается, не «кислотный» */
export const CUSTOM_LIGHTNESS = 0.66;
export const customAccent = (hue: number, chroma: number) => `oklch(${CUSTOM_LIGHTNESS} ${chroma.toFixed(3)} ${Math.round(hue)})`;

/** Оттенок и насыщенность своего цвета — чтобы пипетка открывалась на нём же */
export function parseCustomAccent(accent: string): { hue: number; chroma: number } | null {
  const match = /^oklch\(\s*[\d.]+\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(accent);
  return match ? { chroma: Number(match[1]), hue: Number(match[2]) } : null;
}

/** Оттенок цвета акцента в OKLCH (0–360): для «#rrggbb» считаем через OKLab, для своего цвета берём из записи */
export function accentHue(color: string): number | null {
  const custom = parseCustomAccent(color);
  if (custom) return custom.hue;
  if (!/^#[0-9a-f]{6}$/i.test(color)) return null;
  const [r, g, b] = [1, 3, 5]
    .map((index) => parseInt(color.slice(index, index + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r! + 0.5363325363 * g! + 0.0514459929 * b!);
  const m = Math.cbrt(0.2119034982 * r! + 0.6806995451 * g! + 0.1073969566 * b!);
  const s = Math.cbrt(0.0883024619 * r! + 0.2817188376 * g! + 0.6299787005 * b!);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360;
}

/** Оранжево-жёлтые оттенки (от «морковного» до жёлтого): рядом с цветом практики */
export const isWarmHue = (hue: number) => hue >= 45 && hue <= 110;

export const accentColor = (accent: string) =>
  ACCENTS.find((item) => item.id === accent)?.color ?? (/^#[0-9a-f]{6}$/i.test(accent) || parseCustomAccent(accent) ? accent : ACCENTS[0].color);

/** Пара акцентов динамической темы: два соседних по кругу оттенка (35–90°), одинаковой яркости — градиент всегда мягкий */
export interface AccentPair {
  a: string;
  b: string;
  at: number;
}

const PAIR_KEY = 'm3102:dynamic-accent';
export const SHUFFLE_EVENT = 'm3102:shuffle-accent';

export function randomPair(): AccentPair {
  const hue = Math.random() * 360;
  const shift = (35 + Math.random() * 55) * (Math.random() < 0.5 ? -1 : 1);
  const chroma = () => 0.15 + Math.random() * 0.05;
  return { a: customAccent(hue, chroma()), b: customAccent((hue + shift + 360) % 360, chroma()), at: Date.now() };
}

const MINUTE = 60_000;
/** Через сколько менять пару (минуты) */
export const dynamicDelay = (mode: DynamicTheme) => Number(mode) * MINUTE;

function loadPair(): AccentPair | null {
  try {
    const value = JSON.parse(localStorage.getItem(PAIR_KEY) ?? 'null') as AccentPair | null;
    return value && parseCustomAccent(value.a) && parseCustomAccent(value.b) && typeof value.at === 'number' ? value : null;
  } catch {
    return null;
  }
}

/**
 * Текущая пара динамической темы (null — выключена). Пара переживает перезагрузку: пока не вышло время, остаётся прежней;
 * «При запуске» — новая на каждое открытие. Сменить сразу — событие SHUFFLE_EVENT (кнопка в настройках).
 */
function useDynamicPair(mode: DynamicTheme): AccentPair | null {
  const [pair, setPair] = useState<AccentPair | null>(null);

  useEffect(() => {
    if (mode === 'off') {
      setPair(null);
      return undefined;
    }
    let timer = 0;
    const schedule = (delay: number) => {
      clearTimeout(timer);
      if (mode !== 'launch') timer = window.setTimeout(next, delay);
    };
    function next() {
      const fresh = randomPair();
      try {
        localStorage.setItem(PAIR_KEY, JSON.stringify(fresh));
      } catch {
        // без хранилища пара просто не переживёт перезагрузку
      }
      setPair(fresh);
      schedule(dynamicDelay(mode));
    }
    const saved = loadPair();
    const left = saved && mode !== 'launch' ? dynamicDelay(mode) - (Date.now() - saved.at) : 0;
    if (saved && left > 0) {
      setPair(saved);
      schedule(left);
    } else next();
    addEventListener(SHUFFLE_EVENT, next);
    return () => {
      clearTimeout(timer);
      removeEventListener(SHUFFLE_EVENT, next);
    };
  }, [mode]);

  return pair;
}

/**
 * Оформление на <html>: --accent-base и --accent-base-2 (из них в tokens.css считаются все оттенки и градиент),
 * data-style / data-aurora / data-glow / data-radius — по ним включаются слои из styles/horizon.css, aurora.css и glass.css.
 */
export function useApplyAppearance() {
  // Только нужные поля (useShallow): хук живёт в AppShell — родителе страницы, и подписка на весь стор
  // перерисовывала бы страницу при любой настройке (например, при сворачивании меню — лаги на конспекте)
  const {
    accent,
    accent2,
    dynamicTheme,
    style,
    aurora: auroraSetting,
    glow: glowSetting,
    radius,
    density,
    motion,
    scenery,
  } = useSettingsStore(
    useShallow(({ accent, accent2, dynamicTheme, style, aurora, glow, radius, density, motion, scenery }) => ({
      accent,
      accent2,
      dynamicTheme,
      style,
      aurora,
      glow,
      radius,
      density,
      motion,
      scenery,
    })),
  );
  // Minimalism — без фона и свечения; Aurora — как включено в настройках; Liquid Glass — фон нужен всегда (стекло без картинки под ним — серая муть)
  const aurora = style === 'glass' || (style === 'aurora' && auroraSetting);
  const glow = style !== 'minimal' && glowSetting;
  const pair = useDynamicPair(dynamicTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent-base', pair?.a ?? accentColor(accent));
    // «Авто» — значение по умолчанию из tokens.css (первый цвет, повёрнутый по оттенку)
    // «Нет» — второй акцент равен первому: градиент превращается в сплошной цвет
    const second = pair?.b ?? (accent2 === 'none' ? 'var(--accent-base)' : accent2 === 'auto' ? null : accentColor(accent2));
    if (second) root.style.setProperty('--accent-base-2', second);
    else root.style.removeProperty('--accent-base-2');
    root.dataset.style = style;
    root.dataset.aurora = aurora ? 'on' : 'off';
    root.dataset.glow = glow ? 'on' : 'off';
    // Тёплый акцент (оранжевый, янтарь) совпал бы с цветом практики — тогда практика темнее
    const hue = accentHue(pair?.a ?? accentColor(accent));
    if (hue !== null && isWarmHue(hue)) root.dataset.practice = 'deep';
    else delete root.dataset.practice;
    root.dataset.radius = radius;
    root.dataset.density = density;
    root.dataset.motion = motion;
    root.dataset.scenery = sceneryOn(scenery, toISODate(new Date()));
  }, [accent, accent2, pair, style, aurora, glow, radius, density, motion, scenery]);

  // Подсветка под курсором: один обработчик на всю страницу пишет координаты в ту карточку
  // [data-spot], над которой курсор, — никаких слушателей на каждой карточке
  useEffect(() => {
    if (!glow) return;
    let frame = 0;
    let last: PointerEvent | null = null;
    const update = () => {
      frame = 0;
      const card = (last?.target as Element | null)?.closest<HTMLElement>('[data-spot]');
      if (!card || !last) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${last.clientX - rect.left}px`);
      card.style.setProperty('--my', `${last.clientY - rect.top}px`);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      last = event;
      if (!frame) frame = requestAnimationFrame(update);
    };
    addEventListener('pointermove', onMove, { passive: true });
    return () => {
      removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
    };
  }, [glow]);

  // Живой фон: гряды чуть сдвигаются вслед за курсором, ближние сильнее дальних (horizon.css). Значение плавно «доезжает» до цели
  // в цикле кадров, который сам останавливается, когда догнал, — без работы в покое
  useEffect(() => {
    const layer = document.querySelector<HTMLElement>('.horizon');
    // Только при «Анимации: Все». В стекле фон стоит: иначе размытие под панелью пересчитывалось бы на каждом кадре
    if (!aurora || style === 'glass' || !layer || motion !== 'full' || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let target = 0;
    let now = 0;
    let frame = 0;
    const tick = () => {
      now += (target - now) * 0.06;
      layer.style.setProperty('--bg-x', now.toFixed(3));
      frame = Math.abs(target - now) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    const aim = (value: number) => {
      target = Math.max(-1, Math.min(1, value));
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') aim((event.clientX / innerWidth - 0.5) * -2);
    };
    // Телефон: курсора нет — гряды откликаются на наклон (gamma — влево-вправо)
    const onTilt = (event: DeviceOrientationEvent) => {
      if (event.gamma !== null) aim(event.gamma / -30);
    };
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('deviceorientation', onTilt);
    return () => {
      removeEventListener('pointermove', onMove);
      removeEventListener('deviceorientation', onTilt);
      cancelAnimationFrame(frame);
      layer.style.removeProperty('--bg-x');
    };
  }, [aurora, style, motion]);
}
