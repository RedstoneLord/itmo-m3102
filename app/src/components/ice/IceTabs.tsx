import { useIceChange } from './events';

export interface IceTab<T extends string> {
  value: T;
  label: string;
  /** Имя иконки набора — «Icon names» в src/ice/CATALOG.md */
  icon?: string;
  /** Число справа от названия */
  count?: number;
}

interface IceTabsProps<T extends string> {
  /** Название группы для скринридера */
  label: string;
  items: IceTab<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Разделы страницы — с чертой под названием; без неё — переключатель внутри раздела */
  line?: boolean;
}

/** Выбор одного из нескольких на экране: разделы страницы, вид, фильтр. Стрелки, Home и End — в наборе. */
export function IceTabs<T extends string>({ label, items, value, onChange, line }: IceTabsProps<T>) {
  const ref = useIceChange<HTMLDivElement>((detail) => onChange(detail.value as T));
  return (
    <div ref={ref} role="tablist" aria-label={label} data-ice-tabs={line ? 'line' : ''}>
      {items.map((item) => (
        <button key={item.value} type="button" role="tab" data-value={item.value} aria-selected={item.value === value}>
          {item.icon && <i data-ice-icon={item.icon} />}
          {item.label}
          {item.count !== undefined && <small>{item.count}</small>}
        </button>
      ))}
    </div>
  );
}
