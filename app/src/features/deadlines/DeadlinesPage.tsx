import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Hedgehog } from '../../components/hedgehog/Hedgehog';
import { easeUpdate } from '../../components/ice/events';
import { DaysAhead, showRow, type DayMark } from '../../components/ui/DaysAhead';
import { toISODate } from '../../lib/dates';
import { useClock } from '../../lib/useClock';
import { IceRoot } from '../../components/ice/IceRoot';
import { IceTabs, type IceTab } from '../../components/ice/IceTabs';
import { useConfettiWhenCleared } from '../../lib/celebrate';
import { cn } from '../../lib/cn';
import { repoEditUrl } from '../../services/github';
import { useSyncReady, useSyncStamp } from '../../services/syncStore';
import { useGroupStore, type GroupDeadline } from '../group/groupStore';
import { useMeChoice } from '../group/studentOptions';
import { HomeworkPage } from '../homework/HomeworkPage';
import { useSubjectsStore } from '../subjects/subjectsStore';
import { deadlineInfo, orderDeadlines, splitDeadlineName } from './deadlineInfo';
import { useEditMode } from '../settings/EditModeContext';
import { useSettingsStore, type DeadlinesView } from '../settings/settingsStore';
import { useProfileStore } from '../group/profileStore';
import { DeadlineCard } from './DeadlineCard';
import {
  ALL_SUBJECTS,
  DEFAULT_DEADLINE_FILTERS,
  deadlineSubjects,
  filterDeadlines,
  groupDeadlines,
  NO_SUBJECT,
  type DeadlineScope,
} from './deadlineFilters';
import { DeadlineList } from './DeadlineList';
import { DeadlinesTabs, useDeadlinesTab } from './DeadlinesTabs';
import { queuePlace, useQueueStore } from './queueStore';
import styles from './DeadlinesPage.module.css';

/** Дедлайны и домашние задания группы М3102 — две вкладки одной страницы (?tab=homework). */
export function DeadlinesPage() {
  const tab = useDeadlinesTab();
  const tabs = <DeadlinesTabs tab={tab} />;
  // «Домашние задания» ещё на прежних компонентах: из набора там только сами вкладки
  return tab === 'homework' ? <HomeworkPage tabs={<IceRoot className={styles.tabs}>{tabs}</IceRoot>} /> : <DeadlinesList tabs={tabs} />;
}

const VIEW_OPTIONS: IceTab<DeadlinesView>[] = [
  { value: 'list', label: 'Список', icon: 'rows' },
  { value: 'cards', label: 'Карточки', icon: 'grid' },
];

/** Заглушка в форме списка: ширины строк в процентах */
const SKELETON = [92, 100, 78, 96, 64];

/** Длиннее — в списке появляется поиск */
const SEARCH_FROM = 8;

const SCOPE_OPTIONS: IceTab<DeadlineScope>[] = [
  { value: 'all', label: 'Все' },
  { value: 'pending', label: 'Невыполненные' },
];

