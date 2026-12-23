import { reducedMotionNow } from './motion';

/**
 * Окно вырастает из того, на что нажали, и возвращается обратно: это та же вещь, а не новая поверх. Не масштабируем — буквы бы
 * поплыли, — а двигаем окно на место источника и открываем его из-под обреза. Сам источник на это время снят со страницы
 * (`data-lifted`, вид — в global.css).
 */
function frames(panel: HTMLElement, source: Element) {
  const to = panel.getBoundingClientRect();
  const from = source.getBoundingClientRect();
  const radius = getComputedStyle(source).borderTopLeftRadius;
  return [
    {
      transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)`,
      clipPath: `inset(0 ${Math.max(0, to.width - from.width)}px ${Math.max(0, to.height - from.height)}px 0 round ${radius})`,
    },
    // Обрез шире окна — чтобы в конце показалась и тень
    { transform: 'none', clipPath: `inset(-60px -60px -90px -60px round ${radius})` },
  ];
}

export function unfoldFrom(panel: HTMLElement, source: Element | null): boolean {
  if (!source || reducedMotionNow()) return false;
  panel.style.animation = 'none';
  source.setAttribute('data-lifted', '');
  panel.animate(frames(panel, source), { duration: 460, easing: 'cubic-bezier(0.22, 1, 0.28, 1)' });
  return true;
}

/** false — возвращаться некуда (вещь удалили), окно уйдёт как обычно */
export function foldInto(panel: HTMLElement, source: Element | null, done: () => void): boolean {
  for (const lifted of document.querySelectorAll('[data-lifted]')) if (lifted !== source) lifted.removeAttribute('data-lifted');
  if (!source || reducedMotionNow()) {
    source?.removeAttribute('data-lifted');
    panel.style.animation = '';
    return false;
  }
  panel.style.animation = 'none';
  source.setAttribute('data-lifted', '');
  const motion = panel.animate(frames(panel, source).reverse(), { duration: 320, easing: 'cubic-bezier(0.5, 0, 0.1, 1)', fill: 'forwards' });
  motion.onfinish = () => {
    source.removeAttribute('data-lifted');
    done();
  };
  return true;
}
