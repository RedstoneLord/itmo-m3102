import { useEffect, useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import { jumpTo } from './smoothScroll';

const STORE = 'm3102:scroll';

/** Из прошлой жизни этой же вкладки: страницу обновили или телефон выгрузил её из памяти — открывается на том же месте */
function restored(): [string, number][] {
  try {
    // Зашли по адресу или ссылке — это новое посещение, оно начинается сверху
    const visit = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (visit?.type === 'navigate' && !(document as { wasDiscarded?: boolean }).wasDiscarded) return [];
    return JSON.parse(sessionStorage.getItem(STORE) ?? '[]') as [string, number][];
  } catch {
    return [];
  }
}

const positions = new Map<string, number>(restored());
/** Запись истории, которой принадлежит текущая прокрутка. Меняется до scrollTo, чтобы сброс наверх не затёр прошлую */
let activeKey = '';
/** Страница прошлой записи: замена адреса на той же странице (убрали ?mark=, ?u=, ?meme=) — не переход, прокрутку не трогаем */
let activePath = '';
/** Запись, на которую вернулись («Назад», обновление) не к началу страницы */
let returnedKey = '';
let frame = 0;

/** Вернулись туда, где уже читали: конспект сам найдёт тот же абзац (readingPlace.ts) — пиксели после дорисовки схем врут */
export const cameBack = (key: string) => key === returnedKey;

/** Точное место нашлось или человек листает сам — больше не тянуть страницу к запомненному */
export const stopRestoring = () => cancelAnimationFrame(frame);

/**
 * Прокрутка как в обычном сайте: «Назад»/«Вперёд» возвращают туда, где читал, новый переход — наверх.
 * HashRouter сам этого не умеет. Позиция запоминается по location.key (у каждой записи истории свой).
 */
export function useScrollMemory() {
  const location = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const save = () => positions.set(activeKey, scrollY);
    const keep = () => {
      try {
        // Последних пятидесяти хватает: дальше назад не ходят
        sessionStorage.setItem(STORE, JSON.stringify([...positions].slice(-50)));
      } catch {
        // Хранилище запрещено — после обновления страница откроется сверху
      }
    };
    addEventListener('scroll', save, { passive: true });
    // Телефон может выгрузить скрытую вкладку без pagehide
    addEventListener('visibilitychange', keep);
    addEventListener('pagehide', keep);
    return () => {
      removeEventListener('scroll', save);
      removeEventListener('visibilitychange', keep);
      removeEventListener('pagehide', keep);
    };
  }, []);

  useLayoutEffect(() => {
    const samePage = navigationType === 'REPLACE' && location.pathname === activePath;
    // С адресом: у первой записи каждой загрузки ключ один и тот же — default
    activeKey = `${location.key} ${location.pathname}`;
    activePath = location.pathname;
    if (samePage) return;
    if (navigationType !== 'POP') {
      jumpTo(0);
      return;
    }
    const target = positions.get(activeKey) ?? 0;
    returnedKey = target > innerHeight / 2 ? location.key : '';
    // instant: в global.css scroll-behavior: smooth, а смена страницы — прыжок, не анимация.
    // Страница дорисовывается не сразу (списки, конспект по разделам) — ждём, пока высоты хватит, но не дольше 3 с
    const started = performance.now();
    const restore = () => {
      const reachable = document.documentElement.scrollHeight - innerHeight >= target;
      jumpTo(target);
      if (!reachable && performance.now() - started < 3000) frame = requestAnimationFrame(restore);
    };
    restore();
    addEventListener('wheel', stopRestoring, { passive: true });
    addEventListener('touchstart', stopRestoring, { passive: true });
    return () => {
      stopRestoring();
      removeEventListener('wheel', stopRestoring);
      removeEventListener('touchstart', stopRestoring);
    };
  }, [location.key, navigationType]);
}
