import { useEffect, useState } from 'react';
import { Sketch } from '../../components/ui/Sketch';
import { cn } from '../../lib/cn';
import { MOVES } from './subjectMoves';
import styles from './SubjectScene.module.css';

interface SubjectSceneProps {
  subjectId: string;
  name: string;
  play?: boolean;
  className?: string;
}

/** Живой чертёж предмета без рамки, прямо на бумаге страницы. Незнакомый предмет — первая буква названия */
export function SubjectScene({ subjectId, name, play, className }: SubjectSceneProps) {
  const move = MOVES[subjectId];
  return (
    <span className={cn(styles.scene, className)} aria-hidden>
      {move ? <Sketch draw={move} width={120} height={72} play={play} className={styles.canvas} /> : <b>{name.charAt(0)}</b>}
    </span>
  );
}

const ONCE_MS = 6000;

/** Чертёж в шапке предмета: один раз проигрывается сам, дальше — под курсором или по нажатию */
export function LiveScene({ className, ...scene }: Omit<SubjectSceneProps, 'play'>) {
  const [play, setPlay] = useState(true);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!play) return undefined;
    const timer = setTimeout(() => setPlay(false), ONCE_MS);
    return () => clearTimeout(timer);
  }, [play]);
  return (
    <div
      className={className}
      data-morph-art-target
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onClick={() => setPlay(true)}
    >
      <SubjectScene {...scene} play={play || held} />
    </div>
  );
}
