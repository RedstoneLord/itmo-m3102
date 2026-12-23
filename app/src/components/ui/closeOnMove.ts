/**
 * Открытое меню стоит у своей кнопки. Прокрутка увела кнопку — меню закрываем: проще, чем гоняться за позицией. Сама по себе прокрутка не повод:
 * её событие приходит с опозданием, и меню, открытое сразу после неё, закрывалось бы, едва появившись.
 */
export function closeOnMove(anchor: HTMLElement | null, close: () => void): () => void {
  const from = anchor?.getBoundingClientRect();
  const onScroll = () => {
    const now = anchor?.getBoundingClientRect();
    if (now?.top !== from?.top || now?.left !== from?.left) close();
  };
  // Окно другого размера двигает всё сразу
  window.addEventListener('scroll', onScroll, true);
  window.addEventListener('resize', close);
  return () => {
    window.removeEventListener('scroll', onScroll, true);
    window.removeEventListener('resize', close);
  };
}
