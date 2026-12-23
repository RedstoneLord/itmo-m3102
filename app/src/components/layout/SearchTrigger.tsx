import { Search } from 'lucide-react';
import { LiveIcon } from '../ice/LiveIcon';
import { MOD_KEY } from '../../lib/platform';
import { cn } from '../../lib/cn';
import { IconButton } from '../ui/IconButton';
import { Kbd } from '../ui/Kbd';
import styles from './SearchTrigger.module.css';

interface SearchTriggerProps {
  onClick: () => void;
}

/** Кнопка поиска: на компьютере похожа на поле ввода, на телефоне — просто иконка. */
export function SearchTrigger({ onClick }: SearchTriggerProps) {
  return (
    <>
      <button type="button" className={cn('ice-field', styles.field)} onClick={onClick}>
        <LiveIcon icon={Search} size={14} />
        <span className={styles.placeholder}>Поиск…</span>
        <Kbd>{MOD_KEY} K</Kbd>
      </button>

      <span className={styles.mobile}>
        <IconButton icon={Search} label="Поиск" onClick={onClick} />
      </span>
    </>
  );
}
