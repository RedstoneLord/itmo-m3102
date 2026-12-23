import { create } from 'zustand';
import { jumpTo } from '../../lib/smoothScroll';
import { stopRestoring } from '../../lib/useScrollMemory';

/** Строка, на которую смотрят: треть экрана сверху. По ней запоминаем место и к ней же его возвращаем */
const eyeLine = () => innerHeight * 0.3;

interface Block {
  top: number;
  bottom: number;
}

/**
 * Место на линии взгляда: номер абзаца и какая его часть уже выше линии. Абзац, а не доля раздела: схемы и картинки выше
 * дорисовываются позже, и доля от высоты показывала бы на другую строку
 */
export function placeAt(blocks: Block[], line: number): { index: number; share: number } | undefined {
  const index = blocks.filter((block) => block.top <= line).length - 1;
  const block = blocks[index];
  if (!block) return undefined;
  return { index, share: block.bottom > block.top ? Math.min(0.99, (line - block.top) / (block.bottom - block.top)) : 0 };
}

/** Абзац перед глазами. Меряем только раздел, который на экране: замер остальных заставил бы браузер их разложить */
function blockAtEye(content: HTMLElement) {
  const line = eyeLine();
  const sections = [...(content.querySelector('[data-lazy-layout]')?.children ?? [])];
  const section = sections.find((item) => item.getBoundingClientRect().bottom > line) ?? sections.at(-1);
  const blocks = [...(section?.children ?? [])] as HTMLElement[];
  const place = placeAt(
    blocks.map((block) => block.getBoundingClientRect()),
    line,
  );
  return place && { ...place, blocks };
}

/** Раздел, который идёт под шапкой: последний заголовок, уже дошедший до неё. Как и выше, меряем заголовки только одного раздела */
export function headingAtTop(content: HTMLElement): HTMLElement | undefined {
  const first = content.querySelector('h2, h3');
  if (!first) return undefined;
  // Чуть ниже места, куда заголовок встаёт при переходе (--anchor-gap)
  const line = (parseFloat(getComputedStyle(first).scrollMarginTop) || 0) + 12;
  const passed = (elements: Iterable<HTMLElement>) => [...elements].filter((item) => item.getBoundingClientRect().top <= line).at(-1);
  // Свой тест и карточки идут после текста, разделами они не разбиты
  const after = passed([...content.querySelectorAll<HTMLElement>('h2, h3')].filter((item) => !item.closest('[data-lazy-layout]')));
  if (after) return after;
  let section: Element | null | undefined = passed((content.querySelector('[data-lazy-layout]')?.children ?? []) as Iterable<HTMLElement>);
  for (; section; section = section.previousElementSibling) {
    const heading = passed(section.querySelectorAll<HTMLElement>('h2, h3'));
    if (heading) return heading;
  }
  return undefined;
}

const goToBlock = (block: HTMLElement, share: number) => {
  const { top, height } = block.getBoundingClientRect();
  jumpTo(scrollY + top + share * height - eyeLine());
};

/** Где читают сейчас: заголовок раздела и сколько абзацев от него (2,4 — почти половина третьего) */
export function currentPlace(content: HTMLElement): { heading: HTMLElement; within: number } | undefined {
  const at = blockAtEye(content);
  const heading = at?.blocks
    .slice(0, at.index + 1)
    .filter((block) => block.matches('h2, h3'))
    .at(-1);
  return at && heading && { heading, within: at.index - at.blocks.indexOf(heading) + at.share };
}

/** Возвращает к той же строке раздела и держит её, пока дорисовываются схемы выше. Тронули страницу — больше не держит */
export function returnToPlace(content: HTMLElement, heading: HTMLElement, within: number) {
  const blocks = [...(heading.parentElement?.children ?? [])] as HTMLElement[];
  const start = blocks.indexOf(heading);
  const go = () => goToBlock(blocks[Math.min(blocks.length - 1, start + Math.floor(within))]!, within % 1);
  stopRestoring();
  go();
  const watch = new ResizeObserver(go);
  watch.observe(content);
  const gestures = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
  const stop = () => {
    watch.disconnect();
    clearTimeout(timer);
    gestures.forEach((name) => removeEventListener(name, stop));
  };
  const timer = setTimeout(stop, 2500);
  gestures.forEach((name) => addEventListener(name, stop, { passive: true }));
}

/** Меняют размер букв или ширину колонки — абзац перед глазами остаётся на месте. Вызвать до перемены, результат — после */
export function holdPlace(content: HTMLElement): () => void {
  const at = blockAtEye(content);
  return () => at && goToBlock(at.blocks[at.index]!, at.share);
}

/** Откуда прыгнули по содержанию или пометке; null — возвращаться некуда */
export const useLeap = create<{ from: number | null; to: number; back?: () => void }>(() => ({ from: null, to: 0 }));

/** Прыжок внутри конспекта. Запоминает место, где читали: «посмотреть определение и вернуться» — самое частое, зачем прыгают */
export function leap(content: HTMLElement | null, go: () => void) {
  const from = scrollY;
  // К абзацу, а не к пикселям: пока человека нет, текст выше может дорисоваться
  const back = content ? holdPlace(content) : undefined;
  go();
  if (Math.abs(scrollY - from) < innerHeight) return;
  // Прыгнули несколько раз подряд — возвращаем туда, где читали, а не на предыдущую остановку
  useLeap.setState((state) => (state.from === null ? { from, back, to: scrollY } : { to: scrollY }));
}

/** Ставит заголовок под шапку и коротко подсвечивает: страница перескочила, глазу нужна опора */
export function goToHeading(heading: HTMLElement) {
  heading.scrollIntoView({ block: 'start', behavior: 'instant' });
  heading.dataset.landed = '';
  heading.addEventListener('animationend', () => delete heading.dataset.landed, { once: true });
  // Дальше пробел и стрелки листают текст, а не нажимают кнопку в содержании ещё раз
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}
