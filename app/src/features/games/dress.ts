import { buttonLook } from '../../components/ui/Button';
import { icon, type IconName } from '../../ice/icons.js';

/**
 * Игры группы рисуют себя сами, строками HTML, и их файлы мы не меняем. Здесь их разметка переодевается в набор Ice: кнопки, иконки,
 * клавиши, окна, поля. Игры ищут свои части по id и data-атрибутам, поэтому классы можно менять свободно. Они переписывают подписи и
 * целые куски на ходу — за страницей следит наблюдатель, и каждое действие здесь безопасно повторить.
 */

/** Что написано на кнопке → иконка набора. Порядок важен: берётся первое совпадение */
const ICONS: [RegExp, IconName][] = [
  [/^[−-]$/, 'minus'],
  [/^\+$/, 'plus'],
  [/^[✕×]$/, 'x'],
  [/^Казино$/, 'arrow-left'],
  [/^Правила/, 'book'],
  [/^Выплаты/, 'trophy'],
  [/^(Сделать )?[Пп]ерерыв/, 'pause'],
  [/^Звук: вкл/, 'volume'],
  [/^Звук/, 'mute'],
  [/^Турбо/, 'zap'],
  [/^Стоп авто/, 'stop'],
  [/^Бесплатный спин/, 'sparkles'],
  [/^(Раздать|Начать игру|Новая партия|Играть|Продолжить$)/, 'play'],
  [/^Повторить/, 'repeat'],
  [/^Взять карту/, 'plus'],
  [/^Хватит/, 'check'],
  [/^Крутить колесо/, 'refresh'],
  [/^(Снять ставку|Режим: Снятие)/, 'undo'],
  [/^Очистить/, 'trash'],
  [/^Подсказка/, 'sparkles'],
  [/^Отменить/, 'undo'],
  [/^Перемешать/, 'shuffle'],
  [/^Коллекция/, 'trophy'],
  [/^Крупнее/, 'expand'],
  [/^Всё поле/, 'collapse'],
  [/^(Ещё раз|Ещё один сад)/, 'reset'],
];
export const iconFor = (label: string) => ICONS.find(([pattern]) => pattern.test(label))?.[1];

/** «Взять карту [H]» → подпись и клавиша отдельно */
export function splitKey(text: string): [label: string, key: string | undefined] {
  const found = /^(.*?)\s*\[(\p{L}+)\]\s*$/u.exec(text);
  return found ? [found[1]!, found[2]] : [text.trim(), undefined];
}

/** Второстепенные: их не должно быть видно раньше самой игры */
const QUIET = '.cs-top-actions *, .cs-back, .sl-tools *, .mj-boardHeading *';

function dressButton(button: HTMLElement) {
  if (button.classList.contains('btn2')) {
    const look = buttonLook(button.classList.contains('btn-primary') ? 'primary' : button.matches(QUIET) ? 'ghost' : 'secondary');
    button.classList.remove('btn2', 'btn-primary');
    button.classList.add(...look.className.split(' '));
    if (look['data-main'] !== undefined) button.dataset.main = '';
    button.dataset.dressed = '';
  }
  // Подпись уже разобрана; игра переписала её — разбираем заново
  if (!('dressed' in button.dataset) || button.querySelector(':scope > [data-label]')) return;
  const [label, key] = splitKey(button.textContent ?? '');
  const name = iconFor(label);
  if (!name && !key) return;
  const sign = label.length === 1;
  const caption = document.createElement('span');
  caption.dataset.label = '';
  caption.textContent = sign ? '' : label;
  // Пустая подпись всё равно держит отступ — значок съезжал от середины
  caption.hidden = sign;
  button.innerHTML = name ? icon(name) : '';
  button.append(caption);
  button.classList.toggle('ice-square', sign);
  if (!sign) button.setAttribute('aria-label', label);
  if (key) {
    const cap = document.createElement('kbd');
    cap.textContent = key;
    button.append(cap);
  }
}

