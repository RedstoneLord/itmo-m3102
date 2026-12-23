import { lazy, Suspense, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { minutesBetween } from '../../lib/dates';
import { skyAt, sunAt } from '../../lib/landscape';
import { useClock } from '../../lib/useClock';
import { HomeScene } from '../today/HomeScene';
import { clockOf } from '../today/sceneLight';
import { VIEWS } from '../today/views';
import { SCENERIES, sceneryOn } from './scenery';
import { useSettingsStore, type Scenery } from './settingsStore';
import styles from './ScenePreview.module.css';

const GameHogLane = lazy(() => import('../../components/hedgehog/GameHogLane').then((module) => ({ default: module.GameHogLane })));

/** Что ёжик говорит, попав в этот вид */
const HELLO: Record<Scenery, string> = {
  hills: 'Тут удобно кувыркаться.',
  quay: 'Ночью мосты разведут!',
  roofs: 'Главное — не смотреть вниз.',
  gulf: 'Пахнет соснами.',
  space: 'Приём, Кронва! Я на Луне.',
  deep: 'Буль. Дышу нормально.',
  retro: 'Очки мне идут?',
  pixel: 'Меня собрали из клеток!',
  cyber: 'Это я там свечусь?',
  steam: 'Пар есть. Пары тоже.',
  anime: 'В этой серии я сдам всё.',
  plain: 'Ничего лишнего. Кроме меня.',
};

const LAST_MINUTE = 24 * 60 - 5;

/**
 * Живой вид главной рядом с настройками: выбрали вид, цвет, тему или анимации — видно сразу, на главную ходить не надо.
 * Ползунок проматывает день, чтобы посмотреть закат и ночь, не дожидаясь их.
 */
export function ScenePreview() {
  const choice = useSettingsStore((state) => state.scenery);
  const { today, time } = useClock();
  const [peek, setPeek] = useState<number | null>(null);
  const scene = sceneryOn(choice, today);
  const minutes = peek ?? minutesBetween('00:00', time);
  const shown = peek === null ? time : clockOf(peek);

  return (
    <div className={styles.root}>
      <div className={styles.frame}>
        <HomeScene framed scenery={scene} date={today} time={time} peek={shown} />
        <header className={styles.words}>
          <p>{shown}</p>
          <p>{SCENERIES.find(({ id }) => id === scene)!.name}</p>
        </header>
        <div className={styles.lane}>
          <Suspense fallback={null}>
            <GameHogLane
              key={scene}
              night={time < '06:00' || time >= '22:00'}
              sky={skyAt(sunAt(today, shown))}
              greeting={HELLO[scene]}
              gear={VIEWS[scene].gear}
            />
          </Suspense>
        </div>
      </div>
      <div className={styles.time}>
        <input
          className="ice-range"
          type="range"
          min={0}
          max={LAST_MINUTE}
          step={5}
          value={minutes}
          onChange={(event) => setPeek(Number(event.target.value))}
          aria-label="Посмотреть вид в другое время"
          aria-valuetext={shown}
          style={{ '--ice-at': Math.min(1, minutes / LAST_MINUTE) } as React.CSSProperties}
        />
        <Button variant="ghost" size="sm" disabled={peek === null} onClick={() => setPeek(null)}>
          Сейчас
        </Button>
      </div>
    </div>
  );
}
