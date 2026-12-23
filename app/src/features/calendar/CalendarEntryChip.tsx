import { LiveIcon } from '../../components/ice/LiveIcon';
import type { DueEntry } from './calendarEntries';
import { entryLook } from './entryLook';
import styles from './CalendarEntryChip.module.css';

interface CalendarEntryChipProps {
  entry: DueEntry;
  onSelect: (entry: DueEntry) => void;
}

/** Срок, ДЗ или событие в клетке месяца. На телефоне — точка своего цвета, а словами — в списке под сеткой (DueList) */
export function CalendarEntryChip({ entry, onSelect }: CalendarEntryChipProps) {
  const { icon: Icon, tone, title, note } = entryLook(entry);
  return (
    <button type="button" className={styles.chip} data-tone={tone} title={note ? `${title}. ${note}` : title} onClick={() => onSelect(entry)}>
      <LiveIcon icon={Icon} size={12} />
      <span>{title}</span>
    </button>
  );
}
