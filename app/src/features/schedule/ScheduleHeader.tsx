import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '../../components/ui/Button';
import { IconButton } from '../../components/ui/IconButton';
import { SegmentedControl, type SegmentedOption } from '../../components/ui/SegmentedControl';
import { cn } from '../../lib/cn';
import styles from './ScheduleHeader.module.css';

export type ScheduleView = 'day' | 'week' | 'month';

export const SCHEDULE_VIEWS: readonly ScheduleView[] = ['day', 'week', 'month'];

const VIEW_OPTIONS: SegmentedOption<ScheduleView>[] = [
  { value: 'day', label: 'День' },
  { value: 'week', label: 'Неделя' },
  { value: 'month', label: 'Месяц' },
];

interface ScheduleHeaderProps {
  /** Что на экране: чётность и даты недели или месяц */
  period: string;
  view: ScheduleView;
  /** Показан не сегодняшний период: на телефоне тогда внизу появляется «Сегодня» — до верха не дотянуться */
  awayFromToday: boolean;
  onMove: (step: 1 | -1) => void;
  onToday: () => void;
  onViewChange: (view: ScheduleView) => void;
  /** Кнопки страницы: «В календарь», «Добавить пару» */
  actions: ReactNode;
}

/** Шапка расписания одной строкой: что показано, переход по неделям или месяцам, День/Неделя/Месяц, кнопки страницы */
export function ScheduleHeader({ period, view, awayFromToday, onMove, onToday, onViewChange, actions }: ScheduleHeaderProps) {
  const what = view === 'month' ? 'месяц' : 'неделя';
  return (
    <header className={cn('ice-head', styles.header)} data-ice-title="wide">
      <div className={styles.name}>
        <h1 data-morph-target>Расписание</h1>
        <p>{period}</p>
      </div>

      <div className={styles.nav}>
        <IconButton icon={ChevronLeft} label={view === 'month' ? `Предыдущий ${what}` : `Предыдущая ${what}`} onClick={() => onMove(-1)} />
        <Button className={styles.today} onClick={onToday}>
          Сегодня
        </Button>
        <IconButton icon={ChevronRight} label={view === 'month' ? `Следующий ${what}` : `Следующая ${what}`} onClick={() => onMove(1)} />
      </div>

      <div className={styles.views}>
        <SegmentedControl label="Вид расписания" options={VIEW_OPTIONS} value={view} onChange={onViewChange} />
      </div>
      <div className={styles.actions}>{actions}</div>

      {/* Дубль кнопки из шапки для большого пальца (только телефон): вспомогательным технологиям он не нужен */}
      {awayFromToday && (
        <button type="button" className={styles.todayFloat} onClick={onToday} aria-hidden tabIndex={-1}>
          Сегодня
        </button>
      )}
    </header>
  );
}
