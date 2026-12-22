import { lazy, Suspense, useState } from 'react';
import { pickGreeting, RUNAWAY_GREETING } from '../../data/greetings';
import { ConfirmDeleteModal } from '../../components/ui/ConfirmDeleteModal';
import { cn } from '../../lib/cn';
import { useMeStore } from '../group/meStore';
import { useSettingsStore } from '../settings/settingsStore';
import { HomeCustomizeDialog } from './HomeCustomizeDialog';
import { arrangeBlocks, groupBlocks, type HomeBlockId } from './homeLayout';
import { Reveal } from '../../components/ui/Reveal';
import { getStudyWeek } from '../../lib/studyWeek';
import { useClock } from '../../lib/useClock';
import { ClassDialog } from '../schedule/ClassDialog';
import { ExceptionDialog } from '../schedule/ExceptionDialog';
import { getOccurrencesForDate } from '../schedule/occurrences';
import { useScheduleData } from '../schedule/scheduleStore';
import { useScheduleDialogs } from '../schedule/useScheduleDialogs';
import { getClassStatus } from './classStatus';
import { BookmarksPanel, DeadlinesPanel, HomeworkPanel, MaterialsPanel, RecentNotesPanel, StudyPlanPanel } from './HomePanels';
import { NextClassBlock } from './NextClassBlock';
import { QueuesPanel } from './QueuesPanel';
import { RoadAhead } from './RoadAhead';
import { ReviewBanner, SubjectsPanel } from './SubjectsPanel';
import { TodayHeader } from './TodayHeader';
import { TodaySchedule } from './TodaySchedule';
import styles from './TodayPage.module.css';
import { ScheduleSource } from '../schedule/ScheduleSource';

// Ёжик из игры — отдельным куском: ему всё равно ждать модуль игры, а главный кусок без запаса
const GameHogLane = lazy(() => import('../../components/hedgehog/GameHogLane').then((module) => ({ default: module.GameHogLane })));

/** «Сейчас» и дедлайны стоят рядом (8 + 4 колонки из 12), если идут подряд; остальные крупные блоки — во всю ширину */
function featureSpan(ids: HomeBlockId[], at: number) {
  if (ids[at] === 'next' && ids[at + 1] === 'deadlines') return styles.span8;
  if (ids[at] === 'deadlines' && ids[at - 1] === 'next') return styles.span4;
  return styles.span12;
}

/**
 * Главная группы М3102: учебный день, дедлайны, ДЗ, материалы, личный план, недавние конспекты. Порядок и видимость
 * блоков настраиваются («Настроить главную», homeLayout.ts) и хранятся в этом браузере.
 */
export function TodayPage() {
  const homeOrder = useSettingsStore((state) => state.homeOrder);
  const homeHidden = useSettingsStore((state) => state.homeHidden);
  const style = useSettingsStore((state) => state.style);
  const [customizing, setCustomizing] = useState(false);
  const [greeting] = useState(pickGreeting);
  const { today, time } = useClock();
  const scheduleData = useScheduleData();
  const scheduleDialogs = useScheduleDialogs();

  const week = getStudyWeek(today, scheduleData.semesterStart, scheduleData.weekOneStart);
  const todayOccurrences = getOccurrencesForDate(today, scheduleData);
  const classStatus = getClassStatus(scheduleData, today, time);
  // Полоска дня в «Сейчас» — того дня, чья пара показана: когда сегодня всё закончилось, это день следующей пары
  const railDate = classStatus.kind === 'finished' && classStatus.next ? classStatus.next.occurrence.date : today;
  const railOccurrences = railDate === today ? todayOccurrences : getOccurrencesForDate(railDate, scheduleData);

  // Гостю очереди не нужны: блока у него нет
  const hasStudent = useMeStore((state) => state.login !== null);
  const visible = arrangeBlocks(homeOrder).filter((id) => !homeHidden.includes(id) && !(id === 'queues' && !hasStudent));

  const renderBlock = (id: HomeBlockId) => {
    switch (id) {
      case 'next':
        return (
          <NextClassBlock
            status={classStatus}
            occurrences={railOccurrences}
            todayOccurrences={todayOccurrences}
            date={railDate}
            today={today}
            time={time}
          />
        );
      case 'review':
        return <ReviewBanner today={today} />;
      case 'schedule':
        return <TodaySchedule occurrences={todayOccurrences} today={today} time={time} onAction={scheduleDialogs.handleAction} />;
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

  // Верх страницы — лист в клетку: приветствие, «Сейчас» и дедлайны, если они стоят первыми, и дорога к сдачам с ёжиком.
  // Первым поставили другой блок — на листе только приветствие и дорога, а блоки идут под ним как обычно
  const onStage = visible[0] !== 'next' ? 0 : visible[1] === 'deadlines' ? 2 : 1;

  const renderGroup = (group: ReturnType<typeof groupBlocks>[number], onScene = false) => (
    <div key={group.ids[0]} className={group.feature ? styles.features : styles.tiles}>
      {group.ids.map((id, at) => {
        return (
          // Каскад только у первых блоков: дальше всё появляется разом, длинная страница не «ползёт»
          <Reveal key={id} index={Math.min(visible.indexOf(id), 3)} className={cn(styles.item, group.feature && featureSpan(group.ids, at))}>
            {onScene ? (
              <div className={cn('ice-material', styles.pane)} data-ice-surface={style === 'glass' ? 'glass' : 'solid'}>
                {renderBlock(id)}
              </div>
            ) : (
              renderBlock(id)
            )}
          </Reveal>
        );
      })}
    </div>
  );

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <TodayHeader date={today} week={week} greeting={greeting} onCustomize={() => setCustomizing(true)}>
          <ScheduleSource date={today} />
        </TodayHeader>
        {groupBlocks(visible.slice(0, onStage)).map((group) => renderGroup(group, true))}
        <RoadAhead today={today}>
          {/* «Вырвался на свободу» — бегает по всему экрану (TodayHeader), а не по дороге */}
          {greeting !== RUNAWAY_GREETING && (
            <div className={styles.lane}>
              <Suspense fallback={null}>
                <GameHogLane key={today} night={time < '06:00' || time >= '22:00'} />
              </Suspense>
            </div>
          )}
        </RoadAhead>
      </div>

      <div className={styles.groups}>{groupBlocks(visible.slice(onStage)).map((group) => renderGroup(group))}</div>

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
