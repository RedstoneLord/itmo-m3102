import { useEffect, useRef, type ComponentProps } from 'react';
import { cn } from '../../lib/cn';

/**
 * Обычный <select> в поле набора Ice: значение, события и клавиатура — как у браузерного, а список рисует набор (на телефоне
 * остаётся системный). Код списка — отдельным куском: пока он не загрузился, открывается список браузера.
 */
export function Select({ className, children, ...rest }: ComponentProps<'select'>) {
  const ref = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    let list: { destroy(): void } | undefined;
    let gone = false;
    void import('../../ice/select.js').then(({ mountSelect }) => {
      if (!gone && ref.current) list = mountSelect(ref.current);
    });
    return () => {
      gone = true;
      list?.destroy();
    };
  }, []);

  return (
    <span className={cn('ice-field', className)}>
      <select ref={ref} {...rest}>
        {children}
      </select>
    </span>
  );
}
