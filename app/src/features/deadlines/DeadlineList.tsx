import { useRef, useState } from 'react';
import { easeUpdate } from '../../components/ice/events';
import { cn } from '../../lib/cn';
import type { GroupDeadline } from '../group/groupStore';
import { useMeStore } from '../group/meStore';
import { DeadlineDetails, DeadlineName, DoneCheck, DueTag, formatFull, type DeadlineViewProps } from './DeadlineCard';
import { queuePlace, type QueueEntry } from './queueStore';
import styles from './DeadlinesPage.module.css';

interface DeadlineListProps {
  upcoming: GroupDeadline[];
  overdue: GroupDeadline[];
  finished: GroupDeadline[];
  doneMap: Record<string, boolean>;
  queues: Record<string, QueueEntry[]>;
  queueKnown: boolean;
  onJoined: () => void;
}

/**
 * Сроки одной строкой: название, срок, бейдж, сколько в очереди и мой номер. Нажатие раскрывает то же, что в карточке
 * (запись в очередь, «выполнено», очередь). Три группы со счётчиком: впереди и просроченные открыты сразу (долги не прячем),
 * выполненные свёрнуты.
 */
export function DeadlineList({ upcoming, overdue, finished, doneMap, queues, queueKnown, onJoined }: DeadlineListProps) {
  const rowProps = (item: GroupDeadline) => ({
    item,
    done: Boolean(doneMap[item.id]),
    queue: queues[item.id] ?? [],
    queueKnown,
    onJoined,
  });
  const renderRow = (item: GroupDeadline) => <DeadlineRow key={item.id} {...rowProps(item)} />;
  return (
    <>
      <Group title="Впереди" items={upcoming} render={renderRow} />
      <Group title="Просрочено" items={overdue} render={renderRow} tone="danger" />
      <Group title="Выполнено" items={finished} render={renderRow} collapsedByDefault />
    </>
  );
}

interface GroupProps {
  title: string;
  items: GroupDeadline[];
  render: (item: GroupDeadline) => React.ReactNode;
  tone?: 'danger';
  collapsedByDefault?: boolean;
}

function Group({ title, items, render, tone, collapsedByDefault }: GroupProps) {
  const [open, setOpen] = useState(!collapsedByDefault);
  const box = useRef<HTMLElement>(null);
  if (items.length === 0) return null;
  return (
    <section ref={box} className={styles.group}>
      <button
        type="button"
        className={cn(styles.groupHead, tone === 'danger' && styles.danger)}
        aria-expanded={open}
        onClick={() => easeUpdate(box.current, () => setOpen(!open))}
      >
        <i data-ice-icon="chevron" />
        {title}
        <small>{items.length}</small>
      </button>
      {open && (
        <ul className="ice-list" data-sheet="" data-tall="">
          {items.map(render)}
        </ul>
      )}
    </section>
  );
}

function DeadlineRow(props: DeadlineViewProps) {
  const { item, done, queue, queueKnown } = props;
  const me = useMeStore((state) => state.login);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLLIElement>(null);
  const myPlace = queuePlace(queue, me);

  return (
    <li ref={box} className={cn(styles.item, done && styles.done)}>
      <div className={cn('ice-row', styles.row)}>
        <DoneCheck item={item} done={done} className="ice-above" label={`Выполнено для меня: ${item.name}`} />
        <button type="button" className="ice-open" aria-expanded={open} onClick={() => easeUpdate(box.current, () => setOpen(!open))}>
          <span>
            <strong>
              <DeadlineName name={item.name} />
            </strong>
            <small>
              до {formatFull(item.deadline)}
              {item.note && ` · ${item.note}`}
            </small>
          </span>
          <i data-ice-icon="chevron" />
        </button>
        <span className={styles.meta}>
          {myPlace && (
            <span className="ice-tag" data-ice-tone="info">
              Вы №{myPlace}
            </span>
          )}
          <span className={styles.people}>
            <i data-ice-icon="users" />
            {queueKnown ? `${queue.length} в очереди` : '—'}
          </span>
          {!done && <DueTag iso={item.deadline} />}
        </span>
      </div>
      {open && (
        <div className={styles.body}>
          <DeadlineDetails {...props} main />
        </div>
      )}
    </li>
  );
}
