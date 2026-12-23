import { Ban, Check, Pipette } from 'lucide-react';
import { useRef, type CSSProperties, type ReactNode } from 'react';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { onRovingKeyDown } from '../../lib/rovingKeys';
import styles from './Swatches.module.css';

export interface Swatch {
  value: string;
  name: string;
  /** Цвет или картинка образца */
  fill: string;
  /** Знак на образце, пока он не выбран: «нет цвета», «свой цвет» */
  sign?: 'none' | 'own';
}

const SIGNS: Record<'none' | 'own', ReactNode> = { none: <LiveIcon icon={Ban} size={14} />, own: <LiveIcon icon={Pipette} size={14} /> };

/** Ряд образцов цвета: один из нескольких, стрелки клавиатуры переходят между ними */
export function Swatches({ label, items, value, onPick }: { label: string; items: Swatch[]; value: string | null; onPick: (value: string) => void }) {
  const ids = items.map((item) => item.value);
  const active = value !== null && ids.includes(value) ? value : null;
  const row = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={row}
      className={styles.swatches}
      role="radiogroup"
      aria-label={label}
      onKeyDown={(event) => onRovingKeyDown(event, ids, active ?? ids[0]!, onPick)}
    >
      {items.map((item, at) => {
        const on = item.value === active;
        return (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={item.name}
            title={item.name}
            tabIndex={on || (active === null && at === 0) ? 0 : -1}
            data-sign={item.sign}
            style={{ '--swatch': item.fill } as CSSProperties}
            onClick={() => onPick(item.value)}
          >
            {on ? <Check strokeWidth={3} aria-hidden /> : item.sign && SIGNS[item.sign]}
          </button>
        );
      })}
    </div>
  );
}
