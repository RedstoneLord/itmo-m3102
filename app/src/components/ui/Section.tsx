import type { CSSProperties, ReactNode } from 'react';
import { cn } from '../../lib/cn';
import styles from './Section.module.css';

interface SectionProps {
  /** Короткий заголовок блока */
  title: string;
  /** Число или короткий текст рядом с заголовком */
  meta?: ReactNode;
  /** Ссылка или кнопка справа */
  action?: ReactNode;
  /** danger — для срочных групп вроде просроченных задач. Только цвет заголовка, без рамок и фона. */
  tone?: 'neutral' | 'danger';
  /** Без листа под содержимым — когда внутри свои плитки: карточка в карточке не нужна */
  bare?: boolean;
  /** Справочное, не срочное: список прямо на странице, без листа. В Liquid Glass лист остаётся — под ним цветной фон */
  quiet?: boolean;
  children: ReactNode;
  className?: string;
  /** Например, --type-color — цвет вида занятия */
  style?: CSSProperties;
}

/** Блок страницы: заголовок и лист под ним — как настройки набора Ice. Список внутри занимает лист от края до края. */
export function Section({ title, meta, action, tone = 'neutral', bare = false, quiet = false, children, className, style }: SectionProps) {
  return (
    <section className={cn(styles.section, quiet && styles.quiet, className)} style={style}>
      <header className={styles.header}>
        <h2 className={cn(styles.title, tone === 'danger' && styles.titleDanger)}>{title}</h2>
        {meta !== undefined && <span className={styles.meta}>{meta}</span>}
        {action && <div className={styles.action}>{action}</div>}
      </header>
      {bare ? (
        children
      ) : (
        <div className={cn(styles.sheet, 'glass-edge')} data-sheet-card>
          {children}
        </div>
      )}
    </section>
  );
}
