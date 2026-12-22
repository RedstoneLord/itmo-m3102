import { motion } from 'framer-motion';
import { SlidersHorizontal } from 'lucide-react';
import { lazy, Suspense, useState, type ReactNode } from 'react';
import { RunawayHedgehog } from '../../components/hedgehog/RunawayHedgehog';
import { IconButton } from '../../components/ui/IconButton';
import { pickGreeting, RUNAWAY_GREETING, splitAccentPeriod } from '../../data/greetings';
import { cn } from '../../lib/cn';
import { formatFullDate, getWeekdayName } from '../../lib/dates';
import { SPRING_SMOOTH, usePrefersReducedMotion } from '../../lib/motion';
import type { Sky } from '../../lib/landscape';
import { WEEK_PARITY_LABELS, type StudyWeek } from '../../lib/studyWeek';
import { useSyncStamp } from '../../services/syncStore';
import type { ISODate } from '../../types/models';
import { isVacation } from '../schedule/occurrences';
import styles from './TodayHeader.module.css';

// Ёжик из игры — отдельным куском: ему всё равно ждать модуль игры, а главный кусок без запаса
const GameHogLane = lazy(() => import('../../components/hedgehog/GameHogLane').then((module) => ({ default: module.GameHogLane })));

interface TodayHeaderProps {
  date: ISODate;
  week: StudyWeek;
  /** Небо пейзажа за шапкой, если он есть */
  sky?: Sky;
  /** Открыть «Настроить главную» — кнопка стоит в шапке, чтобы её было видно без прокрутки */
  onCustomize: () => void;
  /** Откуда расписание — строкой под датой */
  children?: ReactNode;
}

/** Шапка главной, как на сайте группы: случайное приветствие, дата, чётность недели — и ёжик. */
export function TodayHeader({ date, week, sky, onCustomize, children }: TodayHeaderProps) {
  const [greeting] = useState(pickGreeting);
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
            <span className="ice-tag" data-ice-tone="info">
              {isVacation(date)
                ? 'Каникулы'
                : week.number >= 1
                  ? `${week.number}-я неделя · ${WEEK_PARITY_LABELS[week.weekInCycle].split(' ')[0]!.toLowerCase()}`
                  : WEEK_PARITY_LABELS[week.weekInCycle]}
            </span>
          </div>
          <IconButton className={styles.customize} icon={SlidersHorizontal} label="Настроить главную" size="sm" onClick={onCustomize} />
        </div>
        <div className={styles.about}>
          <p>{['Всё важное для группы М3102 — в одном месте.', stamp].filter(Boolean).join(' ')}</p>
          {children}
        </div>
      </div>
      {/* Ёжик бегает по ближним холмам пейзажа; «вырвался на свободу» — бегает по всему экрану */}
      {!runaway && (
        <div className={styles.lane}>
          <Suspense fallback={null}>
            <GameHogLane key={date} sky={sky} />
          </Suspense>
        </div>
      )}
      {runaway && <RunawayHedgehog />}
    </header>
  );
}
