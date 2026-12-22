import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { CLEARED_EVENT, CLEARED_PHRASES } from '../../lib/celebrate';
import { HedgehogSvg } from './Hedgehog';
import styles from './CelebrateHedgehog.module.css';

/**
 * Ёжик выглядывает из угла, когда человек закрыл последний пункт списка (вместе с конфетти), и через пару секунд
 * прячется. Только за веху — не всплывает по другим поводам и не мешает: без кнопок, мимо него можно кликать.
 */
export function CelebrateHedgehog() {
  const [phrase, setPhrase] = useState('');

  useEffect(() => {
    let timer = 0;
    const show = () => {
      setPhrase(CLEARED_PHRASES[Math.floor(Math.random() * CLEARED_PHRASES.length)]!);
      clearTimeout(timer);
      timer = window.setTimeout(() => setPhrase(''), 2600);
    };
    // Порядок слушателей не важен: решает после всех, не взял ли праздник на себя ёжик главной
    const onCleared = (event: Event) => queueMicrotask(() => !event.defaultPrevented && show());
    window.addEventListener(CLEARED_EVENT, onCleared);
    return () => {
      window.removeEventListener(CLEARED_EVENT, onCleared);
      clearTimeout(timer);
    };
  }, []);

  return (
    <AnimatePresence>
      {phrase && (
        <motion.div
          className={styles.peek}
          initial={{ y: '110%' }}
          animate={{ y: 0 }}
          exit={{ y: '110%' }}
          transition={{ type: 'spring', stiffness: 380, damping: 26 }}
          role="status"
        >
          <span className={styles.bubble}>{phrase}</span>
          <HedgehogSvg size={72} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
