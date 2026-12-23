import { useEffect, useReducer, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Badge } from '../../components/ui/Badge';
import { PageHeader } from '../../components/ui/PageHeader';
import { clock, fmt, isOnBreak, KEY, loadAll } from '../../../../js/casino-common.js';
import { ensureSprite, sym } from '../../../../js/slots-art.js';
import { slotsChipText, type SlotsState } from '../../../../js/slots-math.js';
import { pluralize } from '../../lib/pluralize';
import { HogFigure } from '../../components/hedgehog/HogFigure';
import { HedgehogPreview } from './collection/HedgehogPreview';
import { Purse } from './Purse';
import styles from './CasinoHub.module.css';

/** На барабанах сначала это, а при наведении они докручиваются до трёх семёрок */
const REELS = [
  ['berry', 'cpp', 'orange', 'seven'],
  ['hog', 'git', 'apple', 'seven'],
  ['itmo', 'rust', 'mush', 'seven'],
];
const spins = (count: number) => pluralize(count, ['вращение', 'вращения', 'вращений']);
const wins = (count: number) => pluralize(count, ['победа', 'победы', 'побед']);

interface Table {
  to: string;
  name: string;
  about: string;
  /** Что здесь уже было — или пусто, пока не играли */
  done: (stats: SlotsState['stats']) => string;
  art: ReactNode;
}

const TABLES: Table[] = [
  {
    to: '/slots',
    name: 'Колючий куш',
    about: 'Три ряда, двадцать линий, фриспины и ягодная поляна.',
    done: ({ spins: count = 0, biggest = 0 }) => (count ? `${spins(count)}, лучший выигрыш ${fmt(biggest)}` : ''),
    art: (
      <span className={styles.reels}>
        {REELS.map((symbols, reel) => (
          <span key={reel} className={styles.reel}>
            <span className={styles.strip} style={{ transitionDelay: `${reel * 90}ms`, animationDelay: `${reel * 110}ms` }}>
              {symbols.map((symbol) => (
                <i key={symbol} dangerouslySetInnerHTML={{ __html: sym(symbol, 96) }} />
              ))}
            </span>
          </span>
        ))}
      </span>
    ),
  },
  {
    to: '/blackjack',
    name: 'Блэкджек',
    about: 'Двадцать одно против крупье-ёжика.',
    done: ({ bjWins = 0, bjStreak = 0 }) => (bjWins ? `${wins(bjWins)}${bjStreak > 1 ? `, подряд ${bjStreak}` : ''}` : ''),
    art: (
      <span className={styles.cards}>
        <span data-suit="♠">K</span>
        <span data-suit="♥" data-red>
          A
        </span>
      </span>
    ),
  },
  {
    to: '/roulette',
    name: 'Рулетка',
    about: 'Колесо, шарик и ставки на числа и цвета.',
    done: ({ rouletteSpins = 0, rouletteWon = 0 }) => (rouletteSpins ? `${spins(rouletteSpins)}, выиграно ${fmt(rouletteWon)}` : ''),
    art: (
      <span className={styles.wheel}>
        <i />
      </span>
    ),
  },
];

/** Зал казино: три стола и коллекция. Ничего не пишет — только читает общее с играми сохранение (js/casino-common.js) */
export default function CasinoHub() {
  const [, look] = useReducer((count: number) => count + 1, 0);
  ensureSprite();
  useEffect(() => {
    // Перерыв кончается сам, а ягоды могли заработать в соседней вкладке
    const timer = window.setInterval(look, 15_000);
    window.addEventListener('storage', look);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('storage', look);
    };
  }, []);

  const { S, H } = loadAll();
  const berries = Math.max(0, Math.floor(Number(H.berries) || 0)) + Math.max(0, Math.floor(Number(S.pending) || 0));
  const free = (S.free | 0) + (H.bonusSpins | 0);
  const paused = isOnBreak(S);
  let waiting = '';
  try {
    waiting = slotsChipText(H, localStorage.getItem(KEY));
  } catch {
    /* Данные сайта запрещены — просто без подсказки */
  }

  return (
    <>
      <PageHeader
        title="Казино"
        subtitle="Играют на ягоды из «Ёжика-кувырка». Настоящих денег здесь нет."
        actions={<Purse berries={berries} free={free} />}
      />
      {paused && (
        <p className="ice-note" role="status">
          Перерыв до {clock(Number(S.breakUntil))}. Столы закрыты до этого времени, а коллекция и «Ёжик-кувырок» открыты.
        </p>
      )}
      <div className={styles.hall} data-paused={paused || undefined}>
        {TABLES.map(({ to, name, about, done, art }) => (
          <Link key={to} to={to} className={styles.table} data-table={to.slice(1)}>
            <span className={styles.art} aria-hidden>
              {art}
            </span>
            <span className={styles.text}>
              <strong>{name}</strong>
              <span>{about}</span>
              {done(S.stats) && <small>{done(S.stats)}</small>}
            </span>
          </Link>
        ))}
      </div>
      <div className={styles.more}>
        <Link to="/collection" className={styles.link}>
          <span className={styles.hats} aria-hidden>
            {['wizard', 'crown', 'top'].map((hat) => (
              <HedgehogPreview key={hat} hat={hat} width={74} />
            ))}
          </span>
          <span>
            <strong>Коллекция</strong>
            <small>Шляпы, оформление столов, капсулы, колесо дня и достижения</small>
          </span>
          {waiting && <Badge tone="accent">{waiting}</Badge>}
        </Link>
        <Link to="/game" className={styles.link}>
          <HogFigure size={17} />
          <span>
            <strong>{berries < 25 ? 'Ягоды на исходе' : 'Нужны ещё ягоды?'}</strong>
            <small>Их собирают в «Ёжике-кувырке»</small>
          </span>
        </Link>
      </div>
    </>
  );
}
