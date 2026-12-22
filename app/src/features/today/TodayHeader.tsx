import { SlidersHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import { RunawayHedgehog } from '../../components/hedgehog/RunawayHedgehog';
import { IconButton } from '../../components/ui/IconButton';
import { RUNAWAY_GREETING } from '../../data/greetings';
import { formatShortDate, getWeekdayName } from '../../lib/dates';
import type { ISODate } from '../../types/models';
import styles from './TodayHeader.module.css';

interface TodayHeaderProps {
  date: ISODate;
  /** «8-я неделя, чётная» */
  week: string;
  greeting: string;
  /** Открыть «Настроить главную» — кнопка стоит в шапке, чтобы её было видно без прокрутки */
  onCustomize: () => void;
  /** Ближайшая пара; без неё крупно стоит дата */
  children?: ReactNode;
}

/** Слова на небе главной: дата, неделя и ближайшая пара. Приветствие дня говорит ёжик, а не заголовок (GameHogLane) */
export function TodayHeader({ date, week, greeting, onCustomize, children }: TodayHeaderProps) {
  return (
    <header className={styles.header} data-alone={!children || undefined}>
      <div className={styles.day}>
        <div>
          <h1>
            {getWeekdayName(date)}, {formatShortDate(date, 'long')}
          </h1>
          <p>{week}</p>
        </div>
        <IconButton className={styles.customize} icon={SlidersHorizontal} label="Настроить главную" onClick={onCustomize} />
      </div>
      {children}
      {/* Ёжик убежал с холмов и носится по всему экрану — сказать об этом некому, кроме страницы */}
      {greeting === RUNAWAY_GREETING && (
        <>
          <p className={styles.runaway}>{greeting}</p>
          <RunawayHedgehog />
        </>
      )}
    </header>
  );
}
