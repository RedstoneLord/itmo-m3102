import { useEffect, useRef } from 'react';
import { useSettingsStore } from '../../features/settings/settingsStore';
import { usePrefersReducedMotion } from '../../lib/motion';
import { BOX, FOOT, hatOf, paintHog, restHog, STILL, useGameArt } from './hogArt';
import { HOG_R } from './hogWalker';

interface HogSpotProps {
  /** Радиус тела, px */
  size?: number;
  className?: string;
  /** Без неё — по дате и по выбору в игре (hatOf) */
  hat?: string;
  /** Свернулся клубком — катится, пока что-то грузится */
  ball?: boolean;
}

/**
 * Ёжик из игры стоит на месте: лапами — ровно в той точке, куда его поставили (`position` и `left/top` — у обёртки).
 * Рисунок для глаз, поэтому скрыт от скринридера и не ловит нажатия.
 */
export function HogSpot({ size = 10, className, hat, ball = false }: HogSpotProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const art = useGameArt();
  const calm = useSettingsStore((state) => state.motion === 'calm');
  const still = usePrefersReducedMotion() || calm;
  const scale = size / HOG_R;

  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!art || !context) return undefined;
    const ratio = Math.min(3, devicePixelRatio || 1);
    context.canvas.width = context.canvas.height = Math.ceil(BOX * scale * ratio);
    const pose = ball ? { ...STILL, curl: 1 } : STILL;
    const wear = hat ?? hatOf(art);
    return restHog((blink) => paintHog(context, scale * ratio, art, { pose, dir: 1, hat: wear, blink }), still || ball);
  }, [art, ball, hat, scale, still]);

  return (
    <span className={className} aria-hidden>
      <canvas
        ref={canvas}
        style={{
          position: 'absolute',
          left: (-BOX * scale) / 2,
          top: -FOOT * scale,
          width: BOX * scale,
          height: BOX * scale,
          maxWidth: 'none',
          pointerEvents: 'none',
        }}
      />
    </span>
  );
}
