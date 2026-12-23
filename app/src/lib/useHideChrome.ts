import { useEffect } from 'react';

/** Сколько надо проехать в одну сторону, чтобы это было намерение, а не дрожание пальца */
const DOWN = 24;
const UP = 14;

/** Прячем при чтении вниз, возвращаем при первом движении назад; у самого верха шапка всегда на месте */
export function chromeAway(away: boolean, path: number, top: number): boolean {
  if (top < 140) return false;
  if (path > DOWN) return true;
  if (path < -UP) return false;
  return away;
}

/**
 * Телефон: пока читают вниз, шапка и нижняя панель уезжают (`data-chrome="away"` на <html>) — тексту достаётся ещё
 * сотня пикселей высоты. Сдвиг — transform в стилях самих панелей: раскладка страницы не меняется.
 */
export function useHideChrome() {
  useEffect(() => {
    const phone = matchMedia('(max-width: 767px)');
    const root = document.documentElement;
    let last = scrollY;
    let path = 0;
    let away = false;
    const set = (next: boolean) => {
      if (next === away) return;
      away = next;
      if (away) root.dataset.chrome = 'away';
      else delete root.dataset.chrome;
    };
    const onScroll = () => {
      const step = scrollY - last;
      last = scrollY;
      // Скачок на экран разом — переход по содержанию, а не палец: панели остаются как были
      if (Math.abs(step) > innerHeight) {
        path = 0;
        return;
      }
      // Повернули — путь считается заново; отскок за край страницы в Safari не в счёт
      path = Math.sign(step) === Math.sign(path) ? path + step : step;
      set(phone.matches && chromeAway(away, path, scrollY));
    };
    // Дошли с клавиатуры до кнопки в спрятанной шапке — показать её
    const onFocus = (event: FocusEvent) => {
      if (event.target instanceof Element && event.target.closest('header, nav')) set(false);
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('focusin', onFocus);
    return () => {
      removeEventListener('scroll', onScroll);
      removeEventListener('focusin', onFocus);
      delete root.dataset.chrome;
    };
  }, []);
}
