import { useEffect, useRef } from 'react';
import { useGameArt, type GameArt } from '../../../components/hedgehog/hogArt';
import { usePrefersReducedMotion } from '../../../lib/motion';
import { useSettingsStore } from '../../settings/settingsStore';
import { createActor, roster, type Actor } from './stage';

interface HogStageProps {
  login: string;
  className?: string;
  /** Пауза перед появлением, с: ряд заполняется слева направо */
  delay?: number;
  /** Ёжик и рисунок готовы: профиль сам решает, как ему появиться. Без него — падает на место, когда долистали */
  onReady?: (actor: Actor, art: GameArt) => void;
}

/** Ёжик студента со своей вещью. Рисунок для глаз: что на нём, сказано подписью рядом */
export function HogStage({ login, className, delay = 0, onReady }: HogStageProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const art = useGameArt();
  const calm = useSettingsStore((state) => state.motion === 'calm');
  const still = usePrefersReducedMotion();
  const ready = useRef(onReady);
  ready.current = onReady;
  const pause = useRef(delay);

  useEffect(() => {
    if (!canvas.current || !art) return undefined;
    const own = Boolean(ready.current);
    const actor = createActor(canvas.current, login, art, { still, hidden: !still && !calm });
    let seen: IntersectionObserver | undefined;
    if (own) ready.current?.(actor, art);
    else {
      roster.set(login, actor);
      seen = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return;
          seen?.disconnect();
          if (!still && !calm) actor.enter(pause.current);
        },
        { rootMargin: '0px 0px -8% 0px' },
      );
      seen.observe(canvas.current);
    }
    return () => {
      seen?.disconnect();
      if (!own) roster.delete(login);
      actor.destroy();
    };
  }, [art, login, still, calm]);

  return <canvas ref={canvas} className={className} aria-hidden />;
}
