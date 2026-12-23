import type { CSSProperties } from 'react';
import { CUSTOM_LIGHTNESS, customAccent, parseCustomAccent } from './appearance';
import styles from './OwnColor.module.css';

const HUE_STOPS = Array.from({ length: 13 }, (_, index) => `oklch(${CUSTOM_LIGHTNESS} 0.2 ${index * 30})`).join(', ');

const FAINT = 0.04;
const RICH = 0.26;

/** С чего начинается свой цвет, пока человек не сдвинул ползунки */
export const OWN_COLOR = customAccent(265, 0.19);

/**
 * Свой цвет акцента: оттенок по радуге и насыщенность. Яркость постоянная (OKLCH), поэтому любой выбор одинаково читается в
 * обеих темах. Применяется сразу.
 */
export function OwnColor({ accent, onChange }: { accent: string; onChange: (accent: string) => void }) {
  const color = parseCustomAccent(accent);
  if (!color) return null;
  const { hue, chroma } = color;
  return (
    <div className={styles.own}>
      <label>
        Оттенок
        <input
          type="range"
          className="ice-range"
          data-colors
          min={0}
          max={360}
          value={hue}
          onChange={(event) => onChange(customAccent(Number(event.target.value), chroma))}
          style={{ '--ice-at': hue / 360, '--ice-range-colors': HUE_STOPS } as CSSProperties}
        />
      </label>
      <label>
        Насыщенность
        <input
          type="range"
          className="ice-range"
          data-colors
          min={FAINT}
          max={RICH}
          step={0.005}
          value={chroma}
          onChange={(event) => onChange(customAccent(hue, Number(event.target.value)))}
          style={
            {
              '--ice-at': (chroma - FAINT) / (RICH - FAINT),
              '--ice-range-colors': `${customAccent(hue, FAINT)}, ${customAccent(hue, RICH)}`,
            } as CSSProperties
          }
        />
      </label>
    </div>
  );
}
