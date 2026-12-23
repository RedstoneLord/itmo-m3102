import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { M3102_STUDENTS } from '../../data/m3102';
import { cn } from '../../lib/cn';
import { reducedMotionNow } from '../../lib/motion';
import { HogStage } from '../group/hogs/HogStage';
import { heightOf, halfAt, peak, spread } from './peak';
import { LETTERS, points, type Result } from './tables';
import styles from './Mountain.module.css';

const NAMES = new Map(M3102_STUDENTS.map(({ github, name }) => [github, name.split(' ')]));

interface MountainProps {
  /** Что за баллы: сменилось — ёжик заново прыгает на гору */
  view: string;
  results: Result[];
  me: string | null;
  picked: string | null;
  onPick: (login: string) => void;
}

/** Гора группы: кто сколько набрал, видно по высоте, а флаги стоят там, где начинается оценка */
export function Mountain({ view, results, me, picked, onPick }: MountainProps) {
  const root = useRef<HTMLDivElement>(null);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  // Первый кадр — все у подножия, дальше идут наверх переходом
  const [up, setUp] = useState(() => reducedMotionNow());

  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect;
      setSize({ width: Math.round(width), height: Math.round(height) });
    });
    watch.observe(root.current!);
    return () => watch.disconnect();
  }, []);
  const ready = width > 0 && results.length > 0;
  useEffect(() => {
    if (!ready) return undefined;
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setUp(true)));
    return () => cancelAnimationFrame(frame);
  }, [ready]);

  const art = useMemo(() => width > 0 && peak(width, height), [width, height]);
  const face = width < 480 ? 26 : 34;
  const spots = useMemo(() => {
    if (!width) return new Map<string, { x: number; y: number }>();
    const order = [...results].sort((a, b) => Number(b.login === me) - Number(a.login === me) || b.total - a.total);
    return spread(
      order.map(({ login, total }) => ({ login, total, r: login === me ? face * 0.86 : face / 2 + 1 })),
      width,
      height,
    );
  }, [results, me, face, width, height]);

  return (
    <div ref={root} className={styles.mountain} data-up={up || undefined} style={{ '--face': `${face}px` } as CSSProperties}>
      {art && (
        <svg className={styles.art} width={width} height={height} aria-hidden>
          <path className={styles.far} d={art.far} />
          <path className={styles.body} d={art.body} />
          <path className={styles.shade} d={art.shade} />
          <path className={styles.snow} d={art.snow} />
          <path className={styles.snowShade} d={art.snowShade} />
        </svg>
      )}
      {width > 0 &&
        LETTERS.map(({ letter, from }, index) => {
          const half = halfAt(from / 100, width);
          return (
            <span
              key={letter}
              className={styles.flag}
              style={{ left: width / 2 + half, top: heightOf(from, height), '--i': index, '--span': `${half * 2}px` } as CSSProperties}
            >
              <b>{letter}</b>
              <small>{Math.floor(from)}</small>
            </span>
          );
        })}
      <ul className={styles.people}>
        {results.map(({ login, total }, index) => {
          const spot = spots.get(login);
          const known = NAMES.get(login);
          const [surname = login, name = ''] = known ?? [];
          return (
            spot && (
              <li
                key={login}
                className={styles.person}
                data-me={login === me || undefined}
                style={
                  {
                    '--x': `${spot.x}px`,
                    '--y': `${up ? spot.y : height - 10}px`,
                    '--wait': `${(index % 11) * 45}ms`,
                  } as CSSProperties
                }
              >
                <button type="button" aria-pressed={login === picked} onClick={() => onPick(login)}>
                  {login === me ? (
                    <HogStage key={view} login="" className={styles.hog} onReady={(actor) => actor.enter(reducedMotionNow() ? 0 : 0.35)} />
                  ) : (
                    <span className={cn('ice-avatar', styles.face)} aria-hidden>
                      {surname[0]}
                      {name[0]}
                      {known && (
                        <img
                          src={`https://github.com/${encodeURIComponent(login)}.png?size=160`}
                          alt=""
                          onError={(event) => event.currentTarget.remove()}
                        />
                      )}
                    </span>
                  )}
                  <span className={styles.label}>
                    {login === me ? 'Вы' : `${surname} ${name}`.trim()} <b>{points(total)}</b>
                  </span>
                </button>
              </li>
            )
          );
        })}
      </ul>
    </div>
  );
}
