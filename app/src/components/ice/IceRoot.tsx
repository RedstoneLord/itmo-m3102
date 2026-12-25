import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { mountIce, setSurface, setTheme } from '../../ice/index.js';
import { cn } from '../../lib/cn';
import { siteLook, watchLook, type SiteLook } from './look';
import styles from './IceRoot.module.css';

/** Пустые ключи набор принял бы за неверный цвет — передаём только известное. Карточка — того же цвета, что панель (look.ts) */
const colors = ({ theme, panel, accent }: SiteLook) => ({ theme, ...(panel && { panel, pane: panel }), ...(accent && { accent }) });

/**
 * Часть страницы, переведённая на набор Ice целиком — с поведением, а не только с видом (src/ice, разметка — src/ice/CATALOG.md).
 * Тема, акцент, стиль и «Анимации» берутся из настроек сайта и меняются вместе с ними.
 */
export function IceRoot({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = ref.current!;
    // Цвета сайта — сразу, а не вслед за цветами набора: иначе на тёмной теме поля мигали бы светлым. Замер их — на скрытом
    // блоке: переходам не от чего начаться
    root.style.display = 'none';
    const look = siteLook(root);
    root.style.display = '';
    const unmount = mountIce(root, { style: 'soft', watch: true, surface: look.surface, ...colors(look) });
    const unwatch = watchLook(root, (current) => {
      setTheme(root, colors(current));
      setSurface(root, current.surface);
      root.classList.toggle('still', current.still);
    });
    return () => {
      unwatch();
      unmount();
    };
  }, []);

  return (
    <div ref={ref} className={cn(styles.root, className)}>
      {children}
    </div>
  );
}
