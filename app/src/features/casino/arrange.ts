import { sym } from '../../../../js/slots-art.js';
import { nightZone } from '../../components/ice/look';
import header from '../../components/ui/PageHeader.module.css';
import type { CasinoGame } from './CasinoPage';

/**
 * Раскладка игр казино: вся партия — на одном экране. Части игра находит по id, поэтому их можно переставить один раз после того,
 * как она себя нарисовала. Вид — в casino.css, кнопки и окна одевает games/dress.ts.
 */
type Find = <T extends Element = HTMLElement>(selector: string) => T;

const box = (className: string, ...children: Element[]) => {
  const node = document.createElement('div');
  node.className = className;
  node.append(...children);
  return node;
};

/** Шапка страницы — как PageHeader сайта: название, строка о чём игра и кнопки справа */
function heading(page: HTMLElement, intro: Element, about: string, tools: Element[]) {
  const title = intro.querySelector('h1')!;
  const text = document.createElement('p');
  text.textContent = about;
  const actions = box(`${header.actions} cs-top-actions`, ...tools);
  const head = document.createElement('header');
  head.className = `ice-head ${header.header}`;
  head.dataset.iceTitle = 'wide';
  head.append(box('', title, text), actions);
  intro.remove();
  page.prepend(head);
}

function blackjack(page: HTMLElement, find: Find) {
  heading(page, find('.cs-intro'), 'Двадцать одно против крупье-ёжика на ягоды из игры «Ёжик-кувырок».', [
    find('.cs-back'),
    find('#bj-rules'),
    find('#bj-break'),
    find('#bj-sound'),
  ]);
  find('.cs-topbar').remove();
  const table = find('#bj-table');
  table.prepend(box('bj-top', find('.bj-dealer-side'), find('#bj-shoe-pill')));
  table.append(box('gm-dock', find('#bj-hud-host'), find('#bj-actions')));
  return nightZone(table);
}

