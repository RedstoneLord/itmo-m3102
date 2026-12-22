/**
 * Функции набора Ice (src/ice — копия без типов, обновляется целиком), которые нужны приложению.
 * Полный список и описание — src/ice/CATALOG.md; понадобилась ещё одна — допишите её сюда.
 */
declare module '*/ice/index.js' {
  type Surface = 'solid' | 'gloss' | 'clear' | 'acrylic' | 'glass';

  interface Colors {
    theme?: 'light' | 'dark' | 'system';
    /** Цвет страницы и акцент — только HEX */
    panel?: string;
    accent?: string;
  }

  /** Оживляет разметку внутри root; возвращает функцию, которая всё отменяет */
  export function mountIce(root: HTMLElement, options?: Colors & { style?: 'soft' | 'strict'; surface?: Surface; watch?: boolean }): () => void;
  export function setTheme(root: HTMLElement, colors: Colors): void;
  export function setSurface(root: HTMLElement, surface: Surface | null): void;
  /** update меняет содержимое box, новую высоту он принимает на пружине */
  export function easeHeight(box: HTMLElement, update: () => void): void;
}
