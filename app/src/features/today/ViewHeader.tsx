import { SlidersHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import { RunawayHedgehog } from '../../components/hedgehog/RunawayHedgehog';
import { IconButton } from '../../components/ui/IconButton';
import { RUNAWAY_GREETING } from '../../data/greetings';
import styles from './ViewHeader.module.css';

interface ViewHeaderProps {
  title: string;
  note: string;
  greeting: string;
  onCustomize: () => void;
  /** Кнопки вида — перед «Настроить главную» */
  children?: ReactNode;
}

/** Шапка «Дня» и «Дневника»: крупно — дата, а шутка дня — обычной строкой под ней */
export function ViewHeader({ title, note, greeting, onCustomize, children }: ViewHeaderProps) {
  return (
    <header className={styles.head}>
      <div>
        <h1>{title}</h1>
        <p>{greeting}</p>
      </div>
      <div className={styles.tools}>
        <p>{note}</p>
        {children}
        <IconButton icon={SlidersHorizontal} label="Настроить главную" onClick={onCustomize} />
      </div>
      {greeting === RUNAWAY_GREETING && <RunawayHedgehog />}
    </header>
  );
}
