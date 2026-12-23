// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { dress, iconFor, splitKey } from './dress';

const later = () => new Promise((resolve) => setTimeout(resolve));
let stop: (() => void) | undefined;
afterEach(() => {
  stop?.();
  document.body.replaceChildren();
});

function page(html: string) {
  document.body.innerHTML = `<div id="host">${html}</div>`;
  return document.querySelector<HTMLElement>('#host')!;
}

it('иконка берётся по подписи, клавиша отделяется от неё', () => {
  expect(iconFor('Звук: выкл')).toBe('mute');
  expect(iconFor('Звук: вкл')).toBe('volume');
  expect(iconFor('Что-то новое')).toBeUndefined();
  expect(splitKey('Взять карту [H]')).toEqual(['Взять карту', 'H']);
  expect(splitKey('Бесплатный спин (3)')).toEqual(['Бесплатный спин (3)', undefined]);
});

it('кнопка получает вид набора, а подпись, переписанная игрой, разбирается заново', async () => {
  const host = page('<button class="btn2 btn-primary" id="go">Взять карту [H]</button><button class="btn2">−</button>');
  stop = dress(host);
  const go = host.querySelector<HTMLElement>('#go')!;
  expect(go.classList.contains('btn2')).toBe(false);
  expect(go.getAttribute('aria-label')).toBe('Взять карту');
  expect(go.querySelectorAll('[data-ice-icon]')).toHaveLength(1);
  expect(go.querySelector('kbd')?.textContent).toBe('H');
  expect(host.querySelectorAll('button')[1]!.classList.contains('ice-square')).toBe(true);
  expect(host.querySelectorAll('button')[1]!.querySelector('[data-label]')?.hasAttribute('hidden')).toBe(true);

  go.textContent = 'Хватит [S]';
  await later();
  expect(go.getAttribute('aria-label')).toBe('Хватит');
  expect(go.querySelectorAll('[data-ice-icon]')).toHaveLength(1);
});

it('окно игры: заголовок первым, кнопки последними, без кнопок — «Понятно»', () => {
  const host = page(`
    <dialog class="app-dialog" id="a"><div class="dialog-head"><h2>Правила</h2><button data-close-dialog>✕</button></div><p>Текст</p></dialog>
    <dialog class="app-dialog" id="b"><h2>Перерыв</h2><div class="dialog-actions"><button class="btn2 btn-primary" id="yes">Взять</button></div></dialog>`);
  stop = dress(host);
  const parts = (id: string) => [...host.querySelector(`#${id} > .ice-form`)!.children].map((node) => node.tagName);
  expect(parts('a')).toEqual(['H2', 'P', 'FOOTER']);
  expect(host.querySelector('#a footer')?.textContent).toBe('Понятно');
  expect(parts('b')).toEqual(['H2', 'FOOTER']);
  // Кнопка игры переезжает в подвал той же самой: обработчики на ней живы
  expect([...host.querySelectorAll('#b footer button')].map((button) => button.textContent)).toEqual(['Передумал', 'Взять']);
});

it('подмена всей страницы одета сразу: игра меряет её, не дожидаясь наблюдателя', () => {
  const host = page('');
  stop = dress(host);
  host.innerHTML = '<button class="btn2">Подсказка</button>';
  expect(host.querySelector('button')!.classList.contains('ice-button')).toBe(true);
  stop();
  expect(Object.hasOwn(host, 'innerHTML')).toBe(false);
});

it('наблюдатель не гоняет сам себя по кругу и снимается', async () => {
  const host = page('<button class="btn2">Раздать [Enter]</button>');
  const extra = vi.fn();
  stop = dress(host, extra);
  await later();
  await later();
  const calls = extra.mock.calls.length;
  await later();
  expect(extra.mock.calls.length).toBe(calls);
  stop();
  host.append(document.createElement('p'));
  await later();
  expect(extra.mock.calls.length).toBe(calls);
});
