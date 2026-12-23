import { useState, type ComponentProps, type ReactNode } from 'react';
import { sparkFrom } from '../../lib/celebrate';
import { cn } from '../../lib/cn';
import styles from './Checkbox.module.css';

interface CheckboxProps extends Omit<ComponentProps<'input'>, 'type'> {
  /** Текст рядом с чекбоксом. Если его нет — передайте aria-label */
  label?: ReactNode;
  /** Отметка «сделано»: при включении — искры от галочки (lib/celebrate.ts) */
  celebrate?: boolean;
}

/**
 * Флажок набора Ice. Внутри — настоящий <input type="checkbox">, скрытый визуально,
 * поэтому клавиатура и скринридеры работают как обычно.
 */
export function Checkbox({ label, className, celebrate = false, onChange, ...rest }: CheckboxProps) {
  // Набор рисует отметку по aria-checked, а не по :checked; своё состояние — для полей без checked
  const [own, setOwn] = useState(Boolean(rest.defaultChecked));
  const handleChange: CheckboxProps['onChange'] = (event) => {
    setOwn(event.target.checked);
    if (celebrate && event.target.checked) sparkFrom(event.target);
    onChange?.(event);
  };
  return (
    <label className={cn('ice-choice', styles.root, className)}>
      <input type="checkbox" className={styles.input} onChange={handleChange} {...rest} />
      <span className={cn('control checkbox', styles.box)} aria-checked={rest.checked ?? own} aria-hidden>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6 9 17l-5-5" pathLength="1" />
        </svg>
      </span>
      {label && <span>{label}</span>}
    </label>
  );
}
