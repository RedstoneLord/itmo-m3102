import { useEffect, useRef } from 'react';
import { cn } from '../../lib/cn';
import { onRovingKeyDown } from '../../lib/rovingKeys';
import { revealInRow } from '../../lib/revealInRow';
import { useIceHighlight } from '../ice/useIceHighlight';
import styles from './Tabs.module.css';

export interface TabItem<T extends string> {
  value: T;
  label: string;
  /** Число справа от названия, например количество задач */
  count?: number;
  /** Тихая точка рядом с названием: во вкладке есть то, что человек ещё не видел */
  dot?: boolean;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Название группы вкладок для скринридера */
  label: string;
  className?: string;
}

const HIGHLIGHT = { items: ':scope > [role=tab]', selected: '[aria-selected=true]' };

/** Вкладки с тонким подчёркиванием активной. Содержимое вкладок рисует сама страница. */
export function Tabs<T extends string>({ items, value, onChange, label, className }: TabsProps<T>) {
  const rowRef = useRef<HTMLDivElement>(null);
  useEffect(() => revealInRow(rowRef.current), [value]);
  useIceHighlight(rowRef, HIGHLIGHT, value);

  return (
    <div
      ref={rowRef}
      role="tablist"
      data-fade-x
      aria-label={label}
      data-ice-tabs="line"
      className={cn('ice-tabs ice-highlighted', className)}
      onKeyDown={(event) =>
        onRovingKeyDown(
          event,
          items.map((item) => item.value),
          value,
          onChange,
        )
      }
    >
      {items.map((item) => {
        const isActive = item.value === value;

        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(item.value)}
          >
            {item.label}
            {item.count !== undefined && <small>{item.count}</small>}
            {item.dot && <span className={styles.dot} role="img" aria-label="есть новое" />}
          </button>
        );
      })}
    </div>
  );
}
