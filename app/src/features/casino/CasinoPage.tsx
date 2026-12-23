import { useEffect, useRef, useState } from 'react';
import '../../../../css/slots.css';
import '../../../../css/casino.css';
import '../../../../css/casino-themes.css';
import './casino.css';
import { PageSkeleton } from '../../components/ui/PageSkeleton';
import styles from '../game/GamePage.module.css';
import { dress } from '../games/dress';
import { arrange, drawSlots } from './arrange';
import { cleanEmoji } from './cleanEmoji';
import { applySiteTheme } from './siteTheme';

/**
 * Игры казино сайта группы (автор — RedstoneLord): блэкджек, рулетка и слоты. Код игр — его файлы из `js/`, читаются при сборке без
 * копий: правки у него подхватываются сами. Каждая игра рисует себя в элемент `#content` и оставляет очистку в `window.__hhDestroy` —
 * здесь это только узел `#content` на время страницы. Потом её части встают по местам (arrange.ts) и одеваются в набор Ice (games/dress.ts).
 * Зал (CasinoHub.tsx) и коллекция (collection/) — наши страницы на том же сохранении.
 */
const GAMES = {
  blackjack: () => import('../../../../js/blackjack.js').then((module) => module.renderBlackjackPage),
  roulette: () => import('../../../../js/roulette.js').then((module) => module.renderRoulettePage),
  slots: () => import('../../../../js/slots.js').then((module) => module.renderSlotsPage),
};

export type CasinoGame = keyof typeof GAMES;

let themesInstalled = false;

declare global {
  interface Window {
    __hhDestroy?: () => void;
  }
}

export default function CasinoPage({ game }: { game: CasinoGame }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    setReady(false);
    // Свой #content на каждый запуск: в StrictMode эффект идёт дважды, а модули ищут контейнер через document.querySelector('#content')
    const host = document.createElement('div');
    host.id = 'content';
    ref.current.append(host);
    let cancelled = false;
    let started = false;
    const stop: (() => void)[] = [];
    void Promise.all([GAMES[game](), import('../../../../js/casino-themes.js')]).then(([render, themes]) => {
      if (cancelled) return;
      // Тема казино (сукно, фишки, рубашки карт) — по тому, что человек выбрал в коллекции; шрифты тем остаются системными
      if (!themesInstalled) {
        themesInstalled = true;
        applySiteTheme(themes.THEMES);
        themes.installCasinoThemes();
      }
      render();
      started = true;
      themes.decorateCasinoPage(host);
      stop.push(cleanEmoji(host), arrange(game, host), dress(host, game === 'slots' ? drawSlots : undefined));
      setReady(true);
    });
    return () => {
      cancelled = true;
      stop.forEach((off) => off());
      if (started) window.__hhDestroy?.();
      host.remove();
    };
  }, [game]);

  return (
    <>
      {!ready && <PageSkeleton />}
      <div ref={ref} />
      {ready && (
        <p className={styles.credit}>
          Виртуальные ягоды без реальной ценности. Игры RedstoneLord с{' '}
          <a href="https://redstonelord.github.io/itmo-m3102/#/casino" target="_blank" rel="noopener noreferrer">
            сайта группы
          </a>
        </p>
      )}
    </>
  );
}
