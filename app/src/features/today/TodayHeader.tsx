import { motion } from 'framer-motion';
import { SlidersHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import { RunawayHedgehog } from '../../components/hedgehog/RunawayHedgehog';
import { IconButton } from '../../components/ui/IconButton';
import { RUNAWAY_GREETING, splitAccentPeriod } from '../../data/greetings';
import { cn } from '../../lib/cn';
import { formatFullDate, getWeekdayName } from '../../lib/dates';
import { SPRING_SMOOTH, usePrefersReducedMotion } from '../../lib/motion';
import { WEEK_PARITY_LABELS, type StudyWeek } from '../../lib/studyWeek';
import { useSyncStamp } from '../../services/syncStore';
import type { ISODate } from '../../types/models';
import { isVacation } from '../schedule/occurrences';
import styles from './TodayHeader.module.css';

interface TodayHeaderProps {
  date: ISODate;
  week: StudyWeek;
  greeting: string;
  /** Открыть «Настроить главную» — кнопка стоит в шапке, чтобы её было видно без прокрутки */
  onCustomize: () => void;
  /** Откуда расписание — строкой под датой */
  children?: ReactNode;
}

/** Шапка главной, как на сайте группы: случайное приветствие, дата, чётность недели. */
export function TodayHeader({ date, week, greeting, onCustomize, children }: TodayHeaderProps) {
  const [text, period] = splitAccentPeriod(greeting);
  const reduceMotion = usePrefersReducedMotion();
  const runaway = greeting === RUNAWAY_GREETING;
  const stamp = useSyncStamp();

  return (
    <header className={cn('ice-head', styles.header)} data-ice-title="wide">
      <div>
        <motion.h1
          key={greeting}
          className="hero-title"
          initial={reduceMotion ? false : { opacity: 0, y: 12, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transition: SPRING_SMOOTH }}
        >
          {text}
          {period && <span className={styles.period}>{period}</span>}
        </motion.h1>
        <div className={styles.date}>
          <div>
            <strong>
              {getWeekdayName(date)}, {formatFullDate(date)}
            </strong>
            {/* «12-я неделя · нечётная»; до начала семестра номера нет — только чётность */}
            <span>
              {isVacation(date)
                ? 'Каникулы'
                : week.number >= 1
                  ? `${week.number}-я неделя · ${WEEK_PARITY_LABELS[week.weekInCycle].split(' ')[0]!.toLowerCase()}`
                  : WEEK_PARITY_LABELS[week.weekInCycle]}
            </span>
          </div>
          <IconButton icon={SlidersHorizontal} label="Настроить главную" size="sm" onClick={onCustomize} />
        </div>
        <div className={styles.about}>
          {stamp && <p>{stamp}</p>}
          {children}
        </div>
      </div>
      {runaway && <RunawayHedgehog />}
    </header>
  );
}