/** Окно игры: заголовок — первым, действия — последними, как ждёт .ice-form набора. Содержимое игра заменяет целиком при каждом открытии */
function dressDialog(dialog: HTMLDialogElement) {
  dialog.classList.remove('app-dialog');
  dialog.classList.add('ice-dialog', 'ice-material');
  if (!dialog.childElementCount || dialog.querySelector(':scope > .ice-form')) return;
  const form = document.createElement('div');
  form.className = 'ice-form';
  form.append(...dialog.childNodes);
  const head = form.querySelector(':scope > :is(.dialog-head, .panel-head)');
  const title = head?.querySelector('h2');
  if (title) form.prepend(title);
  head?.remove();
  const actions = form.querySelector('.dialog-actions, .sl-row');
  const footer = document.createElement('footer');
  if (actions) footer.append(...actions.children);
  // Крестик не нужен там, где окно и так закрывается кнопкой; окна без кнопок закрываются «Понятно»
  if (!footer.querySelector('[data-close-dialog]')) {
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn2';
    close.dataset.closeDialog = '';
    close.textContent = footer.childElementCount ? 'Передумал' : 'Понятно';
    if (!footer.childElementCount) close.classList.add('btn-primary');
    footer.prepend(close);
  }
  actions?.remove();
  form.append(footer);
  dialog.append(form);
  form.querySelectorAll<HTMLElement>('.plan-hint').forEach((hint) => {
    hint.innerHTML = hint.innerHTML.replace(/\[(\p{L}+)\]/gu, '<kbd>$1</kbd>');
  });
  // Окно открылось раньше, чем мы его одели: фокус стоял на снятом крестике
  if (dialog.open && !dialog.contains(document.activeElement)) {
    const button = footer.querySelector<HTMLElement>('.btn-primary') ?? footer.querySelector('button');
    // Кнопка внизу: без этого длинное окно открывалось бы промотанным до неё
    button?.focus({ preventScroll: true });
    dialog.scrollTop = 0;
  }
  // Нажатие мимо окна закрывает его, как и все окна сайта
  if (!('outside' in dialog.dataset)) {
    dialog.dataset.outside = '';
    dialog.addEventListener('click', (event) => event.target === dialog && dialog.close());
  }
}

/** Число сменилось — новое поднимается на место старого. Только там, где меняется по нажатию, а не на каждом кадре */
const COUNTERS = '[data-cs="bal"], [data-cs="bet"], #sl-bal, #sl-bet, #sl-freecnt, #ro-total-stake, .bj-score, .mj-stats b';
const calm = () => document.documentElement.dataset.motion === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches;
function roll(counter: HTMLElement) {
  const text = counter.textContent ?? '';
  const before = counter.dataset.shown;
  counter.dataset.shown = text;
  if (before === undefined || before === text || !counter.animate || calm()) return;
  const up = Number(text.replace(/\D/g, '')) >= Number(before.replace(/\D/g, ''));
  counter.animate(
    { transform: [`translateY(${up ? 40 : -40}%)`, 'none'], opacity: [0, 1] },
    { duration: 240, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.2)' },
  );
}

function dressAll(root: ParentNode) {
  root.querySelectorAll<HTMLDialogElement>('dialog.app-dialog, dialog.ice-dialog').forEach(dressDialog);
  // У «Крупнее» маджонга класса кнопки нет
  root.querySelectorAll('.mj-boardHeading > button:not([data-dressed])').forEach((button) => button.classList.add('btn2'));
  root.querySelectorAll<HTMLElement>('.btn2, [data-dressed]').forEach(dressButton);
  root.querySelectorAll<HTMLElement>(COUNTERS).forEach(roll);
}

/** Одевает страницу игры и всё, что она дорисует потом; возвращает отмену. extra — правки одной игры, тоже повторяемые */
export function dress(host: HTMLElement, extra?: (host: HTMLElement) => void): () => void {
  const run = () => {
    extra?.(host);
    dressAll(host);
  };
  run();
  // Маджонг меняет страницу целиком и тут же меряет кости. Наблюдатель сработал бы после замера, и поле прыгало на разницу раскладок,
  // поэтому подмену всей разметки одеваем сразу
  const html = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML')!;
  Object.defineProperty(host, 'innerHTML', {
    configurable: true,
    get: () => html.get!.call(host),
    set: (value: string) => {
      html.set!.call(host, value);
      run();
    },
  });
  const observer = new MutationObserver(run);
  observer.observe(host, { subtree: true, childList: true, characterData: true });
  return () => {
    observer.disconnect();
    delete (host as { innerHTML?: string }).innerHTML;
  };
}
