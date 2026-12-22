import { Repeat2 } from 'lucide-react';
import { Link } from 'react-router';
import { SECTIONS } from '../../app/navigation';
import { buttonLook } from '../../components/ui/Button';
import { rowClass } from '../../components/ui/List';
import { Section } from '../../components/ui/Section';
import { cn } from '../../lib/cn';
import { addDays, formatDayLabel, getShortWeekdayName } from '../../lib/dates';
import { pluralize } from '../../lib/pluralize';
import { useSyncReady } from '../../services/syncStore';
import type { ISODate, Subject } from '../../types/models';
import { QuizProgressBar, useSubjectQuizProgress } from '../quizzes/QuizProgress';
import { dueCards, useQuizStore } from '../quizzes/quizStore';
import { nextOccurrence, type ScheduleData } from '../schedule/occurrences';
import { useScheduleData } from '../schedule/scheduleStore';
import { useSubjectsStore } from '../subjects/subjectsStore';
import { SectionLink } from './HomePanels';
import { LiveIcon } from '../../components/ice/LiveIcon';
import styles from './SubjectsPanel.module.css';

function SubjectLine({ subject, today, time, schedule }: { subject: Subject; today: ISODate; time: string; schedule: ScheduleData }) {
  const next = nextOccurrence(subject.id, today, time, schedule);
  const progress = useSubjectQuizProgress(subject.id);
  const ready = useSyncReady();
  const day = next && (next.date <= addDays(today, 1) ? formatDayLabel(next.date, today) : getShortWeekdayName(next.date));

  return (
    <li className={cn(rowClass, styles.row)}>
      <Link to={`/subjects/${subject.id}`} className={cn('ice-open', styles.line)} data-morph>
        <span data-morph-title>{subject.name}</span>
        <small>{next ? `${day}, ${next.details.startTime}` : '—'}</small>
        {ready && progress.total > 0 && (
          <span className={styles.progress} title={`Тесты: пройдено ${progress.passed} из ${progress.total}`}>
            <QuizProgressBar passed={progress.passed} total={progress.total} />
            <small>
              {progress.passed}/{progress.total}
            </small>
          </span>
        )}
      </Link>
    </li>
  );
}

/** Предметы на главной: когда следующая пара и сколько тестов «Проверь себя» пройдено */
export function SubjectsPanel({ today, time }: { today: ISODate; time: string }) {
  const subjects = useSubjectsStore((state) => state.subjects);
  const schedule = useScheduleData();

  return (
    <Section quiet title="Предметы" action={<SectionLink to={SECTIONS.subjects.path}>Все предметы</SectionLink>}>
      <ul className={cn('ice-list', styles.list)}>
        {subjects.map((subject) => (
          <SubjectLine key={subject.id} subject={subject} today={today} time={time} schedule={schedule} />
        ))}
      </ul>
    </Section>
  );
}

/** Напоминание на главной, когда есть вопросы на повторение */
export function ReviewBanner({ today }: { today: ISODate }) {
  const due = useQuizStore((state) => dueCards(state.review, today).length);
  if (!due) return null;
  return (
    <Link to={SECTIONS.review.path} className={cn('ice-note', styles.banner)}>
      <LiveIcon icon={Repeat2} size={17} />
      <div>
        <strong>Повторение</strong>
        {pluralize(due, ['вопрос', 'вопроса', 'вопросов'])} из тестов, где вы ошиблись
      </div>
      <span {...buttonLook('primary', 'sm')}>Повторить</span>
    </Link>
  );
}
