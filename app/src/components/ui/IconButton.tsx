import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';
import { LiveIcon } from '../ice/LiveIcon';
import { buttonClass } from './Button';

interface IconButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  icon: LucideIcon;
  /** Обязательно: читается скринридером и показывается как подсказка при наведении */
  label: string;
  size?: 'sm' | 'md';
}

/** Квадратная кнопка только с иконкой. */
export function IconButton({ icon, label, size = 'md', type = 'button', className, ...rest }: IconButtonProps) {
  return (
    <button type={type} aria-label={label} title={label} className={cn(buttonClass('ghost', size), 'ice-square', className)} {...rest}>
      <LiveIcon icon={icon} size={size === 'sm' ? 14 : 16} />
    </button>
  );
}
