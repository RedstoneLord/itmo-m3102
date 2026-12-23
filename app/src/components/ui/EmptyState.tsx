import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { HogFigure } from '../hedgehog/HogFigure';
import { LiveIcon } from '../ice/LiveIcon';
import styles from './EmptyState.module.css';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  /** Кнопка под текстом, например «Add material» */
  action?: ReactNode;
  /** С меньшими отступами — для пустого списка внутри секции */
  compact?: boolean;
}

/** Заглушка для пустого списка или раздела. */
export function EmptyState({ icon, title, description, action, compact = false }: EmptyStateProps) {
  return (
    <div className={cn('ice-empty', styles.empty, compact && styles.compact)}>
      {icon ? (
        <span className={styles.icon}>
          <LiveIcon icon={icon} size={18} greet />
        </span>
      ) : (
        // Без своей иконки — ёжик: пустой экран не выглядит сломанным
        !compact && <HogFigure className={styles.mascot} />
      )}
      <strong>{title}</strong>
      {description && <p className={styles.description}>{description}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
