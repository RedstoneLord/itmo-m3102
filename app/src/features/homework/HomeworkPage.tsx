import { Copy, Download, ExternalLink, Plus, Upload } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useState, type ReactNode } from 'react';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { Button, buttonClass } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { ConfirmDeleteModal } from '../../components/ui/ConfirmDeleteModal';
import { DaysAhead, showRow, type DayMark } from '../../components/ui/DaysAhead';
import { EmptyState } from '../../components/ui/EmptyState';
import { LinesSkeleton } from '../../components/ui/LinesSkeleton';
import { PageHeader } from '../../components/ui/PageHeader';
import { SegmentedControl, type SegmentedOption } from '../../components/ui/SegmentedControl';
import { SPRING_SMOOTH } from '../../lib/motion';
import { pluralize } from '../../lib/pluralize';
import { useClock } from '../../lib/useClock';
import { repoEditUrl } from '../../services/github';
import { useSyncReady, useSyncStamp } from '../../services/syncStore';
import { useEditMode } from '../settings/EditModeContext';
import { SubjectScene } from '../subjects/SubjectScene';
import { useSubjectsStore } from '../subjects/subjectsStore';
import { HomeworkCard } from './HomeworkCard';
import { useHomeworkDialog } from './HomeworkDialog';
import { HOMEWORK_PATH, serializeHomework, useHomeworkStore, type HomeworkItem } from './homeworkStore';
import { PublishHomeworkDialog } from './PublishHomeworkDialog';
import styles from './Homework.module.css';
import { saveBlob } from '../../lib/download';

type Filter = 'active' | 'overdue' | 'done' | 'all';

const FILTERS: SegmentedOption<Filter>[] = [
  { value: 'active', label: 'Актуальные' },
  { value: 'overdue', label: 'Просроченные' },
  { value: 'done', label: 'Выполненные' },
  { value: 'all', label: 'Все' },
];

const LEAVE = { opacity: 0, x: 24, transition: { duration: 0.2 } };

const dueOrder = (item: HomeworkItem) => item.due || '9999-12-31';

