import { AnimatePresence, motion, useDragControls, useIsPresent, useMotionValue, useTransform } from 'framer-motion';
import type { PointerEvent, ReactNode, Ref } from 'react';
import { SPRING_SMOOTH } from '../../lib/motion';
import type { Rating } from './schedule';
import styles from './Deck.module.css';

/** Дальше этого — уже не дрогнувший палец, а оценка */
const SWIPE = 96;

/** Куда уходит карточка: «не помню» — под низ этой же колоды, остальное — вправо, тем дальше, чем позже вернётся */
const AWAY: Record<Exclude<Rating, 'again'>, string> = { hard: '58%', good: '78%', easy: '104%' };
const leave = (rating: Rating | null) =>
  rating === 'again'
    ? {
        x: [null, '-36%', '0%'],
        y: [null, 14, 30],
        rotate: [null, -5, 0],
        scale: [null, 0.97, 0.93],
        zIndex: [3, 3, 0],
        opacity: [1, 1, 0],
        transition: { duration: 0.56, times: [0, 0.46, 1], ease: [0.45, 0, 0.2, 1] as const, zIndex: { times: [0, 0.46, 0.47], duration: 0.56 } },
      }
    : {
        x: AWAY[rating ?? 'good'],
        y: -18,
        rotate: 9,
        opacity: 0,
        zIndex: 3,
        transition: { duration: 0.4, ease: [0.4, 0, 0.7, 0.4] as const, opacity: { delay: 0.26, duration: 0.14 }, zIndex: { duration: 0 } },
      };

interface DeckProps {
  /** Ключ верхней карточки: сменился — прежняя уходит, следующая поднимается из колоды */
  id: string;
  /** Чем кончилась прошлая карточка */
  last: Rating | null;
  /** Сколько ещё лежит под верхней */
  left: number;
  /** Ответ открыт — карточку можно смахнуть */
  open: boolean;
  onSwipe: (rating: Rating) => void;
  children: ReactNode;
}

/** Колода: видно, сколько осталось, и куда делась карточка после оценки */
export function Deck({ id, last, left, open, onSwipe, children }: DeckProps) {
  return (
    <div className={styles.table}>
      <div className={styles.deck}>
        {Array.from({ length: Math.min(3, left) }, (_, at) => (
          <i key={at} style={{ '--at': at + 1 } as React.CSSProperties} aria-hidden />
        ))}
        <AnimatePresence initial={false} custom={last} mode="popLayout">
          <Top key={id} open={open} onSwipe={onSwipe}>
            {children}
          </Top>
        </AnimatePresence>
      </div>
    </div>
  );
}

function Top({ open, onSwipe, children, ref }: { open: boolean; onSwipe: (rating: Rating) => void; children: ReactNode; ref?: Ref<HTMLDivElement> }) {
  const present = useIsPresent();
  const controls = useDragControls();
  const x = useMotionValue(0);
  const good = useTransform(x, [24, SWIPE], [0, 1]);
  const again = useTransform(x, [-SWIPE, -24], [1, 0]);

  // Смахивают пальцем; мышью в ответе выделяют текст, а широкие формулы и код листают сами
  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    const target = event.target as Element;
    if (open && event.pointerType === 'touch' && !target.closest('pre, table, svg, button, a, textarea, .katex-display')) controls.start(event);
  }

  return (
    <motion.div
      ref={ref}
      className={styles.top}
      inert={!present}
      aria-hidden={!present || undefined}
      variants={{ under: { y: 12, scale: 0.97 }, up: { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, zIndex: 2, transition: SPRING_SMOOTH }, leave }}
      initial="under"
      animate="up"
      exit="leave"
      style={{ x, touchAction: open ? 'pan-y' : undefined }}
      drag="x"
      dragListener={false}
      dragControls={controls}
      dragSnapToOrigin
      dragElastic={0.9}
      onPointerDown={startSwipe}
      onDragEnd={(_, { offset, velocity }) => {
        const way = offset.x + velocity.x * 0.12;
        if (Math.abs(way) > SWIPE) onSwipe(way > 0 ? 'good' : 'again');
      }}
    >
      {children}
      <motion.b className={styles.say} data-side="right" style={{ opacity: good }} aria-hidden>
        Хорошо
      </motion.b>
      <motion.b className={styles.say} data-side="left" style={{ opacity: again }} aria-hidden>
        Не помню
      </motion.b>
    </motion.div>
  );
}
