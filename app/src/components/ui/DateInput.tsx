import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { getMonthGridDates } from '../../features/calendar/monthGrid';
import { cn } from '../../lib/cn';
import { addDays, addMonths, formatMonthLabel, formatWeekdayDate, getDayOfMonth, startOfMonth, toISODate } from '../../lib/dates';
import type { ISODate } from '../../types/models';
import { Button } from './Button';
import field from './Dropdown/Dropdown.module.css';
import { IconButton } from './IconButton';
import styles from './DateInput.module.css';

interface DateInputProps {
  id?: string;
  /** Дата «ГГГГ-ММ-ДД» или '' — как value у <input type="date"> */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  min?: string;
  max?: string;
  /** Без кнопки «Очистить» */
  required?: boolean;
  invalid?: boolean;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
}

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const MOBILE_QUERY = '(max-width: 767px)';
const GAP = 6;
const KEY_STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

/**
 * Поле даты в стиле сайта вместо системного <input type="date">: у Android и Windows свои календари,
 * не похожие на сайт. На компьютере — календарь под полем, на телефоне — шторка снизу, как у Dropdown.
 * Клавиатура: стрелки — дни, PageUp/PageDown — месяцы, Home/End — начало и конец недели, Esc — закрыть.
 */
export function DateInput({
  id,
  value,
  onChange,
  placeholder = 'Выберите дату',
  min,
  max,
  required,
  invalid,
  disabled,
  className,
  'aria-label': ariaLabel,
}: DateInputProps) {
  const today = toISODate(new Date());
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState<ISODate>(value || today);
  const [isMobile] = useState(() => matchMedia(MOBILE_QUERY).matches);
  const [coords, setCoords] = useState<{ top?: number; bottom?: number; left: number } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const allowed = (date: ISODate) => (!min || date >= min) && (!max || date <= max);

  function openPicker() {
    if (disabled) return;
    setCursor(value || today);
    setOpen(true);
  }

  function close() {
    setOpen(false);
    rootRef.current?.querySelector('button')?.focus();
  }

  function pick(date: ISODate) {
    if (!allowed(date)) return;
    onChange(date);
    close();
  }

  // Как у Dropdown: вниз, а если снизу мало места — вверх; position: fixed, чтобы не обрезало тело модалки
  // Перемеряем в следующем кадре и при прокрутке: модальное окно в момент открытия ещё «въезжает»
  useLayoutEffect(() => {
    if (!open || isMobile) return undefined;
    const measure = () => {
      const rect = rootRef.current!.getBoundingClientRect();
      const height = panelRef.current?.offsetHeight ?? 340;
      const width = panelRef.current?.offsetWidth ?? 300;
      const left = Math.max(GAP, Math.min(rect.left, innerWidth - width - GAP));
      const up = innerHeight - rect.bottom < height + GAP && rect.top > innerHeight - rect.bottom;
      setCoords(up ? { left, bottom: innerHeight - rect.top + GAP } : { left, top: rect.bottom + GAP });
    };
    measure();
    const frame = requestAnimationFrame(measure);
    const settle = setTimeout(measure, 350);
    addEventListener('scroll', measure, true);
    addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      removeEventListener('scroll', measure, true);
      removeEventListener('resize', measure);
    };
  }, [open, isMobile]);

  // Фокус — на выбранный или текущий день, и за ним при движении стрелками
  useEffect(() => {
    if (open) panelRef.current?.querySelector<HTMLElement>(`[data-day="${cursor}"]`)?.focus();
  }, [open, cursor, coords]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node) && !panelRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Внутри модального окна Esc закрывает только календарь, а не всё окно
      event.preventDefault();
      event.stopPropagation();
      close();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onEscape, true);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onEscape, true);
    };
  });

  function onGridKey(event: KeyboardEvent) {
    const weekday = (new Date(cursor).getDay() + 6) % 7;
    const next =
      event.key in KEY_STEPS
        ? addDays(cursor, KEY_STEPS[event.key]!)
        : event.key === 'PageUp'
          ? addMonths(cursor, -1)
          : event.key === 'PageDown'
            ? addMonths(cursor, 1)
            : event.key === 'Home'
              ? addDays(cursor, -weekday)
              : event.key === 'End'
                ? addDays(cursor, 6 - weekday)
                : null;
    if (!next) return;
    event.preventDefault();
    setCursor(next);
  }

  const month = startOfMonth(cursor);
  const dates = getMonthGridDates(month);
  const weeks = Array.from({ length: dates.length / 7 }, (_, week) => dates.slice(week * 7, week * 7 + 7));
  const panel = (
    <div
      ref={panelRef}
      className={cn('ice-calendar', isMobile ? styles.inSheet : `ice-popover ${styles.panel}`)}
      role="dialog"
      aria-label="Выбор даты"
      style={isMobile || !coords ? undefined : { position: 'fixed', top: coords.top ?? 'auto', bottom: coords.bottom ?? 'auto', left: coords.left }}
    >
      {/* presentation: иначе скринридер назовёт их шапкой и подвалом страницы */}
      <header role="presentation">
        <IconButton icon={ChevronLeft} label="Предыдущий месяц" onClick={() => setCursor(addMonths(month, -1))} />
        <strong aria-live="polite">{formatMonthLabel(month)}</strong>
        <IconButton icon={ChevronRight} label="Следующий месяц" onClick={() => setCursor(addMonths(month, 1))} />
      </header>

      <table role="grid" onKeyDown={onGridKey}>
        <thead>
          <tr>
            {WEEKDAYS.map((day) => (
              <th key={day} scope="col">
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((date) => {
                const selected = date === value;
                return (
                  // data-from и data-to — концы периода в наборе: у одной даты они совпадают, и день залит целиком
                  <td
                    key={date}
                    role="gridcell"
                    aria-selected={selected}
                    data-out={date.slice(0, 7) !== month.slice(0, 7) ? '' : undefined}
                    data-from={selected ? '' : undefined}
                    data-to={selected ? '' : undefined}
                  >
                    <button
                      type="button"
                      data-day={date}
                      data-on={selected ? '' : undefined}
                      tabIndex={date === cursor ? 0 : -1}
                      aria-current={date === today ? 'date' : undefined}
                      disabled={!allowed(date)}
                      aria-disabled={!allowed(date) || undefined}
                      onClick={() => pick(date)}
                    >
                      {getDayOfMonth(date)}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <footer role="presentation">
        <Button variant="ghost" size="sm" onClick={() => pick(today)} disabled={!allowed(today)}>
          Сегодня
        </Button>
        {!required && value && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onChange('');
              close();
            }}
          >
            Очистить
          </Button>
        )}
      </footer>
    </div>
  );

  return (
    <div ref={rootRef} className={cn('ice-field', field.field, className)}>
      <button
        id={id}
        type="button"
        className={field.trigger}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-invalid={invalid || undefined}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (open ? close() : openPicker())}
      >
        <span className={cn(field.value, !value && field.placeholder)}>
          {value ? formatWeekdayDate(value) + ' ' + value.slice(0, 4) : placeholder}
        </span>
        <CalendarDays size={16} strokeWidth={1.75} className={field.chevron} aria-hidden />
      </button>

      {open &&
        // Порталом: position: fixed внутри страницы считался бы от обёртки с анимацией (transform), а не от экрана.
        // В модальном окне — в само окно: оно в верхнем слое, и календарь из body оказался бы под ним
        createPortal(
          isMobile ? (
            <div className={field.backdrop} onClick={() => setOpen(false)}>
              <div className={`ice-popover ice-select ${field.sheet}`} onClick={(event) => event.stopPropagation()}>
                <span className={field.sheetHandle} aria-hidden />
                {panel}
              </div>
            </div>
          ) : (
            panel
          ),
          rootRef.current?.closest<HTMLElement>('[data-modal]') ?? document.body,
        )}
    </div>
  );
}
