import { useEffect, useRef, useState } from 'react';
import { M3102_STUDENTS } from '../../data/m3102';
import { LAND, STEP } from '../../lib/landscape';
import { reducedMotionNow } from '../../lib/motion';
import { useClock } from '../../lib/useClock';
import { HogStage } from '../group/hogs/HogStage';
import type { Actor } from '../group/hogs/stage';
import { useMeStore } from '../group/meStore';
import { sceneryOn } from '../settings/scenery';
import { useSettingsStore } from '../settings/settingsStore';
import { HomeScene } from '../today/HomeScene';
import { VIEWS } from '../today/views';
import styles from './Welcome.module.css';

/** Масштаб сцены в рамке и где в ней стоит ёжик: доля ширины от середины */
const ZOOM = 0.66;
const PLACE = 0.16;

const hello = (login: string | null, guest: boolean) => {
  if (guest) return 'Гостям тут рады!';
  const student = M3102_STUDENTS.find((item) => item.github === login);
  return student ? `Привет, ${student.name.split(' ')[1]}!` : 'Привет! А ты кто?';
};

/**
 * Верх окна первого входа: живой вид с главной в выбранных цветах. Назвали себя — с неба падает свой ёжик, тот же, что в списке
 * студентов, и берётся за своё дело.
 */
export function Welcome() {
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const { today, time } = useClock();
  const scenery = useSettingsStore((state) => sceneryOn(state.scenery, today));
  const login = useMeStore((state) => state.login);
  const guest = useMeStore((state) => state.guest);
  const [ground, setGround] = useState({ x: 0, y: 0 });
  const hog = login ?? (guest ? 'guest' : '');

  useEffect(() => {
    const heights = VIEWS[scenery].layers(today).at(-1)!.heights;
    const place = () => {
      const x = root.current!.clientWidth * PLACE;
      setGround({ x, y: (heights[Math.round((x / ZOOM + LAND.width / 2) / STEP)] ?? 0) * ZOOM });
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(root.current!);
    return () => watch.disconnect();
  }, [scenery, today]);
  useEffect(() => () => clearTimeout(timer.current), []);

  function arrive(actor: Actor) {
    actor.enter(reducedMotionNow() ? 0 : 0.25);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => actor.play(true), 1000);
  }

  return (
    <div ref={root} className={styles.frame} style={{ '--x': `${ground.x}px`, '--y': `${ground.y}px` } as React.CSSProperties}>
      <HomeScene framed scenery={scenery} date={today} time={time} room={null} />
      {/* Новый ёжик — новый холст: он падает сверху, а не подменяется на месте */}
      <div key={hog} className={styles.hog}>
        <HogStage login={hog} className={styles.stage} onReady={arrive} />
      </div>
      <p key={`${hog}?`} className={styles.words} aria-live="polite">
        {hello(login, guest)}
      </p>
    </div>
  );
}
