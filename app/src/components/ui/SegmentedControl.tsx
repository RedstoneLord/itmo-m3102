import type { LucideIcon } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { onRovingKeyDown } from '../../lib/rovingKeys';
import { revealInRow } from '../../lib/revealInRow';
import { useIceHighlight } from '../ice/useIceHighlight';
import styles from './SegmentedControl.module.css';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Название группы для скринридера */
  label: string;
}

const HIGHLIGHT = { items: ':scope > [role=radio]', selected: '[aria-checked=true]' };

/** Выбор одного варианта из нескольких: Light / Dark / System, Day / Week / Month. */
export function SegmentedControl<T extends string>({ options, value, onChange, label }: SegmentedControlProps<T>) {
  const rowRef = useRef<HTMLDivElement>(null);
  useEffect(() => revealInRow(rowRef.current), [value]);
  useIceHighlight(rowRef, HIGHLIGHT, value);

  return (
    <div
      ref={rowRef}
      role="radiogroup"
      data-fade-x
      aria-label={label}
      className={`ice-tabs ice-highlighted ${styles.root}`}
      onKeyDown={(event) =>
        onRovingKeyDown(
          event,
          options.map((option) => option.value),
          value,
          onChange,
        )
      }
    >
      {options.map((option) => {
        const Icon = option.icon;
        const isActive = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(option.value)}
          >
            {Icon && <Icon size={16} strokeWidth={1.75} aria-hidden />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
