import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';
import { LiveIcon } from '../ice/LiveIcon';
import styles from './Button.module.css';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md';

interface ButtonProps extends ComponentProps<'button'> {
  /** primary — главное действие на экране, secondary — обычное, ghost — самое тихое */
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Иконка Lucide слева от текста */
  icon?: LucideIcon;
}

/**
 * Вид кнопки отдельно — чтобы оформить как кнопку обычную ссылку:
 * <Link to="/tasks" {...buttonLook('primary', 'sm')}>All tasks</Link>
 */
export function buttonLook(variant: ButtonVariant = 'secondary', size: ButtonSize = 'md') {
  return {
    className: cn(variant === 'ghost' || variant === 'danger' ? 'ice-quiet' : 'ice-button', styles.button, size === 'sm' && styles.sm),
    'data-main': variant === 'primary' ? '' : undefined,
    'data-danger': variant === 'danger' ? '' : undefined,
  };
}

/** То же одним классом — для вариантов, которым атрибуты не нужны */
export function buttonClass(variant: 'secondary' | 'ghost' = 'secondary', size: ButtonSize = 'md'): string {
  return buttonLook(variant, size).className;
}

/** Кнопка набора Ice: вид, наведение и нажатие — в src/ice/button.css. */
export function Button({ variant = 'secondary', size = 'md', icon, type = 'button', className, children, ...rest }: ButtonProps) {
  const look = buttonLook(variant, size);

  return (
    <button type={type} {...look} className={cn(look.className, className)} {...rest}>
      {icon && <LiveIcon icon={icon} size={size === 'sm' ? 14 : 16} />}
      {children}
    </button>
  );
}
