import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import styles from './Field.module.css';

interface FieldProps {
  label: string;
  /** id поля ввода — тогда клик по подписи ставит в него курсор */
  htmlFor?: string;
  hint?: string;
  /** Текст ошибки. Если есть — показывается вместо подсказки */
  error?: string;
  /** Показать пометку «Необязательно» */
  optional?: boolean;
  children: ReactNode;
  className?: string;
}

/** Подпись + поле ввода + подсказка или ошибка. */
export function Field({ label, htmlFor, hint, error, optional = false, children, className }: FieldProps) {
  const caption = (
    <>
      {label} {optional && <small className={styles.optional}>Необязательно</small>}
    </>
  );

  return (
    <div className={cn('ice-label', className)}>
      <span>{htmlFor ? <label htmlFor={htmlFor}>{caption}</label> : caption}</span>
      {children}
      {error ? <small className={styles.error}>{error}</small> : hint && <small>{hint}</small>}
    </div>
  );
}
