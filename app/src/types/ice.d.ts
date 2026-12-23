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

/* Отдельные части набора — для первой загрузки: весь index.js тяжёлый и нужен только там, где стоит IceRoot */
declare module '*/ice/theme.js' {
  type Tokens = Record<string, string>;

  /** «#fff» и «#ffffff» → «#FFFFFF»; не HEX — null */
  export function parseHex(value: string): string | null;
  /** Все цвета набора из цвета страницы и акцента */
  export function themeTokens(panel: string, accent: string, style?: 'soft' | 'strict'): Tokens;
  export function applyTokens(node: HTMLElement, tokens: Tokens): void;
}

declare module '*/ice/surface.js' {
  export function setSurface(root: HTMLElement, surface: 'solid' | 'gloss' | 'clear' | 'acrylic' | 'glass' | null): void;
  /** Блик под курсором на кнопках и материалах */
  export function mountGlare(root: HTMLElement): () => void;
}

declare module '*/ice/select.js' {
  /** Список обычного <select> рисует набор; сам select, его value и события остаются. На телефоне — системный список */
  export function mountSelect(select: HTMLSelectElement): { destroy(): void };
}

declare module '*/ice/highlight.js' {
  export function mountHighlight(
    container: HTMLElement,
    options?: { items?: string; mode?: 'hover' | 'value'; selected?: string },
  ): { sync: () => void; destroy: () => void };
}

declare module '*/ice/icons.js' {
  /** Имя → [контуры, движение частей]; список открыт: сайт добавляет в него свою шестерёнку (components/ice/liveIcons.ts) */
  export const icons: Record<string, unknown[]>;
  export function icon(name: string): string;
  export function mountIcons(root: HTMLElement): (() => void) & { scan(): void };
  /** Сыграть иконку из кода; restIcon возвращает сдвиг, который держится под курсором */
  export function playIcon(el: Element): void;
  export function restIcon(el: Element): void;
}
