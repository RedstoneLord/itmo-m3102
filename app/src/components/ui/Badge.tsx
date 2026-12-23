import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import styles from './Badge.module.css';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'lecture' | 'practice' | 'lab' | 'consultation';

interface BadgeProps {
  tone?: BadgeTone;
  /** Точка перед текстом — например, для легенды календаря */
  dot?: boolean;
  children: ReactNode;
  className?: string;
}

/** Тон набора; у типов занятий он общий, а цвет свой (Badge.module.css) */
const TONES: Record<BadgeTone, string | undefined> = {
  neutral: undefined,
  accent: 'info',
  success: 'success',
  warning: 'warning',
  danger: 'error',
  lecture: 'info',
  practice: 'info',
  lab: 'info',
  consultation: 'info',
};

/** Короткая метка: приоритет, статус, «in 42 min». */
export function Badge({ tone = 'neutral', dot = false, children, className }: BadgeProps) {
  return (
    <span className={cn('ice-tag', styles.badge, styles[tone], className)} data-ice-tone={TONES[tone]}>
      {dot && <i aria-hidden />}
      {children}
    </span>
  );
}
