import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

interface InputProps extends ComponentProps<'input'> {
  /** Иконка Lucide внутри поля слева */
  icon?: LucideIcon;
  /** Подсветить поле как ошибочное */
  invalid?: boolean;
}

/** Однострочное поле ввода набора Ice. Подходит для текста, даты, времени. */
export function Input({ icon: Icon, invalid, className, ...rest }: InputProps) {
  return (
    <label className={cn('ice-field', className)}>
      {Icon && <Icon size={16} strokeWidth={1.75} aria-hidden />}
      <input aria-invalid={invalid || undefined} {...rest} />
    </label>
  );
}
