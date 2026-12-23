import { motion } from 'framer-motion';
import { useState } from 'react';
import { SPRING_SMOOTH, usePrefersReducedMotion } from '../../lib/motion';
import { SubjectScene } from '../subjects/SubjectScene';
import styles from './Tickets.module.css';

const COUNT = 5;

/** Билеты веером рубашкой вверх: какой вытянешь, такие вопросы и достанутся. Для глаз и мыши — с клавиатуры есть кнопка «Начать» */
export function Tickets({ subjectId, name, onPick }: { subjectId: string; name: string; onPick: () => void }) {
  const still = usePrefersReducedMotion();
  const [over, setOver] = useState<number | null>(null);
  const [taken, setTaken] = useState<number | null>(null);

  function take(at: number) {
    if (taken !== null) return;
    if (still) return onPick();
    setTaken(at);
    setTimeout(onPick, 420);
  }

  return (
    <div className={styles.fan} aria-hidden>
      {Array.from({ length: COUNT }, (_, at) => {
        const from = at - (COUNT - 1) / 2;
        const mine = taken === at;
        // Свой билет поднимается к лицу, остальные складываются обратно
        const place =
          taken === null
            ? { x: `${from * 46}%`, y: `${from * from * 3.4 - (over === at ? 11 : 0)}%`, rotate: from * 8, scale: over === at ? 1.04 : 1, opacity: 1 }
            : mine
              ? { x: '0%', y: '-6%', rotate: 0, scale: 1.24, opacity: 1 }
              : { x: `${from * 10}%`, y: '26%', rotate: from * 2, scale: 0.94, opacity: 0 };
        return (
          <motion.div
            key={at}
            className={styles.ticket}
            style={{ zIndex: mine ? 9 : at }}
            // Сдаются из одной стопки
            initial={{ x: '0%', y: '14%', rotate: 0, scale: 1, opacity: 0 }}
            animate={place}
            transition={{ ...SPRING_SMOOTH, delay: taken === null && over === null ? at * 0.045 : 0 }}
            onPointerEnter={(event) => event.pointerType === 'mouse' && setOver(at)}
            onPointerLeave={() => setOver((now) => (now === at ? null : now))}
            onClick={() => take(at)}
          >
            <SubjectScene subjectId={subjectId} name={name} play={over === at || mine} />
            <b>Билет</b>
          </motion.div>
        );
      })}
    </div>
  );
}
