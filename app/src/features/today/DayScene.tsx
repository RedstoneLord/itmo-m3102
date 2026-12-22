import { useMemo, type CSSProperties } from 'react';
import type { ISODate } from '../../types/models';
import { minutesBetween } from '../../lib/dates';
import { ridges, skyAt } from '../../lib/landscape';
import styles from './DayScene.module.css';

const LAND = { width: 2000, height: 420, layers: 8, from: 0.2, to: 0.91, relief: 30 };

/** Где светило: с 6 до 22 солнце идёт дугой по правой половине неба (слева приветствие), ночью на его месте луна */
function lightAt(time: string) {
  const passed = (minutesBetween('00:00', time) - 360) / 960;
  const at = passed < 0 || passed > 1 ? 0.62 : passed;
  return { '--at': at.toFixed(3), '--up': Math.sin(at * Math.PI).toFixed(3) } as CSSProperties;
}

const STARS = [
  [46, 9],
  [52, 21],
  [57, 6],
  [63, 15],
  [69, 27],
  [74, 8],
  [83, 5],
  [88, 24],
  [92, 12],
  [97, 19],
  [39, 5],
  [79, 31],
];

/**
 * Сегодняшний день за окном — фон верха главной, от края до края листа: небо по времени суток, солнце или луна и гряды холмов.
 * Горизонт у каждой даты свой; по ближней гряде (data-ground) бежит ёжик. Только картинка — от скринридеров скрыта.
 */
export function DayScene({ date, time }: { date: ISODate; time: string }) {
  const hills = useMemo(() => ridges(date, LAND), [date]);
  const sky = skyAt(time);
  return (
    <div className={styles.scene} data-sky={sky} aria-hidden>
      <div className={styles.sky}>
        {sky === 'night' && STARS.map(([left, top]) => <i key={left} className={styles.star} style={{ left: `${left}%`, top: `${top}%` }} />)}
        <span className={styles.light} style={lightAt(time)} />
      </div>
      <svg viewBox={`0 0 ${LAND.width} ${LAND.height}`} preserveAspectRatio="xMidYMax slice">
        {hills.map((path, layer) => (
          <path
            key={layer}
            d={path}
            data-ground={layer === LAND.layers - 1 || undefined}
            style={{ '--near': `${(layer / (LAND.layers - 1)) * 100}%` } as CSSProperties}
          />
        ))}
      </svg>
    </div>
  );
}
