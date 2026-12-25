import { AlertTriangle } from 'lucide-react';
import { liveFreshness } from '../../../classic/timetable-changes';
import { cn } from '../../lib/cn';
import { useSubjectName } from '../subjects/subjectsStore';
import { takesPlace, type ClassOccurrence } from './occurrences';
import { useScheduleData } from './scheduleStore';
import styles from './ScheduleSource.module.css';

/** Выгрузке My ITMO больше трёх часов или обновить её не вышло: на экране сохранённое */
export function useSourceStale(): boolean {
  const { live, liveError } = useScheduleData();
  return Boolean(live && (liveError || Date.now() - Date.parse(live.updatedAt) > 3 * 3_600_000));
}

export function ScheduleSource({ date, className }: { date?: string; className?: string }) {
  const { live, liveError } = useScheduleData();
  const outside = date && live && !Object.hasOwn(live.days, date);
  const stale = useSourceStale();
  return (
    <p className={cn(styles.source, className)} role="status" data-saved={stale}>
      {liveFreshness(live)}
      {live && liveError && ' · не удалось проверить обновление'}
      {outside && ' · для выбранной даты показано обычное расписание, данных My ITMO пока нет'}
    </p>
  );
}

export function ScheduleChanges({ occurrences }: { occurrences: ClassOccurrence[] }) {
  const changed = occurrences.filter((item) => item.sourceChange);
  if (!changed.length) return null;
  const cancelled = changed.filter((item) => !takesPlace(item)).length;
  const rooms = changed.filter((item) => item.sourceChange?.changes.includes('room')).length;
  return (
    <div className={cn('ice-note', styles.note)} data-ice-tone="warning" role="status">
      <AlertTriangle size={22} aria-hidden />
      <div>
        Изменения в расписании: {cancelled > 0 ? `${cancelled} не проводится или перенесено` : ''}
        {cancelled > 0 && rooms > 0 ? ' · ' : ''}
        {rooms > 0 ? `${rooms} смена аудитории` : ''}
        {!cancelled && !rooms ? `${changed.length} уточнений` : ''}.
      </div>
    </div>
  );
}

export function ClassChangeAlert({ occurrence, subject = false }: { occurrence: ClassOccurrence; subject?: boolean }) {
  const name = useSubjectName(occurrence.details.subjectId);
  if (!occurrence.sourceChange) return null;
  const cancelled = !takesPlace(occurrence);
  return (
    <div className={cn('ice-note', styles.note)} data-ice-tone={cancelled ? 'error' : 'warning'} role="status">
      <AlertTriangle size={22} aria-hidden />
      <div>
        {subject && (
          <strong>
            {cancelled ? (
              <del>
                {occurrence.details.startTime} · {name}
              </del>
            ) : (
              name
            )}
          </strong>
        )}
        <p>{occurrence.sourceChange.message}</p>
      </div>
    </div>
  );
}
