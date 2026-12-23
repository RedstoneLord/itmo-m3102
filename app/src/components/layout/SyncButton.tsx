import { motion } from 'framer-motion';
import { Check, RefreshCw, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '../../lib/cn';
import { useSyncStore } from '../../services/syncStore';
import { HogBall } from '../hedgehog/HogFigure';
import { buttonClass } from '../ui/Button';
import { LiveIcon } from '../ice/LiveIcon';
import styles from './SyncButton.module.css';

/** Синхронизация с репозиторием группы (и описаниями курсов потока) — из любой страницы. Пока идёт, катится ёжик. */
export function SyncButton() {
  const status = useSyncStore((state) => state.status);
  const error = useSyncStore((state) => state.error);
  const run = useSyncStore((state) => state.run);
  const [flash, setFlash] = useState(false);

  // «Готово» показываем пару секунд и возвращаем обычную иконку
  useEffect(() => {
    if (status !== 'done') return;
    setFlash(true);
    const timer = setTimeout(() => setFlash(false), 2200);
    return () => clearTimeout(timer);
  }, [status]);

  const label =
    status === 'syncing'
      ? 'Синхронизация с GitHub…'
      : status === 'error'
        ? `Ошибка синхронизации: ${error}`
        : 'Синхронизировать: расписание My ITMO, конспекты, дедлайны, ДЗ, ссылки и файлы группы';

  return (
    <button
      type="button"
      className={cn(buttonClass('secondary', 'sm'), styles.button)}
      onClick={() => {
        void import('../../services/liveTimetable').then(({ refreshLiveTimetable }) => refreshLiveTimetable());
        void run();
      }}
      disabled={status === 'syncing'}
      aria-busy={status === 'syncing' || undefined}
      aria-label={label}
      title={label}
    >
      {status === 'syncing' ? (
        <motion.span className={styles.rolling} animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}>
          <HogBall size={8} className={styles.ball} />
        </motion.span>
      ) : status === 'error' ? (
        <LiveIcon icon={TriangleAlert} size={16} className={styles.error} />
      ) : flash ? (
        <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={styles.ok}>
          <Check size={16} strokeWidth={2} aria-hidden />
        </motion.span>
      ) : (
        <LiveIcon icon={RefreshCw} size={15} />
      )}
      <span className={styles.text}>{status === 'syncing' ? 'Синхронизация…' : 'Синхронизировать'}</span>
    </button>
  );
}
