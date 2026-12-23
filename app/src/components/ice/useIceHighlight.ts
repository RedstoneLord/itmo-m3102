import { useLayoutEffect, useRef, type RefObject } from 'react';
import { mountHighlight } from '../../ice/highlight.js';

interface HighlightOptions {
  /** Какие элементы подсвечиваются */
  items: string;
  /** Какой из них выбран; не задано — подсветка идёт за указателем и фокусом */
  selected?: string;
}

/**
 * Плашка набора, которая переезжает между вкладками или пунктами. Выбор и клавиатура остаются за React: `watch` — то, от чего
 * зависит выбранный элемент, после его смены плашка догоняет. `active: false` — списка ещё нет на странице.
 */
export function useIceHighlight(ref: RefObject<HTMLElement | null>, { items, selected }: HighlightOptions, watch?: unknown, active = true) {
  const highlight = useRef<ReturnType<typeof mountHighlight> | null>(null);
  useLayoutEffect(() => {
    if (!active || !ref.current) return undefined;
    highlight.current = mountHighlight(ref.current, selected ? { mode: 'value', items, selected } : { mode: 'hover', items });
    highlight.current.sync();
    return () => {
      highlight.current?.destroy();
      highlight.current = null;
    };
  }, [ref, items, selected, active]);
  useLayoutEffect(() => highlight.current?.sync(), [watch]);
}
