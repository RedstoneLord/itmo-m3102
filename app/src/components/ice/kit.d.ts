import type { Tokens } from '../../ice/theme.js';

// В theme.js функция есть, а в theme.d.ts набора 2.7.0 её забыли. Появится там — файл можно удалить
declare module '../../ice/theme.js' {
  export function applyTokens(node: HTMLElement, tokens: Tokens): void;
}
