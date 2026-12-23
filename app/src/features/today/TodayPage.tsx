import { lazy, Suspense, useState } from 'react';
import { pickGreeting, RUNAWAY_GREETING } from '../../data/greetings';
import { ConfirmDeleteModal } from '../../components/ui/ConfirmDeleteModal';
import { useMeStore } from '../group/meStore';
import { useSettingsStore } from '../settings/settingsStore';
import { HomeCustomizeDialog } from './HomeCustomizeDialog';
import { arrangeBlocks, groupBlocks, isSide, type HomeBlockId } from './homeLayout';
import { Reveal } from '../../components/ui/Reveal';
import { getStudyWeek, WEEK_PARITY_LABELS } from '../../lib/studyWeek';
import { skyAt, sunAt } from '../../lib/landscape';
import { useClock } from '../../lib/useClock';
import { useSyncStamp } from '../../services/syncStore';
import { ClassDialog } from '../schedule/ClassDialog';
import { ExceptionDialog } from '../schedule/ExceptionDialog';
import { getOccurrencesForDate, isVacation } from '../schedule/occurrences';
import { useScheduleData } from '../schedule/scheduleStore';
import { useScheduleDialogs } from '../schedule/useScheduleDialogs';
import { getClassStatus } from './classStatus';
import { BookmarksPanel, DeadlinesPanel, HomeworkPanel, MaterialsPanel, RecentNotesPanel, StudyPlanPanel } from './HomePanels';
import { HomeScene } from './HomeScene';
import { NextClassBlock } from './NextClassBlock';
import { QueuesPanel } from './QueuesPanel';
import { ReviewBanner, SubjectsPanel } from './SubjectsPanel';
import { TodayHeader } from './TodayHeader';
import { TodaySchedule } from './TodaySchedule';
import { sceneryOn } from '../settings/scenery';
import { VIEWS } from './views';
import styles from './TodayPage.module.css';
import { ScheduleSource } from '../schedule/ScheduleSource';

// Ёжик из игры — отдельным куском: ему всё равно ждать модуль игры, а главный кусок без запаса
const GameHogLane = lazy(() => import('../../components/hedgehog/GameHogLane').then((module) => ({ default: module.GameHogLane })));

/**
 * Главная группы М3102. Верх — сцена (HomeScene): на небе написана ближайшая пара, по ближнему холму гуляет ёжик и говорит
 * приветствие дня, а сама страница начинается прямо от этого холма. Ниже — пары, дедлайны, ДЗ, конспекты, личный план; порядок и
 * видимость блоков настраиваются («Настроить главную», homeLayout.ts) и хранятся в этом браузере.
 */
export function TodayPage() {
  const homeOrder = useSettingsStore((state) => state.homeOrder);
  const homeHidden = useSettingsStore((state) => state.homeHidden);
  const scenery = useSettingsStore((state) => state.scenery);
  const [customizing, setCustomizing] = useState(false);
  const [greeting] = useState(pickGreeting);
  /** Время пары под курсором — небо наверху показывает его */
  const [peek, setPeek] = useState<string | null>(null);
  const { today, time } = useClock();
  const scene = sceneryOn(scenery, today);
  const scheduleData = useScheduleData();
  const scheduleDialogs = useScheduleDialogs();
  const stamp = useSyncStamp();

  const week = getStudyWeek(today, scheduleData.semesterStart, scheduleData.weekOneStart);
  const parity = WEEK_PARITY_LABELS[week.weekInCycle].split(' ')[0]!.toLowerCase();
  const weekNote = isVacation(today) ? 'каникулы' : week.number >= 1 ? `${week.number}-я неделя, ${parity}` : `${parity} неделя`;
  const classStatus = getClassStatus(scheduleData, today, time);
  const upcoming = classStatus.kind === 'finished' ? classStatus.next?.occurrence : classStatus.occurrence;
  const from = (classStatus.kind === 'finished' && classStatus.next?.occurrence.date) || today;

  // Гостю очереди не нужны: блока у него нет
  const hasStudent = useMeStore((state) => state.login !== null);
  const visible = arrangeBlocks(homeOrder).filter((id) => !homeHidden.includes(id) && !(id === 'queues' && !hasStudent));
  const blocks: HomeBlockId[] = visible.filter((id) => id !== 'next');

  const renderBlock = (id: HomeBlockId) => {
    switch (id) {
      case 'next':
        return null;
      case 'review':
        return <ReviewBanner today={today} />;
      case 'schedule':
        return (
          <TodaySchedule from={from} today={today} time={time} schedule={scheduleData} onAction={scheduleDialogs.handleAction} onPeek={setPeek} />
        );
      case 'deadlines':
        return <DeadlinesPanel />;
      case 'homework':
        return <HomeworkPanel today={today} />;
      case 'queues':
        return <QueuesPanel />;
      case 'materials':
        return <MaterialsPanel />;
      case 'plan':
        return <StudyPlanPanel today={today} />;
      case 'notes':
        return <RecentNotesPanel />;
      case 'subjects':
        return <SubjectsPanel today={today} time={time} />;
      case 'bookmarks':
        return <BookmarksPanel />;
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <HomeScene scenery={scene} date={today} time={time} peek={peek} room={visible.includes('next') ? upcoming?.details.room : null} />
        <TodayHeader date={today} week={weekNote} greeting={greeting} onCustomize={() => setCustomizing(true)}>
          {visible.includes('next') && <NextClassBlock status={classStatus} todayOccurrences={getOccurrencesForDate(today, scheduleData)} />}
        </TodayHeader>
        {/* «Вырвался на свободу» — носится по всей странице (шапка), а не гуляет по холму */}
        {greeting !== RUNAWAY_GREETING && (
          <div className={styles.lane}>
            <Suspense fallback={null}>
              <GameHogLane
                key={today}
                night={time < '06:00' || time >= '22:00'}
                sky={skyAt(sunAt(today, time))}
                greeting={greeting}
                gear={VIEWS[scene].gear}
              />
            </Suspense>
          </div>
        )}
      </div>

      <div className={styles.groups}>
        {groupBlocks(blocks).map((group) => {
          const place = (id: HomeBlockId) => (
            // Каскад только у первых блоков: дальше всё появляется разом, длинная страница не «ползёт»
            <Reveal key={id} index={Math.min(blocks.indexOf(id), 3)} className={styles.item} order={blocks.indexOf(id)}>
              {renderBlock(id)}
            </Reveal>
          );
          if (group.wide) return <div key={group.ids[0]}>{group.ids.map(place)}</div>;
          const side = group.ids.filter(isSide);
          const main = group.ids.filter((id) => !isSide(id));
          return (
            <div key={group.ids[0]} className={styles.columns}>
              {[main, side].map((ids, at) => ids.length > 0 && <div key={at}>{ids.map(place)}</div>)}
            </div>
          );
        })}
      </div>

      <footer className={styles.source}>
        {stamp && <p>{stamp}</p>}
        <ScheduleSource date={today} />
      </footer>

      <HomeCustomizeDialog open={customizing} onClose={() => setCustomizing(false)} />

      <ClassDialog target={scheduleDialogs.classTarget} onClose={scheduleDialogs.closeClassDialog} />
      <ExceptionDialog target={scheduleDialogs.exceptionTarget} onClose={scheduleDialogs.closeExceptionDialog} />
      <ConfirmDeleteModal
        open={scheduleDialogs.isDeleteConfirmOpen}
        title={scheduleDialogs.deleteConfirmTitle}
        onCancel={scheduleDialogs.cancelDelete}
        onConfirm={scheduleDialogs.confirmDelete}
      />
    </div>
  );
}
