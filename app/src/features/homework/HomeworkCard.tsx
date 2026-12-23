import { Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { SECTIONS } from '../../app/navigation';
import { LazyMarkdown as Markdown } from '../../components/markdown/LazyMarkdown';
import { Checkbox } from '../../components/ui/Checkbox';
import { IconButton } from '../../components/ui/IconButton';
import { cn } from '../../lib/cn';
import { daysBetween } from '../../lib/dates';
import type { ISODate } from '../../types/models';
import { useHomeworkStore, type HomeworkItem } from './homeworkStore';
import styles from './Homework.module.css';

/** Срочность задания — от неё цвет метки срока */
export type DueTone = 'overdue' | 'today' | 'soon' | 'later' | 'none';

export function dueTone(due: string, today: ISODate): DueTone {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) return 'none';
  const days = daysBetween(today, due);
  return days < 0 ? 'overdue' : days === 0 ? 'today' : days <= 2 ? 'soon' : 'later';
}

export function dueStatus(due: string, today: ISODate): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) return 'Без срока';
  const days = daysBetween(today, due);
  return days < 0 ? 'Просрочено' : days === 0 ? 'Сегодня' : days === 1 ? 'Завтра' : `Через ${days} дн.`;
}

/** Срочность → тон метки набора; у остальных метка обычная */
const TAG_TONES: Partial<Record<DueTone, string>> = { overdue: 'error', today: 'warning', soon: 'info', later: 'info' };

const shortDate = (key: string) => (key ? `${key.slice(8, 10)}.${key.slice(5, 7)}` : '');

interface HomeworkCardProps {
  item: HomeworkItem;
  today: ISODate;
  /** Без правки/удаления и ссылки на пару — для главной и карточки занятия */
  compact?: boolean;
  onEdit?: (item: HomeworkItem) => void;
  onDelete?: (item: HomeworkItem) => void;
}

export function HomeworkCard({ item, today, compact = false, onEdit, onDelete }: HomeworkCardProps) {
  const done = useHomeworkStore((state) => Boolean(state.done[item.id]));
  const toggleDone = useHomeworkStore((state) => state.toggleDone);
  const tone = done ? 'none' : dueTone(item.due, today);

  return (
    <article className={cn('ice-row', styles.card, compact && styles.compact, done && styles.done)}>
      <Checkbox
        celebrate
        className={styles.check}
        aria-label={`Отметить «${item.subject}» выполненным`}
        checked={done}
        onChange={(event) => toggleDone(item.id, event.target.checked)}
      />
      <div className={styles.body}>
        <div className={styles.top}>
          {/* На странице «Домашнее задание» предмет уже в заголовке группы — не повторяем */}
          {compact && (
            // Карточка на главной и в окне пары целиком нажимается: ссылка растянута на всю карточку (Homework.module.css)
            <Link to={SECTIONS.homework.path} className={styles.cardLink}>
              <strong>{item.subject}</strong>
            </Link>
          )}
          <span className={cn('ice-tag', styles.due)} data-ice-tone={TAG_TONES[tone]}>
            {dueStatus(item.due, today)}
            {item.due && !compact && ` · ${shortDate(item.due)}`}
          </span>
        </div>
        <Markdown content={item.text} className={styles.text} />
        {item.links.map((link) => (
          <a key={link.url} className={cn('ice-tag', styles.link)} data-ice-tone="info" href={link.url} target="_blank" rel="noopener noreferrer">
            {link.title} ↗
          </a>
        ))}
        {!compact && item.lessonDate && (
          <Link className={styles.origin} to={`/schedule?date=${item.lessonDate}`}>
            С пары {shortDate(item.lessonDate)}
            {item.lessonStart && `, ${item.lessonStart}`} ↗
          </Link>
        )}
      </div>
      {!compact && (onEdit || onDelete) && (
        <div className={styles.actions}>
          {onEdit && <IconButton icon={Pencil} label="Изменить задание" size="sm" onClick={() => onEdit(item)} />}
          {onDelete && <IconButton icon={Trash2} label="Удалить задание" size="sm" onClick={() => onDelete(item)} />}
        </div>
      )}
    </article>
  );
}