/** Дедлайны группы М3102: сроки из репозитория, общая очередь сдачи и личные отметки выполнения. */
function DeadlinesList({ tabs }: { tabs: ReactNode }) {
  const { isEditMode } = useEditMode();
  const deadlines = useGroupStore((state) => state.deadlines);
  const doneMap = useGroupStore((state) => state.deadlinesDone);
  const { today } = useClock();
  const ready = useSyncReady();
  const stamp = useSyncStamp();
  useConfettiWhenCleared(deadlines.filter((item) => !doneMap[item.id]).length);
  const { queues, at: queueAt, error: queueError, loading, refresh, refreshIfStale } = useQueueStore();
  const queueKnown = queueAt > 0;
  const [doneOpen, setDoneOpen] = useState(false);
  const finishedRef = useRef<HTMLElement>(null);
  const [filters, setFilters] = useState(DEFAULT_DEADLINE_FILTERS);
  const view = useSettingsStore((state) => state.deadlinesView);
  const setAppearance = useSettingsStore((state) => state.setAppearance);
  const choice = useMeChoice();
  const me = choice.login;
  const subjectNames = useSubjectsStore((state) => state.subjects);

  useEffect(() => {
    // Открыли страницу или вернулись во вкладку — сами обновляем не чаще раза в 2 минуты (лимит GitHub API);
    // кнопка «Обновить» — всегда
    refreshIfStale();
    // Имена в очереди открывают профиль — окно готовим заранее, чтобы первое открытие не ждало загрузки
    useProfileStore.getState().prepare();
    document.addEventListener('visibilitychange', refreshIfStale);
    return () => document.removeEventListener('visibilitychange', refreshIfStale);
  }, [refreshIfStale]);

  const ordered = orderDeadlines(deadlines, doneMap);
  const shownItems = filterDeadlines(ordered, doneMap, filters);
  const { upcoming, overdue, finished } = groupDeadlines(shownItems, doneMap);
  const active = [...upcoming, ...overdue];
  const subjectOptions = [
    { value: ALL_SUBJECTS, label: 'Все предметы' },
    ...deadlineSubjects(deadlines).map((id) => ({
      value: id,
      label: id === NO_SUBJECT ? 'Без предмета' : (subjectNames.find((subject) => subject.id === id)?.name ?? id),
    })),
  ];
  const marks = upcoming.map((item): DayMark => {
    const { tag, title } = splitDeadlineName(item.name);
    return {
      id: item.id,
      date: toISODate(new Date(item.deadline)),
      label: tag ?? title,
      title: item.name,
      hot: /urgent|soon/.test(deadlineInfo(item.deadline).state),
    };
  });
  const myQueues = me ? deadlines.filter((item) => !doneMap[item.id] && queuePlace(queues[item.id] ?? [], me) !== null).length : 0;
  const onJoined = () => setTimeout(() => void refresh(), 8000);

  const renderCard = (item: GroupDeadline) => (
    <DeadlineCard
      key={item.id}
      item={item}
      done={Boolean(doneMap[item.id])}
      queue={queues[item.id] ?? []}
      queueKnown={queueKnown}
      onJoined={onJoined}
    />
  );

  return (
    <IceRoot className={styles.page}>
      <header className="ice-head" data-ice-title="wide">
        <div>
          {/* data-morph-target — сюда перетекает заголовок карточки (lib/morph.ts) */}
          <h1 data-morph-target>Дедлайны</h1>
          <p>{['Сроки сдачи и очередь группы М3102. Отметки выполнения видны только вам.', stamp].filter(Boolean).join(' ')}</p>
        </div>
        <button type="button" className="ice-quiet" onClick={() => void refresh()} disabled={loading}>
          <i data-ice-icon={loading ? 'loader' : 'refresh'} data-ice-live={loading ? '' : undefined} />
          Обновить
        </button>
        {isEditMode && (
          <a className="ice-button" href={repoEditUrl('Дедлайны/deadlines.json')} target="_blank" rel="noopener noreferrer">
            <i data-ice-icon="external" />
            Изменить сроки
          </a>
        )}
      </header>
      <div className={styles.tabs}>{tabs}</div>

      {ready && deadlines.length > 0 && (
        <div className={cn('ice-tools', styles.tools)}>
          <div className={styles.toolGroup}>
            <IceTabs label="Вид дедлайнов" items={VIEW_OPTIONS} value={view} onChange={(value) => setAppearance({ deadlinesView: value })} />
            <IceTabs label="Что показывать" items={SCOPE_OPTIONS} value={filters.scope} onChange={(scope) => setFilters({ ...filters, scope })} />
          </div>
          <div className={cn(styles.toolGroup, styles.filters)}>
            <span className="ice-field">
              <i data-ice-icon="filter" />
              <select
                aria-label="Предмет"
                data-ice-search={subjectOptions.length > SEARCH_FROM ? '' : undefined}
                value={filters.subject}
                onChange={(event) => setFilters({ ...filters, subject: event.target.value })}
              >
                {subjectOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </span>
            <span className="ice-field">
              <i data-ice-icon="user" />
              <select
                aria-label="Найти себя в очередях"
                data-ice-search="Фамилия или ник на GitHub"
                value={choice.value}
                onChange={(event) => choice.onChange(event.target.value)}
              >
                {choice.value === '' && (
                  <option value="" hidden>
                    Найти себя
                  </option>
                )}
                {/* Поиск набора смотрит на текст пункта — поэтому ник в нём, а не в подписи; на закрытом поле — короткое имя (label) */}
                {choice.options.map((option) => (
                  <option key={option.value} value={option.value} label={option.shortLabel ?? option.label}>
                    {option.hint?.startsWith('@') ? `${option.label} ${option.hint}` : option.label}
                  </option>
                ))}
              </select>
            </span>
          </div>
        </div>
      )}

      {!ready ? (
        <div className={styles.skeleton} aria-busy="true" aria-label="Загружаем дедлайны">
          {SKELETON.map((width) => (
            <div key={width} className="ice-skeleton" style={{ width: `${width}%` }} />
          ))}
        </div>
      ) : deadlines.length === 0 ? (
        <div className="ice-empty">
          <Hedgehog size={64} still className={styles.mascot} />
          <strong>Дедлайнов пока нет</strong>
          Они появятся после синхронизации с репозиторием группы.
        </div>
      ) : (
        <>
          {marks.length > 0 && <DaysAhead today={today} marks={marks} onPick={showRow} />}
          {me && queueKnown && myQueues > 0 && <p className={styles.note}>Вы стоите в очередях: {myQueues}</p>}
          {!me && !choice.guest && (
            <p className={styles.note}>
              Кто вы? Выберите себя в списке «Найти себя» — подсветим ваши записи в очередях. Не из группы — выберите «Я гость».
            </p>
          )}
          {view === 'list' ? (
            <DeadlineList
              upcoming={upcoming}
              overdue={overdue}
              finished={finished}
              doneMap={doneMap}
              queues={queues}
              queueKnown={queueKnown}
              onJoined={onJoined}
            />
          ) : active.length > 0 ? (
            <div className={styles.grid}>{active.map(renderCard)}</div>
          ) : (
            <p className={styles.note}>{shownItems.length === 0 ? 'По этому фильтру сроков нет.' : 'Всё выполнено — в работе ничего нет.'}</p>
          )}

          {/* Сделанное не мешает текущему: свёрнуто, раскрывается по кнопке */}
          {view === 'cards' && finished.length > 0 && (
            <section ref={finishedRef} className={styles.group}>
              <button
                type="button"
                className={styles.groupHead}
                aria-expanded={doneOpen}
                onClick={() => easeUpdate(finishedRef.current, () => setDoneOpen(!doneOpen))}
              >
                <i data-ice-icon="chevron" />
                Выполнено <small>{finished.length}</small>
              </button>
              {doneOpen && <div className={styles.grid}>{finished.map(renderCard)}</div>}
            </section>
          )}

          {queueError && (
            <p className={cn(styles.note, styles.stale)}>
              {queueKnown ? `Очередь от ${formatClock(queueAt)}: обновить не вышло — ${queueError}.` : `Очередь не загрузилась: ${queueError}.`}
            </p>
          )}
        </>
      )}
    </IceRoot>
  );
}

/** «14:32», а если не сегодня — «5 окт., 14:32» */
function formatClock(at: number): string {
  const date = new Date(at);
  const time = date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  return date.toDateString() === new Date().toDateString()
    ? time
    : `${date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}, ${time}`;
}
