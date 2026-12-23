import { useEffect, useRef } from 'react';
import { renderMahjongPage } from '../../../../js/mahjong.js';
import '../../../../css/mahjong.css';
import { dress } from '../games/dress';
import styles from './MahjongPage.module.css';

/** Зелёные кнопки с жёлтой рамкой группа задаёт по `.mj-tools` — под своим именем на них остаётся вид набора. До первой партии правила открыты */
function own(page: HTMLElement) {
  page.querySelector('.mj-tools')?.classList.replace('mj-tools', styles.tools!);
  const rules = page.querySelector<HTMLDetailsElement>('.mj-rules:not([data-seen])');
  if (!rules) return;
  rules.dataset.seen = '';
  rules.open ||= !!page.querySelector('.mj-welcome');
}

/**
 * Одна игра для обоих оформлений: общий интерфейс, анимации и сохранения. Игра перерисовывает страницу целиком на каждый ход и тут же
 * меряет кости для их движения, поэтому раскладка целиком в стилях, а кнопки games/dress.ts одевает до замера.
 */
export default function MahjongPage() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!host.current) return;
    // Сначала одеваем: первая же отрисовка меряет кости уже в нашей раскладке
    const undress = dress(host.current, own);
    const stop = renderMahjongPage(host.current, { backHref: '#/more' });
    return () => {
      stop?.();
      undress();
    };
  }, []);
  return <div ref={host} className={styles.host} />;
}
