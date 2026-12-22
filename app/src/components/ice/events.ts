import { useEffect, useRef, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { easeHeight } from '../../ice/index.js';

/** Что присылает набор в ice-change: у галочек — checked, у вкладок — value */
export interface IceChange {
  checked: boolean;
  value: string;
}

/** Подписка на ice-change: это событие DOM, а не React, поэтому onChange его не видит */
export function useIceChange<T extends HTMLElement>(handler: (detail: IceChange, target: T) => void): RefObject<T | null> {
  const ref = useRef<T>(null);
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const listen = (event: Event) => latest.current((event as CustomEvent<IceChange>).detail, element);
    element.addEventListener('ice-change', listen);
    return () => element.removeEventListener('ice-change', listen);
  }, []);
  return ref;
}

/** Меняет содержимое блока, а новую высоту он принимает на пружине набора */
export function easeUpdate(box: HTMLElement | null, update: () => void) {
  if (box) easeHeight(box, () => flushSync(update));
  else update();
}
