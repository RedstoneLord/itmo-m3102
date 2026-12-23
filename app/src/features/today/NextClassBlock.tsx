import { FileText, FolderOpen } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Button, buttonClass } from '../../components/ui/Button';
import { Reel } from '../../components/ui/Reel';
import { formatDuration } from '../../lib/dates';
import { CLASS_TYPE_LABELS } from '../schedule/labels';
import { takesPlace, type ClassOccurrence } from '../schedule/occurrences';
import { useMeStore } from '../group/meStore';
import { FIRST_RUN_EVENT } from '../settings/settingsStore';
import { useLectureNotesStore } from '../materials/lectureNotesStore';
import { compareLessons } from '../materials/noteOrder';
import { labelMatches, lessonNumber, parseLessonLabel } from '../schedule/lessons';
import { useScheduleData } from '../schedule/scheduleStore';
import { useSubjectName } from '../subjects/subjectsStore';
import type { ClassStatus } from './classStatus';
import { LiveIcon } from '../../components/ice/LiveIcon';
import styles from './NextClassBlock.module.css';
import { ClassChangeAlert } from '../schedule/ScheduleSource';

interface NextClassBlockProps {
  status: ClassStatus;
  /** Пары сегодня — среди них ищем отменённые и перенесённые */
  todayOccurrences?: ClassOccurrence[];
}

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** Слова над крупным числом, само число и строка под названием предмета */
function describe(status: ClassStatus): { lead: string; big: string; more: string } | undefined {
  const details = (status.kind === 'finished' ? status.next?.occurrence : status.occurrence)?.details;
  if (!details) return undefined;
  const type = CLASS_TYPE_LABELS[details.type];
  const room = details.room ? `, аудитория ${details.room}` : '';
  switch (status.kind) {
    case 'now':
      return { lead: `Идёт до ${details.endTime}, осталось`, big: `${status.minutesLeft} мин`, more: `${type}${room}` };
    case 'next':
      return {
        lead: `Начало через ${formatDuration(status.minutesUntil)}`,
        big: details.startTime,
        more: `${type} до ${details.endTime}${room}`,
      };
    case 'finished':
      return {
        lead: `${capital(status.next!.dayLabel)} в`,
        big: details.startTime,
        more: `${type} до ${details.endTime}${room}. Сегодня пар больше нет.`,
      };
  }
}

/** Ближайшая пара — прямо на небе сцены (HomeScene), без карточки: крупно — когда, под этим — что и где. Аудитория ещё и на табличке фонаря */
export function NextClassBlock({ status, todayOccurrences = [] }: NextClassBlockProps) {
  const upcoming = status.kind === 'finished' ? status.next?.occurrence : status.occurrence;
  const details = upcoming?.details;
  const found = useClassNote(upcoming);
  const name = useSubjectName(details?.subjectId ?? '');
  const words = describe(status);

  return (
    <section className={styles.block} aria-label="Ближайшая пара">
      {details && words ? (
        <>
          <p className={styles.lead}>{words.lead}</p>
          <p className={styles.big} data-ledge="time">
            <Reel text={words.big} />
          </p>
          <p className={styles.title}>{name}</p>
          <p className={styles.more}>{words.more}</p>
          <div className={styles.actions}>
            {found && (
              <Link to={`/materials/notes/${found.note.id}`} className={buttonClass('secondary', 'md')}>
                <LiveIcon icon={FileText} size={16} />
                {found.exact ? 'Конспект этой пары' : `Последний конспект, ${found.note.lectureNumber}`}
              </Link>
            )}
            <Link to={`/subjects/${details.subjectId}?tab=materials`} className={buttonClass('secondary', 'md')}>
              <LiveIcon icon={FolderOpen} size={16} />
              <span>Материалы</span>
            </Link>
            <Meet />
          </div>
        </>
      ) : (
        <p className={styles.title} data-alone>
          В ближайшую неделю пар нет
        </p>
      )}

      {todayOccurrences
        .filter((item) => !takesPlace(item) && item.sourceChange)
        .map((item) => (
          <ClassChangeAlert key={item.key} occurrence={item} subject />
        ))}
      {upcoming?.sourceChange && <ClassChangeAlert occurrence={upcoming} />}
    </section>
  );
}

/** Тем, кто на сайте впервые: окно само не открывается, но о нём сказано. Открыли раз или назвали себя — кнопки больше нет */
function Meet() {
  const known = useMeStore((state) => state.guest || state.login !== null);
  const [met, setMet] = useState(() => {
    try {
      return localStorage.getItem('m3102:met') !== null;
    } catch {
      return true;
    }
  });
  if (known || met) return null;
  return (
    <Button
      variant="ghost"
      onClick={() => {
        setMet(true);
        try {
          localStorage.setItem('m3102:met', '1');
        } catch {
          // данные сайта запрещены: в следующий раз спросим снова
        }
        dispatchEvent(new Event(FIRST_RUN_EVENT));
      }}
    >
      Познакомиться
    </Button>
  );
}

/**
 * Конспект к этой паре — тот же поиск, что в карточке занятия в расписании (номер пары → папка «Лекция N»).
 * Такого ещё нет — последний конспект предмета, но с честной подписью: это не материал именно этой пары.
 */
function useClassNote(occurrence: ClassOccurrence | undefined) {
  const notes = useLectureNotesStore((state) => state.lectureNotes);
  const schedule = useScheduleData();
  return useMemo(() => {
    if (!occurrence) return undefined;
    const ofSubject = notes.filter(
      (item) => item.subjectId === occurrence.details.subjectId && !item.archived && parseLessonLabel(item.lectureNumber),
    );
    const lesson = lessonNumber(occurrence, schedule);
    const exact = lesson ? ofSubject.find((item) => labelMatches(item.lectureNumber, lesson)) : undefined;
    if (exact) return { note: exact, exact: true };
    const latest = ofSubject.sort(compareLessons).at(-1);
    return latest ? { note: latest, exact: false } : undefined;
  }, [notes, schedule, occurrence]);
}
