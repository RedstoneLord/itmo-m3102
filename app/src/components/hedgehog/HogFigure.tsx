import { lazy, Suspense } from 'react';
import { cn } from '../../lib/cn';
import styles from './HogFigure.module.css';

// Пустые экраны и кнопка синхронизации есть с первой загрузки, а рисование ёжика весит 9 КБ — оно едет следом
const HogSpot = lazy(() => import('./HogSpot').then((module) => ({ default: module.HogSpot })));

/** Клубок: катится, пока идёт синхронизация. Ставится точкой под лапами, как HogSpot */
export const HogBall = ({ size, className }: { size: number; className?: string }) => (
  <Suspense fallback={null}>
    <HogSpot ball size={size} className={className} />
  </Suspense>
);

/** Тот же ёжик из игры, но занимает место в строке или в колонке: пустые экраны, подсказки. size — радиус тела, px */
export function HogFigure({ size = 22, hat, className }: { size?: number; hat?: string; className?: string }) {
  return (
    <span className={cn(styles.figure, className)} style={{ width: size * 3.5, height: size * 3 }}>
      <Suspense fallback={null}>
        <HogSpot size={size} hat={hat} className={styles.spot} />
      </Suspense>
    </span>
  );
}