/** Домашнее задание группы — общее для всех (data/homework.json), отметки «сделано» — личные. Вкладка страницы «Дедлайны». */
export function HomeworkPage({ tabs }: { tabs?: ReactNode }) {
  const { today } = useClock();
  const items = useHomeworkStore((state) => state.items);
  const done = useHomeworkStore((state) => state.done);
  const hasDraft = useHomeworkStore((state) => state.hasDraft);
  const deleteItem = useHomeworkStore((state) => state.deleteItem);
  const discardDraft = useHomeworkStore((state) => state.discardDraft);
  const subjects = useSubjectsStore((state) => state.subjects);
  const ready = useSyncReady();
  const stamp = useSyncStamp();

  const { isEditMode } = useEditMode();
  const [filter, setFilter] = useState<Filter>('active');
  const [showEmpty, setShowEmpty] = useState(false);
  const openDialog = useHomeworkDialog((state) => state.open);
  /** Предмет, на заголовок которого смотрят: его чертёж играет */
  const [lit, setLit] = useState('');
  const [deleting, setDeleting] = useState<HomeworkItem | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [copied, setCopied] = useState(false);

  // Просроченные — срок прошёл, а «сделано» не отмечено; в «Актуальных» их нет
  const filterOf = (item: HomeworkItem): Filter => (done[item.id] ? 'done' : item.due !== '' && item.due < today ? 'overdue' : 'active');
  const overdueCount = items.filter((item) => filterOf(item) === 'overdue').length;
  const visible = items
    .filter((item) => filter === 'all' || filterOf(item) === filter)
    .sort((a, b) => dueOrder(a).localeCompare(dueOrder(b)) || a.subject.localeCompare(b.subject, 'ru'));

  const groups = new Map<string, HomeworkItem[]>();
  for (const item of visible) groups.set(item.subject, [...(groups.get(item.subject) ?? []), item]);
  if (showEmpty && ready) for (const subject of subjects) if (!groups.has(subject.name)) groups.set(subject.name, []);
  const ordered = [...groups].sort(
    ([nameA, a], [nameB, b]) => (a[0] ? dueOrder(a[0]) : '9999').localeCompare(b[0] ? dueOrder(b[0]) : '9999') || nameA.localeCompare(nameB, 'ru'),
  );

  const marks = items.flatMap((item): DayMark[] =>
    filterOf(item) === 'active' && item.due ? [{ id: item.id, date: item.due, label: item.subject, title: `${item.subject}: домашнее задание` }] : [],
  );

  function download() {
    saveBlob(new Blob([serializeHomework(items)], { type: 'application/json' }), 'homework.json');
  }

  return (
    <>
      <PageHeader
        title="Домашнее задание"
        subtitle={['Задания группы по всем предметам. Выполнение видно только вам.', stamp].filter(Boolean).join(' ')}
        actions={
          isEditMode && (
            <Button variant="primary" icon={Plus} onClick={() => openDialog({})}>
              Добавить
            </Button>
          )
        }
      />
      {tabs}

      <div className={`ice-tools ${styles.toolbar}`}>
        <SegmentedControl label="Фильтр заданий" options={FILTERS} value={filter} onChange={setFilter} />
        <Checkbox label="Показать предметы без заданий" checked={showEmpty} onChange={(event) => setShowEmpty(event.target.checked)} />
      </div>

      {marks.length > 0 && (
        <DaysAhead
          today={today}
          marks={marks}
          onPick={(id) => {
            setFilter((now) => (now === 'all' ? now : 'active'));
            requestAnimationFrame(() => showRow(id));
          }}
        />
      )}

      {isEditMode && hasDraft && (
        <div className={`ice-note ${styles.draft}`} data-ice-tone="warning">
          <div>Есть неопубликованные изменения — их видите только вы. Сохраните их в GitHub, чтобы увидела вся группа.</div>
          <Button variant="ghost" size="sm" onClick={discardDraft}>
            Отменить мои изменения
          </Button>
        </div>
      )}

      {/* key по фильтру: при смене вкладки каскад проигрывается заново */}
      <div key={filter} className={`${styles.groups} stagger`}>
        {/* Отмеченное задание уезжает из «Актуальных», остальные плавно сдвигаются на его место */}
        <AnimatePresence mode="popLayout" initial={false}>
          {ordered.map(([subject, entries]) => (
            <motion.section key={subject} layout exit={LEAVE} transition={SPRING_SMOOTH} className={styles.group}>
              <div
                className={styles.groupHead}
                onPointerEnter={(event) => event.pointerType === 'mouse' && setLit(subject)}
                onPointerLeave={() => setLit('')}
              >
                <SubjectScene
                  subjectId={subjects.find((item) => item.name === subject)?.id ?? ''}
                  name={subject}
                  play={lit === subject}
                  className={styles.scene}
                />
                <h2>{subject}</h2>
                <small>{entries.length ? pluralize(entries.length, ['задание', 'задания', 'заданий']) : 'нет заданий'}</small>
              </div>
              <div className={`ice-list ${styles.list}`} data-sheet>
                {entries.length === 0 && <p className={styles.empty}>Заданий нет.</p>}
                <AnimatePresence mode="popLayout" initial={false}>
                  {entries.map((item) => (
                    <motion.div key={item.id} data-day-row={item.id} layout exit={LEAVE} transition={SPRING_SMOOTH}>
                      <HomeworkCard
                        item={item}
                        today={today}
                        onEdit={isEditMode ? (entry) => openDialog({ item: entry }) : undefined}
                        onDelete={isEditMode ? setDeleting : undefined}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </motion.section>
          ))}
        </AnimatePresence>
      </div>
      {!ready && <LinesSkeleton label="Загружаем задания" />}
      {ready && ordered.length === 0 && (
        // Появляется, когда последняя карточка уже уехала
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.2 } }}>
          {/* «Всё под контролем» при просроченном задании в соседней вкладке — ложное спокойствие */}
          {filter === 'active' && overdueCount > 0 ? (
            <EmptyState
              title="Актуальных нет, но есть просроченные"
              description={`Просрочено: ${overdueCount}.`}
              action={
                <Button variant="secondary" onClick={() => setFilter('overdue')}>
                  Показать просроченные
                </Button>
              }
            />
          ) : (
            <EmptyState title="Всё под контролем" description="Заданий в этом списке пока нет." />
          )}
        </motion.div>
      )}

      {isEditMode && (
        <div className={styles.publish}>
          <Button variant="primary" icon={Upload} onClick={() => setPublishing(true)}>
            Сохранить в GitHub
          </Button>
          <Button variant="secondary" icon={Download} onClick={download}>
            Скачать JSON
          </Button>
          <Button variant="secondary" icon={Copy} onClick={() => navigator.clipboard.writeText(serializeHomework(items)).then(() => setCopied(true))}>
            {copied ? 'Скопировано' : 'Копировать JSON'}
          </Button>
          <a className={buttonClass('ghost', 'md')} href={repoEditUrl(HOMEWORK_PATH)} target="_blank" rel="noopener noreferrer">
            <LiveIcon icon={ExternalLink} size={14} />
            Открыть на GitHub
          </a>
        </div>
      )}
      {isEditMode && <p className={styles.hint}>Добавленные задания видны вам сразу. Чтобы их увидела вся группа, сохраните изменения в GitHub.</p>}

      <PublishHomeworkDialog open={publishing} onClose={() => setPublishing(false)} />
      <ConfirmDeleteModal
        open={deleting !== null}
        title="Удалить это домашнее задание?"
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteItem(deleting.id);
          setDeleting(null);
        }}
      />
    </>
  );
}
