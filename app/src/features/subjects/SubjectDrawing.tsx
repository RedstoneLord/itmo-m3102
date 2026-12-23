import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import styles from './SubjectDrawing.module.css';

const dots = (points: [number, number][], r = 3.4) => points.map(([x, y]) => <circle key={`${x},${y}`} cx={x} cy={y} r={r} />);

/** Последовательность (−1)ⁿ/n, которая входит в ε-коридор и больше из него не выходит */
const SEQUENCE = Array.from({ length: 9 }, (_, at): [number, number] => [12 + at * 12, 36 + ((at % 2 ? -1 : 1) * 26) / (at + 1)]);
/** Пять вершин для K₅: первая сверху */
const FIVE = Array.from({ length: 5 }, (_, at): [number, number] => {
  const angle = ((at * 72 - 90) * Math.PI) / 180;
  return [Number((60 + 27 * Math.cos(angle)).toFixed(1)), Number((38 + 27 * Math.sin(angle)).toFixed(1))];
});
const ring = (step: number) => `M${FIVE.map((_, at) => FIVE[(at * step) % 5]!.join(' ')).join('L')}Z`;

/** Рисунок по предмету на полях 120×72, клетка — 12. pen — первое перо, note — второе: то, ради чего рисунок */
const DRAWINGS: Record<string, { pen: ReactNode; note: ReactNode }> = {
  // Сумма векторов по правилу параллелограмма
  linal: {
    pen: (
      <>
        <path d="M24 60 72 48M65 45l7 3-5.4 5.5M24 60 48 24M41 27.5 48 24l-.6 7.8" />
        <path d="M72 48 96 12M48 24 96 12" strokeDasharray="1 5" />
      </>
    ),
    note: <path d="M24 60 96 12M87 13.5 96 12l-3.9 8.2" />,
  },
  // Предел: ε-коридор и последовательность
  matan: {
    pen: (
      <>
        <path d="M6 36h108" strokeDasharray="1 5" />
        <g className={styles.solid}>{dots(SEQUENCE, 2.6)}</g>
      </>
    ),
    note: <path d="M6 24h108M6 48h108" />,
  },
  // Полный граф K₅, который не нарисовать без пересечений
  dm: {
    pen: (
      <>
        <path d={ring(1)} />
        <g className={styles.node}>{dots(FIVE)}</g>
      </>
    ),
    note: <path d={ring(2)} />,
  },
  // Дерево поиска: путь до листа
  aisd: {
    pen: (
      <>
        <path d="M60 12 36 36M36 36 24 60M36 36 48 60M84 36l12 24" />
        <g className={styles.node}>
          {dots([
            [36, 36],
            [24, 60],
            [48, 60],
            [96, 60],
          ])}
        </g>
      </>
    ),
    note: (
      <>
        <path d="M60 12 84 36 72 60" />
        <g className={styles.node}>
          {dots([
            [60, 12],
            [84, 36],
            [72, 60],
          ])}
        </g>
      </>
    ),
  },
  // Массив и указатель на его элемент
  op: {
    pen: <path d="M12 18h96v18H12zM28 18v18M44 18v18M60 18v18M76 18v18M92 18v18" />,
    note: <path d="M68 60V43M63.5 47.5 68 43l4.5 4.5" />,
  },
  // Ветка в git: отошла и влилась обратно
  isrpo: {
    pen: (
      <>
        <path d="M12 48h96" />
        <g className={styles.node}>
          {dots([
            [24, 48],
            [54, 48],
            [96, 48],
          ])}
        </g>
      </>
    ),
    note: (
      <>
        <path d="M24 48c10 0 8-24 18-24h30c10 0 14 24 24 24" />
        <g className={styles.node}>
          {dots([
            [48, 24],
            [66, 24],
          ])}
        </g>
      </>
    ),
  },
};

/** Обложка тетради предмета: лист в клетку и рисунок из самого предмета. Предмет незнакомый — первая буква названия */
export function SubjectDrawing({ subjectId, name, className }: { subjectId: string; name: string; className?: string }) {
  const drawing = DRAWINGS[subjectId];
  return (
    <span className={cn(styles.cover, className)} aria-hidden>
      {drawing ? (
        <svg viewBox="0 0 120 72">
          <g className={styles.note}>{drawing.note}</g>
          <g className={styles.pen}>{drawing.pen}</g>
        </svg>
      ) : (
        <b>{name.charAt(0)}</b>
      )}
    </span>
  );
}
