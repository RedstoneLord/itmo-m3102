import { formatDuration, minutesBetween } from '../../lib/dates';
import { AnimatePresence } from 'framer-motion';
import { useRef, useState, type CSSProperties } from 'react';
import { HogSpot } from '../../components/hedgehog/HogSpot';
import { ListItem } from '../../components/ui/List';
import { cn } from '../../lib/cn';
import { useSubjectName } from '../subjects/subjectsStore';
import { ClassDetailsPopover } from './ClassDetailsPopover';
import { classTypeColorVar, CLASS_TYPE_LABELS, describeMove, shortTeacher } from './labels';
import { OccurrenceBadge } from './OccurrenceBadge';
import { OccurrenceMenuButton } from './OccurrenceMenuButton';
import type { OccurrenceAction } from './OccurrenceMenuItems';
import { isHappeningNow, takesPlace, type ClassOccurrence } from './occurrences';
import styles from './DayOccurrenceRow.module.css';

interface DayOccurrenceRowProps {
  occurrence: ClassOccurrence;
  today: string;
  time: string;
  onAction: (action: OccurrenceAction, occurrence: ClassOccurrence) => void;
}

/** Класс для <ul> со строками дня: полоски занятий складываются в линию дня */
export const timelineClass = styles.timeline;

/** Название аудитории длиннее — уже не номер: ему место в строке под предметом, а не крупно справа */
const ROOM_FITS = 8;

/** Строка пары: время, предмет, вид и преподаватель, справа крупно — куда идти. Нажатие открывает подробности. */
export function DayOccurrenceRow({ occurrence, today, time, onAction }: DayOccurrenceRowProps) {
  const subjectName = useSubjectName(occurrence.details.subjectId);
  const isNow = isHappeningNow(occurrence, today, time);
  const isCancelled = !takesPlace(occurrence);
  const moveNote = occurrence.sourceChange?.message || describeMove(occurrence);
  const { details } = occurrence;
  const part = minutesBetween(details.startTime, time) / minutesBetween(details.startTime, details.endTime);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const titleRef = useRef<HTMLButtonElement>(null);

  const roomFits = Boolean(details.room) && details.room!.length <= ROOM_FITS;
  const meta = [!roomFits && details.room && `Аудитория ${details.room}`, details.teacher && shortTeacher(details.teacher), moveNote]
    .filter(Boolean)
    .join(' · ');

  function handleEdit() {
    setPopoverOpen(false);
    onAction(occurrence.exception && occurrence.status !== 'cancelled' ? 'editException' : 'editClass', occurrence);
  }

  return (
    <ListItem
      className={styles.row}
      highlighted={isNow}
      muted={isCancelled}
      style={
        {
          // Ёжик на линии дня выше самой строки — обрезать его нельзя
          overflow: 'visible',
          '--type-color': classTypeColorVar(details.type),
          // Идущая пара: сколько уже прошло — полоска внизу строки
          ...(isNow && {
            '--progress': `${Math.round(part * 100)}%`,
            '--part': part.toFixed(3),
          }),
        } as CSSProperties
      }
      leading={
        <span className={styles.time}>
          {isNow && <HogSpot size={10} className={styles.hog} />}
          {details.startTime}
          <span className={styles.endTime}>{details.endTime}</span>
        </span>
      }
      title={
        <>
          <button ref={titleRef} type="button" className={styles.titleButton} onClick={() => setPopoverOpen(true)} data-row-action>
            <span className={cn(isCancelled && styles.cancelledTitle)}>{subjectName}</span>
          </button>
          <AnimatePresence>
            {popoverOpen && (
              <ClassDetailsPopover occurrence={occurrence} anchorRef={titleRef} onClose={() => setPopoverOpen(false)} onEdit={handleEdit} />
            )}
          </AnimatePresence>
        </>
      }
      meta={
        <>
          <span className={styles.badge}>
            <OccurrenceBadge occurrence={occurrence} />
          </span>
          {isNow && <span className={styles.left}>ещё {formatDuration(minutesBetween(time, details.endTime))}</span>}
          <span className={styles.type}>{CLASS_TYPE_LABELS[details.type]}</span>
          {meta && ` · ${meta}`}
        </>
      }
      trailing={
        <>
          {roomFits && !isCancelled && (
            <span className={styles.room}>
              <small>ауд.</small> {details.room}
            </span>
          )}
          <OccurrenceMenuButton occurrence={occurrence} onAction={onAction} />
        </>
      }
    />
  );
}
