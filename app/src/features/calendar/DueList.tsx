import { LiveIcon } from '../../components/ice/LiveIcon';
import { List, ListItem } from '../../components/ui/List';
import { Section } from '../../components/ui/Section';
import { formatShortDate, getShortWeekdayName } from '../../lib/dates';
import type { DueEntry } from './calendarEntries';
import { entryLook } from './entryLook';
import styles from './DueList.module.css';

interface DueListProps {
  entries: DueEntry[];
  onSelect: (entry: DueEntry) => void;
  /** Записи разных дней: справа — когда */
  dated?: boolean;
}

/** Сроки, ДЗ и события словами: под парами дня и под месяцем на телефоне, где в клетку помещается только точка */
export function DueList({ entries, onSelect, dated = false }: DueListProps) {
  if (entries.length === 0) return null;
  return (
    <Section title="Сроки и события" className={styles.dues}>
      <List>
        {entries.map((entry) => {
          const { icon: Icon, tone, title, note } = entryLook(entry);
          return (
            <ListItem
              key={entry.key}
              leading={<LiveIcon icon={Icon} size={17} className={styles.icon} data-tone={tone} />}
              title={
                <button type="button" className={styles.open} onClick={() => onSelect(entry)} data-row-action>
                  {title}
                </button>
              }
              meta={note}
              trailing={dated && `${getShortWeekdayName(entry.date)}, ${formatShortDate(entry.date)}`}
            />
          );
        })}
      </List>
    </Section>
  );
}