/** Шарик: у группы колесо крутится без него. Бежит навстречу колесу и падает к стрелке — туда же, где останавливается выпавшее число */
function ball(wheel: SVGElement) {
  const svg = 'http://www.w3.org/2000/svg';
  const orbit = document.createElementNS(svg, 'g');
  const dot = document.createElementNS(svg, 'circle');
  orbit.setAttribute('class', 'ro-orbit');
  dot.setAttribute('class', 'ro-ball');
  dot.setAttribute('cx', '150');
  dot.setAttribute('cy', '49');
  dot.setAttribute('r', '5.5');
  orbit.append(dot);
  wheel.append(orbit);
  const rotor = wheel.querySelector<SVGElement>('#ro-wheel-rotor')!;
  let before = rotor.style.transform;
  const watch = new MutationObserver(() => {
    if (rotor.style.transform === before) return;
    before = rotor.style.transform;
    orbit.classList.add('is-on');
    const time = parseFloat(rotor.style.transition.split(' ')[1] ?? '') * 1000;
    if (!time || !orbit.animate) return;
    orbit.animate({ transform: ['rotate(1620deg)', 'rotate(0deg)'] }, { duration: time, easing: 'cubic-bezier(0.16, 0.7, 0.3, 1)' });
    // Сначала у борта, потом скатывается и дважды отскакивает от перегородок
    dot.animate(
      [
        { transform: 'translateY(-38px)', offset: 0 },
        { transform: 'translateY(-38px)', offset: 0.5, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' },
        { transform: 'translateY(0)', offset: 0.7, easing: 'cubic-bezier(0.1, 0.6, 0.4, 1)' },
        { transform: 'translateY(-15px)', offset: 0.78, easing: 'cubic-bezier(0.6, 0, 0.9, 0.4)' },
        { transform: 'translateY(0)', offset: 0.86, easing: 'cubic-bezier(0.1, 0.6, 0.4, 1)' },
        { transform: 'translateY(-5px)', offset: 0.91, easing: 'cubic-bezier(0.6, 0, 0.9, 0.4)' },
        { transform: 'translateY(0)', offset: 0.95 },
        { transform: 'translateY(0)', offset: 1 },
      ],
      { duration: time },
    );
  });
  watch.observe(rotor, { attributes: true, attributeFilter: ['style'] });
  return () => watch.disconnect();
}

function roulette(page: HTMLElement, find: Find) {
  heading(page, find('.cs-intro'), 'Выберите фишку, нажмите на поле стола и крутите колесо.', [
    find('.cs-back'),
    find('#ro-rules'),
    find('#ro-break'),
    find('#ro-sound'),
  ]);
  find('.cs-topbar').remove();
  find('.ro-hint').remove();
  const wheel = find('.ro-wheel-box');
  const table = find('#ro-table');
  const controls = find('.ro-controls-row');
  controls.prepend(find('#ro-hud-host'));
  wheel.append(find('.ro-hist-box'));
  // Стол и кнопки под ним — одно сукно с бортом
  const felt = box('gm-felt ct-felt', table, controls);
  table.classList.remove('ct-felt');
  find('.ro-right-col').prepend(felt);
  // Итог — под колесом и столом сразу: внутри колонки он растягивал бы колесо
  find('.ro-main-layout').append(find('#ro-perks-bar'), find('#ro-summary'));
  const stop = [nightZone(felt), nightZone(wheel), ball(find<SVGElement>('#ro-wheelsvg'))];
  return () => stop.forEach((off) => off());
}

function slots(page: HTMLElement, find: Find) {
  const hog = find('#sl-poke');
  hog.remove();
  heading(page, find('.sl-intro'), 'Три ряда, двадцать линий, один ёжик и ни одной настоящей копейки.', [
    find('.cs-back'),
    find('#sl-pay'),
    find('#sl-break'),
    find('#sl-sound'),
  ]);
  const machine = find('#sl-machine');
  const [berries, free, jackpot, title] = page.querySelectorAll('.sl-stat');
  const cabinet = find('.sl-cab');
  // Сверху — счёт и джекпот, снизу — ставка, выигрыш и вращения: рука не бегает через весь экран
  machine.prepend(box('sl-top', berries!, jackpot!, find('#sl-heat')));
  const auto = box('sl-tools', find('#sl-turbo'), find('#sl-auto-n'), find('#sl-stop'));
  // «Удвоить» встаёт на место выигрыша: отдельной полосой оно сдвигало ставку и вращение вниз
  cabinet.after(box('gm-dock', find('.sl-bet'), find('.sl-winbar'), find('#sl-gamble'), box('sl-go', find('#sl-free'), auto)));
  // Условия автоспина раскрываются поверх автомата и закрываются нажатием мимо
  const limits = find<HTMLDetailsElement>('.sl-autoopts');
  limits.append(box('sl-limits', ...limits.querySelectorAll('label')));
  page.addEventListener('pointerdown', (event) => {
    if (!limits.contains(event.target as Node)) limits.open = false;
  });
  machine.append(box('sl-foot', find('#sl-sess'), title!, limits));
  free!.setAttribute('hidden', '');
  machine.append(free!);
  find('.sl-side').remove();
  find('.sl-hud').remove();
  // Джекпот, фриспины и поляна закрывают весь автомат: в окне барабанов кнопка «Забрать» не помещалась. Конфетти — поверх них
  machine.append(hog, find('#sl-over'), find('#sl-fx'));
  // Холст конфетти игра меряет по окну барабанов — теперь он размером с автомат
  find('#sl-frame').getBoundingClientRect = () => machine.getBoundingClientRect();
  return nightZone(machine);
}

/** Куст «Ягодной поляны» */
const BUSH = `<svg viewBox="0 0 64 56" aria-hidden="true"><ellipse cx="32" cy="50" rx="26" ry="4" fill="#0004"/><g fill="#2f7d4b"><circle cx="18" cy="34" r="15"/><circle cx="46" cy="34" r="15"/></g><path fill="#3f9a5d" d="M12 46a14 14 0 0 1 3-24 18 18 0 0 1 34 0 14 14 0 0 1 3 24z"/><path fill="none" stroke="#7ed29a" stroke-width="2.5" stroke-linecap="round" d="M22 24q4-7 11-8M16 34q1-4 4-6"/><g fill="#ff5c8a"><circle cx="24" cy="36" r="3.6"/><circle cx="38" cy="28" r="3.6"/><circle cx="43" cy="40" r="3.6"/></g></svg>`;

/** Рисунки вместо эмодзи в окнах слотов; повторять безопасно */
export function drawSlots(host: HTMLElement) {
  host.querySelectorAll('.sl-bush:not(.open) > span:not(:has(svg))').forEach((bush) => (bush.innerHTML = BUSH));
  host.querySelectorAll('.sl-fly > span:not(:has(svg))').forEach((hog) => (hog.innerHTML = sym('hog', 52)));
}

const GAMES: Partial<Record<CasinoGame, (page: HTMLElement, find: Find) => () => void>> = { blackjack, roulette, slots };

/** Переставляет части страницы; возвращает отмену слежения за оформлением */
export function arrange(game: CasinoGame, host: HTMLElement): () => void {
  const page = host.querySelector<HTMLElement>(':scope > section');
  if (!page) return () => {};
  const find: Find = (selector) => {
    const node = page.querySelector(selector);
    if (!node) throw new Error(`Казино: в разметке игры «${game}» нет ${selector}`);
    return node as never;
  };
  return GAMES[game]?.(page, find) ?? (() => {});
}
