import '../../ice/ice.css';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { mountIce, setSurface, setTheme } from '../../ice/index.js';
import { cn } from '../../lib/cn';
import styles from './IceRoot.module.css';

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
function siteLook(root: HTMLElement) {
  const { dataset, style } = document.documentElement;
  return {
    // Цвет карточки, а не страницы: почти весь текст лежит на карточках, контраст считается от них
    panel: toHex(root, 'var(--color-bg-elevated)'),
    accent: toHex(root, style.getPropertyValue('--accent-base').trim()),
    theme: dataset.theme === 'dark' ? ('dark' as const) : ('light' as const),
    surface: SURFACES[dataset.style as keyof typeof SURFACES] ?? SURFACES.aurora,
    still: /^(minimal|off)$/.test(dataset.motion ?? ''),
  };
}

/**
 * Часть страницы, переведённая на набор Ice (src/ice, разметка — src/ice/CATALOG.md). Остальное набор не трогает.
 * Тема, акцент, стиль и «Анимации» берутся из настроек сайта и меняются вместе с ними.
 */
export function IceRoot({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = ref.current!;
    const unmount = mountIce(root, { style: 'soft', watch: true });
    let applied = '';
    const dress = () => {
      const { surface, still, theme, panel, accent } = siteLook(root);
      const next = JSON.stringify([surface, still, theme, panel, accent]);
      if (next === applied) return;
      applied = next;
      // Пустые ключи набор принял бы за неверный цвет — передаём только известное
      setTheme(root, { theme, ...(panel && { panel }), ...(accent && { accent }) });
      setSurface(root, surface);
      root.classList.toggle('still', still);
    };
    dress();
    const observer = new MutationObserver(dress);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-theme', 'data-style', 'data-motion'] });
    return () => {
      observer.disconnect();
      unmount();
    };
  }, []);

  return (
    <div ref={ref} className={cn(styles.root, className)}>
      {children}
    </div>
  );
}
