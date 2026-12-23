import { useEffect, useRef } from 'react';
import { useSettingsStore } from '../../features/settings/settingsStore';
import { usePrefersReducedMotion } from '../../lib/motion';
import { BOX, FOOT, hatOf, paintHog, restHog, STILL, useGameArt } from './hogArt';
import { HOG_R } from './hogWalker';

/**
 * Ёжик из игры стоит на месте: лапами — ровно в той точке, куда его поставили (`position` и `left/top` — у обёртки).
 * Рисунок для глаз, поэтому скрыт от скринридера и не ловит нажатия.
 */
export function HogSpot({ size = 10, className }: { size?: number; className?: string }) {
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
    const hat = hatOf(art);
    return restHog((blink) => paintHog(context, scale * ratio, art, { pose: STILL, dir: 1, hat, blink }), still);
  }, [art, scale, still]);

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
