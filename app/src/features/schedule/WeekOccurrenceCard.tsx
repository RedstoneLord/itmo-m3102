import { AnimatePresence, motion } from 'framer-motion';
import { useRef, useState, type CSSProperties } from 'react';
import { Badge } from '../../components/ui/Badge';
import { cn } from '../../lib/cn';
import { formatDuration, minutesBetween } from '../../lib/dates';
import { SPRING_SNAPPY } from '../../lib/motion';
import { useCursorGlow } from '../../lib/useCursorGlow';
import { useSubjectName } from '../subjects/subjectsStore';
import { ClassDetailsPopover } from './ClassDetailsPopover';
import { classTypeColorVar, CLASS_TYPE_LABELS, CLASS_TYPE_SHORT, describeMove } from './labels';
import { OccurrenceBadge } from './OccurrenceBadge';
import { OccurrenceMenuButton } from './OccurrenceMenuButton';
import { isHappeningNow, takesPlace, type ClassOccurrence } from './occurrences';
import type { OccurrenceAction } from './OccurrenceMenuItems';
import styles from './WeekOccurrenceCard.module.css';

interface WeekOccurrenceCardProps {
  occurrence: ClassOccurrence;
  today: string;
  time: string;
  onAction: (action: OccurrenceAction, occurrence: ClassOccurrence) => void;
  /** Пара уже прошла — содержимое тише */
  past?: boolean;
  /** Ближайшая: к ней идти следующей */
  next?: boolean;
  /** Время не совпало с подписями сетки (перенос) — карточка пишет его сама */
  ownTime?: boolean;
}

/**
 * Пара в сетке недели: предмет, снизу — вид занятия и аудитория. Нажатие открывает подробности.
 * Нажимается невидимая кнопка на всю карточку, а меню «⋯» лежит поверх неё: кнопка внутри role="button"
 * — две вложенные интерактивные области, и Пробел у div-кнопки не работал.
 */
export function WeekOccurrenceCard({ occurrence, today, time, onAction, past = false, next = false, ownTime = false }: WeekOccurrenceCardProps) {
  const subjectName = useSubjectName(occurrence.details.subjectId);
  const isNow = isHappeningNow(occurrence, today, time);
  const isCancelled = !takesPlace(occurrence);
  const moveNote = describeMove(occurrence);
  const { details } = occurrence;
  const [popoverOpen, setPopoverOpen] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const glow = useCursorGlow();

  function handleEdit() {
    setPopoverOpen(false);
    onAction(occurrence.exception && occurrence.status !== 'cancelled' ? 'editException' : 'editClass', occurrence);
  }

  const interactive = !isNow && !isCancelled;

  return (
    <motion.div
      ref={cardRef}
      data-lit=""
      onPointerMove={glow.onPointerMove}
      onPointerLeave={glow.onPointerLeave}
      className={cn(styles.card, past && styles.past, next && styles.next, isNow && styles.now, isCancelled && styles.cancelled)}
      style={
        {
          '--type-color': classTypeColorVar(details.type),
          ...(isNow && {
            '--progress': `${Math.round((minutesBetween(details.startTime, time) / minutesBetween(details.startTime, details.endTime)) * 100)}%`,
          }),
        } as CSSProperties
      }
      whileHover={interactive ? { y: -2 } : undefined}
      whileTap={interactive ? { y: 0, scale: 0.985 } : undefined}
      transition={SPRING_SNAPPY}
    >
      <button
        type="button"
        className={styles.open}
        aria-label={`${subjectName}, ${CLASS_TYPE_LABELS[occurrence.details.type]}, ${occurrence.details.startTime}–${occurrence.details.endTime}`}
        onClick={() => setPopoverOpen(true)}
      />
      <div className={styles.about}>
        <div className={styles.top}>
          <p className={styles.subject}>{subjectName}</p>
          <span className={styles.menu}>
            <OccurrenceMenuButton occurrence={occurrence} onAction={onAction} />
          </span>
        </div>
        {ownTime && (
          <p className={styles.time}>
            {details.startTime}–{details.endTime}
          </p>
        )}
        <div className={styles.badges}>
          <OccurrenceBadge occurrence={occurrence} />
          {isNow && <Badge tone="accent">ещё {formatDuration(minutesBetween(time, details.endTime))}</Badge>}
          {next && !occurrence.sourceChange && (
            <Badge tone="accent">
              {occurrence.date === today ? `через ${formatDuration(minutesBetween(time, details.startTime))}` : 'следующая'}
            </Badge>
          )}
        </div>
        {/* Куда перенесли — на карточке; что изменилось в My ITMO — в подробностях: метка уже говорит, что изменилось */}
        {moveNote && <p className={styles.note}>{moveNote}</p>}
      </div>

      <p className={styles.place}>
        {/* Вид занятия — словом: цвет уже несёт полоска слева */}
        <span className={styles.type} title={CLASS_TYPE_LABELS[details.type]}>
          {CLASS_TYPE_SHORT[details.type]}
        </span>
        {details.room && (
          <span
            className={styles.room}
            data-changed={occurrence.sourceChange?.changes.includes('room') || undefined}
            title={occurrence.sourceChange?.message || `Аудитория ${details.room}`}
          >
            {details.room}
          </span>
        )}
      </p>

      <AnimatePresence>
        {popoverOpen && <ClassDetailsPopover occurrence={occurrence} anchorRef={cardRef} onClose={() => setPopoverOpen(false)} onEdit={handleEdit} />}
      </AnimatePresence>
    </motion.div>
  );
}
