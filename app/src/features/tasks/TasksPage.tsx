import { ArrowDownUp, ListFilter, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Dropdown, type DropdownOption } from '../../components/ui/Dropdown';
import { DaysAhead, showRow, type DayMark } from '../../components/ui/DaysAhead';
import { EmptyState } from '../../components/ui/EmptyState';
import { List } from '../../components/ui/List';
import { PageHeader } from '../../components/ui/PageHeader';
import { Tabs } from '../../components/ui/Tabs';
import { SPRING_SMOOTH } from '../../lib/motion';
import { useClock } from '../../lib/useClock';
import { useSubjectsStore } from '../subjects/subjectsStore';
import { TaskDialog } from './TaskDialog';
import { filterTasks, groupTasks, isOpenTask, sortTasks, type TaskSort, type TaskTab } from './taskFilters';
import { TaskRow } from './TaskRow';
import { useTaskDialog } from './useTaskDialog';
import { useTasksStore } from './tasksStore';
import styles from './TasksPage.module.css';

const TAB_ORDER: TaskTab[] = ['all', 'today', 'week', 'overdue', 'completed'];

const TAB_LABELS: Record<TaskTab, string> = {
  all: 'Все',
  today: 'Сегодня',
  week: 'На этой неделе',
  overdue: 'Просрочено',
  completed: 'Завершённые',
};

const SORT_LABELS: Record<TaskSort, string> = {
  deadline: 'По сроку',
  priority: 'По приоритету',
};

/** Страница задач: вкладки, фильтр по предмету, сортировка, создание и редактирование. */
export function TasksPage() {
  const { today } = useClock();
  const tasks = useTasksStore((state) => state.tasks);
  const subjects = useSubjectsStore((state) => state.subjects);
  const dialog = useTaskDialog();

  const [tab, setTab] = useState<TaskTab>('all');
  const [subjectId, setSubjectId] = useState('all');
  const [sort, setSort] = useState<TaskSort>('deadline');

  const subjectTasks = subjectId === 'all' ? tasks : tasks.filter((task) => task.subjectId === subjectId);
  const countFor = (value: TaskTab) => filterTasks(subjectTasks, value, today).length;
  const tabs = TAB_ORDER.map((value) => ({ value, label: TAB_LABELS[value], count: countFor(value) }));
  const visibleTasks = sortTasks(filterTasks(subjectTasks, tab, today), sort);

  // По сроку — группами «Сегодня», «Завтра»…; по приоритету и у сделанных группы по дням ничего не говорят
  const groups = sort === 'deadline' && tab !== 'completed' ? groupTasks(visibleTasks, today) : [{ id: 'all', title: '', tasks: visibleTasks }];
  const marks = subjectTasks.flatMap((task): DayMark[] =>
    isOpenTask(task) && task.deadline
      ? [{ id: task.id, date: task.deadline, label: task.title, title: task.title, hot: task.priority === 'high' || task.priority === 'critical' }]
      : [],
  );

  const subjectOptions: DropdownOption[] = [
    { value: 'all', label: 'Все предметы' },
    ...subjects.map((subject) => ({ value: subject.id, label: subject.name })),
  ];
  const sortOptions: DropdownOption[] = (Object.keys(SORT_LABELS) as TaskSort[]).map((value) => ({
    value,
    label: SORT_LABELS[value],
  }));

  return (
    <>
      <PageHeader
        title="Учебный план"
        subtitle={`Открыто ${countFor('all')}, просрочено ${countFor('overdue')}. Хранится только в этом браузере`}
        actions={
          <Button variant="primary" icon={Plus} onClick={() => dialog.openCreate()}>
            Новая задача
          </Button>
        }
      />

      <DaysAhead
        today={today}
        marks={marks}
        onPick={(id) => {
          setTab('all');
          requestAnimationFrame(() => showRow(id));
        }}
        onDay={(deadline) => dialog.openCreate({ deadline })}
      />

      <div className={styles.toolbar}>
        <Tabs label="Фильтр задач" items={tabs} value={tab} onChange={setTab} className={styles.tabs} />

        <div className={styles.filters}>
          <Dropdown
            variant="ghost"
            icon={ListFilter}
            aria-label="Фильтр по предмету"
            options={subjectOptions}
            value={subjectId}
            onChange={setSubjectId}
          />

          <Dropdown
            variant="ghost"
            icon={ArrowDownUp}
            aria-label="Сортировка"
            options={sortOptions}
            value={sort}
            onChange={(value) => setSort(value as TaskSort)}
          />
        </div>
      </div>

      {visibleTasks.length === 0 ? (
        tasks.length === 0 ? (
          <EmptyState title="План пуст" description="Запишите первую задачу кнопкой выше или нажмите на день, к которому её надо сделать." />
        ) : (
          <EmptyState
            compact
            title={tab === 'all' ? 'Всё сделано' : 'Здесь пусто'}
            description="Задачи, подходящие под этот фильтр, появятся здесь."
          />
        )
      ) : (
        <AnimatePresence initial={false}>
          {groups.map((group) => (
            <motion.div
              key={group.id}
              layout="position"
              exit={{ opacity: 0, transition: { duration: 0.18 } }}
              transition={SPRING_SMOOTH}
              className={styles.group}
            >
              {group.title && <h2 data-tone={group.id}>{group.title}</h2>}
              <List sheet>
                {group.tasks.map((task) => (
                  <TaskRow key={task.id} task={task} today={today} onEdit={dialog.openEdit} />
                ))}
              </List>
            </motion.div>
          ))}
        </AnimatePresence>
      )}

      <TaskDialog target={dialog.target} onClose={dialog.close} />
    </>
  );
}
