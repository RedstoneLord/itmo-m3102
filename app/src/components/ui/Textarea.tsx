import type { ComponentProps, CSSProperties } from 'react';

interface TextareaProps extends ComponentProps<'textarea'> {
  invalid?: boolean;
}

/** Многострочное поле ввода набора Ice: растёт вместе с текстом, rows — высота пустого. */
export function Textarea({ invalid, className, rows = 3, ...rest }: TextareaProps) {
  return (
    <label className="ice-field" style={{ '--ice-rows': rows } as CSSProperties}>
      {/* Рамка — label без текста: полю без подписи имя для скринридера даёт подсказка */}
      <textarea className={className} rows={rows} aria-invalid={invalid || undefined} aria-label={rest.id ? undefined : rest.placeholder} {...rest} />
    </label>
  );
}
